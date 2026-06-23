import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./components/AppShell";

import Login from "./pages/Login";
import Register from "./pages/Register";
import CampaignDashboard from "./pages/CampaignDashboard";
import NewRequest from "./pages/NewRequest";
import RequestView from "./pages/RequestView";
import AdminDashboard from "./pages/AdminDashboard";
import Registrations from "./pages/Registrations";
import Campaigns from "./pages/Campaigns";
import CampaignProfile from "./pages/CampaignProfile";
import AdminReview from "./pages/AdminReview";

function RootRedirect() {
  const { user, profile, loading } = useAuth();
  if (loading) return <div className="center-screen muted">جارٍ التحميل…</div>;
  if (!user || !profile || profile.status !== "active") return <Navigate to="/login" replace />;
  return <Navigate to={profile.role === "admin" ? "/admin" : "/dashboard"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Campaign */}
      <Route path="/dashboard" element={<ProtectedRoute role="campaign"><CampaignDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/new" element={<ProtectedRoute role="campaign"><NewRequest /></ProtectedRoute>} />
      <Route path="/dashboard/request/:id" element={<ProtectedRoute role="campaign"><RequestView /></ProtectedRoute>} />

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/registrations" element={<ProtectedRoute role="admin"><Registrations /></ProtectedRoute>} />
      <Route path="/admin/campaigns" element={<ProtectedRoute role="admin"><Campaigns /></ProtectedRoute>} />
      <Route path="/admin/campaign/:id" element={<ProtectedRoute role="admin"><CampaignProfile /></ProtectedRoute>} />
      <Route path="/admin/review/:id" element={<ProtectedRoute role="admin"><AdminReview /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
