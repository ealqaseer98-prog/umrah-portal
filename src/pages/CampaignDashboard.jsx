import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import { AppShell, StatusBadge } from "../components/AppShell";
import { DEST_AR, MODE_AR, fmtDateTime, isCompleted } from "../lib/helpers";

const NAV = [
  { to: "/dashboard", label: "الرئيسية", icon: "▣" },
  { to: "/dashboard/new", label: "طلب جديد", icon: "＋" },
];

export default function CampaignDashboard() {
  const { campaign } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("active");
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("requests").select("*").order("created_at", { ascending: false });
      setRows(data || []);
      setLoading(false);
    })();
  }, []);

  const stats = useMemo(() => {
    const s = { total: rows.length, active: 0, returned: 0, approved: 0, rejected: 0 };
    rows.forEach((r) => {
      if (r.status === "submitted" || r.status === "under_review") s.active++;
      else if (r.status === "returned") s.returned++;
      else if (r.status === "approved") s.approved++;
      else if (r.status === "rejected") s.rejected++;
    });
    return s;
  }, [rows]);

  const filtered = useMemo(() => {
    let list = rows;
    if (tab === "active") list = rows.filter((r) => r.status === "submitted" || r.status === "under_review");
    else if (tab === "returned") list = rows.filter((r) => r.status === "returned");
    else list = rows.filter((r) => isCompleted(r.status));
    if (q.trim()) list = list.filter((r) => r.app_number.includes(q.trim()));
    return list;
  }, [rows, tab, q]);

  return (
    <AppShell title="لوحة الحملة" nav={NAV}>
      <div className="stats">
        <div className="stat"><b>{stats.total}</b><span>إجمالي الطلبات</span></div>
        <div className="stat red"><b>{stats.active}</b><span>قيد المعالجة</span></div>
        <div className="stat"><b>{stats.returned}</b><span>بحاجة لتعديل</span></div>
        <div className="stat"><b>{stats.approved}</b><span>موافق عليها</span></div>
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 12, flexWrap: "wrap" }}>
          <h3 style={{ margin: 0 }}>طلبات العمرة وزيارة المدينة</h3>
          <div style={{ display: "flex", gap: 10 }}>
            <input className="" style={{ height: 40, border: "1.5px solid var(--line)", borderRadius: 9, padding: "0 12px" }}
              placeholder="تتبع برقم الطلب…" value={q} onChange={(e) => setQ(e.target.value)} />
            <Link className="btn btn-red btn-sm" to="/dashboard/new">＋ طلب جديد</Link>
          </div>
        </div>

        <div className="tabs">
          <button className={tab === "active" ? "on" : ""} onClick={() => setTab("active")}>قيد المعالجة</button>
          <button className={tab === "returned" ? "on" : ""} onClick={() => setTab("returned")}>بحاجة لتعديل</button>
          <button className={tab === "completed" ? "on" : ""} onClick={() => setTab("completed")}>مكتملة</button>
        </div>

        {loading ? <div className="empty">جارٍ التحميل…</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>رقم الطلب</th><th>الوجهة</th><th>النوع</th><th>الحالة</th><th>تاريخ التقديم</th><th></th>
              </tr></thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="appno">{r.app_number}</td>
                    <td>{DEST_AR[r.destination]}</td>
                    <td>{MODE_AR[r.trip_mode]}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{fmtDateTime(r.submitted_at)}</td>
                    <td><Link className="linkbtn" to={`/dashboard/request/${r.id}`}>عرض</Link></td>
                  </tr>
                ))}
                {filtered.length === 0 && <tr><td colSpan={6} className="empty">لا توجد طلبات</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
