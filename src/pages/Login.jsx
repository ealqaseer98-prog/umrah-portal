import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة.");

      const { data: prof } = await supabase
        .from("profiles").select("*").eq("id", data.user.id).single();

      if (!prof) {
        await supabase.auth.signOut();
        throw new Error("لم يتم العثور على حساب مرتبط.");
      }
      if (prof.status === "pending") {
        await supabase.auth.signOut();
        throw new Error("طلب إنشاء حسابكم قيد المراجعة من الإدارة. سيتم إشعاركم عند الموافقة.");
      }
      if (prof.status === "rejected") {
        await supabase.auth.signOut();
        throw new Error(
          "تم رفض طلب إنشاء الحساب." + (prof.reject_reason ? ` السبب: ${prof.reject_reason}` : "") +
          " يمكنكم تقديم طلب جديد."
        );
      }
      navigate(prof.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-top">
        <div className="emblem">✦</div>
        <div>
          <h1>بوابة تسجيل العمرة</h1>
          <p>نظام إدارة طلبات العمرة للحملات</p>
        </div>
      </div>
      <div className="auth-body">
        <form className="auth-card" onSubmit={submit}>
          <div className="auth-emblem" style={{ color: "#fff" }}>✦</div>
          <h2>تسجيل دخول الحملة</h2>
          <div className="sub">أدخل البريد الإلكتروني وكلمة المرور للمتابعة</div>
          {err && <div className="error">{err}</div>}
          <div className="field">
            <label>البريد الإلكتروني</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="campaign@example.com" />
          </div>
          <div className="field">
            <label>كلمة المرور</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
          </div>
          <button className="btn btn-red btn-block" disabled={busy}>{busy ? "جارٍ الدخول…" : "تسجيل الدخول"}</button>
          <div className="linkrow">
            ليس لديكم حساب؟ <Link to="/register">إنشاء حساب حملة جديد</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
