<<<<<<< HEAD
import "../styles/Login.css";
import { Link, useNavigate } from "react-router-dom";
import { FaGoogle, FaEye, FaEyeSlash } from "react-icons/fa";
import { useState } from "react";
import axios from "axios";

function Signup() {

  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const handleChange = (e) => {

    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      await axios.post(
        "http://localhost:5000/api/auth/register",
        formData
      );

      alert("🎉 Account Created Successfully!");

      navigate("/login");

    } catch (error) {

      alert(
        error.response?.data?.message || "Signup Failed"
      );

    }

  };

  return (

    <div className="login-page">

      <div className="login-card">

        <div className="login-header">

          <h1>Create Account 🚀</h1>

          <p>Join ParkPilot today.</p>

        </div>

        <form
          className="login-form"
          onSubmit={handleSubmit}
        >

          <div className="input-group">

            <label>Name</label>

            <input
              type="text"
              name="name"
              placeholder="Enter your name"
              value={formData.name}
              onChange={handleChange}
            />

          </div>

          <div className="input-group">

            <label>Email</label>

            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
            />

          </div>

          <div className="input-group">

            <label>Password</label>

            <div className="password-box">

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter password"
                value={formData.password}
                onChange={handleChange}
              />

              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>

            </div>

          </div>

          <button
            type="submit"
            className="login-btn"
          >
            Create Account
          </button>

        </form>

        <div className="divider">
          <span>OR</span>
        </div>

        <button className="google-btn">

          <FaGoogle />

          Continue with Google

        </button>

        <p className="signup-text">

          Already have an account?

          <Link to="/login">
            Login
          </Link>

        </p>

      </div>

    </div>

  );

}

export default Signup;
=======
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
            <div className="rules">{r.map(([t, ok]) => <span key={t} className={ok ? "ok" : ""}>{ok ? "✓" : "○"} {t}</span>)}</div>
            <label className="f">Confirm password
              <input className={`input ${form.confirm && form.confirm !== form.password ? "err" : ""}`} type={show ? "text" : "password"} autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
              {form.confirm && form.confirm !== form.password && <span className="field-err">Passwords don't match</span>}
            </label>
            <button className="btn block" disabled={busy || !valid}><FaUserPlus /> {busy ? "Creating…" : "Sign up"}</button>
          </form>
          <p className="muted small mt" style={{ textAlign: "center" }}>Already registered? <Link to="/login" style={{ color: "#60a5fa" }}>Log in</Link></p>
        </div>
      </div>
    </Layout>
  );
}
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
