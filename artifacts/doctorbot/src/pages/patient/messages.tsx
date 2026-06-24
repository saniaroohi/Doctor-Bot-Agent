import { useState, useEffect, useRef } from "react";
import { useGetDoctorMessages, useSendDoctorMessage, useListDoctors } from "@workspace/api-client-react";
import { MessageCircle, Send, Stethoscope, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";


interface DoctorContact {
  id: number;
  name: string;
  specialization?: string;
}

export default function PatientMessages() {
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const { data: allDoctors } = useListDoctors();

  // Build list of ALL registered doctors
  const doctorContacts: DoctorContact[] = (allDoctors ?? []).map(d => ({
    id: d.id,
    name: d.name,
    specialization: d.specialization,
  }));

  // When a patient fetches messages, :patientId param = the doctor's userId
  const { data: messages, refetch: refetchMessages } = useGetDoctorMessages(
    selectedDoctorId ?? 0,
    { query: { enabled: !!selectedDoctorId, refetchInterval: 4000, queryKey: ["patient-messages", selectedDoctorId] } }
  );

  const sendMessage = useSendDoctorMessage();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || !selectedDoctorId) return;
    const content = input;
    setInput("");
    // For patients, the "patientId" field in the body is the doctorId they're messaging
    sendMessage.mutate({ data: { patientId: selectedDoctorId, content } }, {
      onSuccess: () => refetchMessages(),
      onError: () => toast({ title: "Failed to send", variant: "destructive" }),
    });
  };

  const selectedDoctor = doctorContacts.find(d => d.id === selectedDoctorId);

  return (
    <div className="h-full flex flex-col gap-4 animate-in fade-in duration-500" style={{ minHeight: "calc(100vh - 4rem)" }}>
      <div>
        <h1 className="text-3xl font-bold text-primary flex items-center gap-3">
          <MessageCircle className="w-8 h-8" /> Messages
        </h1>
        <p className="text-muted-foreground mt-1">Chat directly with your doctors</p>
      </div>

      <div className="flex-1 flex gap-4 min-h-0">
        {/* Doctor list */}
        <div className="w-64 shrink-0 flex flex-col glass-panel rounded-2xl border-primary/10 overflow-hidden">
          <div className="p-4 border-b border-white/5">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Your Doctors</p>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {doctorContacts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 px-3 text-center text-muted-foreground space-y-2">
                <Stethoscope className="w-8 h-8 opacity-40" />
                <p className="text-xs">No doctors registered yet. Doctors will appear here once they register.</p>
              </div>
            ) : (
              doctorContacts.map(doc => (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDoctorId(doc.id)}
                  className={`w-full text-left px-3 py-3 rounded-xl transition-all flex items-center gap-3 ${
                    selectedDoctorId === doc.id
                      ? "bg-primary/20 border border-primary/20 text-primary"
                      : "hover:bg-white/5 text-foreground"
                  }`}
                >
                  <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <span className="text-xs font-bold text-primary">{doc.name.charAt(0)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{doc.name}</p>
                    {doc.specialization && (
                      <p className="text-xs text-muted-foreground truncate">{doc.specialization}</p>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-40 shrink-0" />
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat pane */}
        <div className="flex-1 flex flex-col glass-panel rounded-2xl border-primary/10 overflow-hidden min-h-0">
          {!selectedDoctorId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground space-y-3 opacity-50">
              <MessageCircle className="w-12 h-12" />
              <p className="text-sm">Select a doctor to view your conversation</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="px-5 py-4 border-b border-white/5 flex items-center gap-3 shrink-0">
                <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <span className="text-sm font-bold text-primary">{selectedDoctor?.name.charAt(0)}</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">{selectedDoctor?.name}</p>
                  {selectedDoctor?.specialization && (
                    <p className="text-xs text-muted-foreground">{selectedDoctor.specialization}</p>
                  )}
                </div>
                <div className="ml-auto flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-xs text-muted-foreground">Active</span>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {!messages || messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm opacity-60 text-center py-12">
                    <Stethoscope className="w-10 h-10 mx-auto mb-3 opacity-50" />
                    <p className="font-medium">Start the conversation</p>
                    <p className="text-xs mt-1">Ask your doctor a question or share your concerns</p>
                  </div>
                ) : (
                  messages.map(msg => (
                    <div key={msg.id} className={`flex ${msg.senderRole === "patient" ? "justify-end" : "justify-start"}`}>
                      {msg.senderRole === "doctor" && (
                        <div className="w-7 h-7 rounded-full bg-secondary/10 border border-secondary/20 flex items-center justify-center shrink-0 mr-2 mt-1">
                          <span className="text-[10px] font-bold text-secondary-foreground">{selectedDoctor?.name.charAt(0)}</span>
                        </div>
                      )}
                      <div className={`max-w-[72%] px-4 py-2.5 rounded-2xl text-sm ${
                        msg.senderRole === "patient"
                          ? "bg-primary/20 text-foreground border border-primary/30 rounded-br-sm"
                          : "bg-white/5 border border-white/10 rounded-bl-sm text-foreground"
                      }`}>
                        <p>{msg.content}</p>
                        {/* <p className="text-[10px] opacity-50 mt-1 text-right">
                          {msg.senderRole === "doctor" ? "Dr. " + selectedDoctor?.name?.split(" ")[0] + " · " : ""}
                          {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                        </p> */}

                        
                        {msg.senderRole === "doctor" && (
                          <p className="text-[10px] opacity-50 mt-1">
                            Dr. {selectedDoctor?.name?.split(" ")[0]}
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-white/5 shrink-0">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleSend()}
                    placeholder="Type your message to the doctor..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || sendMessage.isPending}
                    className="p-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full disabled:opacity-50 transition-colors neon-glow"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
