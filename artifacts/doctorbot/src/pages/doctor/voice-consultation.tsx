import { useState, useRef, useCallback } from "react";
import { useGenerateVoiceNotes } from "@workspace/api-client-react";
import { Mic, MicOff, FileText, Download, Loader2, Trash2, RefreshCw, Check, X, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function VoiceConsultation() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [patientName, setPatientName] = useState("");
  const [notes, setNotes] = useState("");
  const [notesGenerated, setNotesGenerated] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedNotes, setEditedNotes] = useState("");

  const recognitionRef = useRef<any>(null);
  const isRecordingRef = useRef(false);
  const finalTranscriptRef = useRef("");

  const generateVoiceNotes = useGenerateVoiceNotes();
  const { toast } = useToast();

  const startRecording = useCallback(() => {
    // @ts-ignore
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast({ title: "Not supported", description: "Speech recognition requires Chrome browser.", variant: "destructive" });
      return;
    }

    finalTranscriptRef.current = transcript;

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsRecording(true);
    };

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscriptRef.current += t + " ";
        } else {
          interim += t;
        }
      }
      setTranscript(finalTranscriptRef.current + interim);
    };

    recognition.onerror = (event: any) => {
      if (event.error === "not-allowed") {
        toast({ title: "Microphone access denied", description: "Please allow microphone access in your browser settings.", variant: "destructive" });
        isRecordingRef.current = false;
        setIsRecording(false);
        return;
      }
      if (event.error === "no-speech") {
        // No speech detected — auto-restart if still recording
        if (isRecordingRef.current) {
          try { recognition.stop(); } catch (_) {}
        }
        return;
      }
      if (event.error !== "aborted") {
        toast({ title: "Recording error: " + event.error, variant: "destructive" });
      }
    };

    recognition.onend = () => {
      if (isRecordingRef.current) {
        // Auto-restart to keep continuous recording alive (browser stops on silence)
        try {
          recognition.start();
        } catch (_) {
          isRecordingRef.current = false;
          setIsRecording(false);
        }
      } else {
        setIsRecording(false);
      }
    };

    recognitionRef.current = recognition;
    isRecordingRef.current = true;
    recognition.start();
  }, [transcript, toast]);

  const stopRecording = useCallback(() => {
    isRecordingRef.current = false;
    setIsRecording(false);
    // Set transcript to the clean final version (no interim)
    setTranscript(finalTranscriptRef.current.trim());
    try { recognitionRef.current?.stop(); } catch (_) {}
  }, []);

  const handleGenerateNotes = () => {
    const text = transcript.trim();
    if (!text) return;
    if (isRecording) stopRecording();
    setIsEditing(false);

    generateVoiceNotes.mutate({
      data: { transcript: text, patientName: patientName.trim() || null }
    }, {
      onSuccess: (res) => {
        setNotes(res.notes);
        setEditedNotes(res.notes);
        setNotesGenerated(true);
      },
      onError: (err: any) => {
        const msg = err?.response?.data?.error ?? "AI service error. Please try again.";
        toast({ title: "Failed to generate notes", description: msg, variant: "destructive" });
      }
    });
  };

  const handleDownloadNotes = () => {
    const content = isEditing ? editedNotes : notes;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `consultation-notes-${patientName || "patient"}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    if (isRecording) stopRecording();
    finalTranscriptRef.current = "";
    setTranscript("");
    setNotes("");
    setEditedNotes("");
    setNotesGenerated(false);
    setPatientName("");
    setIsEditing(false);
  };

  const handleAccept = () => {
    const finalNotes = isEditing ? editedNotes : notes;
    setNotes(finalNotes);
    setIsEditing(false);
    const blob = new Blob([finalNotes], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `consultation-notes-${patientName || "patient"}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Notes accepted", description: "Downloaded as .txt file." });
  };

  const handleReject = () => {
    setNotes("");
    setEditedNotes("");
    setNotesGenerated(false);
    setIsEditing(false);
    toast({ title: "Notes discarded", description: "You can regenerate from the transcript." });
  };

  const handleStartEdit = () => {
    setEditedNotes(notes);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    setNotes(editedNotes);
    setIsEditing(false);
    toast({ title: "Notes updated" });
  };

  const handleCancelEdit = () => {
    setEditedNotes(notes);
    setIsEditing(false);
  };

  const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-secondary-foreground flex items-center gap-3">
          <Mic className="w-8 h-8 text-primary" /> Voice Consultation
        </h1>
        <p className="text-muted-foreground mt-1">Record your consultation — AI transcribes and generates structured clinical notes</p>
      </div>

      {/* Controls */}
      <div className="glass-panel rounded-3xl p-6 border-secondary/20 space-y-5">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="w-full sm:w-64 space-y-1">
            <label className="text-sm font-medium text-muted-foreground">Patient Name (optional)</label>
            <Input value={patientName} onChange={e => setPatientName(e.target.value)} className="bg-white/5 border-white/10" placeholder="e.g. Priya Mehta" />
          </div>
          <div className="flex gap-3">
            {!isRecording ? (
              <Button onClick={startRecording} className="gap-2 bg-primary hover:bg-primary/90 rounded-full px-6 neon-glow">
                <Mic className="w-4 h-4" /> Start Recording
              </Button>
            ) : (
              <Button onClick={stopRecording} className="gap-2 bg-destructive hover:bg-destructive/90 rounded-full px-6 animate-pulse">
                <MicOff className="w-4 h-4" /> Stop Recording
              </Button>
            )}
            <Button onClick={handleReset} variant="ghost" size="icon" className="rounded-full border border-white/10" title="Reset all">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Recording indicator */}
        {isRecording && (
          <div className="flex items-center gap-3 text-sm text-destructive">
            <div className="w-3 h-3 rounded-full bg-destructive animate-ping" />
            <span className="animate-pulse">Recording in progress — speak clearly. Pauses are handled automatically.</span>
          </div>
        )}

        {/* Transcript area */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-muted-foreground">Live Transcript</label>
            {wordCount > 0 && <span className="text-xs text-muted-foreground">{wordCount} words</span>}
          </div>
          <textarea
            value={transcript}
            onChange={e => {
              setTranscript(e.target.value);
              finalTranscriptRef.current = e.target.value;
            }}
            rows={8}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
            placeholder="Transcript will appear here as you speak… You can also type or paste text manually."
          />
        </div>

        <div className="flex justify-end">
          <Button
            onClick={handleGenerateNotes}
            disabled={!transcript.trim() || generateVoiceNotes.isPending}
            className="gap-2 bg-primary hover:bg-primary/90 rounded-full px-8 neon-glow"
          >
            {generateVoiceNotes.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Generating Notes…</>
            ) : (
              <><FileText className="w-4 h-4" /> Generate Consultation Notes</>
            )}
          </Button>
        </div>
      </div>

      {/* Generated Notes */}
      {notesGenerated && (notes || editedNotes) && (
        <div className="glass-panel rounded-3xl p-6 border border-primary/20 animate-in slide-in-from-bottom-4 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="font-semibold text-lg text-foreground flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" /> Consultation Notes
            </h2>
            <div className="flex gap-2 flex-wrap">
              {!isEditing ? (
                <>
                  <Button onClick={handleStartEdit} size="sm" variant="outline" className="gap-2 border-white/20 text-foreground hover:bg-white/10">
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </Button>
                  <Button onClick={handleGenerateNotes} size="sm" variant="ghost" className="gap-2 text-muted-foreground" disabled={generateVoiceNotes.isPending}>
                    <RefreshCw className="w-3.5 h-3.5" /> Regenerate
                  </Button>
                  <Button onClick={handleAccept} size="sm" className="gap-2 bg-green-600 hover:bg-green-700 text-white rounded-full px-4">
                    <Check className="w-3.5 h-3.5" /> Accept
                  </Button>
                  <Button onClick={handleReject} size="sm" variant="ghost" className="gap-2 text-destructive hover:bg-destructive/10 rounded-full">
                    <X className="w-3.5 h-3.5" /> Reject
                  </Button>
                  <Button onClick={handleDownloadNotes} size="sm" variant="outline" className="gap-2 border-primary/30 text-primary hover:bg-primary/10">
                    <Download className="w-4 h-4" /> Download
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={handleSaveEdit} size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-4">
                    <Check className="w-3.5 h-3.5" /> Save Edits
                  </Button>
                  <Button onClick={handleCancelEdit} size="sm" variant="ghost" className="gap-2 text-muted-foreground">
                    <X className="w-3.5 h-3.5" /> Cancel
                  </Button>
                </>
              )}
            </div>
          </div>

          {isEditing ? (
            <textarea
              value={editedNotes}
              onChange={e => setEditedNotes(e.target.value)}
              rows={20}
              className="w-full bg-white/5 border border-primary/30 rounded-xl px-4 py-3 text-sm text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary resize-none"
            />
          ) : (
            <pre className="whitespace-pre-wrap text-sm text-foreground/90 leading-relaxed font-sans bg-white/3 rounded-xl p-5 border border-white/5 max-h-[500px] overflow-y-auto">
              {notes}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
