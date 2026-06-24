import { useState, useEffect, useRef } from "react";
import { useGetDoctorPatients, useGetDoctorMessages, useSendDoctorMessage } from "@workspace/api-client-react";
import { MessageCircle, Send, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DoctorChat() {
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const { data: patients, isLoading: patientsLoading } = useGetDoctorPatients();
  const { data: messages, refetch: refetchMessages } = useGetDoctorMessages(
    selectedPatientId ?? 0,
    { query: { enabled: !!selectedPatientId, refetchInterval: 4000, queryKey: ["doctor-messages", selectedPatientId] } }
  );
  const sendMessage = useSendDoctorMessage();
  const { toast } = useToast();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || !selectedPatientId) return;
    const content = input;
    setInput("");
    sendMessage.mutate({ data: { patientId: selectedPatientId, content } }, {
      onSuccess: () => refetchMessages(),
      onError: () => toast({ title: "Failed to send message", variant: "destructive" })
    });
  };

  const selectedPatient = patients?.find(p => p.id === selectedPatientId);

  return (
    <div className="h-full flex gap-4 animate-in fade-in duration-500" style={{ minHeight: "calc(100vh - 4rem)" }}>
      {/* Patient list sidebar */}
      <div className="w-64 shrink-0 flex flex-col glass-panel rounded-2xl border-secondary/20 overflow-hidden">
        <div className="p-4 border-b border-white/5">
          <h2 className="font-semibold text-secondary-foreground flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" /> Live Chat
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Select a patient to chat</p>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {patientsLoading ? (
            <div className="flex items-center justify-center py-8"><div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" /></div>
          ) : patients?.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">No patients registered</p>
          ) : (
            patients?.map(p => (
              <button
                key={p.id}
                onClick={() => setSelectedPatientId(p.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-center gap-3 ${selectedPatientId === p.id ? "bg-primary/20 text-primary border border-primary/20" : "hover:bg-white/5 text-foreground"}`}
              >
                <div className="w-8 h-8 rounded-full bg-secondary/10 border border-secondary/20 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-secondary-foreground">{p.name.charAt(0)}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{p.email}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col glass-panel rounded-2xl border-secondary/20 overflow-hidden">
        {!selectedPatientId ? (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground space-y-3 opacity-50">
            <MessageCircle className="w-12 h-12" />
            <p className="text-sm">Select a patient to start chatting</p>
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div className="px-5 py-4 border-b border-white/5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-secondary/10 border border-secondary/20 flex items-center justify-center">
                <span className="text-sm font-bold text-secondary-foreground">{selectedPatient?.name.charAt(0)}</span>
              </div>
              <div>
                <p className="font-medium text-foreground">{selectedPatient?.name}</p>
                <p className="text-xs text-muted-foreground">{selectedPatient?.email}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {!messages || messages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm opacity-60 py-12 text-center">
                  <div>
                    <User className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p>No messages yet. Start the conversation.</p>
                  </div>
                </div>
              ) : (
                messages.map(msg => (
                  
                  <div key={msg.id} className={`flex ${msg.senderRole === "doctor" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                      msg.senderRole === "doctor"
                        ? "bg-primary/20 text-primary-foreground border border-primary/30 rounded-br-sm"
                        : "bg-white/5 border border-white/10 rounded-bl-sm text-foreground"
                    }`}>
                      <p>{msg.content}</p>
                    </div>
                  </div>
                ))
              )}
              <div ref={bottomRef} />
            </div>
 

            {/* Input */}
            <div className="p-4 border-t border-white/5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleSend()}
                  placeholder="Type a message..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || sendMessage.isPending}
                  className="p-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full disabled:opacity-50 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
