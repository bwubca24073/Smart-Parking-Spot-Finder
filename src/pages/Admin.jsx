import { useCallback, useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FaChartLine, FaParking, FaQrcode, FaShieldAlt, FaPlus } from "react-icons/fa";
import Layout from "../components/Layout";
import OccupancyBar from "../components/OccupancyBar";
import { AMENITY_ITEMS } from "../lib/amenities";
import api, { errMsg } from "../api/client";
import { confirm, toast } from "../lib/notify";
import { fmtDateTime, fmtRange, inr } from "../lib/format";

const tip = { background: "#0f1a2b", border: "1px solid rgba(255,255,255,.1)", borderRadius: 10 };
const COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#a78bfa", "#06b6d4"];
const dayLabel = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€ Overview â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function Overview() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => api.get("/analytics/admin").then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  if (err) return <div className="alert">{err}</div>;
  if (!d) return <div className="spinner" />;
  const k = d.kpis;
  const peak = [...d.bookingsByHour].sort((a, b) => b.bookings - a.bookings)[0];
  return (<>
    <div className="grid grid-4 mb">
      <div className="kpi"><div className="label">Revenue (30 days)</div><div className="value">{inr(k.revenue30d)}</div><div className="hint">{inr(k.revenueToday)} today</div></div>
      <div className="kpi"><div className="label">Bookings (30 days)</div><div className="value">{k.bookings30d.toLocaleString("en-IN")}</div><div className="hint">{k.bookingsToday} today</div></div>
      <div className="kpi"><div className="label">Live occupancy</div><div className="value">{k.liveOccupancy}%</div><div className="hint">{k.freeSlots} of {k.totalSlots} slots free</div></div>
      <div className="kpi"><div className="label">No-show / cancel rate</div><div className="value">{k.noShowRate}% / {k.cancelRate}%</div><div className="hint">{k.users} users Â· {k.lots} lots</div></div>
    </div>
    <div className="grid grid-2">
      <div className="card chart-card"><h3>Revenue â€“ last 14 days</h3>
        <ResponsiveContainer width="100%" height={250}><AreaChart data={d.revenueByDay.map((r) => ({ ...r, label: dayLabel(r.date) }))}>
          <defs><linearGradient id="rv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity={0.5} /><stop offset="100%" stopColor="#3b82f6" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} /><XAxis dataKey="label" stroke="#8fa3bf" tickLine={false} /><YAxis stroke="#8fa3bf" tickLine={false} />
          <Tooltip contentStyle={tip} formatter={(v, n) => [n === "revenue" ? inr(v) : v, n === "revenue" ? "Revenue" : "Bookings"]} /><Area type="monotone" dataKey="revenue" stroke="#3b82f6" fill="url(#rv)" strokeWidth={2} /></AreaChart></ResponsiveContainer></div>
      <div className="card chart-card"><h3>When do people park? <span className="muted small">peak: {peak?.label}</span></h3>
        <ResponsiveContainer width="100%" height={250}><BarChart data={d.bookingsByHour}>
          <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} /><XAxis dataKey="hour" stroke="#8fa3bf" tickLine={false} interval={2} /><YAxis stroke="#8fa3bf" tickLine={false} />
          <Tooltip contentStyle={tip} labelFormatter={(h) => `${String(h).padStart(2, "0")}:00`} /><Bar dataKey="bookings" radius={[5, 5, 0, 0]}>{d.bookingsByHour.map((h) => <Cell key={h.hour} fill={h.hour === peak?.hour ? "#f59e0b" : "#3b82f6"} />)}</Bar></BarChart></ResponsiveContainer></div>
      <div className="card chart-card"><h3>Top lots by revenue (30 days)</h3>
        <ResponsiveContainer width="100%" height={250}><BarChart data={d.topLots} layout="vertical" margin={{ left: 30 }}>
          <CartesianGrid stroke="rgba(255,255,255,.07)" horizontal={false} /><XAxis type="number" stroke="#8fa3bf" tickLine={false} /><YAxis type="category" dataKey="name" stroke="#8fa3bf" width={150} tickLine={false} tick={{ fontSize: 11 }} />
          <Tooltip contentStyle={tip} formatter={(v) => inr(v)} /><Bar dataKey="revenue" fill="#22c55e" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div>
      <div className="card chart-card"><h3>Booking outcomes & vehicles</h3>
        <ResponsiveContainer width="100%" height={250}><PieChart>
          <Pie data={d.statusBreakdown} dataKey="count" nameKey="status" outerRadius={70} cx="28%">{d.statusBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % 6]} />)}</Pie>
          <Pie data={d.vehicleSplit} dataKey="count" nameKey="type" innerRadius={42} outerRadius={70} cx="75%">{d.vehicleSplit.map((_, i) => <Cell key={i} fill={COLORS[(i + 3) % 6]} />)}</Pie>
          <Tooltip contentStyle={tip} /><Legend /></PieChart></ResponsiveContainer></div>
    </div>
    <div className="card mt"><h3>Live occupancy by lot <span className="dot" /></h3>
      <div className="grid grid-3">{d.live.map((l) => <div key={l.id}><b>{l.name}</b><OccupancyBar live={l} /></div>)}</div></div>
  </>);
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€ Lots CRUD â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const blank = { name: "", address: "", description: "", pricePerHour: 30, totalSlots: 50, latitude: 22.5726, longitude: 88.3639, image: "", isActive: true,
  amenities: { cctv: true, guard: false, lighting: true, barrier: false, covered: false, evCharging: false, disabledAccess: false } };

