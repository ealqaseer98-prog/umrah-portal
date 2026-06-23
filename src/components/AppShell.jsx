import { Navigate, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { STATUS_AR, slaSince } from "../lib/helpers";

/* ---------- Route guard ---------- */
export function ProtectedRoute({ children, role }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <div className="center-screen muted">جارٍ التحميل…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (profile && profile.status !== "active") {
    // pending / rejected users shouldn't be inside the app
    return <Navigate to="/login" replace />;
  }
  if (role && profile?.role !== role) {
    return <Navigate to={profile?.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }
  return children;
}

/* ---------- App shell (sidebar + topbar) ---------- */
export function AppShell({ title, nav, children }) {
  const { displayName, role, campaign, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const doSignOut = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };
  return (
    <div className="shell">
      {menuOpen && <div className="side-backdrop" onClick={() => setMenuOpen(false)} />}
      <aside className={"side" + (menuOpen ? " open" : "")}>
        <div className="brand">
          <div className="emblem">✦</div>
          <div>
            <b>بوابة تسجيل العمرة</b>
            <span>{role === "admin" ? "لوحة الإدارة" : "بوابة الحملة"}</span>
          </div>
        </div>
        <nav>
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end onClick={() => setMenuOpen(false)} className={({ isActive }) => (isActive ? "active" : "")}>
              <span>{n.icon}</span>
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="who">
          <b>{displayName}</b>
          {campaign ? <span>{campaign.campaign_name}</span> : <span>{role === "admin" ? "مدير النظام" : ""}</span>}
          <div style={{ marginTop: 10 }}>
            <button className="btn btn-ghost btn-sm" onClick={doSignOut}>تسجيل الخروج</button>
          </div>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <div className="topbar-start">
            <button className="menu-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="القائمة">☰</button>
            <div className="pagetitle">{title}</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={doSignOut}>خروج</button>
        </div>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Status badge ---------- */
export function StatusBadge({ status }) {
  return <span className={`badge b-${status}`}>{STATUS_AR[status] || status}</span>;
}

/* ---------- SLA timer (auto-updates) ---------- */
export function SlaTimer({ since }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 60000);
    return () => clearInterval(t);
  }, []);
  const { text, level } = slaSince(since);
  return <span className={`timer ${level}`}>منذ {text}</span>;
}
