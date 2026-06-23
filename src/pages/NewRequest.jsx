import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import { AppShell } from "../components/AppShell";
import FileUpload from "../components/FileUpload";
import { buildTripForm } from "../lib/forms";
import { DEST_AR, MODE_AR, logActivity } from "../lib/helpers";

const NAV = [
  { to: "/dashboard", label: "الرئيسية", icon: "▣" },
  { to: "/dashboard/new", label: "طلب جديد", icon: "＋" },
];

export default function NewRequest() {
  const { user, profile, campaign, displayName } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("");        // road | air
  const [dest, setDest] = useState("");        // makkah | madinah | both
  const [step, setStep] = useState(1);
  const [values, setValues] = useState({});
  const [files, setFiles] = useState({});      // { fieldKey: File[] }
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const fields = useMemo(() => (mode && dest ? buildTripForm(mode, dest) : []), [mode, dest]);

  const setVal = (k, v) => setValues((s) => ({ ...s, [k]: v }));
  const total = useMemo(() => {
    const m = Number(values.males_count || 0), f = Number(values.females_count || 0), c = Number(values.children_count || 0);
    return m + f + c;
  }, [values.males_count, values.females_count, values.children_count]);

  const startForm = () => {
    if (!mode || !dest) { setErr("يرجى اختيار نوع الرحلة والوجهة."); return; }
    setErr(""); setStep(2);
  };

  const validate = () => {
    for (const fld of fields) {
      if (!fld.required) continue;
      if (fld.computed) continue;
      if (fld.type === "file") {
        if (!(files[fld.key] && files[fld.key].length)) return `يرجى إرفاق: ${fld.label}`;
      } else if (!String(values[fld.key] ?? "").trim()) {
        return `يرجى تعبئة: ${fld.label}`;
      }
    }
    return null;
  };

  const submit = async () => {
    const v = validate();
    if (v) { setErr(v); window.scrollTo(0, 0); return; }
    if (!campaign) { setErr("حسابكم غير مرتبط بحملة. يرجى التواصل مع الإدارة."); return; }
    setErr(""); setBusy(true);
    try {
      const data = { ...values, total_passengers: total };
      // remove file keys from data (stored separately)
      fields.filter((f) => f.type === "file").forEach((f) => delete data[f.key]);

      const { data: reqRow, error } = await supabase.from("requests").insert({
        campaign_id: campaign.id,
        created_by: user.id,
        trip_mode: mode,
        destination: dest,
        status: "submitted",
        data,
      }).select().single();
      if (error) throw error;

      // upload files
      for (const fld of fields.filter((f) => f.type === "file")) {
        const list = files[fld.key] || [];
        for (const file of list) {
          const path = `${campaign.id}/${reqRow.id}/${fld.key}/${Date.now()}-${file.name}`;
          const { error: upErr } = await supabase.storage.from("umrah-docs").upload(path, file);
          if (upErr) throw upErr;
          await supabase.from("request_documents").insert({
            request_id: reqRow.id, field_key: fld.key, file_path: path, file_name: file.name, uploaded_by: user.id,
          });
        }
      }

      await logActivity({
        requestId: reqRow.id,
        actor: { id: user.id, name: displayName, role: profile.role },
        type: "status", action: "submitted",
        comment: "تم إنشاء الطلب وإرساله للمراجعة",
      });

      navigate(`/dashboard/request/${reqRow.id}`, { replace: true });
    } catch (e) {
      setErr(e.message || "حدث خطأ أثناء الإرسال.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title="طلب عمرة / زيارة المدينة جديد" nav={NAV}>
      {err && <div className="error">{err}</div>}

      {/* campaign auto-filled summary */}
      {campaign && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>بيانات الحملة (تلقائية)</h3>
          <div className="dl">
            <div className="it"><div className="k">اسم الحملة</div><div className="v">{campaign.campaign_name}</div></div>
            <div className="it"><div className="k">اسم صاحب الحملة</div><div className="v">{campaign.owner_name}</div></div>
            <div className="it"><div className="k">رقم الرخصة</div><div className="v">{campaign.license_number}</div></div>
            <div className="it"><div className="k">أرقام التواصل</div><div className="v">{campaign.contact_numbers}</div></div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="card">
          <div className="form-section">نوع الرحلة</div>
          <div className="choice" style={{ marginBottom: 18 }}>
            {["road", "air"].map((m) => (
              <div key={m} className={`opt ${mode === m ? "sel" : ""}`} onClick={() => setMode(m)}>{MODE_AR[m]}</div>
            ))}
          </div>
          <div className="form-section">الوجهة</div>
          <div className="choice">
            {["makkah", "madinah", "both"].map((d) => (
              <div key={d} className={`opt ${dest === d ? "sel" : ""}`} onClick={() => setDest(d)}>{DEST_AR[d]}</div>
            ))}
          </div>
          <div className="row-actions">
            <button className="btn btn-red" onClick={startForm}>متابعة</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="form-section" style={{ margin: 0 }}>بيانات الرحلة — {MODE_AR[mode]} · {DEST_AR[dest]}</div>
            <button className="btn btn-ghost btn-sm" onClick={() => setStep(1)}>تغيير</button>
          </div>
          <div className="grid2" style={{ marginTop: 14 }}>
            {fields.map((fld) => {
              if (fld.type === "file") {
                return (
                  <div className="field" key={fld.key} style={{ gridColumn: "1 / -1" }}>
                    <label>{fld.label}{fld.required && <span className="req">*</span>}</label>
                    <FileUpload value={files[fld.key] || []} onChange={(v) => setFiles((s) => ({ ...s, [fld.key]: v }))} />
                  </div>
                );
              }
              if (fld.computed) {
                return (
                  <div className="field" key={fld.key}>
                    <label>{fld.label}</label>
                    <input value={total} readOnly />
                  </div>
                );
              }
              return (
                <div className="field" key={fld.key}>
                  <label>{fld.label}{fld.required && <span className="req">*</span>}</label>
                  <input type={fld.type === "number" ? "number" : fld.type === "date" ? "date" : fld.type === "time" ? "time" : "text"}
                    value={values[fld.key] || ""} onChange={(e) => setVal(fld.key, e.target.value)} />
                </div>
              );
            })}
          </div>
          <div className="row-actions">
            <button className="btn btn-red" onClick={submit} disabled={busy}>{busy ? "جارٍ الإرسال…" : "إرسال الطلب للمراجعة"}</button>
            <button className="btn btn-ghost" onClick={() => navigate("/dashboard")} disabled={busy}>إلغاء</button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
