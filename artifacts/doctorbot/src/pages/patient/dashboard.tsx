import { useGetPatientDashboardSummary } from "@workspace/api-client-react";
import { Activity, Heart, Moon, ShieldAlert, ChevronRight } from "lucide-react";
import { Link } from "wouter";

function getPatientName(): string {
  try {
    const raw = localStorage.getItem("doctorbot_user");
    if (!raw) return "";
    const user = JSON.parse(raw) as { name?: string };
    return user.name ?? "";
  } catch {
    return "";
  }
}

export default function PatientDashboard() {
  const { data, isLoading } = useGetPatientDashboardSummary();
  const patientName = getPatientName();

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div></div>;
  }

  const summary = data;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent mb-2">
            {patientName ? `Welcome, ${patientName}` : "Health Overview"}
          </h1>
          <p className="text-muted-foreground">Your vital metrics are looking stable today.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center gap-3 text-primary">
            <Heart className="w-5 h-5" />
            <span className="font-medium">Heart Rate</span>
          </div>
          <div className="text-4xl font-bold">{summary?.latestHeartRate || '--'} <span className="text-sm font-normal text-muted-foreground">bpm</span></div>
        </div>
        
        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center gap-3 text-accent">
            <Activity className="w-5 h-5" />
            <span className="font-medium">Blood Pressure</span>
          </div>
          <div className="text-4xl font-bold">{summary?.latestBloodPressure || '--'} <span className="text-sm font-normal text-muted-foreground">mmHg</span></div>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center gap-3 text-blue-400">
            <Moon className="w-5 h-5" />
            <span className="font-medium">Sleep</span>
          </div>
          <div className="text-4xl font-bold">{summary?.latestSleepHours || '--'} <span className="text-sm font-normal text-muted-foreground">hrs</span></div>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-4 relative overflow-hidden group cursor-pointer" style={{ boxShadow: '0 0 20px 0px hsl(var(--primary)/0.1)' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10 opacity-50 group-hover:opacity-100 transition-opacity" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 text-primary mb-4">
              <ShieldAlert className="w-5 h-5" />
              <span className="font-medium">Wellness Score</span>
            </div>
            <div className="text-4xl font-bold text-primary">{summary?.wellnessScore || '--'}<span className="text-xl text-primary/70">/100</span></div>
            <div className="mt-2 text-sm text-muted-foreground capitalize">Status: {summary?.healthStatus || 'unknown'}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel rounded-3xl p-8 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
          
          <div className="space-y-4 z-10 relative">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center neon-glow">
              <Activity className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-2xl font-bold">AI Health Assistant</h2>
            <p className="text-muted-foreground max-w-md">
              Experiencing unusual symptoms? Have a conversation with DoctorBot to get an immediate assessment.
            </p>
          </div>
          
          <div className="mt-8 z-10 relative">
            <Link href="/patient/symptoms">
              <button className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-full hover:bg-primary/90 transition-all font-medium neon-glow group">
                Start Analysis <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </Link>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6 flex flex-col">
          <h3 className="font-semibold text-lg mb-6">Upcoming Appointments</h3>
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-secondary/20 flex items-center justify-center">
              <Activity className="w-8 h-8 text-secondary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{summary?.upcomingAppointments || 0}</p>
              <p className="text-muted-foreground text-sm">Scheduled</p>
            </div>
            <Link href="/patient/appointments" className="text-primary text-sm hover:underline mt-4">
              View Schedule
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
