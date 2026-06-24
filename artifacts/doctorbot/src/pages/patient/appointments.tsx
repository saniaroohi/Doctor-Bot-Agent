import { useState } from "react";
import {
  useGetAppointments,
  useCreateAppointment,
  useUpdateAppointment,
  useListDoctors,
  getGetAppointmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar, Plus, X, Clock, CheckCircle, XCircle, Stethoscope, Building2, Phone, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

type View = "list" | "doctors" | "book";

export default function PatientAppointments() {
  const { data: appointments, isLoading: apptLoading } = useGetAppointments();
  const { data: doctors, isLoading: doctorsLoading } = useListDoctors();
  const createAppointment = useCreateAppointment();
  const updateAppointment = useUpdateAppointment();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [view, setView] = useState<View>("list");
  const [selectedDoctor, setSelectedDoctor] = useState<{ id: number; name: string; specialization: string } | null>(null);
  const [scheduledAt, setScheduledAt] = useState("");
  const [notes, setNotes] = useState("");

  const handleSelectDoctor = (doc: { id: number; name: string; specialization: string }) => {
    setSelectedDoctor(doc);
    setScheduledAt("");
    setNotes("");
    setView("book");
  };

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor) return;
    createAppointment.mutate(
      {
        data: {
          doctorName: `Dr. ${selectedDoctor.name}`,
          specialization: selectedDoctor.specialization,
          scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : scheduledAt,
          notes: notes || undefined,
          doctorId: selectedDoctor.id,
        } as any,
      },
      {
        onSuccess: () => {
          toast({ title: "Appointment booked!", description: `Scheduled with Dr. ${selectedDoctor.name}` });
          setView("list");
          setSelectedDoctor(null);
          queryClient.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to book", description: "Please try again.", variant: "destructive" });
        },
      }
    );
  };

  const handleCancel = (id: number) => {
    updateAppointment.mutate(
      { id, data: { status: "cancelled" } },
      {
        onSuccess: () => {
          toast({ title: "Appointment Cancelled" });
          queryClient.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
        },
      }
    );
  };

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case "confirmed": return <CheckCircle className="w-4 h-4 text-green-400" />;
      case "cancelled": return <XCircle className="w-4 h-4 text-destructive" />;
      case "completed": return <CheckCircle className="w-4 h-4 text-primary" />;
      default: return <Clock className="w-4 h-4 text-yellow-400" />;
    }
  };

  if (apptLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" /></div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">Appointments</h1>
          <p className="text-muted-foreground">Book and manage your doctor consultations</p>
        </div>
        {view === "list" && (
          <Button onClick={() => setView("doctors")} className="bg-primary hover:bg-primary/90 rounded-full neon-glow">
            <Plus className="w-4 h-4 mr-2" />
            Book Appointment
          </Button>
        )}
        {view !== "list" && (
          <Button variant="ghost" onClick={() => { setView("list"); setSelectedDoctor(null); }} className="rounded-full border border-border">
            <X className="w-4 h-4 mr-2" /> Cancel
          </Button>
        )}
      </div>

      {/* DOCTOR SELECTION VIEW */}
      {view === "doctors" && (
        <div className="space-y-4 animate-in slide-in-from-top-4">
          <p className="text-sm text-muted-foreground">Select a doctor to book an appointment with:</p>
          {doctorsLoading ? (
            <div className="flex items-center justify-center py-12"><div className="w-6 h-6 rounded-full border-4 border-primary border-t-transparent animate-spin" /></div>
          ) : doctors?.length === 0 ? (
            <div className="text-center p-12 glass-panel rounded-2xl text-muted-foreground">
              <Stethoscope className="w-12 h-12 mx-auto mb-4 opacity-40" />
              <p className="font-medium">No doctors registered yet.</p>
              <p className="text-sm mt-1">Ask a doctor to sign up at the Doctor Portal.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {doctors?.map(doc => (
                <button
                  key={doc.id}
                  onClick={() => handleSelectDoctor(doc)}
                  className="glass-panel p-5 rounded-2xl border border-white/10 hover:border-primary/40 hover:bg-primary/5 text-left group transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                        <Stethoscope className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">Dr. {doc.name}</h3>
                        <p className="text-sm text-primary font-medium">{doc.specialization}</p>
                        {doc.hospital && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3 h-3" /> {doc.hospital}
                          </p>
                        )}
                        {doc.phone && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" /> {doc.phone}
                          </p>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BOOKING FORM VIEW */}
      {view === "book" && selectedDoctor && (
        <div className="animate-in slide-in-from-top-4">
          <div className="glass-panel rounded-2xl p-6 border border-primary/20 mb-6">
            <div className="flex items-center gap-4 mb-1">
              <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Stethoscope className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Dr. {selectedDoctor.name}</h3>
                <p className="text-sm text-primary">{selectedDoctor.specialization}</p>
              </div>
            </div>
          </div>
          <form onSubmit={handleBook} className="glass-panel p-6 rounded-2xl space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Date & Time</label>
              <Input
                required
                type="datetime-local"
                value={scheduledAt}
                onChange={e => setScheduledAt(e.target.value)}
                className="bg-white/5"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Reason / Notes (Optional)</label>
              <Input
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="bg-white/5"
                placeholder="e.g. Follow-up on blood pressure"
              />
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={createAppointment.isPending} className="bg-primary rounded-full neon-glow px-8">
                {createAppointment.isPending ? "Booking..." : "Confirm Booking"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* APPOINTMENTS LIST */}
      {view === "list" && (
        <div className="grid gap-4">
          {appointments?.length === 0 ? (
            <div className="text-center p-12 glass-panel rounded-2xl text-muted-foreground">
              <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">No appointments yet.</p>
              <p className="text-sm mt-1">Click "Book Appointment" to schedule one.</p>
            </div>
          ) : (
            appointments?.map(apt => (
              <div key={apt.id} className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 shrink-0">
                    <Calendar className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{apt.doctorName} <span className="text-muted-foreground text-sm font-normal">({apt.specialization})</span></h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {format(new Date(apt.scheduledAt), "EEEE, MMMM d, yyyy 'at' h:mm a")}
                    </p>
                    {apt.notes && <p className="text-sm mt-2 italic text-muted-foreground">"{apt.notes}"</p>}
                  </div>
                </div>
                <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10">
                    <StatusIcon status={apt.status} />
                    <span className="text-sm capitalize">{apt.status}</span>
                  </div>
                  {["pending", "confirmed"].includes(apt.status) && (
                    <Button
                      variant="ghost"
                      onClick={() => handleCancel(apt.id)}
                      disabled={updateAppointment.isPending}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
