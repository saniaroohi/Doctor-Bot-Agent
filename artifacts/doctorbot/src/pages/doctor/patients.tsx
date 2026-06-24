import { useGetDoctorPatients } from "@workspace/api-client-react";
import { Users, Search, Activity, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { format } from "date-fns";

export default function DoctorPatients() {
  const { data: patients, isLoading } = useGetDoctorPatients();
  const [search, setSearch] = useState("");

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-secondary border-t-transparent animate-spin"></div></div>;
  }

  const filteredPatients = patients?.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-foreground">Patient Directory</h1>
          <p className="text-muted-foreground">Manage and review your patient list</p>
        </div>
        
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patients..."
            className="pl-9 bg-white/5 border-white/10"
          />
        </div>
      </div>

      <div className="grid gap-4">
        {filteredPatients?.length === 0 ? (
          <div className="text-center p-12 glass-panel rounded-2xl text-muted-foreground border-secondary/20">
            <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No patients found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredPatients?.map(patient => (
              <div key={patient.id} className="glass-panel p-6 rounded-2xl border-secondary/20 flex flex-col gap-4 group hover:bg-white/5 transition-colors cursor-pointer">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center border border-secondary/20 shrink-0">
                      <span className="font-bold text-secondary-foreground">{patient.name.charAt(0)}</span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{patient.name}</h3>
                      <p className="text-sm text-muted-foreground">{patient.email}</p>
                    </div>
                  </div>
                  {patient.healthStatus && (
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      patient.healthStatus === 'excellent' || patient.healthStatus === 'good' 
                        ? 'bg-green-500/20 text-green-400' 
                        : patient.healthStatus === 'fair'
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : 'bg-destructive/20 text-destructive'
                    }`}>
                      {patient.healthStatus}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-6 mt-2 pt-4 border-t border-white/5 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>Last visit: {patient.lastVisit ? format(new Date(patient.lastVisit), "MMM d, yyyy") : "Never"}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
