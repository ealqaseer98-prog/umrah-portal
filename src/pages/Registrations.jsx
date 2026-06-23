import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { AppShell } from "../components/AppShell";
import { fmtDateTime } from "../lib/helpers";

const NAV = [
  { to: "/admin", label: "الرئيسية", icon: "▣" },
  { to: "/admin/registrations", label: "طلبات الحسابات", icon: "◍" },
  { to: "/admin/campaigns", label: "الحملات", icon: "▤" },
];

export default function Registrations() {
  const [regs, setRegs] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    const { data: pend } = await supabase.from("profiles").select("*")
      .eq("role", "campaign").eq("status", "pending").order("created_at", { ascending: true });
    setRegs(pend || []);
    const { data: camps } = await supabase.from("campaigns").select("*");
    setCampaigns(camps || []);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const matchFor = (lic) => campaigns.find((c) => c.license_number?.trim() === lic?.trim());

  const approve = async (reg) => {
    const match = matchFor(reg.license_number);
    if (!match) { alert("لا يوجد ملف حملة بنفس رقم الترخيص. يرجى إنشاء ملف الحملة أولاً."); return; }
    if (!confirm(`الموافقة على الحساب وربطه بحملة: ${match.campaign_name}؟`)) return;
    setBusyId(reg.id);
    await supabase.from("profiles").update({ status: "active", campaign_id: match.id }).eq("id", reg.id);
    await load();
    setBusyId(null);
  };

  const reject = async (reg) => {
    const reason = prompt("سبب الرفض (اختياري):", "");
    if (reason === null) return;
    setBusyId(reg.id);
    await supabase.from("profiles").update({ status: "rejected", reject_reason: reason || null }).eq("id", reg.id);
    await load();
    setBusyId(null);
  };

  return (
    <AppShell title="طلبات إنشاء الحسابات" nav={NAV}>
      <div className="card">
        <h3>طلبات بانتظار الموافقة</h3>
        {loading ? <div className="empty">جارٍ التحميل…</div> : regs.length === 0 ? (
          <div className="empty">لا توجد طلبات معلّقة</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>الاسم</th><th>البريد</th><th>الجوال</th><th>الحملة</th>
                <th>رقم الترخيص</th><th>المنصب</th><th>الربط</th><th>التاريخ</th><th></th>
              </tr></thead>
              <tbody>
                {regs.map((reg) => {
                  const match = matchFor(reg.license_number);
                  return (
                    <tr key={reg.id}>
                      <td>{reg.first_name} {reg.last_name}</td>
                      <td>{reg.email}</td>
                      <td style={{ direction: "ltr" }}>{reg.phone}</td>
                      <td>{reg.campaign_name_input}</td>
                      <td>{reg.license_number}</td>
                      <td>{reg.position}</td>
                      <td>{match ? <span className="badge b-active">{match.campaign_name}</span>
                        : <span className="badge b-rejected">لا يوجد ملف</span>}</td>
                      <td>{fmtDateTime(reg.created_at)}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <button className="btn btn-green btn-sm" disabled={busyId === reg.id || !match} onClick={() => approve(reg)}>قبول</button>{" "}
                        <button className="btn btn-ghost btn-sm" disabled={busyId === reg.id} onClick={() => reject(reg)}>رفض</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="hint" style={{ marginTop: 12 }}>
          لا يوجد ملف حملة مطابق لرقم الترخيص؟ <Link className="linkbtn" to="/admin/campaigns">أنشئ ملف الحملة أولاً</Link>.
        </div>
      </div>
    </AppShell>
  );
}
