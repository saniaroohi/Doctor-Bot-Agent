import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { useRegisterPatient } from "@workspace/api-client-react";
import { setAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Activity, ChevronDown, Shield, Eye, EyeOff } from "lucide-react";
import { Link } from "wouter";

const COUNTRY_CODES = [
  { code: "+91", label: "🇮🇳 India (+91)", country: "IN", digits: 10 },
  { code: "+1", label: "🇺🇸 USA (+1)", country: "US", digits: 10 },
  { code: "+44", label: "🇬🇧 UK (+44)", country: "GB", digits: 10 },
  { code: "+61", label: "🇦🇺 Australia (+61)", country: "AU", digits: 9 },
  { code: "+971", label: "🇦🇪 UAE (+971)", country: "AE", digits: 9 },
  { code: "+966", label: "🇸🇦 Saudi Arabia (+966)", country: "SA", digits: 9 },
  { code: "+92", label: "🇵🇰 Pakistan (+92)", country: "PK", digits: 10 },
  { code: "+880", label: "🇧🇩 Bangladesh (+880)", country: "BD", digits: 10 },
  { code: "+65", label: "🇸🇬 Singapore (+65)", country: "SG", digits: 8 },
  { code: "+60", label: "🇲🇾 Malaysia (+60)", country: "MY", digits: 9 },
];

function getPhoneDigits(countryCode: string): number {
  return COUNTRY_CODES.find(c => c.code === countryCode)?.digits ?? 10;
}

function buildPhoneSchema(countryCode: string) {
  const digits = getPhoneDigits(countryCode);
  return z.string()
    .min(digits, `Phone must be exactly ${digits} digits`)
    .max(digits, `Phone must be exactly ${digits} digits`)
    .regex(/^\d+$/, "Phone must contain only digits");
}

const baseSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phoneNumber: z.string().min(1, "Phone number is required"),
});

type FormValues = z.infer<typeof baseSchema>;

// OTP verification step
// function OtpVerificationStep({
//   phone,
//   userId,
//   onSuccess,
// }: {
//   phone: string;
//   userId?: number;
//   role?: string;
//   onSuccess: (data: { token: string; role: string; user: any }) => void;
// }) {
//   const [otp, setOtp] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [resending, setResending] = useState(false);
//   const { toast } = useToast();

//   const handleVerify = async () => {
//     if (otp.length !== 6) {
//       toast({ title: "Enter 6-digit OTP", variant: "destructive" });
//       return;
//     }
//     setLoading(true);
//     try {
//       const res = await fetch("/api/auth/verify-otp", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ phone, otp, ...(userId ? { userId } : {}) }),
//       });
//       const data = await res.json();
//       if (!res.ok) {
//         toast({ title: data.error ?? "Invalid OTP", variant: "destructive" });
//         return;
//       }
//       onSuccess(data);
//     } catch {
//       toast({ title: "Verification failed", variant: "destructive" });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleResend = async () => {
//     setResending(true);
//     try {
//       const res = await fetch("/api/auth/resend-otp", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ phone, userId }),
//       });
//       if (res.ok) {
//         toast({ title: "OTP resent", description: `A new OTP was sent to ${phone}` });
//       } else {
//         const data = await res.json();
//         toast({ title: data.error ?? "Failed to resend", variant: "destructive" });
//       }
//     } catch {
//       toast({ title: "Failed to resend OTP", variant: "destructive" });
//     } finally {
//       setResending(false);
//     }
//   };

//   return (
//     <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden">
//       <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-background to-background opacity-50" />
//       <div className="w-full max-w-md glass-panel p-8 rounded-3xl relative z-10 neon-glow">
//         <div className="flex flex-col items-center mb-8">
//           <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center neon-glow mb-4">
//             <Shield className="w-6 h-6 text-primary" />
//           </div>
//           <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">Verify Your Phone</h1>
//           <p className="text-muted-foreground mt-2 text-center text-sm">
//             We sent a 6-digit OTP to <span className="text-primary font-medium">{phone}</span>
//           </p>
//         </div>

//         <div className="space-y-4">
//           <div className="space-y-2">
//             <Label>OTP Code</Label>
//             <Input
//               value={otp}
//               onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
//               placeholder="Enter 6-digit OTP"
//               className="bg-background/50 border-white/10 text-center text-2xl tracking-widest font-mono"
//               maxLength={6}
//             />
//           </div>

//           <Button
//             onClick={handleVerify}
//             disabled={loading || otp.length !== 6}
//             className="w-full bg-primary hover:bg-primary/90 h-12 rounded-xl"
//           >
//             {loading ? "Verifying…" : "Verify & Continue"}
//           </Button>

