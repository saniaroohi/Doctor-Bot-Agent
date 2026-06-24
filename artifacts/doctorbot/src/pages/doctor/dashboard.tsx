import { useGetDoctorDashboardSummary, useGetEmergencyAlerts } from "@workspace/api-client-react";
import { Users, Calendar, Activity, CheckCircle, AlertTriangle, Zap } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

function getDoctorName(): string {
  try {
    const raw = localStorage.getItem("doctorbot_user");
    if (!raw) return "";
    const user = JSON.parse(raw) as { name?: string };
    return user.name ?? "";
  } catch {
    return "";
  }
}

export default function DoctorDashboard() {
  const { data, isLoading } = useGetDoctorDashboardSummary();
  const { data: alerts, isLoading: alertsLoading } = useGetEmergencyAlerts();
  const doctorName = getDoctorName();

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-secondary border-t-transparent animate-spin"></div></div>;
  }

  const summary = data;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div>
        <h1 className="text-4xl font-bold tracking-tight text-secondary-foreground mb-2">
          {doctorName ? `Welcome, Dr. ${doctorName.replace(/^Dr\.?\s*/i, "")}` : "Command Center"}
        </h1>
        <p className="text-muted-foreground">Overview of your practice and patient health statuses.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-6 rounded-2xl border-secondary/20 space-y-4">
          <div className="flex items-center gap-3 text-secondary">
            <Users className="w-5 h-5" />
            <span className="font-medium">Total Patients</span>
          </div>
          <div className="text-4xl font-bold">{summary?.totalPatients || 0}</div>
        </div>
        
        <div className="glass-panel p-6 rounded-2xl border-secondary/20 space-y-4">
          <div className="flex items-center gap-3 text-primary">
            <Calendar className="w-5 h-5" />
            <span className="font-medium">Appointments Today</span>
          </div>
          <div className="text-4xl font-bold">{summary?.todayAppointments || 0}</div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border-secondary/20 space-y-4">
          <div className="flex items-center gap-3 text-accent">
            <Activity className="w-5 h-5" />
            <span className="font-medium">Pending Review</span>
          </div>
          <div className="text-4xl font-bold">{summary?.pendingAppointments || 0}</div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border-secondary/20 space-y-4">
          <div className="flex items-center gap-3 text-green-400">
            <CheckCircle className="w-5 h-5" />
            <span className="font-medium">Completed</span>
          </div>
          <div className="text-4xl font-bold text-green-400">{summary?.completedAppointments || 0}</div>
        </div>
      </div>

      {/* Emergency Patients Section (replaces Recent Activity + Schedule Overview) */}
      <div className="glass-panel rounded-3xl border-secondary/20 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-destructive/20 flex items-center justify-center border border-destructive/20">
            <AlertTriangle className="w-5 h-5 text-destructive" />
          </div>
          <div>
            <h3 className="font-semibold text-lg text-foreground">Emergency Patients</h3>
            <p className="text-xs text-muted-foreground">Patients with critical or warning health readings</p>
          </div>
          {alerts && alerts.length > 0 && (
            <span className="ml-auto px-2.5 py-1 rounded-full bg-destructive/20 text-destructive text-xs font-bold border border-destructive/20">
              {alerts.length} alert{alerts.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {alertsLoading ? (
          <div className="flex items-center justify-center py-10">
            <div className="w-6 h-6 rounded-full border-2 border-destructive border-t-transparent animate-spin" />
          </div>
        ) : !alerts || alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-muted-foreground space-y-2">
            <CheckCircle className="w-10 h-10 text-green-400 opacity-70" />
            <p className="text-sm font-medium">No emergency alerts right now</p>
            <p className="text-xs opacity-60">All patient readings are within normal ranges</p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert, i) => (
              <div
                key={i}
                className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                  alert.severity === "critical"
                    ? "bg-destructive/10 border-destructive/20"
                    : "bg-yellow-500/10 border-yellow-500/20"
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  alert.severity === "critical" ? "bg-destructive/20" : "bg-yellow-500/20"
                }`}>
                  <Zap className={`w-5 h-5 ${alert.severity === "critical" ? "text-destructive" : "text-yellow-400"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-foreground text-sm">{alert.patientName}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      alert.severity === "critical"
                        ? "bg-destructive/20 text-destructive"
                        : "bg-yellow-500/20 text-yellow-400"
                    }`}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {alert.alertType}: <span className="text-foreground font-medium">{alert.value}</span>
                    <span className="opacity-60"> (threshold: {alert.threshold})</span>
                  </p>
                </div>
                <p className="text-xs text-muted-foreground shrink-0">
                  {formatDistanceToNow(new Date(alert.loggedAt), { addSuffix: true })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
