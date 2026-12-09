<<<<<<< HEAD
import "../styles/Dashboard.css";
import { useNavigate, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";

import {
  FaCar,
  FaParking,
  FaHeart,
  FaWallet,
  FaMapMarkerAlt,
  FaUsers,
  FaBell,
  FaChartLine,
  FaSignOutAlt,
  FaSyncAlt
} from "react-icons/fa";

function Dashboard() {
  const navigate = useNavigate();

const user = JSON.parse(localStorage.getItem("user"));

const token = localStorage.getItem("token");

  const [loading, setLoading] = useState(true);

const [parkingList, setParkingList] = useState([]);

const [dashboardData, setDashboardData] = useState({

  totalParking: 0,

  totalBookings: 0,

  totalUsers: 0,

  totalFavorites: 0,

  totalRevenue: 0,

  totalAvailableSlots: 0,

  latestBooking: null,

});
  // ==========================
  // Fetch Dashboard
  // ==========================

  const fetchDashboard = async () => {

    try {

      setLoading(true);

      const res = await axios.get(

        "http://localhost:5000/api/dashboard",

        {

          headers: {

            Authorization: `Bearer ${token}`

          }

        }

      );

      setDashboardData(res.data);
      const parkingRes = await axios.get(
  "http://localhost:5000/api/parking"
);

setParkingList(parkingRes.data);

    }

    catch(error){

      console.log(error);

    }

    finally{

      setLoading(false);

    }

  };

  useEffect(()=>{

    fetchDashboard();

  },[]);

  // ==========================
  // Logout
  // ==========================

  const handleLogout=()=>{

    localStorage.removeItem("token");

    localStorage.removeItem("user");

    navigate("/login");

  };

  if(loading){

    return(

      <div className="dashboard-loading">

        Loading Dashboard...

      </div>

    );

  }

  return(

<div className="dashboard">

{/* Sidebar */}

<aside className="sidebar">

<h2 className="logo">

🚗 ParkPilot

</h2>

<ul>

<li className="active">

<Link to="/dashboard">

🏠 Dashboard

</Link>

</li>

<li>

<Link to="/parking">

🅿 Parking

</Link>

</li>

<li>

<Link to="/booking">

📅 Booking

</Link>

</li>

<li>

<Link to="/favorites">

❤️ Favorites

</Link>

</li>

<li>

<Link to="/settings">

⚙ Settings

</Link>

</li>

</ul>

<button

className="logout-btn"

onClick={handleLogout}

>

<FaSignOutAlt/>

Logout

</button>

</aside>

{/* Main */}

<main className="dashboard-content">

<div className="dashboard-header">

<div>

<h1>

Welcome Back,

<span>

 {user?.name}

</span>

 👋

</h1>

<p>

Manage your parking smarter.

</p>

</div>

<button

className="refresh-btn"

onClick={fetchDashboard}

>

<FaSyncAlt/>

Refresh

</button>

</div>
{/* Statistics */}

<div className="stats-grid">

  <div className="stat-card">
    <FaParking className="stat-icon blue" />
    <div>
      <h2>{dashboardData.totalParking || 0}</h2>
      <p>Total Parking</p>
    </div>
  </div>

  <div className="stat-card">
    <FaCar className="stat-icon green" />
    <div>
      <h2>{dashboardData.totalBookings || 0}</h2>
      <p>Total Bookings</p>
    </div>
  </div>

  <div className="stat-card">
    <FaUsers className="stat-icon purple" />
    <div>
      <h2>{dashboardData.totalUsers || 0}</h2>
      <p>Total Users</p>
    </div>
  </div>

  <div className="stat-card">
    <FaHeart className="stat-icon red" />
    <div>
      <h2>{dashboardData.totalFavorites || 0}</h2>
      <p>Favorites</p>
    </div>
  </div>

  <div className="stat-card">
    <FaWallet className="stat-icon orange" />
    <div>
      <h2>₹{dashboardData.totalRevenue || 0}</h2>
      <p>Revenue</p>
    </div>
  </div>

  <div className="stat-card">
    <FaParking className="stat-icon cyan" />
    <div>
      <h2>{dashboardData.totalAvailableSlots || 0}</h2>
      <p>Available Slots</p>
    </div>
  </div>

</div>

{/* Dashboard Layout */}

<div className="dashboard-grid">

  {/* Left Side */}

  <div className="left-section">

    {/* Latest Booking */}

    <div className="dashboard-card">

      <h2>
        🚗 Latest Booking
      </h2>

      {dashboardData.latestBooking ? (

        <div className="booking-box">

          <p>

            <FaMapMarkerAlt />

            {dashboardData.latestBooking.parking?.name}

          </p>

          <p>

            {dashboardData.latestBooking.parking?.address}

          </p>

          <p>

            Status :

            <strong>

              {dashboardData.latestBooking.status}

            </strong>

          </p>

        </div>

      ) : (

        <div className="empty-state">

          No Active Booking Found.

        </div>

      )}

    </div>

    {/* Weekly Activity */}

    <div className="dashboard-card">

      <h2>

        <FaChartLine />

        Weekly Activity

      </h2>

      <div className="chart">

        <div className="bar" style={{height:"45%"}}></div>
        <div className="bar" style={{height:"70%"}}></div>
        <div className="bar" style={{height:"35%"}}></div>
        <div className="bar" style={{height:"90%"}}></div>
        <div className="bar" style={{height:"55%"}}></div>
        <div className="bar" style={{height:"80%"}}></div>
        <div className="bar" style={{height:"100%"}}></div>

      </div>

    </div>

  </div>

  {/* Right Side */}

  <div className="right-section">

    {/* Profile */}

    <div className="dashboard-card profile-card">

      <div className="profile-avatar">

  {user?.name?.charAt(0).toUpperCase()}

</div>

      <h2>

        {user?.name}

      </h2>

      <p>

        {user?.email}

      </p>

    </div>

    {/* Notifications */}

    <div className="dashboard-card">

      <h2>

        <FaBell />

        Notifications

      </h2>

      <ul className="notification-list">

        <li>✅ Booking Confirmed</li>

        <li>🎉 New Discount Available</li>

        <li>🚗 Parking Slots Updated</li>

        <li>🔥 Welcome to ParkPilot</li>

      </ul>

    </div>

  </div>

</div>
<div className="dashboard-card">

  <h2>📍 Available Parking</h2>

  {parkingList.length === 0 ? (

    <p>No Parking Available.</p>

  ) : (

    parkingList.slice(0, 5).map((parking) => (

      <div
        key={parking._id}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 0",
          borderBottom: "1px solid #eee",
        }}
      >

        <div>

          <h4>{parking.name}</h4>

          <p>
            ₹{parking.price}/hr • {parking.availableSlots} Slots Available
          </p>

        </div>

        <button
          onClick={() => navigate("/parking")}
          style={{
            padding: "8px 16px",
            border: "none",
            borderRadius: "8px",
            background: "#2563eb",
            color: "white",
            cursor: "pointer",
          }}
        >
          View
        </button>

      </div>

    ))

  )}

</div>
</main>

</div>

);

}

