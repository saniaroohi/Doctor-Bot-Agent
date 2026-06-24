import { useState, useEffect } from "react";
import { useGetPatientProfile, useUpdatePatientProfile, getGetPatientProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { User, Settings as SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function PatientSettings() {
  const { data: profile, isLoading } = useGetPatientProfile();
  const updateProfile = useUpdatePatientProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    dateOfBirth: "",
    bloodGroup: "",
    phone: "",
    allergies: "",
    medicalHistory: ""
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth.split('T')[0] : "",
        bloodGroup: profile.bloodGroup || "",
        phone: profile.phone || "",
        allergies: profile.allergies || "",
        medicalHistory: profile.medicalHistory || ""
      });
    }
  }, [profile]);

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div></div>;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate({
      data: {
        name: formData.name || undefined,
        dateOfBirth: formData.dateOfBirth ? `${formData.dateOfBirth}T00:00:00Z` : null,
        bloodGroup: formData.bloodGroup || null,
        phone: formData.phone || null,
        allergies: formData.allergies || null,
        medicalHistory: formData.medicalHistory || null,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Profile Updated" });
        queryClient.invalidateQueries({ queryKey: getGetPatientProfileQueryKey() });
      }
    });
  };

  return (
    <div className="w-full space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 border-b border-border/50 pb-6">
        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center neon-glow">
          <User className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">{profile?.name}</h1>
          <p className="text-muted-foreground">{profile?.email}</p>
        </div>
      </div>

      <div className="glass-panel p-8 rounded-3xl">
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2"><SettingsIcon className="w-5 h-5 text-primary" /> Personal Information</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Full Name</label>
              <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-white/5 border-white/10" />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Date of Birth</label>
              <Input type="date" value={formData.dateOfBirth} onChange={e => setFormData({...formData, dateOfBirth: e.target.value})} className="bg-white/5 border-white/10" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Blood Group</label>
              <Input value={formData.bloodGroup} onChange={e => setFormData({...formData, bloodGroup: e.target.value})} className="bg-white/5 border-white/10" placeholder="O+" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Phone Number</label>
              <Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="bg-white/5 border-white/10" />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-muted-foreground">Allergies</label>
              <Input value={formData.allergies} onChange={e => setFormData({...formData, allergies: e.target.value})} className="bg-white/5 border-white/10" placeholder="Penicillin, Peanuts..." />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-muted-foreground">Medical History</label>
              <textarea 
                value={formData.medicalHistory} 
                onChange={e => setFormData({...formData, medicalHistory: e.target.value})} 
                className="w-full h-32 bg-white/5 border border-white/10 rounded-xl p-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary text-foreground resize-none"
                placeholder="Past surgeries, chronic conditions..."
              />
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button type="submit" disabled={updateProfile.isPending} className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-8">
              {updateProfile.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
