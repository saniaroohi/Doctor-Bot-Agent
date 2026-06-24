import { useState, useEffect } from "react";
import { useGetDoctorProfile, useUpdateDoctorProfile, getGetDoctorProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { User, Settings as SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function DoctorSettings() {
  const { data: profile, isLoading } = useGetDoctorProfile();
  const updateProfile = useUpdateDoctorProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    specialization: "",
    licenseNumber: "",
    hospital: "",
    phone: ""
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        specialization: profile.specialization || "",
        licenseNumber: profile.licenseNumber || "",
        hospital: profile.hospital || "",
        phone: profile.phone || ""
      });
    }
  }, [profile]);

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-secondary border-t-transparent animate-spin"></div></div>;
  }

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

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 border-b border-border/50 pb-6">
        <div className="w-16 h-16 rounded-full bg-secondary/20 flex items-center justify-center border border-secondary/30">
          <User className="w-8 h-8 text-secondary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-secondary-foreground">{profile?.name}</h1>
          <p className="text-muted-foreground">{profile?.email} • {profile?.specialization}</p>
        </div>
      </div>

      <div className="glass-panel p-8 rounded-3xl border-secondary/20">
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-secondary-foreground"><SettingsIcon className="w-5 h-5" /> Professional Profile</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Full Name</label>
              <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-white/5 border-white/10" />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Specialization</label>
              <Input value={formData.specialization} onChange={e => setFormData({...formData, specialization: e.target.value})} className="bg-white/5 border-white/10" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">License Number</label>
              <Input value={formData.licenseNumber} onChange={e => setFormData({...formData, licenseNumber: e.target.value})} className="bg-white/5 border-white/10" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Hospital/Clinic</label>
              <Input value={formData.hospital} onChange={e => setFormData({...formData, hospital: e.target.value})} className="bg-white/5 border-white/10" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Phone Number</label>
              <Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="bg-white/5 border-white/10" />
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button type="submit" disabled={updateProfile.isPending} className="bg-secondary hover:bg-secondary/90 text-secondary-foreground rounded-full px-8 border border-secondary-foreground/20">
              {updateProfile.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
