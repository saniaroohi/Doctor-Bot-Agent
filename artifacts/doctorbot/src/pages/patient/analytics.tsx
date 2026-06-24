import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { Phone, Clock, X, AlertCircle, CheckCircle, Activity, ChevronRight, FileText } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAuthToken } from "@/lib/auth";

const API_BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

const COLORS = [
  "hsl(var(--primary))",
  "#06b6d4",
  "#8b5cf6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#14b8a6",
];

async function apiFetch(path: string, opts?: RequestInit) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}/api${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts?.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

interface TranscriptRow {
  id: number;
  conversationId: string;
  speaker: "patient" | "assistant";
  message: string;
  createdAt: string;
}

interface CallRecord {
  id: number;
  conversationId: string;
  symptoms: string;
  condition: string;
  severity: "mild" | "moderate" | "severe";
  recommendations: string;
  doctorVisitRecommendation: string;
  durationSeconds: number | null;
  createdAt: string;
}

function formatDuration(seconds: number | null): string {
  if (!seconds) return "< 1 min";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

function severityColor(severity: string) {
  if (severity === "severe") return "destructive";
  if (severity === "moderate") return "secondary";
  return "outline";
}

export default function AnalyticsPage() {
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  const { data: symptoms = [], isLoading: symptomsLoading } = useQuery({
    queryKey: ["analytics", "symptoms"],
    queryFn: () => apiFetch("/analytics/symptoms"),
  });

  const { data: consultations = [], isLoading: consultationsLoading } = useQuery({
    queryKey: ["analytics", "consultations"],
    queryFn: () => apiFetch("/analytics/consultations"),
  });

  const { data: callHistory = [], isLoading: callHistoryLoading } = useQuery({
    queryKey: ["analytics", "call-history"],
    queryFn: () => apiFetch("/analytics/call-history"),
  });

  const queryClient = useQueryClient();

  const { data: transcript = [], isLoading: transcriptLoading } = useQuery<TranscriptRow[]>({
    queryKey: ["analytics", "transcript", selectedCall?.conversationId],
    queryFn: () => apiFetch(`/analytics/call-transcript/${selectedCall!.conversationId}`),
    enabled: transcriptOpen && !!selectedCall,
  });

  // const analyseMutation = useMutation({
  //   mutationFn: (conversationId: string) =>
  //     apiFetch("/analytics/generate-call-analysis", {
  //       method: "POST",
  //       body: JSON.stringify({ conversationId }),
  //     }),
  // });

  const analyseMutation = useMutation({
  mutationFn: (conversationId: string) =>
    apiFetch("/analytics/generate-call-analysis", {
      method: "POST",
      body: JSON.stringify({ conversationId }),
    }),

  onSuccess: () => {
    queryClient.invalidateQueries({
      queryKey: ["analytics", "call-history"],
    });
  },
});

  const openTranscript = (call: CallRecord) => {
    setSelectedCall(call);
    setTranscriptOpen(true);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div>
        <h1 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent mb-2">
          Analytics
        </h1>
        <p className="text-muted-foreground">Insights from your health consultations and symptoms.</p>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" />
            Most Reported Symptoms
          </h2>
          {symptomsLoading ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
          ) : symptoms.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground gap-2">
              <AlertCircle className="w-8 h-8" />
              <p>No symptom data yet. Start a consultation!</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={symptoms}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {symptoms.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Line Chart */}
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-accent" />
            Consultations Per Day
          </h2>
          {consultationsLoading ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
          ) : consultations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground gap-2">
              <AlertCircle className="w-8 h-8" />
              <p>No voice calls yet. Start a call to see data here!</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={consultations} margin={{ top: 5, right: 20, left: 0, bottom: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fontSize: 10 }}
                  angle={-35}
                  textAnchor="end"
                  interval={consultations.length > 14 ? Math.ceil(consultations.length / 10) - 1 : 0}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fontSize: 11 }}
                  allowDecimals={false}
                  label={{ value: "Calls", angle: -90, position: "insideLeft", offset: 10, fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    color: "hsl(var(--foreground))",
                  }}
                  formatter={(value: any) => [`${value} call${value === 1 ? "" : "s"}`, "Consultations"]}
                />
                <Line
                  type="monotone"
                  dataKey="consultations"
                  name="Voice Calls"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2.5}
                  dot={{ fill: "hsl(var(--primary))", r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Call History Table */}
      <div className="glass-panel rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Phone className="w-5 h-5 text-primary" />
          Voice Call History
        </h2>
        {callHistoryLoading ? (
          <div className="flex items-center justify-center h-24">
            <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
        ) : callHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-24 text-muted-foreground gap-2">
            <Phone className="w-8 h-8" />
            <p>No voice calls yet. Try the AI Checker!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Date</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Condition</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Symptoms</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Severity</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">
                    <Clock className="w-4 h-4 inline mr-1" />Duration
                  </th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Transcript</th>
                </tr>
              </thead>
              <tbody>
                {callHistory.map((call: CallRecord) => (
                  <tr key={call.conversationId} className="border-b border-border/20 hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4 text-foreground">
                      {new Date(call.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 font-medium">{call.condition}</td>
                    <td className="py-3 px-4 text-muted-foreground max-w-[200px] truncate">{call.symptoms}</td>
                    <td className="py-3 px-4">
                      {call.symptoms === "Analysis pending" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-7"
                          onClick={() => analyseMutation.mutate(call.conversationId)}
                          disabled={analyseMutation.isPending}
                        >
                          {analyseMutation.isPending ? "Analysing..." : "Analyse"}
                        </Button>
                      ) : (
                        <Badge variant={severityColor(call.severity) as any}>
                          {call.severity}
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {formatDuration(call.durationSeconds)}
                    </td>
                    <td className="py-3 px-4">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-primary hover:text-primary/80 h-7 text-xs gap-1"
                        onClick={() => openTranscript(call)}
                      >
                        <FileText className="w-3 h-3" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transcript Modal */}
      <Dialog open={transcriptOpen} onOpenChange={setTranscriptOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col glass-panel border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-primary" />
              Call Transcript
              {selectedCall && (
                <span className="text-sm font-normal text-muted-foreground ml-2">
                  {new Date(selectedCall.createdAt).toLocaleDateString()} · {formatDuration(selectedCall.durationSeconds)}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

          {selectedCall && selectedCall.symptoms !== "Analysis pending" && (
            <div className="flex flex-wrap gap-2 pb-3 border-b border-border/30">
              <Badge variant="outline" className="gap-1">
                <Activity className="w-3 h-3" /> {selectedCall.condition}
              </Badge>
              <Badge variant={severityColor(selectedCall.severity) as any}>
                {selectedCall.severity}
              </Badge>
              {selectedCall.doctorVisitRecommendation && (
                <Badge variant="outline" className="gap-1 text-xs">
                  <CheckCircle className="w-3 h-3 text-green-400" />
                  {selectedCall.doctorVisitRecommendation}
                </Badge>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-3 py-2">
            {transcriptLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
              </div>
            ) : transcript.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-muted-foreground gap-2">
                <AlertCircle className="w-8 h-8" />
                <p>No transcript available for this call.</p>
              </div>
            ) : (
              transcript.map((row) => (
                <div
                  key={row.id}
                  className={`flex gap-3 ${row.speaker === "patient" ? "justify-end" : "justify-start"}`}
                >
                  {row.speaker === "assistant" && (
                    <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-1">
                      <Activity className="w-4 h-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      row.speaker === "patient"
                        ? "bg-primary/20 text-foreground rounded-br-sm"
                        : "bg-secondary/30 text-foreground rounded-bl-sm"
                    }`}
                  >
                    <p className="text-xs text-muted-foreground mb-1 font-medium">
                      {row.speaker === "patient" ? "You" : "DoctorBot AI"}
                    </p>
                    {row.message}
                  </div>
                  {row.speaker === "patient" && (
                    <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center shrink-0 mt-1">
                      <span className="text-xs font-bold text-accent">P</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {selectedCall && selectedCall.recommendations && (
            <div className="pt-3 border-t border-border/30 text-sm text-muted-foreground bg-primary/5 rounded-lg p-3">
              <p className="font-medium text-foreground mb-1">AI Recommendations</p>
              <p>{selectedCall.recommendations}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