export default Dashboard;
=======
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Layout from "../components/Layout";
import api, { errMsg } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { fmtRange, inr } from "../lib/format";

const tip = { background: "#0f1a2b", border: "1px solid rgba(255,255,255,.1)", borderRadius: 10 };
const monthLabel = (m) => new Date(m + "-01").toLocaleString("en-IN", { month: "short" });

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api.get("/analytics/me").then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))); }, []);

  return (
    <Layout>
      <div className="row between">
        <div><h1>Hi, {user.name.split(" ")[0]} 👋</h1><p className="sub">Your parking at a glance.</p></div>
        <div className="row"><Link className="btn" to="/parking">Find parking</Link>{isAdmin && <Link className="btn ghost" to="/admin">Admin panel</Link>}</div>
      </div>
      {err && <div className="alert">{err}</div>}
      {!d ? !err && <div className="spinner" /> : (<>
        <div className="grid grid-4 mb">
          <div className="kpi"><div className="label">Total spent</div><div className="value">{inr(d.totals.spent)}</div><div className="hint">net of {inr(d.totals.refunded)} refunds</div></div>
          <div className="kpi"><div className="label">Bookings</div><div className="value">{d.totals.bookings}</div><div className="hint">{d.totals.completed} completed · {d.totals.cancelled} cancelled</div></div>
          <div className="kpi"><div className="label">Hours parked</div><div className="value">{d.totals.hours}</div></div>
          <div className="kpi"><div className="label">Saved lots</div><div className="value">{d.totals.favorites}</div></div>
        </div>
        <div className="grid grid-2">
          <div className="card chart-card"><h3>Spending by month</h3>
            {d.spendByMonth.length === 0 ? <p className="muted">No bookings yet.</p> : (
              <ResponsiveContainer width="100%" height={240}><BarChart data={d.spendByMonth.map((m) => ({ ...m, label: monthLabel(m.month) }))}>
                <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} /><XAxis dataKey="label" stroke="#8fa3bf" tickLine={false} /><YAxis stroke="#8fa3bf" tickLine={false} />
                <Tooltip contentStyle={tip} formatter={(v) => inr(v)} /><Bar dataKey="spent" name="Spent" fill="#3b82f6" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>)}
          </div>
          <div className="card"><h3>Most-used lots</h3>
            {d.topLots.length === 0 ? <p className="muted">Nothing yet.</p> : d.topLots.map((l) => (
              <div key={l.name} className="row between" style={{ padding: "9px 0", borderBottom: "1px solid var(--border)" }}><span>{l.name}</span><span className="muted small">{l.visits} visits · {inr(l.spent)}</span></div>))}
          </div>
        </div>
        <div className="card mt"><div className="row between"><h3>Upcoming</h3><Link to="/bookings" className="small" style={{ color: "#60a5fa" }}>All bookings →</Link></div>
          {d.upcoming.length === 0 ? <p className="muted">No upcoming bookings. <Link to="/parking" style={{ color: "#60a5fa" }}>Book a spot</Link></p> : d.upcoming.map((b) => (
            <div key={b._id} className="row between" style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
              <div><b>{b.parking?.name}</b><div className="muted small">{fmtRange(b.startTime, b.endTime)} · slot #{b.slotNumber}</div></div><span className={`chip ${b.status}`}>{b.code}</span></div>))}
        </div>
      </>)}
    </Layout>
  );
}
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
