import { useGetAppointments, useUpdateAppointment, getGetAppointmentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar, Clock, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function DoctorAppointments() {
  const { data: appointments, isLoading } = useGetAppointments();
  const updateAppointment = useUpdateAppointment();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 rounded-full border-4 border-secondary border-t-transparent animate-spin"></div></div>;
  }

  const handleUpdateStatus = (id: number, status: 'confirmed' | 'cancelled' | 'completed') => {
    updateAppointment.mutate({ id, data: { status } }, {
      onSuccess: () => {
        toast({ title: `Appointment marked as ${status}` });
        queryClient.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
      }
    });
  };

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case 'confirmed': return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'cancelled': return <XCircle className="w-4 h-4 text-destructive" />;
      case 'completed': return <CheckCircle className="w-4 h-4 text-primary" />;
      default: return <Clock className="w-4 h-4 text-yellow-400" />;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-secondary-foreground">Schedule</h1>
        <p className="text-muted-foreground">Manage your incoming appointments</p>
      </div>

      <div className="grid gap-4">
        {appointments?.length === 0 ? (
          <div className="text-center p-12 glass-panel rounded-2xl text-muted-foreground border-secondary/20">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No appointments scheduled.</p>
          </div>
        ) : (
          appointments?.map(apt => (
            <div key={apt.id} className="glass-panel p-6 rounded-2xl border-secondary/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center border border-secondary/20 shrink-0">
                  <Calendar className="w-5 h-5 text-secondary-foreground" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{(apt as typeof apt & { patientName?: string | null }).patientName ?? `Patient #${apt.patientId}`}</h3>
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
                
                {apt.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => handleUpdateStatus(apt.id, 'confirmed')}
                      disabled={updateAppointment.isPending}
                      className="text-green-400 border-green-400/20 hover:bg-green-400/10"
                    >
                      Confirm
                    </Button>
                    <Button 
                      variant="ghost" 
                      onClick={() => handleUpdateStatus(apt.id, 'cancelled')}
                      disabled={updateAppointment.isPending}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      Decline
                    </Button>
                  </div>
                )}

                {apt.status === 'confirmed' && (
                  <Button 
                    variant="outline" 
                    onClick={() => handleUpdateStatus(apt.id, 'completed')}
                    disabled={updateAppointment.isPending}
                    className="text-primary border-primary/20 hover:bg-primary/10"
                  >
                    Mark Completed
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
