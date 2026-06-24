import React, { useState, useRef, useEffect, useCallback } from "react";
import { useAnalyzeSymptoms, useGetChatHistory, useClearChatHistory, getGetChatHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Mic, MicOff, Send, Activity, Globe, Volume2, VolumeX, Menu, X, Plus, Trash2, MessageSquare, Phone } from "lucide-react";
import VoiceCallModal, { type CallStatus } from "@/components/VoiceCallModal";
import { useToast } from "@/hooks/use-toast";

const LANG_BCP47 = {
  English: "en-US",
  Hindi: "hi-IN",
  Urdu: "ur-PK",
  Telugu: "te-IN",
} as const;

const LANGUAGES = [
  { code: "English" as const, label: "English" },
  { code: "Hindi" as const, label: "हिंदी" },
  { code: "Urdu" as const, label: "اردو" },
  { code: "Telugu" as const, label: "తెలుగు" },
];

type Language = keyof typeof LANG_BCP47;

const EMOJI_HEADING_STARTS = [];
const HEADING_NAMES = [
  "Symptoms Identified", "Severity", "Recommendations", "Consult a Doctor If",
  "Symptom Summary", "Possible Causes", "Recommended Actions",
  "Medications", "Home Remedies", "See a Doctor If",
];

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_{2}(.+?)_{2}/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*]{3,}\s*$/gm, "")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/`{1,3}([^`]*)`{1,3}/g, "$1")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function FormattedMessage({ content }: { content: string }) {
  const lines = stripMarkdown(content).split("\n").filter(l => l.trim() !== "");
  const elements: React.ReactElement[] = [];

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    const isEmojiHeading = EMOJI_HEADING_STARTS.some(e => trimmed.startsWith(e));
    const isNamedHeading = !isEmojiHeading && HEADING_NAMES.some(
      label => trimmed === label || trimmed === label + ":" || trimmed.startsWith(label + ":")
    );
    const isBullet = !isEmojiHeading && !isNamedHeading && (trimmed.startsWith("• ") || trimmed.startsWith("- "));

    if (isEmojiHeading) {
      elements.push(
        <div key={i} className="flex items-center gap-2 mt-4 mb-1 first:mt-0">
          <span className="text-[#A855F7] font-bold text-base tracking-tight">{trimmed}</span>
        </div>
      );
    } else if (isNamedHeading) {
      const colonIdx = trimmed.indexOf(":");
      const label = colonIdx !== -1 ? trimmed.substring(0, colonIdx) : trimmed;
      const rest = colonIdx !== -1 ? trimmed.substring(colonIdx + 1).trim() : "";
      elements.push(
        <div key={i} className="mt-4 mb-1 first:mt-0">
          <span className="text-[#A855F7] font-bold text-base tracking-tight">{label}</span>
          {rest && <span className="text-foreground/90 text-sm"> {rest}</span>}
        </div>
      );
    } else if (isBullet) {
      const bulletContent = trimmed.replace(/^[•\-]\s+/, "");
      elements.push(
        <div key={i} className="flex items-start gap-2 ml-2">
          <span className="text-[#A855F7] mt-0.5 shrink-0 text-xs">●</span>
          <span className="text-sm text-foreground/90 leading-relaxed">{bulletContent}</span>
        </div>
      );
    } else {
      elements.push(
        <p key={i} className="text-sm text-foreground/90 leading-relaxed">{trimmed}</p>
      );
    }
  });

  return <div className="space-y-1">{elements}</div>;
}

interface ConversationEntry {
  conversationId: string;
  title: string;
  updatedAt: string;
}

const STORAGE_KEY = "doctorbot_conversations";

function loadConversations(): ConversationEntry[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function saveConversations(convs: ConversationEntry[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(convs));
}

export default function SymptomsChecker() {
  const [input, setInput] = useState("");
  const [interimText, setInterimText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [language, setLanguage] = useState<Language>("English");
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [displayedAssistantMsg, setDisplayedAssistantMsg] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Voice call state
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [callSid, setCallSid] = useState<string | null>(null);
  const [voiceConversationId, setVoiceConversationId] = useState("");
  const [showCallModal, setShowCallModal] = useState(false);

  // Conversation state
  const [currentConvId, setCurrentConvId] = useState<string>(() => generateId());
  const [conversations, setConversations] = useState<ConversationEntry[]>(loadConversations);

  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const isListeningRef = useRef(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: chatHistory = [] } = useGetChatHistory({ params: { conversationId: currentConvId } } as any);
  const analyzeSymptoms = useAnalyzeSymptoms();
  const clearChatHistory = useClearChatHistory();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, displayedAssistantMsg]);


  // ── Speech recognition setup ─────────────────────────────────────────────
  const createRecognition = useCallback((lang: Language) => {
    // @ts-ignore
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = LANG_BCP47[lang];
    recognition.maxAlternatives = 1;

    let finalText = "";

    recognition.onstart = () => {
      finalText = "";
      setInterimText("");
    };

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript + " ";
        } else {
          interim += transcript;
        }
      }
      setInput(prev => {
        const base = prev.replace(/\u200B.*$/, "").trimEnd();
        const combined = base ? `${base} ${finalText}`.trimEnd() : finalText.trimEnd();
        return combined;
      });
      setInterimText(interim);
    };

    recognition.onerror = (event: any) => {
      if (event.error === "not-allowed") {
        toast({ title: "Microphone access denied", description: "Please allow microphone access in your browser settings.", variant: "destructive" });
      } else if (event.error === "no-speech") {
        if (isListeningRef.current) {
          try { recognition.start(); } catch (_) {}
        }
        return;
      } else if (event.error !== "aborted") {
        toast({ title: "Voice error: " + event.error, variant: "destructive" });
      }
      isListeningRef.current = false;
      setIsListening(false);
      setInterimText("");
    };

    recognition.onend = () => {
      setInterimText("");
      if (isListeningRef.current) {
        try { recognition.start(); } catch (_) {}
      } else {
        setIsListening(false);
      }
    };

    return recognition;
  }, [toast]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    setInterimText("");
    try { recognitionRef.current?.stop(); } catch (_) {}
  }, []);

  const startListening = useCallback(() => {
    // @ts-ignore
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast({ title: "Speech recognition not supported", description: "Please use Google Chrome for voice input.", variant: "destructive" });
      return;
    }
    try { recognitionRef.current?.stop(); } catch (_) {}
    const recognition = createRecognition(language);
    if (!recognition) return;
    recognitionRef.current = recognition;
    isListeningRef.current = true;
    setIsListening(true);
    recognition.start();
  }, [language, createRecognition, toast]);

  const toggleListen = () => {
    if (isListening) stopListening();
    else startListening();
  };

  useEffect(() => {
    if (isListening) stopListening();
  }, [language]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setShowLangMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // ── TTS ──────────────────────────────────────────────────────────────────
  const speakText = useCallback((text: string) => {
    if (isMuted) return;
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();

    const clean = stripMarkdown(text);
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    const targetLang = LANG_BCP47[language];
    utterance.lang = targetLang;

    const trySpeak = () => {
      const voices = window.speechSynthesis.getVoices();
      const langPrefix = targetLang.split("-")[0];
      const exactMatch = voices.find(v => v.lang === targetLang);
      const prefixMatch = voices.find(v => v.lang.startsWith(langPrefix));
      if (exactMatch) utterance.voice = exactMatch;
      else if (prefixMatch) utterance.voice = prefixMatch;
      window.speechSynthesis.speak(utterance);
    };

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) trySpeak();
    else {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        trySpeak();
      };
    }
  }, [isMuted, language]);

  const toggleMute = () => {
    if (!isMuted) window.speechSynthesis?.cancel();
    setIsMuted(v => !v);
  };

  // ── Twilio Voice Call ─────────────────────────────────────────────────────
  const handleInitiateCall = async () => {
    if (callStatus === "calling" || callStatus === "active") {
      setShowCallModal(true);
      return;
    }
    setShowCallModal(true);
    setCallStatus("calling");
    const token = localStorage.getItem("doctorbot_token");
    try {
      const res = await fetch("/api/voice/initiate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ conversationId: currentConvId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to initiate call");
      setCallSid(data.callSid);
      setVoiceConversationId(data.conversationId);
      setCallStatus("active");
    } catch (err: any) {
      setCallStatus("error");
      toast({ title: "Call failed", description: err?.message ?? "Could not start voice call. Make sure your phone number is saved in Profile settings.", variant: "destructive" });
      setTimeout(() => setCallStatus("idle"), 5000);
    }
  };

  const handleEndCall = () => {
    setCallStatus("ended");
    setCallSid(null);
    setVoiceConversationId("");
    queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
    setTimeout(() => {
      setCallStatus("idle");
      setShowCallModal(false);
    }, 3000);
  };

  const handleCloseModal = () => {
    setShowCallModal(false);
    if (callStatus !== "active" && callStatus !== "calling") {
      setCallStatus("idle");
    }
  };

  // ── Typing animation ─────────────────────────────────────────────────────
  const simulateTyping = (fullText: string) => {
    setIsTyping(true);
    setDisplayedAssistantMsg("");
    let i = 0;
    const interval = setInterval(() => {
      setDisplayedAssistantMsg(fullText.substring(0, i + 1));
      i++;
      if (i >= fullText.length) {
        clearInterval(interval);
        setIsTyping(false);
        queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
      }
    }, 12);
  };

  // ── Send ─────────────────────────────────────────────────────────────────
  const handleSend = () => {
    const msg = (input + " " + interimText).trim();
    if (!msg) return;
    stopListening();
    setInput("");
    setInterimText("");

    const sessionHistory = chatHistory.map(m => ({ role: m.role, content: m.content }));
    const optimistic = [...chatHistory, { role: "user" as const, content: msg, id: Date.now(), patientId: 0, conversationId: currentConvId, createdAt: new Date().toISOString() }];
    queryClient.setQueryData(getGetChatHistoryQueryKey(), optimistic);

    analyzeSymptoms.mutate(
      { data: { symptoms: msg, sessionHistory, language, conversationId: currentConvId } as any },
      {
        onSuccess: (res) => {
          simulateTyping(res.response);
          speakText(res.response);
          const title = msg.length > 55 ? msg.substring(0, 55) + "…" : msg;
          setConversations(prev => {
            const exists = prev.find(c => c.conversationId === currentConvId);
            const updated: ConversationEntry[] = exists
              ? prev.map(c => c.conversationId === currentConvId ? { ...c, updatedAt: new Date().toISOString() } : c)
              : [{ conversationId: currentConvId, title, updatedAt: new Date().toISOString() }, ...prev];
            saveConversations(updated);
            return updated;
          });
        },
        onError: () => {
          toast({ title: "Analysis failed", description: "Please try again.", variant: "destructive" });
          queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
        }
      }
    );
  };

  // ── New chat ──────────────────────────────────────────────────────────────
  const handleNewChat = () => {
    stopListening();
    setDisplayedAssistantMsg("");
    const newId = generateId();
    setCurrentConvId(newId);
    queryClient.setQueryData(getGetChatHistoryQueryKey(), []);
    setSidebarOpen(false);
  };

  // ── Open old conversation ─────────────────────────────────────────────────
  const handleOpenConversation = (convId: string) => {
    stopListening();
    setDisplayedAssistantMsg("");
    setCurrentConvId(convId);
    queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
    setSidebarOpen(false);
  };

  // ── Delete conversation ───────────────────────────────────────────────────
  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const token = localStorage.getItem("doctorbot_token");
    try {
      await fetch(`/api/ai/conversations/${convId}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch (_) {}
    setConversations(prev => {
      const updated = prev.filter(c => c.conversationId !== convId);
      saveConversations(updated);
      return updated;
    });
    if (convId === currentConvId) {
      handleNewChat();
    }
  };

  // ── Clear current session ─────────────────────────────────────────────────
  const handleClear = () => {
    stopListening();
    clearChatHistory.mutate(undefined, {
      onSuccess: () => {
        setConversations([]);
        saveConversations([]);
        queryClient.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
        setDisplayedAssistantMsg("");
        setCurrentConvId(generateId());
      }
    });
  };

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    setShowLangMenu(false);
    if (chatHistory.length > 0) {
      toast({
        title: "Language changed to " + LANGUAGES.find(l => l.code === lang)!.label,
        description: "Clear the session for best results in the new language.",
      });
    }
  };

  const selectedLang = LANGUAGES.find(l => l.code === language)!;
  const displayInput = input + (interimText ? (input ? " " : "") + interimText : "");

  return (
    <div className="flex-1 min-h-0 flex relative animate-in fade-in duration-500 overflow-hidden">
      <VoiceCallModal
        isOpen={showCallModal}
        onClose={handleCloseModal}
        onEndCall={handleEndCall}
        callStatus={callStatus}
        conversationId={voiceConversationId}
      />
      {/* ── Sidebar overlay (mobile) ───────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Chat History Sidebar ───────────────────────────────────────────── */}
      <aside className={`
        fixed md:relative top-0 left-0 h-full z-40 md:z-auto
        w-72 flex flex-col glass-panel border-r border-white/10
        transition-transform duration-300
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0 md:hidden"}
        ${sidebarOpen ? "md:flex" : ""}
      `}
        style={{ display: sidebarOpen ? "flex" : undefined }}
      >
        <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <span className="text-sm font-semibold text-foreground">Chat History</span>
          <button onClick={() => setSidebarOpen(false)} className="p-1 hover:bg-white/10 rounded-lg transition-colors md:hidden">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <button
          onClick={handleNewChat}
          className="mx-3 mt-3 mb-2 flex items-center gap-2 px-3 py-2.5 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-primary text-sm font-medium transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>

        <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
          {conversations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-xs px-4">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p>No conversations yet.</p>
              <p className="mt-1">Start chatting to see history here.</p>
            </div>
          ) : (
            conversations.map(conv => (
              <button
                key={conv.conversationId}
                onClick={() => handleOpenConversation(conv.conversationId)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors group flex items-start justify-between gap-2 ${
                  conv.conversationId === currentConvId
                    ? "bg-primary/15 border border-primary/30 text-foreground"
                    : "hover:bg-white/5 text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="flex-1 truncate leading-snug">{conv.title}</span>
                <button
                  onClick={e => handleDeleteConversation(conv.conversationId, e)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-destructive transition-all shrink-0 mt-0.5"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* ── Main chat area ─────────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 flex flex-col min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 px-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(v => !v)}
              title="Chat history"
              className="p-2 rounded-full border border-border bg-white/5 hover:bg-white/10 text-muted-foreground transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
              AI Diagnosis
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {/* Twilio Voice Call button */}
            <button
              onClick={handleInitiateCall}
              title={callStatus === "active" ? "Call active — click to view" : "Start voice call with DoctorBot AI"}
              className={`p-2 rounded-full border transition-colors ${
                callStatus === "active"
                  ? "border-green-400/40 bg-green-400/10 text-green-400 animate-pulse"
                  : callStatus === "calling"
                  ? "border-yellow-400/40 bg-yellow-400/10 text-yellow-400 animate-pulse"
                  : "border-green-500/40 bg-green-500/10 hover:bg-green-500/20 text-green-400"
              }`}
            >
              <Phone className="w-4 h-4" />
            </button>

            <button
              onClick={toggleMute}
              title={isMuted ? "Unmute voice" : "Mute voice"}
              className={`p-2 rounded-full border transition-colors ${isMuted ? "border-destructive/40 bg-destructive/10 text-destructive" : "border-border bg-white/5 hover:bg-white/10 text-muted-foreground"}`}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <div ref={langMenuRef} className="relative">
              <button
                onClick={() => setShowLangMenu(v => !v)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-white/5 hover:bg-white/10 text-sm text-foreground transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-primary" />
                <span>{selectedLang.label}</span>
              </button>
              {showLangMenu && (
                <div className="absolute right-0 top-9 z-50 glass-panel rounded-xl border border-white/10 overflow-hidden min-w-[130px] shadow-xl">
                  {LANGUAGES.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => handleLanguageChange(lang.code)}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 transition-colors ${language === lang.code ? "text-primary font-medium bg-primary/10" : "text-foreground"}`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={handleClear}
              className="text-xs px-3 py-1.5 rounded-full border border-border hover:bg-white/5 text-muted-foreground transition-colors"
            >
              Clear All
            </button>
          </div>
        </div>


        {/* Messages */}
        <div className="flex-1 min-h-0 glass-panel rounded-t-3xl border-b-0 overflow-y-auto p-4 md:p-6 space-y-4">
          {chatHistory.length === 0 && !displayedAssistantMsg && !analyzeSymptoms.isPending && (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-3 opacity-50">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Activity className="w-7 h-7 text-primary" />
              </div>
              <p className="text-sm text-center">Describe your symptoms below, use the microphone, or call DoctorBot AI via phone</p>
            </div>
          )}

          {chatHistory.map((msg, i) => {
            const isVoice = msg.content.startsWith("[Voice] ");
            const displayContent = isVoice ? msg.content.slice(8) : msg.content;
            return (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] md:max-w-[72%] p-4 rounded-2xl ${
                  msg.role === "user"
                    ? "bg-primary/20 text-primary-foreground border border-primary/30 rounded-br-sm"
                    : "bg-white/5 border border-white/10 rounded-bl-sm"
                }`}>
                  {isVoice && (
                    <div className="flex items-center gap-1.5 mb-2 text-green-400/70">
                      <Phone className="w-3 h-3" />
                      <span className="text-xs font-medium">Voice reply</span>
                    </div>
                  )}
                  {msg.role === "assistant" ? (
                    <FormattedMessage content={displayContent} />
                  ) : (
                    <p className="text-sm">{displayContent}</p>
                  )}
                </div>
              </div>
            );
          })}

          {analyzeSymptoms.isPending && !isTyping && (
            <div className="flex justify-start">
              <div className="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-bl-sm flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary animate-ping" />
                <div className="w-2 h-2 rounded-full bg-primary animate-ping" style={{ animationDelay: "0.2s" }} />
                <div className="w-2 h-2 rounded-full bg-primary animate-ping" style={{ animationDelay: "0.4s" }} />
                <span className="text-xs text-muted-foreground ml-1">Analyzing...</span>
              </div>
            </div>
          )}

          {isTyping && displayedAssistantMsg && (
            <div className="flex justify-start">
              <div className="max-w-[85%] md:max-w-[72%] bg-white/5 border border-white/10 p-4 rounded-2xl rounded-bl-sm">
                <FormattedMessage content={displayedAssistantMsg} />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input bar */}
        <div className="p-4 glass-panel border-t-0 rounded-b-3xl shrink-0">
          {isListening && (
            <div className="flex items-center gap-2 mb-2 px-2">
              <span className="w-2 h-2 rounded-full bg-destructive animate-ping" />
              <span className="text-xs text-destructive">Listening in {selectedLang.label}… speak now</span>
            </div>
          )}
          <div className="flex items-center gap-2 max-w-4xl mx-auto relative">
            <div className="flex-1 relative">
              <input
                type="text"
                value={displayInput}
                onChange={e => { setInput(e.target.value); setInterimText(""); }}
                onKeyDown={e => e.key === "Enter" && handleSend()}
                placeholder={isListening ? `Listening in ${selectedLang.label}…` : `Type or speak symptoms in ${selectedLang.label}…`}
                className={`w-full bg-white/5 border rounded-full pl-5 pr-24 py-3.5 focus:outline-none focus:ring-1 focus:ring-primary text-foreground text-sm transition-colors ${
                  isListening ? "border-destructive/40" : "border-white/10"
                }`}
              />
              {/* Browser mic button — inside input bar (right side) */}
              <button
                onClick={toggleListen}
                title={isListening ? "Stop listening" : "Start voice input"}
                className={`absolute right-11 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-all ${
                  isListening
                    ? "text-destructive animate-pulse"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              </button>
              {/* Send button */}
              <button
                onClick={handleSend}
                disabled={!displayInput.trim() || analyzeSymptoms.isPending}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
