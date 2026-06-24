import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";
import "@/lib/auth";

import PatientLogin from "@/pages/patient/login";
import PatientRegister from "@/pages/patient/register";
import DoctorLogin from "@/pages/doctor/login";
import DoctorRegister from "@/pages/doctor/register";

import { PatientApp } from "@/pages/patient/app";
import { DoctorApp } from "@/pages/doctor/app";

const queryClient = new QueryClient();

function Landing() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-background to-background" />
      <div className="z-10 text-center space-y-8 glass-panel p-12 rounded-3xl neon-glow">
        <h1 className="text-5xl md:text-7xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent breathing-pulse">
          DoctorBot AI
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-lg mx-auto">
          The futuristic healthcare companion. Precision of a cockpit, warmth of wellness.
        </p>
        <div className="flex gap-4 justify-center pt-8">
          <a href="/patient/login" className="px-8 py-3 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-medium transition-colors neon-glow">
            Patient Portal
          </a>
          <a href="/doctor/login" className="px-8 py-3 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 font-medium transition-colors border border-border">
            Doctor Portal
          </a>
        </div>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      
      <Route path="/patient/login" component={PatientLogin} />
      <Route path="/patient/register" component={PatientRegister} />
      
      <Route path="/doctor/login" component={DoctorLogin} />
      <Route path="/doctor/register" component={DoctorRegister} />

      <Route path="/patient/*" component={PatientApp} />
      <Route path="/doctor/*" component={DoctorApp} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL?.replace(/\/$/, "") || ""}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
