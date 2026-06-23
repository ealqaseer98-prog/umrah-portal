import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";

const CODES = ["+973", "+966", "+971", "+965", "+974", "+968", "+962", "+20"];

export default function Register() {
  const [form, setForm] = useState({
    first_name: "", last_name: "", email: "", code: "+973", phone: "",
    password: "", confirm: "", campaign_name: "", license_number: "", position: "",
  });
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (form.password.length < 6) return setErr("كلمة المرور يجب ألا تقل عن 6 أحرف.");
    if (form.password !== form.confirm) return setErr("كلمتا المرور غير متطابقتين.");
    setBusy(true);
    try {
      const fullPhone = `${form.code} ${form.phone}`.trim();
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            first_name: form.first_name,
            last_name: form.last_name,
            phone: fullPhone,
            position: form.position,
            license_number: form.license_number,
            campaign_name: form.campaign_name,
          },
        },
      });
      if (error) {
        if (String(error.message).toLowerCase().includes("registered"))
          throw new Error("هذا البريد الإلكتروني مسجّل بالفعل.");
        throw new Error(error.message);
      }
      await supabase.auth.signOut(); // cannot access until admin approves
      setDone(true);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="auth-wrap">
        <div className="auth-top"><div className="emblem">✦</div>
          <div><h1>بوابة تسجيل العمرة</h1><p>نظام إدارة طلبات العمرة للحملات</p></div>
        </div>
        <div className="auth-body">
          <div className="auth-card" style={{ textAlign: "center" }}>
            <div className="auth-emblem" style={{ margin: "0 auto 16px" }}>✓</div>
            <h2>تم إرسال طلبكم</h2>
            <div className="success" style={{ marginTop: 12 }}>
              تم إرسال طلب إنشاء الحساب إلى الإدارة لمراجعته. لا يمكنكم تسجيل الدخول حتى تتم الموافقة على الطلب.
            </div>
            <Link className="btn btn-ghost btn-block" to="/login">العودة لتسجيل الدخول</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrap">
      <div className="auth-top"><div className="emblem">✦</div>
        <div><h1>بوابة تسجيل العمرة</h1><p>نظام إدارة طلبات العمرة للحملات</p></div>
      </div>
      <div className="auth-body">
        <form className="auth-card wide" onSubmit={submit}>
          <h2>إنشاء حساب حملة جديد</h2>
          <div className="sub">يُرسل الطلب إلى الإدارة للموافقة قبل تفعيل الحساب</div>
          {err && <div className="error">{err}</div>}
          <div className="grid2">
            <div className="field"><label>الاسم الأول<span className="req">*</span></label>
              <input value={form.first_name} onChange={set("first_name")} required /></div>
            <div className="field"><label>اسم العائلة<span className="req">*</span></label>
              <input value={form.last_name} onChange={set("last_name")} required /></div>
          </div>
          <div className="field"><label>البريد الإلكتروني<span className="req">*</span></label>
            <input type="email" value={form.email} onChange={set("email")} required /></div>
          <div className="field">
            <label>رقم الجوال<span className="req">*</span></label>
            <div style={{ display: "flex", gap: 8 }}>
              <select style={{ width: 110 }} value={form.code} onChange={set("code")}>
                {CODES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input style={{ flex: 1 }} value={form.phone} onChange={set("phone")} required placeholder="3000 0000" />
            </div>
          </div>
          <div className="grid2">
            <div className="field"><label>كلمة المرور<span className="req">*</span></label>
              <input type="password" value={form.password} onChange={set("password")} required /></div>
            <div className="field"><label>تأكيد كلمة المرور<span className="req">*</span></label>
              <input type="password" value={form.confirm} onChange={set("confirm")} required /></div>
          </div>
          <div className="field"><label>اسم الحملة<span className="req">*</span></label>
            <input value={form.campaign_name} onChange={set("campaign_name")} required /></div>
          <div className="grid2">
            <div className="field"><label>رقم الترخيص<span className="req">*</span></label>
              <input value={form.license_number} onChange={set("license_number")} required />
              <div className="hint">يُستخدم لربط حسابكم بملف الحملة لدى الإدارة</div></div>
            <div className="field"><label>المنصب<span className="req">*</span></label>
              <input value={form.position} onChange={set("position")} required /></div>
          </div>
          <button className="btn btn-red btn-block" disabled={busy}>{busy ? "جارٍ الإرسال…" : "إرسال طلب إنشاء الحساب"}</button>
          <div className="linkrow">لديكم حساب؟ <Link to="/login">تسجيل الدخول</Link></div>
        </form>
      </div>
    </div>
  );
}
