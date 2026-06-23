import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import { AppShell, StatusBadge, SlaTimer } from "../components/AppShell";
import { TripDetails, DocumentsList, HistoryTimeline } from "../components/RequestParts";
import { DEST_AR, MODE_AR, fmtDateTime, isCompleted, logActivity } from "../lib/helpers";

const NAV = [
  { to: "/admin", label: "الرئيسية", icon: "▣" },
  { to: "/admin/registrations", label: "طلبات الحسابات", icon: "◍" },
  { to: "/admin/campaigns", label: "الحملات", icon: "▤" },
];

export default function AdminReview() {
  const { id } = useParams();
  const { user, profile, displayName } = useAuth();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [docs, setDocs] = useState([]);
  const [activity, setActivity] = useState([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const { data: r } = await supabase.from("requests").select("*").eq("id", id).single();
    setRequest(r);
    if (r?.campaign_id) {
      const { data: c } = await supabase.from("campaigns").select("*").eq("id", r.campaign_id).single();
      setCampaign(c);
    }
    const { data: d } = await supabase.from("request_documents").select("*").eq("request_id", id);
    setDocs(d || []);
    const { data: a } = await supabase.from("request_activity").select("*").eq("request_id", id).order("created_at", { ascending: true });
    setActivity(a || []);
    // auto-move submitted -> under_review on open
    if (r && r.status === "submitted") {
      await supabase.from("requests").update({ status: "under_review" }).eq("id", id);
      setRequest({ ...r, status: "under_review" });
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const actor = { id: user.id, name: displayName, role: profile.role };

  const decide = async (kind) => {
    setErr("");
    if (kind === "returned" && !comment.trim()) {
      setErr("الملاحظة إلزامية عند إعادة الطلب للحملة للتعديل.");
      return;
    }
    const labels = { approved: "الموافقة على الطلب", rejected: "رفض الطلب", returned: "إعادة الطلب للتعديل" };
    if (!confirm(`${labels[kind]}؟`)) return;
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const patch = {
        status: kind,
        reviewed_by: user.id,
        reviewed_at: now,
        admin_comment: kind === "returned" ? comment.trim() : null,
      };
      if (kind === "approved" || kind === "rejected") patch.completed_at = now;
      const { error } = await supabase.from("requests").update(patch).eq("id", id);
      if (error) throw error;

      await logActivity({
        requestId: id, actor, type: "status", action: kind,
        comment: comment.trim() || null,
      });
      navigate("/admin", { replace: true });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  if (!request) return <AppShell title="مراجعة الطلب" nav={NAV}><div className="empty">جارٍ التحميل…</div></AppShell>;
  const locked = isCompleted(request.status);

  return (
    <AppShell title={`مراجعة الطلب ${request.app_number}`} nav={NAV}>
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 540px", minWidth: 0 }}>
          {err && <div className="error">{err}</div>}

          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div className="appno" style={{ fontSize: 18 }}>{request.app_number}</div>
                <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                  {MODE_AR[request.trip_mode]} · {DEST_AR[request.destination]} · {fmtDateTime(request.submitted_at)}
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                {!locked && <SlaTimer since={request.submitted_at} />}
                <StatusBadge status={request.status} />
              </div>
            </div>
          </div>

          {campaign && (
            <div className="card" style={{ marginBottom: 16 }}>
              <h3>بيانات الحملة</h3>
              <div className="dl">
                <div className="it"><div className="k">اسم الحملة</div><div className="v">{campaign.campaign_name}</div></div>
                <div className="it"><div className="k">صاحب الحملة</div><div className="v">{campaign.owner_name}</div></div>
                <div className="it"><div className="k">رقم الرخصة</div><div className="v">{campaign.license_number}</div></div>
                <div className="it"><div className="k">أرقام التواصل</div><div className="v">{campaign.contact_numbers}</div></div>
              </div>
            </div>
          )}

          <div className="card" style={{ marginBottom: 16 }}>
            <h3>بيانات الرحلة</h3>
            <TripDetails request={request} />
          </div>

          <div className="card">
            <h3>المستندات</h3>
            <DocumentsList docs={docs} />
          </div>
        </div>

        <div style={{ flex: "0 0 360px", maxWidth: "100%" }}>
          {!locked && (
            <div className="card" style={{ marginBottom: 16 }}>
              <h3>قرار المراجعة</h3>
              <div className="field">
                <label>ملاحظة <span className="muted">(إلزامية عند الإعادة للتعديل)</span></label>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="اكتب ملاحظتك للحملة…" />
              </div>
              <button className="btn btn-green btn-block" style={{ marginBottom: 10 }} disabled={busy} onClick={() => decide("approved")}>✓ موافقة</button>
              <button className="btn btn-ghost btn-block" style={{ marginBottom: 10, color: "#7e22ce", borderColor: "#e9d5ff" }} disabled={busy} onClick={() => decide("returned")}>↩ إعادة للتعديل</button>
              <button className="btn btn-red btn-block" disabled={busy} onClick={() => decide("rejected")}>✕ رفض الطلب</button>
            </div>
          )}
          <div className="card">
            <h3>سجل الطلب</h3>
            <HistoryTimeline items={activity} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
