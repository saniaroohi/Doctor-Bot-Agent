import { Link, useLocation } from "wouter";
import { Activity, Calendar, LayoutDashboard, MessageSquare, Settings, FileText, LogOut, ClipboardList, MessageCircle, BarChart2 } from "lucide-react";
import { clearAuth } from "@/lib/auth";
import { useGetUnreadMessageCount } from "@workspace/api-client-react";

export function PatientLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();

  const { data: unreadData } = useGetUnreadMessageCount({
    query: {
      refetchInterval: 10000,
      enabled: !!localStorage.getItem("doctorbot_token"),
    },
  });
  const hasUnread = (unreadData?.count ?? 0) > 0;

  const handleLogout = () => {
    clearAuth();
    setLocation("/patient/login");
  };

  const navItems = [
    { href: "/patient/dashboard", icon: LayoutDashboard, label: "Overview", showDot: false },
    { href: "/patient/symptoms", icon: MessageSquare, label: "AI Checker", showDot: false },
    { href: "/patient/analytics", icon: BarChart2, label: "Analytics", showDot: false },
    { href: "/patient/appointments", icon: Calendar, label: "Appointments", showDot: false },
    { href: "/patient/health-tracker", icon: Activity, label: "Health Tracker", showDot: false },
    { href: "/patient/care-plan", icon: ClipboardList, label: "My Care Plan", showDot: false },
    { href: "/patient/messages", icon: MessageCircle, label: "Messages", showDot: hasUnread },
    { href: "/patient/reports", icon: FileText, label: "Reports", showDot: false },
    { href: "/patient/settings", icon: Settings, label: "Settings", showDot: false },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background opacity-50 pointer-events-none" />
      
      {/* Sidebar */}
      <aside className="w-64 glass-panel border-r border-border/50 hidden md:flex flex-col relative z-10">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center neon-glow">
            <Activity className="w-5 h-5 text-primary" />
          </div>
          <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
            DoctorBot
          </span>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all cursor-pointer ${isActive ? 'bg-primary/20 text-primary neon-glow font-medium' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}>
                  <item.icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-primary' : ''}`} />
                  <span className="flex-1">{item.label}</span>
                  {item.showDot && (
                    <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-border/50">
          <button onClick={handleLogout} className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors">
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>
      
      {/* Main Content */}
      <main className="flex-1 relative z-10 flex flex-col h-screen overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
