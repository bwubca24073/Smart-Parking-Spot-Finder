import { STATUS_LABEL } from "../lib/format";

export default function OccupancyBar({ live, compact = false }) {
  if (!live) return null;
  const pct = Math.round(live.occupancyRatio * 100);
  return (
    <div className="occ">
      {!compact && (
        <div className="row between small">
          <span className={`chip ${live.status}`}>{STATUS_LABEL[live.status]}</span>
          <span className="muted tiny">
            <span className={`dot ${live.sensorsOnline ? "" : "off"}`} /> {live.sensorsOnline ? "Live sensors" : "Booking data"}
          </span>
        </div>
      )}
      <div className="bar"><i className={live.status} style={{ width: `${pct}%` }} /></div>
      <div className="nums">
        <span><b>{live.free}</b> <span className="muted">free of {live.total}</span></span>
        <span className="muted">{pct}% full</span>
      </div>
    </div>
  );
}
