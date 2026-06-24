import React, { useEffect, useRef, useState } from "react";
import { Mic, PhoneOff, X, Phone, Loader2 } from "lucide-react";

export type CallStatus = "idle" | "calling" | "active" | "ended" | "error";

interface TranscriptEntry {
  id: number;
  speaker: "patient" | "assistant";
  message: string;
  createdAt: string;
}

interface VoiceCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEndCall: () => void;
  callStatus: CallStatus;
  conversationId: string;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

const STATUS_LABELS: Record<CallStatus, string> = {
  idle: "Ready",
  calling: "Calling Patient...",
  active: "Connected",
  ended: "Call Ended",
  error: "Call Failed",
};

export default function VoiceCallModal({ isOpen, onClose, onEndCall, callStatus, conversationId }: VoiceCallModalProps) {
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [lastCount, setLastCount] = useState(0);
  const [micPulse, setMicPulse] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const token = localStorage.getItem("doctorbot_token");

  // Timer
  useEffect(() => {
    if (callStatus === "active") {
      setSeconds(0);
      const t = setInterval(() => setSeconds(s => s + 1), 1000);
      return () => clearInterval(t);
    }
    if (callStatus === "ended" || callStatus === "idle") {
      setSeconds(0);
    }
  }, [callStatus]);

  // Poll transcript
  useEffect(() => {
    if (!isOpen || callStatus === "idle" || callStatus === "error") return;

    const fetchTranscript = async () => {
      try {
        const res = await fetch(`/api/voice/transcript/${encodeURIComponent(conversationId)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data: TranscriptEntry[] = await res.json();
          setTranscript(data);
          if (data.length > lastCount) {
            setLastCount(data.length);
            setMicPulse(true);
            setTimeout(() => setMicPulse(false), 1200);
          }
        }
      } catch (_) {}
    };

    fetchTranscript();
    const interval = setInterval(fetchTranscript, 2000);
    return () => clearInterval(interval);
  }, [isOpen, callStatus, conversationId]);

  // Clear transcript when new call starts
  useEffect(() => {
    if (callStatus === "calling") {
      setTranscript([]);
      setLastCount(0);
    }
  }, [callStatus]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  if (!isOpen) return null;

  const isActive = callStatus === "active";
  const isCalling = callStatus === "calling";
  const isEnded = callStatus === "ended";
  const isError = callStatus === "error";

  const statusColor = isActive
    ? "text-green-400"
    : isCalling
    ? "text-yellow-400"
    : isError
    ? "text-red-400"
    : isEnded
    ? "text-muted-foreground"
    : "text-muted-foreground";

  const statusDot = isActive
    ? "bg-green-400"
    : isCalling
    ? "bg-yellow-400 animate-pulse"
    : isError
    ? "bg-red-400"
    : "bg-muted-foreground";

    console.log("VOICE MODAL conversationId =", conversationId);
console.log("VOICE MODAL transcript =", transcript);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={isEnded || isError ? onClose : undefined}
      />

      {/* Modal */}
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#0f1117] shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${isActive ? "bg-green-500/15" : "bg-primary/10"}`}>
              {isCalling ? (
                <Loader2 className="w-5 h-5 text-yellow-400 animate-spin" />
              ) : (
                <Mic className={`w-5 h-5 ${isActive ? "text-green-400" : "text-primary"}`} />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">DoctorBot Voice Call</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                <span className={`text-xs ${statusColor}`}>{STATUS_LABELS[callStatus]}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Timer + mic animation */}
        <div className="flex flex-col items-center justify-center py-6 gap-4">
          {/* Mic pulse ring animation */}
          <div className="relative flex items-center justify-center">
            {isActive && (
              <>
                <span className="absolute w-20 h-20 rounded-full bg-green-400/10 animate-ping" style={{ animationDuration: "1.5s" }} />
                <span className="absolute w-14 h-14 rounded-full bg-green-400/15 animate-ping" style={{ animationDuration: "1.2s", animationDelay: "0.2s" }} />
              </>
            )}
            {isCalling && (
              <span className="absolute w-20 h-20 rounded-full bg-yellow-400/10 animate-ping" style={{ animationDuration: "1s" }} />
            )}
            <div className={`relative w-16 h-16 rounded-full flex items-center justify-center border-2 ${
              isActive
                ? "border-green-400/40 bg-green-400/10"
                : isCalling
                ? "border-yellow-400/40 bg-yellow-400/10"
                : isEnded
                ? "border-white/10 bg-white/5"
                : isError
                ? "border-red-400/40 bg-red-400/10"
                : "border-primary/30 bg-primary/10"
            }`}>
              <Mic className={`w-7 h-7 ${
                isActive ? "text-green-400" : isCalling ? "text-yellow-400" : isEnded ? "text-muted-foreground" : isError ? "text-red-400" : "text-primary"
              } ${micPulse ? "scale-110" : ""} transition-transform`} />
            </div>
          </div>

          {/* Timer */}
          {(isActive || isEnded) && (
            <div className="font-mono text-2xl font-semibold text-foreground tabular-nums">
              {formatTime(seconds)}
            </div>
          )}
          {isCalling && (
            <p className="text-xs text-yellow-400/80 animate-pulse">Connecting to your phone…</p>
          )}
          {isError && (
            <p className="text-xs text-red-400">Could not connect. Check Twilio configuration.</p>
          )}
        </div>

        {/* Transcript area */}
        <div className="mx-4 mb-4 rounded-xl border border-white/8 bg-white/3 overflow-hidden">
          <div className="px-3 py-2 border-b border-white/8 flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Call Transcript</span>
            {isActive && (
              <span className="flex items-center gap-1 text-xs text-green-400/80">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                Live
              </span>
            )}
          </div>

          <div className="h-52 overflow-y-auto p-3 space-y-2.5">
            {transcript.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground/40 gap-2">
                <Phone className="w-6 h-6" />
                <p className="text-xs text-center">
                  {isCalling
                    ? "Waiting for call to connect…"
                    : isActive
                    ? "Speak into your phone — transcript will appear here"
                    : isEnded
                    ? "No transcript recorded"
                    : "Start a call to see the transcript"}
                </p>
              </div>
            ) : (
              transcript.map(entry => (
                <div
                  key={entry.id}
                  className={`flex flex-col gap-0.5 ${entry.speaker === "patient" ? "items-end" : "items-start"}`}
                >
                  <span className="text-[10px] text-muted-foreground/60 px-1">
                    {entry.speaker === "patient" ? "You" : "DoctorBot"}
                  </span>
                  <div className={`max-w-[88%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                    entry.speaker === "patient"
                      ? "bg-primary/20 text-primary-foreground border border-primary/25 rounded-br-sm"
                      : "bg-white/8 text-foreground border border-white/10 rounded-bl-sm"
                  }`}>
                    {entry.message}
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-4 pb-4 flex gap-2">
          {(isActive || isCalling) ? (
            <button
              onClick={onEndCall}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-sm font-medium transition-colors"
            >
              <PhoneOff className="w-4 h-4" />
              End Call
            </button>
          ) : (
            <button
              onClick={onClose}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-muted-foreground text-sm font-medium transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
