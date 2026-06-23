import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { AppShell, StatusBadge, SlaTimer } from "../components/AppShell";
import { DEST_AR, MODE_AR, fmtDateTime, isCompleted, isPendingAdmin, minutesBetween, fmtDuration } from "../lib/helpers";

const NAV = [
  { to: "/admin", label: "الرئيسية", icon: "▣" },
  { to: "/admin/registrations", label: "طلبات الحسابات", icon: "◍" },
  { to: "/admin/campaigns", label: "الحملات", icon: "▤" },
];

export default function AdminDashboard() {
  const [rows, setRows] = useState([]);
  const [pendingRegs, setPendingRegs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("requests").select("*").order("submitted_at", { ascending: true });
      setRows(data || []);
      const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true })
        .eq("role", "campaign").eq("status", "pending");
      setPendingRegs(count || 0);
      setLoading(false);
    })();
  }, []);

  const stats = useMemo(() => {
    const s = { total: rows.length, pending: 0, approved: 0, rejected: 0 };
    rows.forEach((r) => {
      if (isPendingAdmin(r.status)) s.pending++;
      else if (r.status === "approved") s.approved++;
      else if (r.status === "rejected") s.rejected++;
    });
    return s;
  }, [rows]);

  const kpi = useMemo(() => {
    const now = new Date();
    const mins = [];
    rows.forEach((r) => {
      if (isCompleted(r.status) && r.completed_at) {
        const c = new Date(r.completed_at);
        if (c.getMonth() === now.getMonth() && c.getFullYear() === now.getFullYear()) {
          const m = minutesBetween(r.submitted_at, r.completed_at);
          if (m != null) mins.push(m);
        }
      }
    });
    if (!mins.length) return { avg: null, count: 0 };
    return { avg: Math.round(mins.reduce((a, b) => a + b, 0) / mins.length), count: mins.length };
  }, [rows]);

  const filtered = useMemo(() => {
    let list = tab === "pending" ? rows.filter((r) => isPendingAdmin(r.status))
      : tab === "returned" ? rows.filter((r) => r.status === "returned")
      : rows.filter((r) => isCompleted(r.status));
    if (q.trim()) list = list.filter((r) => r.app_number.includes(q.trim()));
    return list;
  }, [rows, tab, q]);

  return (
    <AppShell title="لوحة الإدارة" nav={NAV}>
      <div className="stats">
        <div className="stat"><b>{stats.total}</b><span>إجمالي الطلبات</span></div>
        <div className="stat red"><b>{stats.pending}</b><span>بانتظار المراجعة</span></div>
        <div className="stat"><b>{stats.approved}</b><span>موافق عليها</span></div>
        <div className="stat"><b>{stats.rejected}</b><span>مرفوضة</span></div>
      </div>

      <div className="stats" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <div className="kpi">
          <b>{kpi.avg != null ? fmtDuration(kpi.avg) : "—"}</b>
          <span>متوسط زمن إنجاز الطلب هذا الشهر ({kpi.count} طلب)</span>
        </div>
        <Link to="/admin/registrations" className="kpi" style={{ background: "linear-gradient(135deg,#CE1126,#A50E1F)" }}>
          <b>{pendingRegs}</b>
          <span>طلبات إنشاء حسابات بانتظار الموافقة ←</span>
        </Link>
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 12, flexWrap: "wrap" }}>
          <h3 style={{ margin: 0 }}>الطلبات</h3>
          <input style={{ height: 40, border: "1.5px solid var(--line)", borderRadius: 9, padding: "0 12px" }}
            placeholder="بحث برقم الطلب…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="tabs">
          <button className={tab === "pending" ? "on" : ""} onClick={() => setTab("pending")}>بانتظار المراجعة</button>
          <button className={tab === "returned" ? "on" : ""} onClick={() => setTab("returned")}>معادة للحملة</button>
          <button className={tab === "completed" ? "on" : ""} onClick={() => setTab("completed")}>مكتملة</button>
        </div>

        {loading ? <div className="empty">جارٍ التحميل…</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>رقم الطلب</th><th>الوجهة</th><th>النوع</th><th>الحالة</th>
                {tab === "pending" && <th>المدة</th>}
                <th>تاريخ التقديم</th><th></th>
              </tr></thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="appno">{r.app_number}</td>
                    <td>{DEST_AR[r.destination]}</td>
                    <td>{MODE_AR[r.trip_mode]}</td>
                    <td><StatusBadge status={r.status} /></td>
                    {tab === "pending" && <td><SlaTimer since={r.submitted_at} /></td>}
                    <td>{fmtDateTime(r.submitted_at)}</td>
                    <td><Link className="linkbtn" to={`/admin/review/${r.id}`}>مراجعة</Link></td>
                  </tr>
                ))}
                {filtered.length === 0 && <tr><td colSpan={tab === "pending" ? 7 : 6} className="empty">لا توجد طلبات</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