//           <p className="text-center text-sm text-muted-foreground">
//             Didn't receive it?{" "}
//             <button
//               onClick={handleResend}
//               disabled={resending}
//               className="text-primary hover:underline disabled:opacity-50"
//             >
//               {resending ? "Resending…" : "Resend OTP"}
//             </button>
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// }

export default function PatientRegister() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const registerPatient = useRegisterPatient();
  const [countryCode, setCountryCode] = useState("+91");
  const [showCountryMenu, setShowCountryMenu] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // const [otpStep, setOtpStep] = useState<{ phone: string; userId?: number } | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(baseSchema),
    defaultValues: { name: "", email: "", password: "", phoneNumber: "" },
  });

  const selectedCountry = COUNTRY_CODES.find(c => c.code === countryCode)!;

  const validatePhone = (number: string): string | null => {
    const schema = buildPhoneSchema(countryCode);
    const result = schema.safeParse(number);
    return result.success ? null : result.error.errors[0].message;
  };

  const onSubmit = (data: FormValues) => {
    const phoneErr = validatePhone(data.phoneNumber);
    if (phoneErr) {
      form.setError("phoneNumber", { message: phoneErr });
      return;
    }
    const phone = `${countryCode}${data.phoneNumber}`;

    registerPatient.mutate(
      { data: { name: data.name, email: data.email, password: data.password, phone } },
      {
        onSuccess: (res: any) => {
          console.log("REGISTER RESPONSE =", res);
        setAuth(res.token, res.role, res.user);

        toast({
          title: "Welcome",
          description: "Successfully registered.",
        });

        setLocation("/patient/dashboard");
        },
        onError: (err: any) => {
          const msg = err?.response?.data?.error ?? "Please check your details.";
          toast({ title: "Registration failed", description: msg, variant: "destructive" });
        },
      }
    );
  };

  // if (otpStep) {
  //   return (
  //     <OtpVerificationStep
  //       phone={otpStep.phone}
  //       userId={otpStep.userId}
  //       onSuccess={(data) => {
  //         setAuth(data.token, data.role, data.user);
  //         toast({ title: "Phone verified!", description: "Welcome to DoctorBot." });
  //         setLocation("/patient/dashboard");
  //       }}
  //     />
  //   );
  // }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-background to-background opacity-50" />

      <div className="w-full max-w-md glass-panel p-8 rounded-3xl relative z-10 neon-glow">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center neon-glow mb-4">
            <Activity className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">Join DoctorBot</h1>
          <p className="text-muted-foreground mt-2">Start your intelligent health journey</p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input id="name" placeholder="John Doe" {...form.register("name")} className="bg-background/50 border-white/10" />
            {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="john@example.com" {...form.register("email")} className="bg-background/50 border-white/10" />
            {form.formState.errors.email && <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>}
          </div>

          {/* Phone with country code */}
          <div className="space-y-2">
            <Label>Phone Number</Label>
            <div className="flex gap-2">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowCountryMenu(v => !v)}
                  className="flex items-center gap-1 px-3 py-2 h-10 rounded-xl border border-white/10 bg-background/50 text-sm whitespace-nowrap hover:bg-white/5 transition-colors"
                >
                  <span>{selectedCountry.code}</span>
                  <ChevronDown className="w-3 h-3 text-muted-foreground" />
                </button>
                {showCountryMenu && (
                  <div className="absolute top-12 left-0 z-50 glass-panel rounded-xl border border-white/10 overflow-hidden shadow-xl min-w-[220px] max-h-60 overflow-y-auto">
                    {COUNTRY_CODES.map(c => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => { setCountryCode(c.code); setShowCountryMenu(false); }}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 transition-colors ${countryCode === c.code ? "text-primary bg-primary/10" : "text-foreground"}`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <Input
                placeholder={`${getPhoneDigits(countryCode)}-digit number`}
                {...form.register("phoneNumber")}
                className="bg-background/50 border-white/10 flex-1"
                maxLength={getPhoneDigits(countryCode)}
              />
            </div>
            {form.formState.errors.phoneNumber && <p className="text-xs text-destructive">{form.formState.errors.phoneNumber.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" {...form.register("password")} className="bg-background/50 border-white/10 pr-10" />
              <button type="button" tabIndex={-1} onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {form.formState.errors.password && <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>}
          </div>

          <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium h-12 rounded-xl" disabled={registerPatient.isPending}>
            {registerPatient.isPending ? "Creating profile…" : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already have an account? <Link href="/patient/login" className="text-primary hover:underline">Login here</Link>
        </p>
      </div>
    </div>
  );
}
