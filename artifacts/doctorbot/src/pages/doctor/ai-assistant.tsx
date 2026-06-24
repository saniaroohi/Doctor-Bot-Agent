import { useState } from "react";
import { useGeneratePrescription } from "@workspace/api-client-react";
import { Brain, CheckCircle, XCircle, Pencil, Download, Loader2, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

type PrescriptionState = "idle" | "generated" | "editing" | "approved" | "rejected";

export default function DoctorAIAssistant() {
  const [symptoms, setSymptoms] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [prescription, setPrescription] = useState("");
  const [editedPrescription, setEditedPrescription] = useState("");
  const [state, setState] = useState<PrescriptionState>("idle");
  const generatePrescription = useGeneratePrescription();
  const { toast } = useToast();

  const handleGenerate = () => {
    if (!symptoms.trim() || !diagnosis.trim()) return;
    generatePrescription.mutate({
      data: {
        symptoms,
        diagnosis,
        patientName: patientName || null,
        patientAge: patientAge ? parseInt(patientAge) : null,
      }
    }, {
      onSuccess: (res) => {
        setPrescription(res.prescription);
        setEditedPrescription(res.prescription);
        setState("generated");
      },
      onError: () => toast({ title: "Generation failed", description: "Please try again.", variant: "destructive" })
    });
  };

  const handleApprove = () => {
    setState("approved");
    toast({ title: "Prescription Approved", description: "The prescription has been approved and is ready." });
  };

  const handleReject = () => {
    setState("rejected");
    toast({ title: "Prescription Rejected", variant: "destructive" });
  };

  const handleEdit = () => setState("editing");
  const handleSaveEdit = () => {
    setPrescription(editedPrescription);
    setState("generated");
  };

  const handleDownload = () => {
    const blob = new Blob([prescription], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prescription-${patientName || "patient"}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setState("idle");
    setPrescription("");
    setEditedPrescription("");
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-secondary-foreground flex items-center gap-3">
          <Brain className="w-8 h-8 text-primary" /> AI Medical Assistant
        </h1>
        <p className="text-muted-foreground mt-1">Enter symptoms and diagnosis — AI generates a complete prescription draft</p>
      </div>

      {/* Input Form */}
      <div className="glass-panel rounded-3xl p-6 border-secondary/20 space-y-5">
        <h2 className="font-semibold text-lg text-secondary-foreground flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-primary" /> Patient Information
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Patient Name (optional)</label>
            <Input value={patientName} onChange={e => setPatientName(e.target.value)} className="bg-white/5 border-white/10" placeholder="e.g. Rahul Sharma" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Patient Age (optional)</label>
            <Input type="number" value={patientAge} onChange={e => setPatientAge(e.target.value)} className="bg-white/5 border-white/10" placeholder="e.g. 45" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-muted-foreground">Reported Symptoms <span className="text-destructive">*</span></label>
            <textarea
              value={symptoms}
              onChange={e => setSymptoms(e.target.value)}
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              placeholder="e.g. Persistent headache, fever 101°F, nausea for 3 days"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-muted-foreground">Diagnosis <span className="text-destructive">*</span></label>
            <textarea
              value={diagnosis}
              onChange={e => setDiagnosis(e.target.value)}
              rows={2}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              placeholder="e.g. Viral fever with secondary dehydration"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button
            onClick={handleGenerate}
            disabled={!symptoms.trim() || !diagnosis.trim() || generatePrescription.isPending}
            className="bg-primary hover:bg-primary/90 rounded-full px-8 neon-glow"
          >
            {generatePrescription.isPending ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
            ) : (
              <><Brain className="w-4 h-4 mr-2" /> Generate Prescription</>
            )}
          </Button>
        </div>
      </div>

      {/* Prescription Output */}
      {state !== "idle" && (
        <div className="glass-panel rounded-3xl p-6 border border-primary/20 animate-in slide-in-from-bottom-4 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-lg text-foreground">
              {state === "approved" && <span className="flex items-center gap-2 text-green-400"><CheckCircle className="w-5 h-5" /> Prescription Approved</span>}
              {state === "rejected" && <span className="flex items-center gap-2 text-destructive"><XCircle className="w-5 h-5" /> Prescription Rejected</span>}
              {(state === "generated" || state === "editing") && <span className="flex items-center gap-2">AI Prescription Draft</span>}
            </h2>
            {state === "approved" && (
              <Button onClick={handleDownload} size="sm" variant="outline" className="gap-2 border-green-400/30 text-green-400 hover:bg-green-400/10">
                <Download className="w-4 h-4" /> Download
              </Button>
            )}
          </div>

          {state === "editing" ? (
            <textarea
              value={editedPrescription}
              onChange={e => setEditedPrescription(e.target.value)}
              rows={20}
              className="w-full bg-white/5 border border-primary/30 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none font-mono"
            />
          ) : (
            <pre className="whitespace-pre-wrap text-sm text-foreground/90 leading-relaxed font-sans bg-white/3 rounded-xl p-5 border border-white/5 max-h-[480px] overflow-y-auto">
              {prescription}
            </pre>
          )}

          {/* Action buttons */}
          {state === "generated" && (
            <div className="flex flex-wrap gap-3 pt-2">
              <Button onClick={handleApprove} className="gap-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-500/30 rounded-full">
                <CheckCircle className="w-4 h-4" /> Approve
              </Button>
              <Button onClick={handleReject} className="gap-2 bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/30 rounded-full">
                <XCircle className="w-4 h-4" /> Reject
              </Button>
              <Button onClick={handleEdit} variant="outline" className="gap-2 border-white/20 rounded-full">
                <Pencil className="w-4 h-4" /> Edit
              </Button>
            </div>
          )}
          {state === "editing" && (
            <div className="flex gap-3 pt-2">
              <Button onClick={handleSaveEdit} className="gap-2 bg-primary rounded-full">
                <CheckCircle className="w-4 h-4" /> Save Changes
              </Button>
              <Button onClick={() => setState("generated")} variant="ghost" className="rounded-full">Cancel</Button>
            </div>
          )}
          {(state === "approved" || state === "rejected") && (
            <Button onClick={handleReset} variant="outline" className="rounded-full border-white/20">
              Generate New Prescription
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
