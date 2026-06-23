import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import { AppShell, StatusBadge } from "../components/AppShell";
import { TripDetails, DocumentsList, HistoryTimeline } from "../components/RequestParts";
import { buildTripForm } from "../lib/forms";
import { DEST_AR, MODE_AR, fmtDateTime, logActivity } from "../lib/helpers";

const NAV = [
  { to: "/dashboard", label: "الرئيسية", icon: "▣" },
  { to: "/dashboard/new", label: "طلب جديد", icon: "＋" },
];

export default function RequestView() {
  const { id } = useParams();
  const { user, profile, campaign, displayName } = useAuth();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [docs, setDocs] = useState([]);
  const [activity, setActivity] = useState([]);
  const [reply, setReply] = useState("");
  const [editing, setEditing] = useState(false);
  const [editValues, setEditValues] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const { data: r } = await supabase.from("requests").select("*").eq("id", id).single();
    setRequest(r);
    setEditValues(r?.data || {});
    const { data: d } = await supabase.from("request_documents").select("*").eq("request_id", id);
    setDocs(d || []);
    const { data: a } = await supabase.from("request_activity").select("*").eq("request_id", id).order("created_at", { ascending: true });
    setActivity(a || []);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const actor = { id: user.id, name: displayName, role: profile.role };

  const sendReply = async () => {
    if (!reply.trim()) return;
    setBusy(true);
    await logActivity({ requestId: id, actor, type: "comment", comment: reply.trim() });
    setReply("");
    await load();
    setBusy(false);
  };

  const resubmit = async () => {
    setErr(""); setBusy(true);
    try {
      const { error } = await supabase.from("requests")
        .update({ data: editValues, status: "submitted", updated_at: new Date().toISOString(), admin_comment: null })
        .eq("id", id);
      if (error) throw error;
      await logActivity({ requestId: id, actor, type: "status", action: "edited", comment: "تم تعديل الطلب وإعادة إرساله" });
      setEditing(false);
      await load();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  if (!request) return <AppShell title="تفاصيل الطلب" nav={NAV}><div className="empty">جارٍ التحميل…</div></AppShell>;

  const editFields = buildTripForm(request.trip_mode, request.destination).filter((f) => f.type !== "file" && !f.computed);

  return (
    <AppShell title={`طلب ${request.app_number}`} nav={NAV}>
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 520px", minWidth: 0 }}>
          {err && <div className="error">{err}</div>}

          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div className="appno" style={{ fontSize: 18 }}>{request.app_number}</div>
                <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                  {MODE_AR[request.trip_mode]} · {DEST_AR[request.destination]} · {fmtDateTime(request.submitted_at)}
                </div>
              </div>
              <StatusBadge status={request.status} />
            </div>
          </div>

          {request.status === "returned" && request.admin_comment && (
            <div className="notice"><b>ملاحظة الإدارة: </b>{request.admin_comment}</div>
          )}

          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>بيانات الرحلة</h3>
              {request.status === "returned" && !editing && (
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>تعديل وإعادة الإرسال</button>
              )}
            </div>
            {!editing ? (
              <TripDetails request={request} />
            ) : (
              <>
                <div className="grid2">
                  {editFields.map((f) => (
                    <div className="field" key={f.key}>
                      <label>{f.label}</label>
                      <input type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "time" ? "time" : "text"}
                        value={editValues[f.key] || ""} onChange={(e) => setEditValues((s) => ({ ...s, [f.key]: e.target.value }))} />
                    </div>
                  ))}
                </div>
                <div className="row-actions">
                  <button className="btn btn-red" onClick={resubmit} disabled={busy}>{busy ? "جارٍ الإرسال…" : "حفظ وإعادة الإرسال"}</button>
                  <button className="btn btn-ghost" onClick={() => { setEditing(false); setEditValues(request.data || {}); }}>إلغاء</button>
                </div>
              </>
            )}
          </div>

          <div className="card">
            <h3>المستندات</h3>
            <DocumentsList docs={docs} />
          </div>
        </div>

        <div style={{ flex: "0 0 360px", maxWidth: "100%" }}>
          <div className="card" style={{ marginBottom: 16 }}>
            <h3>سجل الطلب</h3>
            <HistoryTimeline items={activity} />
          </div>
          {(request.status === "returned" || request.status === "under_review" || request.status === "submitted") && (
            <div className="card">
              <h3>الرد على الإدارة</h3>
              <div className="field">
                <textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="اكتب ردك أو استفسارك للإدارة…" />
              </div>
              <button className="btn btn-red btn-block" onClick={sendReply} disabled={busy || !reply.trim()}>إرسال الرد</button>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
