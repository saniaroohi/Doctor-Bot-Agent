import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { useLoginDoctor } from "@workspace/api-client-react";
import { setAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { LayoutDashboard, Eye, EyeOff } from "lucide-react";
import { Link } from "wouter";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export default function DoctorLogin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const loginDoctor = useLoginDoctor();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    loginDoctor.mutate({ data }, {
      onSuccess: (res) => {
        setAuth(res.token, res.role, res.user);
        toast({ title: "Command Center Accessed", description: "Successfully logged in." });
        setLocation("/doctor/dashboard");
      },
      onError: () => {
        toast({ title: "Access Denied", description: "Invalid credentials.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-secondary/20 via-background to-background opacity-50" />
      
      <div className="w-full max-w-md glass-panel p-8 rounded-3xl relative z-10 border-secondary/20">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-secondary/20 flex items-center justify-center mb-4 border border-secondary/30">
            <LayoutDashboard className="w-6 h-6 text-secondary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-secondary-foreground">Doctor Command</h1>
          <p className="text-muted-foreground mt-2">Sign in to your dashboard</p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="doctor@hospital.com" {...form.register("email")} className="bg-background/50 border-white/10" data-testid="input-email" />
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
          
          <Button type="submit" className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground font-medium h-12 rounded-xl border border-secondary-foreground/20" disabled={loginDoctor.isPending} data-testid="button-submit">
            {loginDoctor.isPending ? "Authenticating..." : "Access Command Center"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          New specialist? <Link href="/doctor/register" className="text-primary hover:underline">Register here</Link>
        </p>

        <div className="mt-4 pt-4 border-t border-white/5 text-center">
          <p className="text-xs text-muted-foreground">
            Are you a patient?{" "}
            <Link href="/patient/login" className="text-primary hover:underline font-medium">
              Go to Patient Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
