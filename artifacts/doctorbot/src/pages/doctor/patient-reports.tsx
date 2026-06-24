import { useState } from "react";
import { useGetDoctorPatients } from "@workspace/api-client-react";
import { FileText, Download, Activity, Heart, Droplets, Moon, Search, Eye, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface ReportData {
  patient: {
    id: number;
    name: string;
    email: string;
    dateOfBirth?: string | null;
    bloodGroup?: string | null;
    phone?: string | null;
    allergies?: string | null;
    medicalHistory?: string | null;
    createdAt: string;
  };
  healthLogs: Array<Record<string, unknown>>;
  appointments: Array<Record<string, unknown>>;
  chatHistory: Array<Record<string, unknown>>;
  generatedAt: string;
}

function formatReportAsTxt(data: ReportData): string {
  const lines: string[] = [];
  lines.push("=".repeat(60));
  lines.push("PATIENT HEALTH REPORT");
  lines.push(`Generated: ${new Date(data.generatedAt).toLocaleString()}`);
  lines.push("=".repeat(60));
  lines.push("");

  lines.push("PATIENT INFORMATION");
  lines.push("-".repeat(40));
  lines.push(`Name         : ${data.patient.name}`);
  lines.push(`Email        : ${data.patient.email}`);
  if (data.patient.dateOfBirth) lines.push(`Date of Birth: ${data.patient.dateOfBirth}`);
  if (data.patient.bloodGroup) lines.push(`Blood Group  : ${data.patient.bloodGroup}`);
  if (data.patient.phone) lines.push(`Phone        : ${data.patient.phone}`);
  if (data.patient.allergies) lines.push(`Allergies    : ${data.patient.allergies}`);
  if (data.patient.medicalHistory) lines.push(`Medical Hx   : ${data.patient.medicalHistory}`);
  lines.push("");

  lines.push(`HEALTH LOGS (${data.healthLogs.length} entries)`);
  lines.push("-".repeat(40));
  if (data.healthLogs.length === 0) {
    lines.push("No health logs recorded.");
  } else {
    data.healthLogs.slice(0, 20).forEach((log, i) => {
      const l = log as Record<string, unknown>;
      lines.push(`${i + 1}. Logged: ${l.loggedAt}`);
      if (l.heartRate != null) lines.push(`   Heart Rate  : ${l.heartRate} bpm`);
      if (l.bloodPressureSystolic != null) lines.push(`   Blood Press : ${l.bloodPressureSystolic}/${l.bloodPressureDiastolic} mmHg`);
      if (l.sugarLevel != null) lines.push(`   Sugar Level : ${l.sugarLevel} mg/dL`);
      if (l.sleepHours != null) lines.push(`   Sleep       : ${l.sleepHours} hrs`);
      if (l.waterIntake != null) lines.push(`   Water       : ${l.waterIntake} glasses`);
    });
    if (data.healthLogs.length > 20) lines.push(`   ... and ${data.healthLogs.length - 20} more entries`);
  }
  lines.push("");

  lines.push(`APPOINTMENTS (${data.appointments.length} total)`);
  lines.push("-".repeat(40));
  if (data.appointments.length === 0) {
    lines.push("No appointments found.");
  } else {
    data.appointments.slice(0, 10).forEach((appt, i) => {
      const a = appt as Record<string, unknown>;
      lines.push(`${i + 1}. ${a.scheduledAt} — Dr. ${a.doctorName ?? "N/A"} [${a.status}]`);
      if (a.notes) lines.push(`   Notes: ${a.notes}`);
    });
  }
  lines.push("");

  lines.push("=".repeat(60));
  lines.push("END OF REPORT");
  lines.push("=".repeat(60));

  return lines.join("\n");
}

export default function DoctorPatientReports() {
  const { data: patients, isLoading } = useGetDoctorPatients();
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [viewingReport, setViewingReport] = useState<{ patientName: string; content: string } | null>(null);
  const { toast } = useToast();

  const filtered = patients?.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const fetchReportData = async (patientId: number): Promise<ReportData | null> => {
    const token = localStorage.getItem("doctorbot_token");
    const res = await fetch(`/api/doctor/reports/${patientId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return null;
    return res.json();
  };

  const viewReport = async (patientId: number, patientName: string) => {
    setLoadingId(patientId);
    try {
      const data = await fetchReportData(patientId);
      if (!data) throw new Error("Failed");
      const txt = formatReportAsTxt(data);
      setViewingReport({ patientName, content: txt });
    } catch {
      toast({ title: "Failed to load report", variant: "destructive" });
    } finally {
      setLoadingId(null);
    }
  };

  const downloadReport = async (patientId: number, patientName: string) => {
    setLoadingId(patientId);
    try {
      const data = await fetchReportData(patientId);
      if (!data) throw new Error("Failed");
      const txt = formatReportAsTxt(data);
      const blob = new Blob([txt], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report-${patientName.replace(/\s+/g, "-").toLowerCase()}-${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Report downloaded for ${patientName}` });
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    } finally {
      setLoadingId(null);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-secondary border-t-transparent animate-spin" /></div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-foreground flex items-center gap-3">
            <FileText className="w-8 h-8 text-primary" /> Patient Reports
          </h1>
          <p className="text-muted-foreground mt-1">View and download patient health reports</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search patients..." className="pl-9 bg-white/5 border-white/10" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center p-12 glass-panel rounded-2xl text-muted-foreground border-secondary/20">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No patients found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map(patient => (
            <div key={patient.id} className="glass-panel p-6 rounded-2xl border-secondary/20 space-y-4 hover:bg-white/5 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-secondary/10 border border-secondary/20 flex items-center justify-center shrink-0">
                    <span className="font-bold text-secondary-foreground">{patient.name.charAt(0)}</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-foreground">{patient.name}</h3>
                    <p className="text-sm text-muted-foreground">{patient.email}</p>
                  </div>
                </div>
                {patient.healthStatus && (
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    patient.healthStatus === "good" || patient.healthStatus === "excellent"
                      ? "bg-green-500/20 text-green-400"
                      : patient.healthStatus === "fair"
                      ? "bg-yellow-500/20 text-yellow-400"
                      : "bg-destructive/20 text-destructive"
                  }`}>{patient.healthStatus}</span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-3 pt-2 border-t border-white/5">
                {[
                  { icon: Heart, label: "Heart Rate", color: "text-rose-400" },
                  { icon: Activity, label: "BP", color: "text-blue-400" },
                  { icon: Droplets, label: "Sugar", color: "text-amber-400" },
                  { icon: Moon, label: "Sleep", color: "text-purple-400" },
                ].map(({ icon: Icon, label, color }) => (
                  <div key={label} className="text-center">
                    <Icon className={`w-4 h-4 mx-auto mb-1 ${color} opacity-70`} />
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => viewReport(patient.id, patient.name)}
                  disabled={loadingId === patient.id}
                  variant="outline"
                  className="flex-1 gap-2 border-primary/20 text-primary hover:bg-primary/10 rounded-full"
                >
                  <Eye className="w-4 h-4" />
                  View Report
                </Button>
                <Button
                  onClick={() => downloadReport(patient.id, patient.name)}
                  disabled={loadingId === patient.id}
                  variant="outline"
                  className="flex-1 gap-2 border-secondary/20 text-secondary-foreground hover:bg-secondary/10 rounded-full"
                >
                  <Download className="w-4 h-4" />
                  {loadingId === patient.id ? "Loading..." : "Download .txt"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Report Modal */}
      {viewingReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-2xl glass-panel rounded-3xl border border-primary/20 flex flex-col max-h-[85vh] shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-primary" />
                <h2 className="font-semibold text-foreground">{viewingReport.patientName} — Health Report</h2>
              </div>
              <button
                onClick={() => setViewingReport(null)}
                className="p-2 rounded-xl hover:bg-white/10 text-muted-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <pre className="whitespace-pre-wrap text-sm text-foreground/90 font-mono leading-relaxed">
                {viewingReport.content}
              </pre>
            </div>
            <div className="px-6 py-4 border-t border-white/10 shrink-0 flex justify-end">
              <Button
                onClick={() => setViewingReport(null)}
                variant="ghost"
                className="rounded-full text-muted-foreground hover:text-foreground"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
