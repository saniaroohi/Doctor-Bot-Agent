import { Switch, Route, Redirect } from "wouter";
import { PatientLayout } from "@/components/layout/patient-layout";
import PatientDashboard from "@/pages/patient/dashboard";
import SymptomsChecker from "@/pages/patient/symptoms";
import PatientAppointments from "@/pages/patient/appointments";
import HealthTracker from "@/pages/patient/health-tracker";
import CarePlan from "@/pages/patient/care-plan";
import Reports from "@/pages/patient/reports";
import PatientSettings from "@/pages/patient/settings";
import PatientMessages from "@/pages/patient/messages";
import AnalyticsPage from "@/pages/patient/analytics";
import NotFound from "@/pages/not-found";

export function PatientApp() {
  return (
    <PatientLayout>
      <Switch>
        <Route path="/patient/dashboard" component={PatientDashboard} />
        <Route path="/patient/symptoms" component={SymptomsChecker} />
        <Route path="/patient/analytics" component={AnalyticsPage} />
        <Route path="/patient/appointments" component={PatientAppointments} />
        <Route path="/patient/health-tracker" component={HealthTracker} />
        <Route path="/patient/care-plan" component={CarePlan} />
        <Route path="/patient/messages" component={PatientMessages} />
        <Route path="/patient/reports" component={Reports} />
        <Route path="/patient/settings" component={PatientSettings} />

        <Route path="/patient">
          <Redirect to="/patient/dashboard" />
        </Route>
        <Route component={NotFound} />
      </Switch>
    </PatientLayout>
  );
}
