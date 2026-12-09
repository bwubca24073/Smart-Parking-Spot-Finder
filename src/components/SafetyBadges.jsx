import { AMENITY_ITEMS as ITEMS, safetyLabel } from "../lib/amenities";

/** compact: only icons that are present. full: show all, greyed out when missing */
export default function SafetyBadges({ amenities = {}, compact = false }) {
  return (
    <div className="amen">
      {ITEMS.filter(([k]) => !compact || amenities[k]).map(([k, label, Icon]) => (
        <span key={k} className={amenities[k] ? "" : "off"} title={label}><Icon /> {label}</span>
      ))}
    </div>
  );
}

export function SafetyScore({ score }) {
  return (
    <div className="safety">
      <div className="ring" style={{ "--p": score }} data-v={score} />
      <div><b>{safetyLabel(score)} safety</b><div className="muted small">Based on CCTV, guard, lighting & controlled entry</div></div>
    </div>
  );
}
