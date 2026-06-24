import { useState } from "react";
import { useGetHealthLogs, useCreateHealthLog, getGetHealthLogsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Activity, Heart, Droplet, Moon, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function HealthTracker() {
  const { data: logs, isLoading } = useGetHealthLogs();
  const createLog = useCreateHealthLog();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    heartRate: "",
    bloodPressureSystolic: "",
    bloodPressureDiastolic: "",
    sugarLevel: "",
    waterIntake: "",
    sleepHours: "",
    notes: ""
  });

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div></div>;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createLog.mutate({ 
      data: {
        heartRate: formData.heartRate ? Number(formData.heartRate) : undefined,
        bloodPressureSystolic: formData.bloodPressureSystolic ? Number(formData.bloodPressureSystolic) : undefined,
        bloodPressureDiastolic: formData.bloodPressureDiastolic ? Number(formData.bloodPressureDiastolic) : undefined,
        sugarLevel: formData.sugarLevel ? Number(formData.sugarLevel) : undefined,
        waterIntake: formData.waterIntake ? Number(formData.waterIntake) : undefined,
        sleepHours: formData.sleepHours ? Number(formData.sleepHours) : undefined,
        notes: formData.notes || undefined
      } 
    }, {
      onSuccess: () => {
        toast({ title: "Health log recorded" });
        setShowForm(false);
        setFormData({ heartRate: "", bloodPressureSystolic: "", bloodPressureDiastolic: "", sugarLevel: "", waterIntake: "", sleepHours: "", notes: "" });
        queryClient.invalidateQueries({ queryKey: getGetHealthLogsQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">Health Tracker</h1>
          <p className="text-muted-foreground">Log and monitor your daily vital signs</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="bg-primary hover:bg-primary/90 rounded-full neon-glow">
          <Plus className="w-4 h-4 mr-2" />
          {showForm ? "Cancel" : "Record Vitals"}
        </Button>
      </div>

      {showForm && (
        <div className="glass-panel p-6 rounded-2xl animate-in slide-in-from-top-4 border-primary/20">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-primary"><Heart className="w-4 h-4" /> Heart Rate (bpm)</label>
              <Input type="number" value={formData.heartRate} onChange={e => setFormData({...formData, heartRate: e.target.value})} className="bg-white/5" placeholder="72" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-accent"><Activity className="w-4 h-4" /> BP Systolic</label>
              <Input type="number" value={formData.bloodPressureSystolic} onChange={e => setFormData({...formData, bloodPressureSystolic: e.target.value})} className="bg-white/5" placeholder="120" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-accent"><Activity className="w-4 h-4" /> BP Diastolic</label>
              <Input type="number" value={formData.bloodPressureDiastolic} onChange={e => setFormData({...formData, bloodPressureDiastolic: e.target.value})} className="bg-white/5" placeholder="80" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-blue-400"><Droplet className="w-4 h-4" /> Water (Liters)</label>
              <Input type="number" step="0.1" value={formData.waterIntake} onChange={e => setFormData({...formData, waterIntake: e.target.value})} className="bg-white/5" placeholder="2.5" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-indigo-400"><Moon className="w-4 h-4" /> Sleep (Hours)</label>
              <Input type="number" step="0.5" value={formData.sleepHours} onChange={e => setFormData({...formData, sleepHours: e.target.value})} className="bg-white/5" placeholder="7.5" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Notes</label>
              <Input value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="bg-white/5" placeholder="Felt great today" />
            </div>
            
            <div className="md:col-span-3 flex justify-end mt-4">
              <Button type="submit" disabled={createLog.isPending} className="bg-primary rounded-full px-8">
                Save Log
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4">
        {logs?.length === 0 ? (
          <div className="text-center p-12 glass-panel rounded-2xl text-muted-foreground">
            <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No health logs recorded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto glass-panel rounded-2xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Heart Rate</th>
                  <th className="px-6 py-4">Blood Pressure</th>
                  <th className="px-6 py-4">Sleep</th>
                  <th className="px-6 py-4">Wellness Score</th>
                </tr>
              </thead>
              <tbody>
                {logs?.map(log => (
                  <tr key={log.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 text-muted-foreground">{format(new Date(log.loggedAt), "MMM d, h:mm a")}</td>
                    <td className="px-6 py-4 font-medium">{log.heartRate || '-'} <span className="text-xs text-muted-foreground">bpm</span></td>
                    <td className="px-6 py-4 font-medium">
                      {log.bloodPressureSystolic && log.bloodPressureDiastolic 
                        ? `${log.bloodPressureSystolic}/${log.bloodPressureDiastolic}` 
                        : '-'}
                    </td>
                    <td className="px-6 py-4 font-medium">{log.sleepHours || '-'} <span className="text-xs text-muted-foreground">hrs</span></td>
                    <td className="px-6 py-4">
                      {log.wellnessScore ? (
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${log.wellnessScore >= 80 ? 'bg-green-500/20 text-green-400' : log.wellnessScore >= 60 ? 'bg-yellow-500/20 text-yellow-400' : 'bg-destructive/20 text-destructive'}`}>
                          {log.wellnessScore}/100
                        </span>
                      ) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
