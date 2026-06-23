import { supabase } from "../supabaseClient";

// ---- Arabic labels -------------------------------------------------
export const STATUS_AR = {
  submitted: "بانتظار المراجعة",
  under_review: "قيد المراجعة",
  returned: "أُعيد للتعديل",
  approved: "موافق عليه",
  rejected: "مرفوض",
};
export const MODE_AR = { road: "بر", air: "جو" };
export const DEST_AR = { makkah: "مكة المكرمة فقط", madinah: "المدينة المنورة فقط", both: "مكة والمدينة" };

export const isCompleted = (s) => s === "approved" || s === "rejected";
export const isPendingAdmin = (s) => s === "submitted" || s === "under_review";

// ---- formatting ----------------------------------------------------
export function fmtDateTime(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  return d.toLocaleString("ar-BH", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
}
export function fmtDate(ts) {
  if (!ts) return "—";
  return new Date(ts).toLocaleDateString("ar-BH", { year: "numeric", month: "2-digit", day: "2-digit" });
}

// ---- SLA timer -----------------------------------------------------
// returns { text, level } ; level: ok | orange | red
export function slaSince(ts) {
  if (!ts) return { text: "—", level: "ok" };
  const ms = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const text = h > 0 ? `${h} س ${m} د` : `${m} د`;
  let level = "ok";
  if (mins >= 120) level = "red";
  else if (mins >= 60) level = "orange";
  return { text, level };
}

// minutes between two timestamps
export function minutesBetween(a, b) {
  if (!a || !b) return null;
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);
}
export function fmtDuration(mins) {
  if (mins == null) return "—";
  if (mins < 60) return `${mins} دقيقة`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} س ${m} د` : `${h} ساعة`;
}

// ---- activity log helper ------------------------------------------
export async function logActivity({ requestId, actor, type, action = null, comment = null }) {
  await supabase.from("request_activity").insert({
    request_id: requestId,
    actor_id: actor?.id,
    actor_name: actor?.name,
    actor_role: actor?.role,
    type,
    action,
    comment,
  });
}
