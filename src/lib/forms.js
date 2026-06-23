// Builds the dynamic "بيانات الرحلة" field list based on
// trip_mode (road|air) and destination (makkah|madinah|both).
// Field types: text | number | date | time | file
// "computed" total_passengers = males + females + children (read-only)

const f = (key, label, type = "text", opts = {}) => ({
  key, label, type, required: opts.required !== false, ...opts,
});

export function buildTripForm(mode, destination) {
  const showMakkah = destination === "makkah" || destination === "both";
  const showMadinah = destination === "madinah" || destination === "both";
  const fields = [];

  // Hotels
  if (showMakkah) fields.push(f("hotel_makkah", "اسم الفندق بمكة المكرمة"));
  if (showMadinah) fields.push(f("hotel_madinah", "اسم الفندق بالمدينة المنورة"));
  fields.push(f("housing_contract", "يرجى إرفاق نسخة من عقد السكن", "file"));

  if (mode === "road") {
    fields.push(f("travel_date", "تاريخ السفر", "date"));
    fields.push(f("travel_time", "وقت السفر", "time"));
    fields.push(f("return_date", "تاريخ العودة", "date"));
    fields.push(f("return_time", "وقت العودة", "time"));
    fields.push(f("bus_type", "نوع الحافلة"));
    fields.push(f("bus_color", "لون الحافلة"));
    fields.push(f("bus_model", "موديل الحافلة"));
    fields.push(f("bus_number", "رقم الحافلة"));
    fields.push(f("transport_contract", "يرجى إرفاق عقد المواصلات", "file"));
    fields.push(f("males_count", "عدد الذكور", "number"));
    fields.push(f("females_count", "عدد الإناث", "number"));
    fields.push(f("children_count", "عدد الأطفال", "number"));
    fields.push(f("total_passengers", "مجموع الركاب", "number", { computed: true }));
    fields.push(f("manifest", "يرجى إرفاق كشف الركاب مختوماً من شركة التأمين (المنافيست)", "file"));
    fields.push(f("bus_supervisor_name", "اسم مشرف الحافلة"));
    fields.push(f("bus_supervisor_phone", "رقم التواصل مع مشرف الحافلة"));
    fields.push(f("supervisor_authorization", "نسخة من توكيل مشرف الحافلة مصدق من الإدارة", "file"));
  } else {
    fields.push(f("airline", "اسم شركة الطيران"));
    fields.push(f("departure_date", "تاريخ المغادرة", "date"));
    fields.push(f("departure_time", "وقت المغادرة", "time"));
    fields.push(f("flight_number_out", "رقم الرحلة (المغادرة)"));
    fields.push(f("return_date", "تاريخ العودة", "date"));
    fields.push(f("return_time", "وقت العودة", "time"));
    fields.push(f("flight_number_return", "رقم الرحلة (العودة)"));
    fields.push(f("tickets", "نسخة من التذاكر", "file"));
    fields.push(f("males_count", "عدد الذكور", "number"));
    fields.push(f("females_count", "عدد الإناث", "number"));
    fields.push(f("children_count", "عدد الأطفال", "number"));
    fields.push(f("total_passengers", "مجموع الركاب", "number", { computed: true }));
    fields.push(f("manifest", "يرجى إرفاق كشف الركاب مختوماً من شركة التأمين (المنافيست)", "file"));
    fields.push(f("trip_supervisor_name", "اسم مشرف الرحلة"));
    fields.push(f("trip_supervisor_phone", "رقم التواصل مع مشرف الرحلة"));
  }
  return fields;
}

export const UPLOAD_HINT = "حتى 5 ملفات مدعومة. الحد الأقصى 10 ميجابايت لكل ملف.";
export const MAX_FILES = 5;
export const MAX_SIZE = 10 * 1024 * 1024;
