import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CitizenDashboard from "./pages/CitizenDashboard";
import ReportIssuePage from "./pages/ReportIssuePage";
import TrackingPage from "./pages/TrackingPage";
import OfficerDashboard from "./pages/OfficerDashboard";
import StaffDashboard from "./pages/StaffDashboard";

function HomeRedirect() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "citizen") return <Navigate to="/citizen" replace />;
  if (user.role === "staff") return <Navigate to="/staff" replace />;
  return <Navigate to="/officer" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        path="/citizen"
        element={
          <ProtectedRoute allow={["citizen"]}>
            <CitizenDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/report"
        element={
          <ProtectedRoute allow={["citizen"]}>
            <ReportIssuePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/track/:id"
        element={
          <ProtectedRoute allow={["citizen"]}>
            <TrackingPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/officer"
        element={
          <ProtectedRoute allow={["officer"]}>
            <OfficerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/staff"
        element={
          <ProtectedRoute allow={["staff"]}>
            <StaffDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