function Lots() {
  const [lots, setLots] = useState(null);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(() => api.get("/parking/admin/all").then((r) => setLots(r.data)).catch((e) => toast.error(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault(); setErr(""); setBusy(true);
    const body = { ...edit, pricePerHour: Number(edit.pricePerHour), totalSlots: Number(edit.totalSlots), latitude: Number(edit.latitude), longitude: Number(edit.longitude) };
    delete body._id; delete body.__v; delete body.createdAt; delete body.updatedAt; delete body.safetyScore; delete body.sensorOccupied; delete body.lastSensorUpdate; delete body.live;
    try {
      edit._id ? await api.put(`/parking/${edit._id}`, body) : await api.post("/parking", body);
      toast.success(edit._id ? "Lot updated" : "Lot created"); setEdit(null); load();
    } catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); }
  };
  const del = async (l) => {
    if (!(await confirm({ title: `Delete ${l.name}?`, text: "Lots with active bookings are hidden instead of deleted.", confirmText: "Delete", danger: true }))) return;
    try { const { data } = await api.delete(`/parking/${l._id}`); toast.success(data.message || "Deleted"); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const importOsm = async () => {
    setImporting(true);
    try {
      const { data } = await api.post("/parking/import-osm", { latitude: 22.5726, longitude: 88.3639, radius: 5000 });
      toast.success(`${data.count} OpenStreetMap location${data.count === 1 ? "" : "s"} imported`);
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setImporting(false); }
  };
  const F = (k, v) => setEdit((s) => ({ ...s, [k]: v }));

  if (edit) return (
    <form className="card" onSubmit={save} style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 820 }}>
      <h3>{edit._id ? "Edit lot" : "Add a parking lot"}</h3>
      {err && <div className="alert">{err}</div>}
      <div className="form-grid">
        <label className="f">Name<input className="input" required value={edit.name} onChange={(e) => F("name", e.target.value)} /></label>
        <label className="f">Address<input className="input" required value={edit.address} onChange={(e) => F("address", e.target.value)} /></label>
        <label className="f">Price per hour (â‚¹)<input className="input" type="number" min="0" required value={edit.pricePerHour} onChange={(e) => F("pricePerHour", e.target.value)} /></label>
        <label className="f">Total slots<input className="input" type="number" min="1" max="2000" required value={edit.totalSlots} onChange={(e) => F("totalSlots", e.target.value)} /></label>
        <label className="f">Latitude<input className="input" type="number" step="any" required value={edit.latitude} onChange={(e) => F("latitude", e.target.value)} /></label>
        <label className="f">Longitude<input className="input" type="number" step="any" required value={edit.longitude} onChange={(e) => F("longitude", e.target.value)} /></label>
      </div>
      <label className="f">Image URL (optional)<input className="input" value={edit.image} onChange={(e) => F("image", e.target.value)} placeholder="https://â€¦" /></label>
      <label className="f">Description<textarea className="input" rows={2} maxLength={500} value={edit.description} onChange={(e) => F("description", e.target.value)} /></label>
      <div><div className="muted small mb">Safety & facilities (CCTV, guard, lighting and barrier drive the safety score)</div>
        <div className="row">{AMENITY_ITEMS.map(([k, label]) => <label key={k} className="check"><input type="checkbox" checked={!!edit.amenities[k]} onChange={(e) => F("amenities", { ...edit.amenities, [k]: e.target.checked })} />{label}</label>)}</div></div>
      <label className="check"><input type="checkbox" checked={edit.isActive} onChange={(e) => F("isActive", e.target.checked)} /> Visible to drivers</label>
      <div className="row"><button className="btn" disabled={busy}>{busy ? "Savingâ€¦" : "Save lot"}</button><button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button></div>
    </form>
  );

  return (<>
    <div className="row between mb"><span className="muted">{lots?.length ?? "â€¦"} lots</span><div className="row"><button className="btn ghost" onClick={importOsm} disabled={importing}>{importing ? "Importingâ€¦" : "Import from OpenStreetMap"}</button><button className="btn" onClick={() => { setErr(""); setEdit(structuredClone(blank)); }}><FaPlus /> Add lot</button></div></div>
    {!lots ? <div className="spinner" /> : (
      <div className="table-wrap"><table className="t"><thead><tr><th>Lot</th><th>â‚¹/hr</th><th>Slots</th><th>Live</th><th>Safety</th><th>Visible</th><th /></tr></thead><tbody>
        {lots.map((l) => (<tr key={l._id}><td><b>{l.name}</b><div className="muted small">{l.address}</div></td><td>{inr(l.pricePerHour)}</td><td>{l.totalSlots}</td>
          <td>{l.live ? <span className={`chip ${l.live.status}`}>{l.live.free} free</span> : "-"}</td><td>{l.safetyScore}/100</td><td>{l.isActive ? "Yes" : <span className="chip full">Hidden</span>}</td>
          <td className="row" style={{ gap: 8, justifyContent: "flex-end" }}><button className="btn ghost sm" onClick={() => { setErr(""); setEdit(structuredClone(l)); }}>Edit</button><button className="btn danger sm" onClick={() => del(l)}>Delete</button></td></tr>))}
      </tbody></table></div>)}
  </>);
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€ Gate: check-in / out â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function Gate() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState(null);
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const loadRows = useCallback(() => api.get("/admin/bookings", { params: { search: search || undefined, status: status || undefined, limit: 40 } }).then((r) => setRows(r.data)).catch(() => {}), [search, status]);
  useEffect(() => { const t = setTimeout(loadRows, 250); return () => clearTimeout(t); }, [loadRows]);

  const act = async (kind) => {
    try {
      const { data } = await api.post(`/admin/bookings/check-${kind}`, { code: code.trim().toUpperCase() });
      setResult({ ok: true, kind, data });
      toast.success(kind === "in" ? `Checked in Â· slot #${data.slotNumber}` : data.overstayFee ? `Checked out Â· overstay fee ${inr(data.overstayFee)}` : "Checked out");
      setCode(""); loadRows();
    } catch (e) { setResult({ ok: false, msg: errMsg(e) }); toast.error(errMsg(e)); }
  };

  return (<>
    <div className="card mb" style={{ maxWidth: 640 }}>
      <h3><FaQrcode /> Gate attendant</h3>
      <div className="row"><input className="input grow" style={{ letterSpacing: ".2em", textTransform: "uppercase", fontWeight: 700 }} placeholder="ENTER CODE" maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn" disabled={code.length !== 8} onClick={() => act("in")}>Check in</button><button className="btn ghost" disabled={code.length !== 8} onClick={() => act("out")}>Check out</button></div>
      {result && (result.ok ? (
        <div className="alert info mt"><b>{result.data.parking?.name}</b> Â· slot #{result.data.slotNumber} Â· {result.data.vehicleNumber} Â· {result.data.status}{result.data.overstayFee ? ` Â· overstay ${inr(result.data.overstayFee)}` : ""}{result.data.paymentStatus === "pending" ? " Â· collect payment" : ""}</div>
      ) : <div className="alert mt">{result.msg}</div>)}
    </div>
    <div className="row mb"><input className="input" style={{ maxWidth: 260 }} placeholder="Search code or vehicle no." value={search} onChange={(e) => setSearch(e.target.value)} />
      <select className="input" style={{ maxWidth: 180 }} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{["Confirmed", "CheckedIn", "Completed", "Cancelled", "NoShow"].map((s) => <option key={s}>{s}</option>)}</select></div>
    {!rows ? <div className="spinner" /> : <div className="table-wrap"><table className="t"><thead><tr><th>Code</th><th>Lot</th><th>Driver</th><th>Vehicle</th><th>When</th><th>Amount</th><th>Status</th></tr></thead><tbody>
      {rows.map((b) => (<tr key={b._id}><td><b style={{ letterSpacing: ".1em" }}>{b.code}</b></td><td>{b.parking?.name}</td><td>{b.user?.name}<div className="muted tiny">{b.user?.email}</div></td><td>{b.vehicleNumber}</td><td className="small">{fmtRange(b.startTime, b.endTime)}</td><td>{inr(b.totalPrice)}</td><td><span className={`chip ${b.status}`}>{b.status}</span></td></tr>))}
    </tbody></table></div>}
  </>);
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€ Security: audit trail + users â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function Security() {
  const [audit, setAudit] = useState(null);
  const [users, setUsers] = useState(null);
  const [filter, setFilter] = useState("");
  useEffect(() => { api.get("/admin/users").then((r) => setUsers(r.data)).catch(() => {}); }, []);
  useEffect(() => { api.get("/admin/audit", { params: { action: filter || undefined, limit: 80 } }).then((r) => setAudit(r.data)).catch(() => {}); }, [filter]);
  const risky = (a) => /failed|locked|reuse/.test(a);
  return (<div className="grid grid-2">
    <div><div className="row between mb"><h3 style={{ margin: 0 }}>Audit trail</h3>
      <select className="input" style={{ maxWidth: 170 }} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All events</option><option value="auth">Authentication</option><option value="booking">Bookings</option><option value="parking">Lot changes</option></select></div>
      {!audit ? <div className="spinner" /> : <div className="table-wrap" style={{ maxHeight: 560, overflowY: "auto" }}><table className="t"><thead><tr><th>Time</th><th>Event</th><th>Who</th><th>IP</th></tr></thead><tbody>
        {audit.map((a) => <tr key={a._id}><td className="small">{fmtDateTime(a.at)}</td><td><span className={`chip ${risky(a.action) ? "full" : ""}`}>{a.action}</span></td><td className="small">{a.actorEmail || "-"}</td><td className="muted small">{a.ip}</td></tr>)}
      </tbody></table></div>}</div>
    <div><h3 className="mb">Users</h3>
      {!users ? <div className="spinner" /> : <div className="table-wrap" style={{ maxHeight: 560, overflowY: "auto" }}><table className="t"><thead><tr><th>User</th><th>Role</th><th>Bookings</th><th>Status</th></tr></thead><tbody>
        {users.map((u) => <tr key={u.id}><td><b>{u.name}</b><div className="muted tiny">{u.email}</div></td><td>{u.role}</td><td>{u.bookings}</td><td>{u.lockedUntil ? <span className="chip full">Locked</span> : <span className="chip available">OK</span>}</td></tr>)}
      </tbody></table></div>}</div>
  </div>);
}

const TABS = [["overview", "Overview", FaChartLine], ["lots", "Parking lots", FaParking], ["gate", "Gate & bookings", FaQrcode], ["security", "Security", FaShieldAlt]];
export default function Admin() {
  const [tab, setTab] = useState("overview");
  return (
    <Layout>
      <h1>Operator console</h1><p className="sub">Analytics, lot management, gate control and security monitoring.</p>
      <div className="tabs">{TABS.map(([k, l, I]) => <button key={k} className={`tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}><I /> {l}</button>)}</div>
      {tab === "overview" && <Overview />}{tab === "lots" && <Lots />}{tab === "gate" && <Gate />}{tab === "security" && <Security />}
    </Layout>
  );
}
