import { Link, useLocation } from "wouter";
import { Users, Calendar, LayoutDashboard, Settings, LogOut, Brain, FileText, MessageCircle, AlertTriangle, User } from "lucide-react";
import { clearAuth } from "@/lib/auth";
import { useGetUnreadMessageCount } from "@workspace/api-client-react";

export function DoctorLayout({ children }: { children: React.ReactNode }) {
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
    setLocation("/doctor/login");
  };

  const navSections = [
    {
      items: [
        { href: "/doctor/dashboard", icon: LayoutDashboard, label: "Dashboard", showDot: false },
      ]
    },
    {
      label: "Patient Care",
      items: [
        { href: "/doctor/patients", icon: Users, label: "Patients", showDot: false },
        { href: "/doctor/appointments", icon: Calendar, label: "Appointments", showDot: false },
        { href: "/doctor/alerts", icon: AlertTriangle, label: "Emergency Alerts", showDot: false },
      ]
    },
    {
      label: "AI Tools",
      items: [
        { href: "/doctor/ai-assistant", icon: Brain, label: "AI Assistant", showDot: false },
      ]
    },
    {
      label: "Communication",
      items: [
        { href: "/doctor/chat", icon: MessageCircle, label: "Live Chat", showDot: hasUnread },
      ]
    },
    {
      label: "Records",
      items: [
        { href: "/doctor/patient-reports", icon: FileText, label: "Patient Reports", showDot: false },
      ]
    },
    {
      label: "Account",
      items: [
        { href: "/doctor/profile", icon: User, label: "My Profile", showDot: false },
        { href: "/doctor/doctor-settings", icon: Settings, label: "Settings", showDot: false },
      ]
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-secondary/10 via-background to-background opacity-50 pointer-events-none" />

      {/* Sidebar */}
      <aside className="w-60 glass-panel border-r border-border/50 hidden md:flex flex-col relative z-10">
        <div className="p-5 flex items-center gap-3 border-b border-white/5">
          <div className="w-8 h-8 rounded-lg bg-secondary/20 flex items-center justify-center border border-secondary/30">
            <LayoutDashboard className="w-4 h-4 text-secondary-foreground" />
          </div>
          <span className="font-bold text-base tracking-tight text-secondary-foreground">
            Doctor Portal
          </span>
        </div>

        <nav className="flex-1 px-3 py-3 overflow-y-auto space-y-4">
          {navSections.map((section, si) => (
            <div key={si}>
              {section.label && (
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-3 mb-1">{section.label}</p>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = location === item.href;
                  return (
                    <Link key={item.href} href={item.href}>
                      <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer text-sm ${
                        isActive
                          ? "bg-secondary/20 text-secondary-foreground font-medium border border-secondary/30"
                          : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                      }`}>
                        <item.icon className={`w-4 h-4 shrink-0 ${isActive ? "text-primary" : ""}`} />
                        <span className="flex-1">{item.label}</span>
                        {item.href === "/doctor/alerts" && (
                          <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                        )}
                        {item.showDot && item.href !== "/doctor/alerts" && (
                          <span className="w-2 h-2 rounded-full bg-green-500" />
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-border/50">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative z-10 flex flex-col h-screen overflow-y-auto">
        <div className="flex-1 p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
