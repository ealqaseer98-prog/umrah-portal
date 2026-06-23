import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import { AppShell } from "../components/AppShell";

const NAV = [
  { to: "/admin", label: "الرئيسية", icon: "▣" },
  { to: "/admin/registrations", label: "طلبات الحسابات", icon: "◍" },
  { to: "/admin/campaigns", label: "الحملات", icon: "▤" },
];

const EMPTY = {
  owner_name: "", campaign_name: "", license_number: "", contact_numbers: "",
  deputy1_name: "", deputy1_phone: "", deputy2_name: "", deputy2_phone: "",
};

export default function Campaigns() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const load = useCallback(async () => {
    const { data } = await supabase.from("campaigns").select("*").order("created_at", { ascending: false });
    setList(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      const { error } = await supabase.from("campaigns").insert({ ...form, created_by: user.id });
      if (error) {
        if (String(error.message).includes("duplicate")) throw new Error("رقم الرخصة مستخدم بالفعل.");
        throw error;
      }
      setForm(EMPTY); setShowForm(false); await load();
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };

  return (
    <AppShell title="الحملات" nav={NAV}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3 style={{ margin: 0 }}>ملفات الحملات</h3>
        <button className="btn btn-red btn-sm" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "إغلاق" : "＋ إنشاء ملف حملة"}
        </button>
      </div>

      {showForm && (
        <form className="card" style={{ marginBottom: 18 }} onSubmit={save}>
          <div className="form-section">بيانات الحملة</div>
          {err && <div className="error">{err}</div>}
          <div className="grid2">
            <div className="field"><label>اسم صاحب الحملة<span className="req">*</span></label>
              <input value={form.owner_name} onChange={set("owner_name")} required /></div>
            <div className="field"><label>اسم الحملة<span className="req">*</span></label>
              <input value={form.campaign_name} onChange={set("campaign_name")} required /></div>
            <div className="field"><label>رقم الرخصة<span className="req">*</span></label>
              <input value={form.license_number} onChange={set("license_number")} required /></div>
            <div className="field"><label>أرقام التواصل<span className="req">*</span></label>
              <input value={form.contact_numbers} onChange={set("contact_numbers")} required /></div>
            <div className="field"><label>اسم النائب الأول</label>
              <input value={form.deputy1_name} onChange={set("deputy1_name")} /></div>
            <div className="field"><label>رقم التواصل (النائب الأول)</label>
              <input value={form.deputy1_phone} onChange={set("deputy1_phone")} /></div>
            <div className="field"><label>اسم النائب الثاني</label>
              <input value={form.deputy2_name} onChange={set("deputy2_name")} /></div>
            <div className="field"><label>رقم التواصل (النائب الثاني)</label>
              <input value={form.deputy2_phone} onChange={set("deputy2_phone")} /></div>
          </div>
          <div className="row-actions">
            <button className="btn btn-red" disabled={busy}>{busy ? "جارٍ الحفظ…" : "حفظ ملف الحملة"}</button>
          </div>
        </form>
      )}

      <div className="card">
        {list.length === 0 ? <div className="empty">لا توجد حملات بعد</div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>اسم الحملة</th><th>صاحب الحملة</th><th>رقم الرخصة</th><th>أرقام التواصل</th><th></th></tr></thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id}>
                    <td className="appno">{c.campaign_name}</td>
                    <td>{c.owner_name}</td>
                    <td>{c.license_number}</td>
                    <td style={{ direction: "ltr" }}>{c.contact_numbers}</td>
                    <td><Link className="linkbtn" to={`/admin/campaign/${c.id}`}>عرض الملف</Link></td>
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
