import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { useLoginPatient } from "@workspace/api-client-react";
import { setAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Activity, Eye, EyeOff } from "lucide-react";
import { Link } from "wouter";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export default function PatientLogin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const loginPatient = useLoginPatient();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    loginPatient.mutate({ data }, {
      onSuccess: (res) => {
        setAuth(res.token, res.role, res.user);
        toast({ title: "Welcome back", description: "Successfully logged in." });
        setLocation("/patient/dashboard");
      },
      onError: () => {
        toast({ title: "Login failed", description: "Invalid credentials.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-background to-background opacity-50" />
      
      <div className="w-full max-w-md glass-panel p-8 rounded-3xl relative z-10 neon-glow">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center neon-glow mb-4">
            <Activity className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">Patient Portal</h1>
          <p className="text-muted-foreground mt-2">Sign in to your health companion</p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="john@example.com" {...form.register("email")} className="bg-background/50 border-white/10" data-testid="input-email" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" {...form.register("password")} className="bg-background/50 border-white/10 pr-10" data-testid="input-password" />
              <button type="button" tabIndex={-1} onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          
          <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium h-12 rounded-xl" disabled={loginPatient.isPending} data-testid="button-submit">
            {loginPatient.isPending ? "Connecting..." : "Initialize Session"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Don't have an account? <Link href="/patient/register" className="text-primary hover:underline">Register here</Link>
        </p>

        <div className="mt-4 pt-4 border-t border-white/5 text-center">
          <p className="text-xs text-muted-foreground">
            Healthcare Professional?{" "}
            <Link href="/doctor/login" className="text-primary hover:underline font-medium">
              Access Doctor Portal
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
