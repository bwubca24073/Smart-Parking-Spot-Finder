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
        <div><h1>Hi, {user.name.split(" ")[0]} ðŸ‘‹</h1><p className="sub">Your parking at a glance.</p></div>
        <div className="row"><Link className="btn" to="/parking">Find parking</Link>{isAdmin && <Link className="btn ghost" to="/admin">Admin panel</Link>}</div>
      </div>
      {err && <div className="alert">{err}</div>}
      {!d ? !err && <div className="spinner" /> : (<>
        <div className="grid grid-4 mb">
          <div className="kpi"><div className="label">Total spent</div><div className="value">{inr(d.totals.spent)}</div><div className="hint">net of {inr(d.totals.refunded)} refunds</div></div>
          <div className="kpi"><div className="label">Bookings</div><div className="value">{d.totals.bookings}</div><div className="hint">{d.totals.completed} completed Â· {d.totals.cancelled} cancelled</div></div>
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
              <div key={l.name} className="row between" style={{ padding: "9px 0", borderBottom: "1px solid var(--border)" }}><span>{l.name}</span><span className="muted small">{l.visits} visits Â· {inr(l.spent)}</span></div>))}
          </div>
        </div>
        <div className="card mt"><div className="row between"><h3>Upcoming</h3><Link to="/bookings" className="small" style={{ color: "#60a5fa" }}>All bookings â†’</Link></div>
          {d.upcoming.length === 0 ? <p className="muted">No upcoming bookings. <Link to="/parking" style={{ color: "#60a5fa" }}>Book a spot</Link></p> : d.upcoming.map((b) => (
            <div key={b._id} className="row between" style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
              <div><b>{b.parking?.name}</b><div className="muted small">{fmtRange(b.startTime, b.endTime)} Â· slot #{b.slotNumber}</div></div><span className={`chip ${b.status}`}>{b.code}</span></div>))}
        </div>
      </>)}
    </Layout>
  );
}
