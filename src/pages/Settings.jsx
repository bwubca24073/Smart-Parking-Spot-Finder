import { useState } from "react";
import { useNavigate } from "react-router-dom";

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