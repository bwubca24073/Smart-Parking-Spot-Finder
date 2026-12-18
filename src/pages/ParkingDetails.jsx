import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FaArrowLeft, FaHeart, FaRegHeart, FaLock } from "react-icons/fa";
import "../lib/leafletIcons";
import Layout from "../components/Layout";
import OccupancyBar from "../components/OccupancyBar";
import SafetyBadges, { SafetyScore } from "../components/SafetyBadges";
import api, { errMsg } from "../api/client";
import { useAuth } from "../context/AuthContext";
import useLiveUpdates from "../hooks/useLiveUpdates";
import useFavorites from "../hooks/useFavorites";
import { DURATIONS, fmtRange, inr, lotImage, snapUp, toLocalInput, fmtTime, nowMs } from "../lib/format";
import { toast } from "../lib/notify";
import { loadRazorpay } from "../lib/razorpay";

const PLATE = /^[A-Za-z0-9][A-Za-z0-9 -]{3,14}$/;
const FILL = { available: "#22c55e", moderate: "#f59e0b", busy: "#fb923c", full: "#ef4444" };

export default function ParkingDetails() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const loc = useLocation();
  const { user } = useAuth();
  const { ids, toggle } = useFavorites();

  const [lot, setLot] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState("");

  const [startMs, setStartMs] = useState(Number(sp.get("start")) || snapUp(nowMs()));
  const [duration, setDuration] = useState(Number(sp.get("duration")) || 120);
  const [vehicleType, setVehicleType] = useState(sp.get("vehicle") || "car");
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [plate, setPlate] = useState("");
  const [pay, setPay] = useState("upi");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/parking/${id}`, { params: { start: startMs, duration, vehicleType } });
      setLot(data);
      setErr("");
    } catch (e) { setErr(errMsg(e)); }
  }, [id, startMs, duration, vehicleType]);

  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);
  useEffect(() => { api.get(`/parking/${id}/forecast`).then((r) => setForecast(r.data)).catch(() => {}); }, [id]);
  // someone else booked / a sensor changed -> refresh numbers for this lot
  useLiveUpdates(useCallback((ev) => { if (ev.parkingId === id) { load(); } }, [id, load]));

  const w = lot?.window;
  const slotsGrid = useMemo(() => {
    if (!lot || lot.totalSlots > 200) return null;
    if (w.slots) return w.slots.map((slot) => ({ n: slot.number, status: slot.status }));
    const taken = new Set(w.takenSlots);
    return Array.from({ length: lot.totalSlots }, (_, i) => ({ n: i + 1, status: taken.has(i + 1) ? "booked" : "available" }));
  }, [lot, w]);

  const chart = forecast.map((f) => ({ h: fmtTime(f.hour).replace(":00", ""), occupied: f.expectedOccupied, status: f.status, booked: f.booked }));

  const submit = async (e) => {
    e.preventDefault();
    setFormErr("");
    if (!user) { nav("/login", { state: { from: loc.pathname + loc.search } }); return; }
    if (!PLATE.test(plate.trim())) { setFormErr("Enter a valid vehicle number, e.g. WB 02 AB 1234"); return; }
    if (!selectedSlot || !slotsGrid?.some((slot) => slot.n === selectedSlot && slot.status === "available")) { setFormErr("Select an available parking slot"); return; }
    setBusy(true);
    let pendingBookingId = null;
    try {
      const { data: booking } = await api.post("/bookings", { parkingId: id, slotNumber: selectedSlot, startTime: startMs, durationMinutes: duration, vehicleNumber: plate, vehicleType, paymentMethod: pay });
      pendingBookingId = booking._id;
      if (pay === "pay_at_venue") {
        toast.success(`Reserved! Slot ${booking.slotNumber} is yours.`);
        nav("/bookings", { state: { justBooked: booking._id } });
        return;
      }
      const { data: order } = await api.post("/payments/order", { bookingId: booking._id });
      const Razorpay = await loadRazorpay();
      await new Promise((resolve, reject) => {
        const checkout = new Razorpay({ key: order.keyId, amount: order.amount, currency: order.currency, name: "ParkPilot", description: `${lot.name} Â· Slot ${booking.slotNumber}`, order_id: order.orderId,
          prefill: { name: user.name, email: user.email },
          theme: { color: "#2563eb" },
          handler: async (response) => {
            try { await api.post("/payments/verify", { bookingId: booking._id, ...response }); resolve(); } catch (e) { reject(e); }
          },
          modal: { ondismiss: () => reject(new Error("Payment cancelled")) },
        });
        checkout.open();
      });
      toast.success(`Payment confirmed. Slot ${booking.slotNumber} is yours.`);
      nav("/bookings", { state: { justBooked: booking._id } });
    } catch (e2) {
      // Keep the reservation usable when an older backend is running or Razorpay keys are absent.
      // The user can pay at the gate instead of losing the slot they just selected.
      const paymentUnavailable = e2?.response?.status === 404 || /not configured/i.test(e2?.response?.data?.message || "");
      if (pendingBookingId && !paymentUnavailable) api.put(`/bookings/${pendingBookingId}/cancel`).catch(() => {});
      if (paymentUnavailable && pendingBookingId) {
        toast.success("Spot reserved. Pay at the gate to complete payment.");
        nav("/bookings", { state: { justBooked: pendingBookingId } });
        return;
      }
      setFormErr(errMsg(e2));
      load();
    } finally { setBusy(false); }
  };

  if (err) return <Layout><div className="alert">{err}</div><Link to="/parking" className="btn ghost mt">â† Back to search</Link></Layout>;
  if (!lot) return <Layout><div className="spinner" /></Layout>;

  const q = w.quote;
  const soldOut = w.free < 1;
  const selectedAvailable = !!selectedSlot && !!slotsGrid?.some((slot) => slot.n === selectedSlot && slot.status === "available");

  return (
    <Layout>
      <Link to={`/parking${sp.toString() ? "?" + sp.toString() : ""}`} className="muted small row" style={{ gap: 6, marginBottom: 14 }}><FaArrowLeft /> Back to results</Link>
      <div className="book-layout">
        <section>
          <div className="alert info small mb"><b>Demo data:</b> this facility location may come from OpenStreetMap; slot availability is simulated for this demo.</div>
          <div className="hero-img" style={{ backgroundImage: `url(${lotImage(lot)})` }}>
            <div className="cap row between">
              <div><h1 style={{ margin: 0 }}>{lot.name}</h1><div className="muted">{lot.address}</div></div>
              <button className={`icon-btn ${ids.has(lot._id) ? "on" : ""}`} onClick={() => toggle(lot._id)} aria-label="Toggle favourite">{ids.has(lot._id) ? <FaHeart /> : <FaRegHeart />}</button>
            </div>
          </div>

          <div className="grid grid-2">
            <div className="card"><h3>Right now</h3><OccupancyBar live={lot.live} />
              <p className="muted tiny mt">Combines IoT sensor readings with reservations that are active at this moment.</p></div>
            <div className="card"><h3>Safety & facilities</h3><SafetyScore score={lot.safetyScore} /><hr className="sep" /><SafetyBadges amenities={lot.amenities} /></div>
          </div>

          {lot.description && <div className="card mt"><h3>About</h3><p className="muted">{lot.description}</p></div>}

          <div className="card chart-card mt">
            <h3>Expected occupancy â€“ next 12 hours</h3>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={chart}>
                <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} />
                <XAxis dataKey="h" stroke="#8fa3bf" tickLine={false} /><YAxis stroke="#8fa3bf" tickLine={false} allowDecimals={false} domain={[0, lot.totalSlots]} />
                <Tooltip contentStyle={{ background: "#0f1a2b", border: "1px solid rgba(255,255,255,.1)", borderRadius: 10 }} formatter={(v, n, p) => [`${v} of ${lot.totalSlots} slots (${p.payload.booked} already booked)`, "Expected occupied"]} />
                <Bar dataKey="occupied" radius={[6, 6, 0, 0]}>{chart.map((c, i) => <Cell key={i} fill={FILL[c.status]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="muted tiny">Estimate = the higher of existing reservations and the typical demand at that hour over the last 14 days. Pick quieter hours for cheaper, easier parking.</p>
          </div>

          <div className="card mt"><h3>Location</h3>
            <div className="map-small"><MapContainer center={[lot.latitude, lot.longitude]} zoom={15} scrollWheelZoom={false} style={{ height: "100%" }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="Â© OpenStreetMap" /><Marker position={[lot.latitude, lot.longitude]} /></MapContainer></div>
            <a className="btn ghost sm mt" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${lot.latitude},${lot.longitude}`}>Get directions</a>
          </div>
        </section>

        <aside className="card sticky">
          <h3>Reserve a spot</h3>
          <form onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <label className="f">Arrive
              <input className="input" type="datetime-local" step={1800} min={toLocalInput(nowMs())} value={toLocalInput(startMs)}
                onChange={(e) => { const ms = snapUp(new Date(e.target.value).getTime()); if (!Number.isNaN(ms)) setStartMs(ms); }} />
            </label>
            <div className="form-grid">
              <label className="f">Duration<select className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>{DURATIONS.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select></label>
              <label className="f">Vehicle<select className="input" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}><option value="car">Car</option><option value="suv">SUV (+30%)</option><option value="bike">Bike (âˆ’50%)</option></select></label>
            </div>
            <label className="f">Vehicle number
              <input className="input" placeholder="WB 02 AB 1234" value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} maxLength={15} />
            </label>
            <label className="f">Payment
              <select className="input" value={pay} onChange={(e) => setPay(e.target.value)}><option value="upi">UPI</option><option value="card">Card</option><option value="pay_at_venue">Pay at the gate</option></select>
            </label>

            <div className="muted small">{fmtRange(w.startTime, w.endTime)} Â· <b style={{ color: soldOut ? "#fca5a5" : "#86efac" }}>{w.free} slot{w.free === 1 ? "" : "s"} free</b> for this time{selectedSlot ? ` Â· Slot #${selectedSlot} selected` : ""}</div>

            <div className="quote">
              <div className="line"><span>{inr(q.baseRate)}/hr Ã— {q.hours} h</span><span>{inr(q.timeAdjustedBase)}</span></div>
              {q.vehicleMultiplier !== 1 && <div className="line"><span>Vehicle type</span><span>Ã—{q.vehicleMultiplier}</span></div>}
              {q.demandMultiplier > 1 && <div className="line surge"><span>High demand surge</span><span>Ã—{q.demandMultiplier}</span></div>}
              <div className="line total"><span>Total</span><span>{inr(q.total)}</span></div>
              <div className="tiny muted">â‰ˆ {inr(q.effectiveHourly)}/hour Â· peak hours cost more, nights cost less</div>
            </div>

            {formErr && <div className="alert" role="alert">{formErr}</div>}
            <button className="btn block" disabled={busy || soldOut || !selectedAvailable}>{soldOut ? "Fully booked for this time" : busy ? "Bookingâ€¦" : !selectedAvailable ? "Select an available slot" : user ? `Book & pay ${inr(q.total)}` : "Log in to book"}</button>
            <div className="tiny muted row" style={{ gap: 6 }}><FaLock /> Online payments are secured by Razorpay test/live checkout. Free cancellation up to 1 hour before start.</div>
          </form>

          {slotsGrid && (<>
            <hr className="sep" />
            <h3>Slot map for this time</h3>
            <div className="slots">{slotsGrid.map((s) => <button type="button" key={s.n} className={`slot-${s.status} ${selectedSlot === s.n ? "slot-selected" : ""}`} disabled={s.status !== "available"} onClick={() => setSelectedSlot(s.n)} title={`Slot ${s.n}: ${s.status}`}>{s.n}</button>)}</div>
            <div className="slot-legend tiny muted mt"><span><i className="slot-available" /> Available</span><span><i className="slot-booked" /> Booked</span><span><i className="slot-occupied" /> Occupied</span></div>
            <div className="tiny muted mt">A free slot is assigned automatically when you book.</div>
          </>)}
        </aside>
      </div>
    </Layout>
  );
}
