import { Switch, Route, Redirect } from "wouter";
import { DoctorLayout } from "@/components/layout/doctor-layout";
import DoctorDashboard from "@/pages/doctor/dashboard";
import DoctorPatients from "@/pages/doctor/patients";
import DoctorAppointments from "@/pages/doctor/appointments";
import DoctorAIAssistant from "@/pages/doctor/ai-assistant";
import DoctorChat from "@/pages/doctor/chat";
import EmergencyAlerts from "@/pages/doctor/alerts";
import DoctorPatientReports from "@/pages/doctor/patient-reports";
import DoctorProfile from "@/pages/doctor/profile";
import DoctorSettingsPage from "@/pages/doctor/doctor-settings";
import NotFound from "@/pages/not-found";

export function DoctorApp() {
  return (
    <DoctorLayout>
      <Switch>
        <Route path="/doctor/dashboard" component={DoctorDashboard} />
        <Route path="/doctor/patients" component={DoctorPatients} />
        <Route path="/doctor/appointments" component={DoctorAppointments} />
        <Route path="/doctor/ai-assistant" component={DoctorAIAssistant} />
        <Route path="/doctor/voice-consultation">
          <Redirect to="/doctor/ai-assistant" />
        </Route>
        <Route path="/doctor/chat" component={DoctorChat} />
        <Route path="/doctor/alerts" component={EmergencyAlerts} />
        <Route path="/doctor/patient-reports" component={DoctorPatientReports} />
        <Route path="/doctor/profile" component={DoctorProfile} />
        <Route path="/doctor/doctor-settings" component={DoctorSettingsPage} />

        <Route path="/doctor">
          <Redirect to="/doctor/dashboard" />
        </Route>
        <Route component={NotFound} />
      </Switch>
    </DoctorLayout>
  );
}
