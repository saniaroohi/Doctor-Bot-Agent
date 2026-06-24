import { useGetEmergencyAlerts } from "@workspace/api-client-react";
import { AlertTriangle, Heart, Activity, Droplets, Moon, CheckCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";

const ALERT_ICONS: Record<string, typeof Heart> = {
  "High Heart Rate": Heart,
  "Low Heart Rate": Heart,
  "High Blood Pressure": Activity,
  "High Blood Sugar": Droplets,
  "Low Blood Sugar": Droplets,
  "Low Sleep": Moon,
};

export default function EmergencyAlerts() {
  const { data: alerts, isLoading, refetch, isFetching } = useGetEmergencyAlerts();

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-destructive border-t-transparent animate-spin" /></div>;
  }

  const criticalAlerts = alerts?.filter(a => a.severity === "critical") ?? [];
  const warningAlerts = alerts?.filter(a => a.severity === "warning") ?? [];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-secondary-foreground flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-destructive" /> Emergency Alerts
          </h1>
          <p className="text-muted-foreground mt-1">Real-time monitoring of critical patient health metrics</p>
        </div>
        <Button onClick={() => refetch()} variant="outline" size="sm" className="gap-2 border-white/10 rounded-full" disabled={isFetching}>
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="glass-panel p-5 rounded-2xl border-destructive/20 text-center">
          <div className="text-3xl font-bold text-destructive">{criticalAlerts.length}</div>
          <div className="text-sm text-muted-foreground mt-1">Critical Alerts</div>
        </div>
        <div className="glass-panel p-5 rounded-2xl border-yellow-500/20 text-center">
          <div className="text-3xl font-bold text-yellow-400">{warningAlerts.length}</div>
          <div className="text-sm text-muted-foreground mt-1">Warnings</div>
        </div>
        <div className="glass-panel p-5 rounded-2xl border-green-500/20 text-center col-span-2 md:col-span-1">
          <div className="text-3xl font-bold text-green-400">{(alerts?.length ?? 0) === 0 ? "All Clear" : `${alerts?.length ?? 0} Total`}</div>
          <div className="text-sm text-muted-foreground mt-1">Monitoring Status</div>
        </div>
      </div>

      {/* All clear state */}
      {alerts?.length === 0 && (
        <div className="text-center p-16 glass-panel rounded-3xl text-muted-foreground border-green-500/20">
          <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-400 opacity-70" />
          <p className="text-lg font-medium text-green-400">All patients are within safe ranges</p>
          <p className="text-sm mt-2">No critical or warning-level health metrics detected.</p>
        </div>
      )}

      {/* Critical Alerts */}
      {criticalAlerts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-destructive flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Critical
          </h2>
          {criticalAlerts.map((alert, i) => {
            const Icon = ALERT_ICONS[alert.alertType] ?? Activity;
            return (
              <div key={i} className="glass-panel p-5 rounded-2xl border border-destructive/30 bg-destructive/5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center shrink-0 border border-destructive/30">
                  <Icon className="w-5 h-5 text-destructive" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <span className="font-semibold text-foreground">{alert.patientName}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-destructive/20 text-destructive border border-destructive/30">CRITICAL</span>
                  </div>
                  <p className="text-sm text-foreground/80">{alert.alertType}: <span className="font-semibold text-destructive">{alert.value}</span></p>
                  <p className="text-xs text-muted-foreground mt-0.5">Threshold: {alert.threshold} · {formatDistanceToNow(new Date(alert.loggedAt), { addSuffix: true })}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Warning Alerts */}
      {warningAlerts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-yellow-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Warnings
          </h2>
          {warningAlerts.map((alert, i) => {
            const Icon = ALERT_ICONS[alert.alertType] ?? Activity;
            return (
              <div key={i} className="glass-panel p-5 rounded-2xl border border-yellow-500/20 bg-yellow-500/5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center shrink-0 border border-yellow-500/20">
                  <Icon className="w-5 h-5 text-yellow-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <span className="font-semibold text-foreground">{alert.patientName}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">WARNING</span>
                  </div>
                  <p className="text-sm text-foreground/80">{alert.alertType}: <span className="font-semibold text-yellow-400">{alert.value}</span></p>
                  <p className="text-xs text-muted-foreground mt-0.5">Threshold: {alert.threshold} · {formatDistanceToNow(new Date(alert.loggedAt), { addSuffix: true })}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
