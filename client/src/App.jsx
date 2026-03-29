import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import RegisterHub from "./pages/RegisterHub.jsx";
import RegisterByRole from "./pages/RegisterByRole.jsx";
import PatientLayout from "./pages/PatientLayout.jsx";
import PatientDashboard from "./pages/PatientDashboard.jsx";
import PatientMedicine from "./pages/PatientMedicine.jsx";
import DoctorDashboard from "./pages/DoctorDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";

function Protected({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="layout">
        <p className="muted">Loading…</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<RegisterHub />} />
      <Route path="/register/:role" element={<RegisterByRole />} />
      <Route
        path="/patient"
        element={
          <Protected role="PATIENT">
            <PatientLayout />
          </Protected>
        }
      >
        <Route index element={<Navigate to="/patient/appointments" replace />} />
        <Route path="appointments" element={<PatientDashboard />} />
        <Route path="medicine" element={<PatientMedicine />} />
      </Route>
      <Route
        path="/doctor"
        element={
          <Protected role="DOCTOR">
            <DoctorDashboard />
          </Protected>
        }
      />
      <Route
        path="/admin"
        element={
          <Protected role="ADMIN">
            <AdminDashboard />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
