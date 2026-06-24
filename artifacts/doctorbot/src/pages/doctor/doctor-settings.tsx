import { useState } from "react";
import { Settings, Bell, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors ${checked ? "bg-primary" : "bg-white/10"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

function useLocalBool(key: string, def: boolean) {
  const [val, setVal] = useState(() => {
    const s = localStorage.getItem(key);
    return s === null ? def : s === "true";
  });
  const set = (v: boolean) => {
    setVal(v);
    localStorage.setItem(key, String(v));
  };
  return [val, set] as const;
}

export default function DoctorSettingsPage() {
  const { toast } = useToast();
  const [apptNotify, setApptNotify] = useLocalBool("dr_notif_appt", true);
  const [alertNotify, setAlertNotify] = useLocalBool("dr_notif_alert", true);
  const [msgNotify, setMsgNotify] = useLocalBool("dr_notif_msg", true);
  const [autoSave, setAutoSave] = useLocalBool("dr_autosave", true);

  const handleToggle = (label: string, set: (v: boolean) => void) => (v: boolean) => {
    set(v);
    toast({ title: `${label} ${v ? "enabled" : "disabled"}` });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500 pb-10">
      <div>
        <h1 className="text-3xl font-bold text-secondary-foreground flex items-center gap-3">
          <Settings className="w-8 h-8 text-primary" /> Settings
        </h1>
        <p className="text-muted-foreground mt-1">Manage your dashboard preferences</p>
      </div>

      {/* Notifications */}
      <div className="glass-panel rounded-3xl p-6 border-secondary/20 space-y-4">
        <h2 className="font-semibold text-secondary-foreground flex items-center gap-2"><Bell className="w-5 h-5 text-primary" /> Notifications</h2>
        {[
          { label: "Appointment Requests", desc: "Get notified when a patient books", val: apptNotify, set: setApptNotify },
          { label: "Emergency Alerts", desc: "Critical patient health warnings", val: alertNotify, set: setAlertNotify },
          { label: "New Messages", desc: "Patient chat notifications", val: msgNotify, set: setMsgNotify },
        ].map(({ label, desc, val, set }) => (
          <div key={label} className="flex items-center justify-between py-2 border-t border-white/5 first:border-0 first:pt-0">
            <div>
              <p className="font-medium text-foreground">{label}</p>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </div>
            <Toggle checked={val} onChange={handleToggle(label, set)} />
          </div>
        ))}
      </div>

      {/* Privacy & Security */}
      <div className="glass-panel rounded-3xl p-6 border-secondary/20 space-y-4">
        <h2 className="font-semibold text-secondary-foreground flex items-center gap-2"><Shield className="w-5 h-5 text-primary" /> Privacy & Security</h2>
        <div className="flex items-center justify-between py-2">
          <div>
            <p className="font-medium text-foreground">Auto-Save Prescriptions</p>
            <p className="text-sm text-muted-foreground">Save prescription drafts automatically</p>
          </div>
          <Toggle checked={autoSave} onChange={handleToggle("Auto-Save Prescriptions", setAutoSave)} />
        </div>
      </div>

      {/* Account */}
      <div className="glass-panel rounded-3xl p-6 border-destructive/10 space-y-4">
        <h2 className="font-semibold text-destructive/80 flex items-center gap-2"><Shield className="w-5 h-5" /> Account</h2>
        <p className="text-sm text-muted-foreground">To delete your account or export your data, please contact support. Account deletion is permanent and cannot be undone.</p>
        <button className="text-sm text-destructive/70 hover:text-destructive border border-destructive/20 hover:border-destructive/40 px-4 py-2 rounded-xl transition-colors">
          Request Account Deletion
        </button>
      </div>
    </div>
  );
}
