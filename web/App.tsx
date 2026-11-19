import { createBrowserRouter, createHashRouter, Navigate, Outlet, useParams } from "react-router-dom";
import { isLocale, defaultLocale } from "@/lib/i18n";
import { LocaleProvider } from "@/contexts/LocaleContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { ToastProvider } from "@/contexts/ToastContext";
import DirectionSync from "@/components/DirectionSync";
import AppShell from "@/components/layout/AppShell";

import LoginPage from "@/pages/Login";
import DashboardPage from "@/pages/Dashboard";
import DoctorSchedulePage from "@/pages/DoctorSchedule";
import ClinicReservationPage from "@/pages/ClinicReservation";
import RoomsPage from "@/pages/Rooms";
import PatientsPage from "@/pages/Patients";
import TreasuryPage from "@/pages/Treasury";
import TicketsDashboardPage from "@/pages/TicketsDashboard";
import DoctorEarningsPage from "@/pages/DoctorEarnings";
import ReportsPage from "@/pages/Reports";
import ExternalSchedulePage from "@/pages/ExternalSchedule";
import SettingsPage from "@/pages/Settings";

/** Per-locale root: validates the :locale segment and mounts the providers.
 *  Same structure as the Transportation panel's App.tsx. */
function LocaleLayout() {
  const { locale } = useParams();
  if (!locale || !isLocale(locale)) {
    return <Navigate to={`/${defaultLocale}/doctor-schedule`} replace />;
  }
  return (
    <LocaleProvider locale={locale}>
      <AuthProvider>
        <ToastProvider>
          <DirectionSync locale={locale} />
          <Outlet />
        </ToastProvider>
      </AuthProvider>
    </LocaleProvider>
  );
}

const makeRouter = import.meta.env.VITE_DEMO === "true" ? createHashRouter : createBrowserRouter;

export const router = makeRouter([
  { path: "/", element: <Navigate to={`/${defaultLocale}/doctor-schedule`} replace /> },
  {
    path: "/:locale",
    element: <LocaleLayout />,
    children: [
      { index: true, element: <Navigate to="doctor-schedule" replace /> },
      { path: "login", element: <LoginPage /> },
      {
        // Authenticated app shell (sidebar + topbar). Guards auth internally.
        element: <AppShell />,
        children: [
          // "dashboard" (the 18-card hospital-module hub) is kept registered
          // but unlinked — confirmed against the real app's
          // dashboard_clinic_screen.dart that it's an unfinished, inert
          // scaffold there too (no API, no role gating, no tap navigation,
          // empty card bodies). Hidden from the sidebar and no longer the
          // default landing route, but the page/route itself stays in the
          // codebase for whenever this module is actually built out.
          { path: "dashboard", element: <DashboardPage /> },
          { path: "doctor-schedule", element: <DoctorSchedulePage /> },
          { path: "clinic-reservation", element: <ClinicReservationPage /> },
          { path: "rooms", element: <RoomsPage /> },
          { path: "patients", element: <PatientsPage /> },
          { path: "treasury", element: <TreasuryPage /> },
          { path: "tickets-dashboard", element: <TicketsDashboardPage /> },
          { path: "doctor-earnings", element: <DoctorEarningsPage /> },
          { path: "reports", element: <ReportsPage /> },
          { path: "external-schedule", element: <ExternalSchedulePage /> },
          { path: "settings", element: <SettingsPage /> },
        ],
      },
      { path: "*", element: <Navigate to="doctor-schedule" replace /> },
    ],
  },
]);
