import { useState } from "react";
import { useNavigate } from "react-router-dom";
<<<<<<< HEAD

function Settings() {

  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));

  const [name, setName] = useState(user?.name || "");

  const [email] = useState(user?.email || "");

  const [password, setPassword] = useState("");

  const handleSave = () => {

    const updatedUser = {

      ...user,

      name,

    };

    localStorage.setItem(
      "user",
      JSON.stringify(updatedUser)
    );

    alert("✅ Profile Updated Successfully!");

  };

  const handleLogout = () => {

    localStorage.removeItem("token");

    localStorage.removeItem("user");

    navigate("/login");

  };

  return (

    <div
      style={{
        maxWidth: "600px",
        margin: "50px auto",
        padding: "30px",
        background: "#fff",
        borderRadius: "15px",
        boxShadow: "0 10px 30px rgba(0,0,0,0.1)"
      }}
    >

      <h1
        style={{
          textAlign: "center",
          marginBottom: "30px"
        }}
      >
        ⚙ Account Settings
      </h1>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "20px"
        }}
      >

        <div>

          <label>Name</label>

          <input
            type="text"
            value={name}
            onChange={(e)=>setName(e.target.value)}
            style={{
              width:"100%",
              padding:"12px",
              marginTop:"8px"
            }}
          />

        </div>

        <div>

          <label>Email</label>

          <input
            type="email"
            value={email}
            disabled
            style={{
              width:"100%",
              padding:"12px",
              marginTop:"8px",
              background:"#eee"
            }}
          />

        </div>

        <div>

          <label>New Password</label>

          <input
            type="password"
            placeholder="Leave blank if not changing"
            value={password}
            onChange={(e)=>setPassword(e.target.value)}
            style={{
              width:"100%",
              padding:"12px",
              marginTop:"8px"
            }}
          />

        </div>

        <button

          onClick={handleSave}

          style={{
            padding:"14px",
            border:"none",
            borderRadius:"10px",
            background:"#2563eb",
            color:"white",
            fontSize:"16px",
            cursor:"pointer"
          }}

        >

          💾 Save Changes

        </button>

        <button

          onClick={handleLogout}

          style={{
            padding:"14px",
            border:"none",
            borderRadius:"10px",
            background:"#ef4444",
            color:"white",
            fontSize:"16px",
            cursor:"pointer"
          }}

        >

          🚪 Logout

        </button>

      </div>

    </div>

  );

}

export default Settings;
=======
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
      <h1>Account settings</h1><p className="sub">{user.email} · {user.role}</p>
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
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
