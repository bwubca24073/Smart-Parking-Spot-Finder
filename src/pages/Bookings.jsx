import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaDirections, FaTicketAlt } from "react-icons/fa";
import Layout from "../components/Layout";
import QRTicket from "../components/QRTicket";
import api, { errMsg } from "../api/client";
import { confirm, toast } from "../lib/notify";
import { fmtRange, inr, refundPreview } from "../lib/format";

const PAY = { paid: "Paid", pending: "Pay at gate", refunded: "Refunded", partially_refunded: "Partly refunded" };

function Ticket({ b, highlight, onCancel }) {
  const active = b.status === "Confirmed" || b.status === "CheckedIn";
  return (
    <div className="ticket" style={highlight ? { borderColor: "#3b82f6", boxShadow: "0 0 0 3px rgba(59,130,246,.2)" } : undefined}>
      <div>
        <div className="row between">
          <h3 style={{ margin: 0 }}>{b.parking?.name || "Removed lot"}</h3>
          <span className={`chip ${b.status}`}>{b.status === "CheckedIn" ? "Checked in" : b.status === "NoShow" ? "No-show" : b.status}</span>
        </div>
        <div className="muted small">{b.parking?.address}</div>
        <div className="kv">
          <div><span>When</span><b>{fmtRange(b.startTime, b.endTime)}</b></div>
          <div><span>Slot</span><b>#{b.slotNumber}</b></div>
          <div><span>Vehicle</span><b>{b.vehicleNumber} · {b.vehicleType}</b></div>
          <div><span>Total</span><b>{inr(b.totalPrice + (b.overstayFee || 0))}</b></div>
          <div><span>Payment</span><b>{PAY[b.paymentStatus]}{b.refundAmount ? ` (${inr(b.refundAmount)} back)` : ""}</b></div>
          {b.overstayFee > 0 && <div><span>Overstay fee</span><b>{inr(b.overstayFee)}</b></div>}
        </div>
        <div className="row">
          {b.parking && <a className="btn ghost sm" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${b.parking.latitude},${b.parking.longitude}`}><FaDirections /> Directions</a>}
          {b.status === "Confirmed" && <button className="btn danger sm" onClick={() => onCancel(b)}>Cancel booking</button>}
        </div>
      </div>
      {active && <QRTicket code={b.code} ticketToken={b.ticketToken} />}
    </div>
  );
}

export default function Bookings() {
  const loc = useLocation();
  const [tab, setTab] = useState("upcoming");
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => api.get("/bookings/my", { params: { scope: tab } }).then((r) => { setList(r.data); setErr(""); }).catch((e) => setErr(errMsg(e))), [tab]);
  useEffect(() => { load(); }, [load]);

  const cancel = async (b) => {
    const r = refundPreview(b.totalPrice, b.startTime);
    const ok = await confirm({
      title: "Cancel this booking?",
      text: b.paymentStatus === "paid" ? `${r.label}: ${inr(r.amount)} will be refunded.` : "Nothing was charged yet.",
      confirmText: "Yes, cancel", danger: true,
    });
    if (!ok) return;
    try {
      const { data } = await api.put(`/bookings/${b._id}/cancel`);
      toast.success(data.refundAmount ? `Cancelled. ${inr(data.refundAmount)} refunded.` : "Booking cancelled");
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Layout>
      <div className="row between"><div><h1>My bookings</h1><p className="sub">Show the QR code or 8-character code at the gate.</p></div>
        <Link to="/parking" className="btn"><FaTicketAlt /> New booking</Link></div>
      <div className="tabs">{[["upcoming", "Upcoming"], ["past", "History"]].map(([k, l]) => <button key={k} className={`tab ${tab === k ? "on" : ""}`} onClick={() => { setList(null); setTab(k); }}>{l}</button>)}</div>
      {err && <div className="alert">{err}</div>}
      {!list ? <div className="spinner" /> : list.length === 0 ? (
        <div className="empty"><h3>{tab === "upcoming" ? "No upcoming bookings" : "No past bookings yet"}</h3><p>Find a spot and reserve it in under a minute.</p><Link to="/parking" className="btn mt">Find parking</Link></div>
      ) : (
        <div className="grid">{list.map((b) => <Ticket key={b._id} b={b} highlight={loc.state?.justBooked === b._id} onCancel={cancel} />)}</div>
      )}
    </Layout>
  );
}
