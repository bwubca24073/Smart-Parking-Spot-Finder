<<<<<<< HEAD
import "../styles/Login.css";
import { Link, useNavigate } from "react-router-dom";
import { FaGoogle, FaEye, FaEyeSlash } from "react-icons/fa";
import { useState } from "react";
import axios from "axios";

function Login() {

  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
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

      const res = await axios.post(
        "http://localhost:5000/api/auth/login",
        formData
      );

      localStorage.setItem("token", res.data.token);

      localStorage.setItem(
        "user",
        JSON.stringify(res.data.user)
      );

      alert("Login Successful 🎉");

      navigate("/dashboard");

    } catch (error) {

      alert(
        error.response?.data?.message || "Login Failed"
      );

    }

  };

  return (

    <div className="login-page">

      <div className="login-card">

        <div className="login-header">
          <h1>Welcome Back 👋</h1>
          <p>Login to continue your smart parking journey.</p>
        </div>

        <form
          className="login-form"
          onSubmit={handleSubmit}
        >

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
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
              />

              <button
                type="button"
                className="eye-btn"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>

            </div>

          </div>

          <div className="login-options">

            <label className="remember">

              <input type="checkbox" />

              Remember Me

            </label>

            <Link to="#">
              Forgot Password?
            </Link>

          </div>

          <button
            type="submit"
            className="login-btn"
          >
            Login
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

          Don't have an account?

          <Link to="/signup">
            Sign Up
          </Link>

        </p>

      </div>

    </div>

  );

}

export default Login;
=======
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaLock } from "react-icons/fa";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../api/client";
import { toast } from "../lib/notify";

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const from = loc.state?.from || "/dashboard";
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const u = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${u.name.split(" ")[0]}!`);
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
          <h1>Welcome back</h1>
          <p className="muted">Log in to book and manage your parking.</p>
          <form onSubmit={submit} noValidate>
            {error && <div className="alert" role="alert">{error}</div>}
            <label className="f">Email
              <input className="input" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
            </label>
            <label className="f">Password
              <div className="pw-wrap">
                <input className="input" type={show ? "text" : "password"} autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password" />
                <button type="button" onClick={() => setShow(!show)} aria-label="Toggle password visibility">{show ? <FaEyeSlash /> : <FaEye />}</button>
              </div>
            </label>
            <button className="btn block" disabled={busy || !form.email || !form.password}><FaLock /> {busy ? "Signing in…" : "Log in"}</button>
          </form>
          <p className="muted small mt" style={{ textAlign: "center" }}>New here? <Link to="/signup" style={{ color: "#60a5fa" }}>Create an account</Link></p>
          <div className="alert info small mt">Demo: <b>demo@parkpilot.dev</b> / <b>Demo@12345</b> (after running <code>npm run seed</code>)</div>
        </div>
      </div>
    </Layout>
  );
}
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
