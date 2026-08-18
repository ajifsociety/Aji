import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { I18nProvider } from "@/lib/i18n";

import DashboardLayout from "@/components/layout/DashboardLayout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Students from "@/pages/Students";
import StudentProfile from "@/pages/StudentProfile";
import Teachers from "@/pages/Teachers";
import Parents from "@/pages/Parents";
import Users from "@/pages/Users";
import AcademicYears from "@/pages/AcademicYears";
import Semesters from "@/pages/Semesters";
import Classes from "@/pages/Classes";
import Subjects from "@/pages/Subjects";
import Attendance from "@/pages/Attendance";
import AttendanceTrends from "@/pages/AttendanceTrends";
import Promotion from "@/pages/Promotion";
import AttendanceRequests from "@/pages/AttendanceRequests";
import SubmitRequest from "@/pages/SubmitRequest";
import MyRequests from "@/pages/MyRequests";
import Grades from "@/pages/Grades";
import ReportCard from "@/pages/ReportCard";
import Graduation from "@/pages/Graduation";
import Diploma from "@/pages/Diploma";
import Reports from "@/pages/Reports";
import AuditLogs from "@/pages/AuditLogs";
import Settings from "@/pages/Settings";
import Notifications from "@/pages/Notifications";

function Protected({ children }) {
  const { user, checked } = useAuth();
  if (!checked) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function LoginRoute() {
  const { user, checked } = useAuth();
  if (!checked) return null;
  if (user) return <Navigate to="/" replace />;
  return <Login />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route element={<Protected><DashboardLayout /></Protected>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/students" element={<Students />} />
        <Route path="/students/:id" element={<StudentProfile />} />
        <Route path="/teachers" element={<Teachers />} />
        <Route path="/parents" element={<Parents />} />
        <Route path="/users" element={<Users />} />
        <Route path="/academic-years" element={<AcademicYears />} />
        <Route path="/semesters" element={<Semesters />} />
        <Route path="/classes" element={<Classes />} />
        <Route path="/subjects" element={<Subjects />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/attendance-trends" element={<AttendanceTrends />} />
        <Route path="/promotion" element={<Promotion />} />
        <Route path="/attendance-requests" element={<AttendanceRequests />} />
        <Route path="/grades" element={<Grades />} />
        <Route path="/report-card" element={<ReportCard />} />
        <Route path="/graduation" element={<Graduation />} />
        <Route path="/diploma" element={<Diploma />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/audit-logs" element={<AuditLogs />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/notifications" element={<Notifications />} />
        {/* Student portal */}
        <Route path="/my-profile" element={<StudentProfile selfMode />} />
        <Route path="/my-attendance" element={<StudentProfile selfMode />} />
        <Route path="/my-report-card" element={<ReportCard selfMode />} />
        {/* Parent portal */}
        <Route path="/my-children" element={<Students />} />
        <Route path="/submit-request" element={<SubmitRequest />} />
        <Route path="/my-requests" element={<MyRequests />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <Toaster position="top-right" richColors />
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}
