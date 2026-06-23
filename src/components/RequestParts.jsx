import { supabase } from "../supabaseClient";
import { buildTripForm } from "../lib/forms";
import { fmtDateTime, STATUS_AR } from "../lib/helpers";

async function openDoc(path) {
  const { data, error } = await supabase.storage.from("umrah-docs").createSignedUrl(path, 60);
  if (error) { alert("تعذّر فتح الملف."); return; }
  window.open(data.signedUrl, "_blank");
}

export function TripDetails({ request }) {
  const fields = buildTripForm(request.trip_mode, request.destination).filter((f) => f.type !== "file");
  const d = request.data || {};
  return (
    <div className="dl">
      {fields.map((f) => (
        <div className="it" key={f.key}>
          <div className="k">{f.label}</div>
          <div className="v">{d[f.key] ?? "—"}</div>
        </div>
      ))}
    </div>
  );
}

export function DocumentsList({ docs }) {
  if (!docs?.length) return <div className="empty">لا توجد مستندات</div>;
  // group by field_key
  const groups = {};
  docs.forEach((doc) => { (groups[doc.field_key] = groups[doc.field_key] || []).push(doc); });
  const labelFor = (key) => {
    // try to find label from any form variant
    const all = [...buildTripForm("road", "both"), ...buildTripForm("air", "both")];
    return all.find((f) => f.key === key)?.label || key;
  };
  return (
    <div>
      {Object.entries(groups).map(([key, list]) => (
        <div key={key} style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12.5, color: "var(--mut)", marginBottom: 6, fontWeight: 700 }}>{labelFor(key)}</div>
          {list.map((doc) => (
            <div className="docchip" key={doc.id}>
              <span>{doc.file_name}</span>
              <span className="linkbtn" style={{ cursor: "pointer" }} onClick={() => openDoc(doc.file_path)}>عرض / تحميل</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function HistoryTimeline({ items }) {
  if (!items?.length) return <div className="empty">لا يوجد سجل بعد</div>;
  const actionAr = {
    submitted: "إرسال الطلب", returned: "إعادة للتعديل", approved: "الموافقة على الطلب",
    rejected: "رفض الطلب", edited: "تعديل الطلب", created: "إنشاء الطلب",
  };
  return (
    <div className="timeline">
      {items.map((it) => (
        <div className="tl" key={it.id}>
          <div className="dot" />
          <div className="body">
            <div className="h">
              {it.type === "comment" ? "تعليق" : (actionAr[it.action] || it.action || "تحديث")}
              {" — "}{it.actor_name}{it.actor_role === "admin" ? " (الإدارة)" : " (الحملة)"}
            </div>
            <div className="m">{fmtDateTime(it.created_at)}</div>
            {it.comment && <div className="c">{it.comment}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}
