import { Link, useNavigate } from "react-router-dom";
import { FaHeart, FaRegHeart, FaShieldAlt, FaLocationArrow } from "react-icons/fa";
import OccupancyBar from "./OccupancyBar";
import SafetyBadges from "./SafetyBadges";
import { inr, lotImage } from "../lib/format";

export default function LotCard({ lot, isFav, onToggleFav, search = "" }) {
  const nav = useNavigate();
  const w = lot.window;
  return (
    <article className="lot">
      <div className="img" style={{ backgroundImage: `url(${lotImage(lot)})` }}>
        <div className="tags">
          <span className="row" style={{ gap: 6 }}>
            {lot.recommended && <span className="chip rec">★ Best match</span>}
            <span className="chip"><FaShieldAlt /> {lot.safetyScore}</span>
          </span>
          {onToggleFav && (
            <button className={`icon-btn ${isFav ? "on" : ""}`} aria-label={isFav ? "Remove from favourites" : "Add to favourites"} onClick={() => onToggleFav(lot._id)}>
              {isFav ? <FaHeart /> : <FaRegHeart />}
            </button>
          )}
        </div>
      </div>
      <div className="body">
        <div>
          <h3>{lot.name}</h3>
          <div className="addr">{lot.address}</div>
        </div>
        <div className="row between">
          <div className="price">{inr(w ? w.price : lot.pricePerHour)} <small>{w ? "for your slot" : "/ hour"}</small>
            {w?.demandMultiplier > 1 && <div className="tiny surge">↑ high demand pricing</div>}
          </div>
          {lot.distanceKm != null && <span className="chip"><FaLocationArrow /> {lot.distanceKm} km</span>}
        </div>
        <OccupancyBar live={lot.live} />
        <div className="muted small mt">{lot.totalSlots} total · {lot.live?.free ?? lot.window?.free ?? 0} demo slots available</div>
        <SafetyBadges amenities={lot.amenities} compact />
        <div className="actions">
          <Link to={`/parking/${lot._id}${search}`} className="btn ghost grow">Details</Link>
          <button className="btn grow" disabled={w ? w.free < 1 : lot.live?.free < 1} onClick={() => nav(`/parking/${lot._id}${search}`)}>
            {(w ? w.free < 1 : lot.live?.free < 1) ? "Full" : "Book"}
          </button>
        </div>
      </div>
    </article>
  );
}
