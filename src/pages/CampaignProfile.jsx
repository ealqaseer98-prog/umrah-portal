import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { AppShell, StatusBadge } from "../components/AppShell";
import { DEST_AR, MODE_AR, fmtDateTime } from "../lib/helpers";

const NAV = [
  { to: "/admin", label: "الرئيسية", icon: "▣" },
  { to: "/admin/registrations", label: "طلبات الحسابات", icon: "◍" },
  { to: "/admin/campaigns", label: "الحملات", icon: "▤" },
];

export default function CampaignProfile() {
  const { id } = useParams();
  const [camp, setCamp] = useState(null);
  const [users, setUsers] = useState([]);
  const [reqs, setReqs] = useState([]);

  const load = useCallback(async () => {
    const { data: c } = await supabase.from("campaigns").select("*").eq("id", id).single();
    setCamp(c);
    const { data: u } = await supabase.from("profiles").select("*").eq("campaign_id", id);
    setUsers(u || []);
    const { data: r } = await supabase.from("requests").select("*").eq("campaign_id", id).order("created_at", { ascending: false });
    setReqs(r || []);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (!camp) return <AppShell title="ملف الحملة" nav={NAV}><div className="empty">جارٍ التحميل…</div></AppShell>;

  return (
    <AppShell title={`ملف الحملة — ${camp.campaign_name}`} nav={NAV}>
      <div className="card" style={{ marginBottom: 16 }}>
        <h3>بيانات الحملة</h3>
        <div className="dl">
          <div className="it"><div className="k">اسم الحملة</div><div className="v">{camp.campaign_name}</div></div>
          <div className="it"><div className="k">اسم صاحب الحملة</div><div className="v">{camp.owner_name}</div></div>
          <div className="it"><div className="k">رقم الرخصة</div><div className="v">{camp.license_number}</div></div>
          <div className="it"><div className="k">أرقام التواصل</div><div className="v">{camp.contact_numbers}</div></div>
          <div className="it"><div className="k">النائب الأول</div><div className="v">{camp.deputy1_name || "—"} {camp.deputy1_phone ? `· ${camp.deputy1_phone}` : ""}</div></div>
          <div className="it"><div className="k">النائب الثاني</div><div className="v">{camp.deputy2_name || "—"} {camp.deputy2_phone ? `· ${camp.deputy2_phone}` : ""}</div></div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>مستخدمو الحملة</h3>
        {users.length === 0 ? <div className="empty">لا يوجد مستخدمون</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>الاسم</th><th>البريد</th><th>الجوال</th><th>المنصب</th><th>الحالة</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.first_name} {u.last_name}</td>
                    <td>{u.email}</td>
                    <td style={{ direction: "ltr" }}>{u.phone}</td>
                    <td>{u.position}</td>
                    <td><span className={`badge b-${u.status}`}>{u.status === "active" ? "مفعّل" : u.status === "pending" ? "معلّق" : "مرفوض"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3>طلبات الحملة</h3>
        {reqs.length === 0 ? <div className="empty">لا توجد طلبات</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>رقم الطلب</th><th>الوجهة</th><th>النوع</th><th>الحالة</th><th>التاريخ</th><th></th></tr></thead>
              <tbody>
                {reqs.map((r) => (
                  <tr key={r.id}>
                    <td className="appno">{r.app_number}</td>
                    <td>{DEST_AR[r.destination]}</td>
                    <td>{MODE_AR[r.trip_mode]}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{fmtDateTime(r.submitted_at)}</td>
                    <td><Link className="linkbtn" to={`/admin/review/${r.id}`}>مراجعة</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
