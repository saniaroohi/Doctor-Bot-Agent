import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { useRegisterDoctor } from "@workspace/api-client-react";
import { setAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { LayoutDashboard, ChevronDown, Shield, Eye, EyeOff } from "lucide-react";
import { Link } from "wouter";

const COUNTRY_CODES = [
  { code: "+91", label: "🇮🇳 India (+91)", digits: 10 },
  { code: "+1", label: "🇺🇸 USA (+1)", digits: 10 },
  { code: "+44", label: "🇬🇧 UK (+44)", digits: 10 },
  { code: "+61", label: "🇦🇺 Australia (+61)", digits: 9 },
  { code: "+971", label: "🇦🇪 UAE (+971)", digits: 9 },
  { code: "+966", label: "🇸🇦 Saudi Arabia (+966)", digits: 9 },
  { code: "+92", label: "🇵🇰 Pakistan (+92)", digits: 10 },
  { code: "+880", label: "🇧🇩 Bangladesh (+880)", digits: 10 },
  { code: "+65", label: "🇸🇬 Singapore (+65)", digits: 8 },
  { code: "+60", label: "🇲🇾 Malaysia (+60)", digits: 9 },
];

function getPhoneDigits(code: string): number {
  return COUNTRY_CODES.find(c => c.code === code)?.digits ?? 10;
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
  specialization: z.string().min(2, "Specialization is required"),
  hospital: z.string().optional(),
  phoneNumber: z.string().min(1, "Phone number is required"),
});

type FormValues = z.infer<typeof baseSchema>;

// function OtpVerificationStep({
//   phone,
//   userId,
//   onSuccess,
// }: {
//   phone: string;
//   userId: number;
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
//         body: JSON.stringify({ phone, otp, userId }),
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
//       <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-secondary/20 via-background to-background opacity-50" />
//       <div className="w-full max-w-md glass-panel p-8 rounded-3xl relative z-10 border-secondary/20">
//         <div className="flex flex-col items-center mb-8">
//           <div className="w-12 h-12 rounded-xl bg-secondary/20 flex items-center justify-center border border-secondary/30 mb-4">
//             <Shield className="w-6 h-6 text-secondary-foreground" />
//           </div>
//           <h1 className="text-2xl font-bold text-secondary-foreground">Verify Your Phone</h1>
//           <p className="text-muted-foreground mt-2 text-center text-sm">
//             OTP sent to <span className="text-secondary-foreground font-medium">{phone}</span>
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
//           <Button onClick={handleVerify} disabled={loading || otp.length !== 6} className="w-full bg-secondary hover:bg-secondary/90 h-12 rounded-xl border border-secondary-foreground/20">
//             {loading ? "Verifying…" : "Verify & Continue"}
//           </Button>
//           <p className="text-center text-sm text-muted-foreground">
//             Didn't receive it?{" "}
//             <button onClick={handleResend} disabled={resending} className="text-secondary hover:underline disabled:opacity-50">
//               {resending ? "Resending…" : "Resend OTP"}
//             </button>
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// }

export default function DoctorRegister() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const registerDoctor = useRegisterDoctor();
  const [countryCode, setCountryCode] = useState("+91");
  const [showCountryMenu, setShowCountryMenu] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // const [otpStep, setOtpStep] = useState<{ phone: string; userId: number } | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(baseSchema),
    defaultValues: { name: "", email: "", password: "", specialization: "", hospital: "", phoneNumber: "" },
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

    registerDoctor.mutate(
      { data: { name: data.name, email: data.email, password: data.password, specialization: data.specialization, hospital: data.hospital || undefined, phone } },
      {
        onSuccess: (res: any) => {
          console.log("REGISTER RESPONSE =", res);
        setAuth(res.token, res.role, res.user);

        toast({
          title: "Welcome Doctor",
          description: "Successfully registered.",
        });

        setLocation("/doctor/dashboard");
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
  //         toast({ title: "Phone verified!", description: "Welcome, Doctor." });
  //         setLocation("/doctor/dashboard");
  //       }}
  //     />
  //   );
  // }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-secondary/20 via-background to-background opacity-50" />

      <div className="w-full max-w-md glass-panel p-8 rounded-3xl relative z-10 border-secondary/20">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-secondary/20 flex items-center justify-center mb-4 border border-secondary/30">
            <LayoutDashboard className="w-6 h-6 text-secondary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-secondary-foreground">Doctor Command</h1>
          <p className="text-muted-foreground mt-2">Initialize your medical profile</p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name (with Title)</Label>
            <Input id="name" placeholder="Dr. Jane Smith" {...form.register("name")} className="bg-background/50 border-white/10" />
            {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Professional Email</Label>
            <Input id="email" type="email" placeholder="doctor@hospital.com" {...form.register("email")} className="bg-background/50 border-white/10" />
            {form.formState.errors.email && <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="specialization">Specialization</Label>
            <Input id="specialization" placeholder="Cardiology" {...form.register("specialization")} className="bg-background/50 border-white/10" />
            {form.formState.errors.specialization && <p className="text-xs text-destructive">{form.formState.errors.specialization.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="hospital">Hospital/Clinic (Optional)</Label>
            <Input id="hospital" placeholder="General Hospital" {...form.register("hospital")} className="bg-background/50 border-white/10" />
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
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 transition-colors ${countryCode === c.code ? "text-secondary-foreground bg-secondary/10" : "text-foreground"}`}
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

          <Button type="submit" className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground font-medium h-12 rounded-xl border border-secondary-foreground/20" disabled={registerDoctor.isPending}>
            {registerDoctor.isPending ? "Creating profile…" : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already registered? <Link href="/doctor/login" className="text-secondary hover:underline">Login here</Link>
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
