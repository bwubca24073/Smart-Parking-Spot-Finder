import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaUserPlus } from "react-icons/fa";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../api/client";
import { toast } from "../lib/notify";

const rules = (p) => [
  ["8+ characters", p.length >= 8],
  ["a letter", /[A-Za-z]/.test(p)],
  ["a number", /\d/.test(p)],
  ["a symbol (recommended)", /[^A-Za-z0-9]/.test(p)],
];

export default function Signup() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const from = loc.state?.from || "/dashboard";
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (user) return <Navigate to="/dashboard" replace />;

  const r = rules(form.password);
  const valid = form.name.trim().length >= 2 && /\S+@\S+\.\S+/.test(form.email) && r[0][1] && r[1][1] && r[2][1] && form.password === form.confirm;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      toast.success("Account created. Welcome to ParkPilot!");
      nav(from, { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Layout bare>
      <div className="auth-wrap">
        <div className="auth-card">
          <h1>Create your account</h1>
          <p className="muted">Book guaranteed parking in under a minute.</p>
          <form onSubmit={submit} noValidate>
            {error && <div className="alert" role="alert">{error}</div>}
            <label className="f">Full name
              <input className="input" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="f">Email
              <input className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="f">Password
              <div className="pw-wrap">
                <input className="input" type={show ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" onClick={() => setShow(!show)} aria-label="Toggle password visibility">{show ? <FaEyeSlash /> : <FaEye />}</button>
              </div>
            </label>
            <div className="rules">{r.map(([t, ok]) => <span key={t} className={ok ? "ok" : ""}>{ok ? "âœ“" : "â—‹"} {t}</span>)}</div>
            <label className="f">Confirm password
              <input className={`input ${form.confirm && form.confirm !== form.password ? "err" : ""}`} type={show ? "text" : "password"} autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
              {form.confirm && form.confirm !== form.password && <span className="field-err">Passwords don't match</span>}
            </label>
            <button className="btn block" disabled={busy || !valid}><FaUserPlus /> {busy ? "Creatingâ€¦" : "Sign up"}</button>
          </form>
          <p className="muted small mt" style={{ textAlign: "center" }}>Already registered? <Link to="/login" style={{ color: "#60a5fa" }}>Log in</Link></p>
        </div>
      </div>
    </Layout>
  );
}
