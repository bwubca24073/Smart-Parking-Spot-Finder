import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import api, { errMsg } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { toast } from "../lib/notify";

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState(user.name);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [busy, setBusy] = useState(false);

  const saveName = async (e) => {
    e.preventDefault();
    try { const { data } = await api.patch("/auth/me", { name }); setUser(data.user); toast.success("Profile updated"); }
    catch (err) { toast.error(errMsg(err)); }
  };
  const changePw = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/auth/change-password", pw);
      toast.success("Password changed. Please log in again.");
      await logout();
      nav("/login");
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Layout narrow>
      <h1>Account settings</h1><p className="sub">{user.email} Â· {user.role}</p>
      <form className="card mb" onSubmit={saveName} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <h3>Profile</h3>
        <label className="f">Name<input className="input" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} /></label>
        <button className="btn" disabled={name.trim().length < 2 || name === user.name}>Save</button>
      </form>
      <form className="card" onSubmit={changePw} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <h3>Change password</h3>
        <label className="f">Current password<input className="input" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></label>
        <label className="f">New password<input className="input" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></label>
        <div className="muted tiny">8+ characters with a letter and a number. Changing it signs you out on every device.</div>
        <button className="btn" disabled={busy || !pw.currentPassword || pw.newPassword.length < 8}>Update password</button>
      </form>
    </Layout>
  );
}
