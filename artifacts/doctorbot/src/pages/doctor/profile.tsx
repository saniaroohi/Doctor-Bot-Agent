import { useState, useEffect } from "react";
import { useGetDoctorProfile, useUpdateDoctorProfile, getGetDoctorProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { User, Stethoscope, Building2, Phone, FileText, Badge, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

const AVAILABILITY = [
  { value: "available", label: "Available", color: "text-green-400", dot: "bg-green-400" },
  { value: "busy", label: "Busy", color: "text-yellow-400", dot: "bg-yellow-400" },
  { value: "unavailable", label: "Unavailable", color: "text-destructive", dot: "bg-destructive" },
] as const;

type AvailabilityStatus = typeof AVAILABILITY[number]["value"];

export default function DoctorProfile() {
  const { data: profile, isLoading } = useGetDoctorProfile();
  const updateProfile = useUpdateDoctorProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [availability, setAvailability] = useState<AvailabilityStatus>(
    () => (localStorage.getItem("doctor_availability") as AvailabilityStatus) ?? "available"
  );

  const [formData, setFormData] = useState({
    name: "", specialization: "", licenseNumber: "", hospital: "", phone: ""
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        specialization: profile.specialization || "",
        licenseNumber: profile.licenseNumber || "",
        hospital: profile.hospital || "",
        phone: profile.phone || "",
      });
    }
  }, [profile]);

  const handleAvailabilityChange = (val: AvailabilityStatus) => {
    setAvailability(val);
    localStorage.setItem("doctor_availability", val);
    toast({ title: `Status set to ${val}` });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate({
      data: {
        name: formData.name || undefined,
        specialization: formData.specialization || undefined,
        licenseNumber: formData.licenseNumber || null,
        hospital: formData.hospital || null,
        phone: formData.phone || null,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Profile Updated" });
        queryClient.invalidateQueries({ queryKey: getGetDoctorProfileQueryKey() });
      }
    });
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-secondary border-t-transparent animate-spin" /></div>;
  }

  const currentAvail = AVAILABILITY.find(a => a.value === availability)!;

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in duration-500 pb-10">
      {/* Profile Header */}
      <div className="glass-panel p-8 rounded-3xl border-secondary/20 flex flex-col md:flex-row items-center md:items-start gap-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-secondary/10 border-2 border-secondary/30 flex items-center justify-center">
            <span className="text-4xl font-bold text-secondary-foreground">{profile?.name?.charAt(0) ?? "D"}</span>
          </div>
          <div className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-background ${currentAvail.dot}`} />
        </div>
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-3xl font-bold text-secondary-foreground">Dr. {profile?.name}</h1>
          <p className="text-primary font-medium mt-1">{profile?.specialization}</p>
          <p className="text-muted-foreground text-sm mt-1">{profile?.email}</p>
          {profile?.hospital && (
            <p className="text-muted-foreground text-sm flex items-center gap-1.5 mt-1 justify-center md:justify-start">
              <Building2 className="w-3.5 h-3.5" /> {profile.hospital}
            </p>
          )}
          {/* Availability switcher */}
          <div className="flex gap-2 mt-4 justify-center md:justify-start flex-wrap">
            {AVAILABILITY.map(a => (
              <button
                key={a.value}
                onClick={() => handleAvailabilityChange(a.value)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  availability === a.value
                    ? `bg-white/10 border-white/20 ${a.color}`
                    : "border-white/10 text-muted-foreground hover:bg-white/5"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${a.dot} ${availability === a.value ? "" : "opacity-40"}`} />
                {a.label}
              </button>
            ))}
          </div>
        </div>
        {profile?.createdAt && (
          <div className="text-center shrink-0">
            <p className="text-xs text-muted-foreground">Member since</p>
            <p className="text-sm font-medium">{new Date(profile.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</p>
          </div>
        )}
      </div>

      {/* Edit Form */}
      <div className="glass-panel p-8 rounded-3xl border-secondary/20">
        <h2 className="text-xl font-semibold mb-6 text-secondary-foreground flex items-center gap-2">
          <User className="w-5 h-5" /> Professional Information
        </h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Full Name</label>
              <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="bg-white/5 border-white/10" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><Stethoscope className="w-3.5 h-3.5" /> Specialization</label>
              <Input value={formData.specialization} onChange={e => setFormData({ ...formData, specialization: e.target.value })} className="bg-white/5 border-white/10" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><Badge className="w-3.5 h-3.5" /> License Number</label>
              <Input value={formData.licenseNumber} onChange={e => setFormData({ ...formData, licenseNumber: e.target.value })} className="bg-white/5 border-white/10" placeholder="e.g. MCI-12345" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> Hospital / Clinic</label>
              <Input value={formData.hospital} onChange={e => setFormData({ ...formData, hospital: e.target.value })} className="bg-white/5 border-white/10" placeholder="e.g. Apollo Hospital" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Phone Number</label>
              <Input value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="bg-white/5 border-white/10" placeholder="e.g. +91 98765 43210" />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={updateProfile.isPending} className="bg-secondary hover:bg-secondary/90 text-secondary-foreground rounded-full px-8 border border-secondary-foreground/20 gap-2">
              {updateProfile.isPending ? "Saving..." : <><CheckCircle className="w-4 h-4" /> Save Changes</>}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
