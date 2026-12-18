import "../styles/SearchBar.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaMapMarkerAlt, FaCar, FaSearch, FaCalendarAlt, FaClock } from "react-icons/fa";
import { DURATIONS, snapUp, toLocalInput, nowMs } from "../lib/format";

function SearchBar() {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [vehicle, setVehicle] = useState("car");
  const [when, setWhen] = useState(toLocalInput(snapUp(nowMs())));
  const [duration, setDuration] = useState(120);

  const go = (e) => {
    e?.preventDefault();
    const start = snapUp(new Date(when).getTime());
    const navigateToResults = (position) => {
      const p = new URLSearchParams({ vehicle, duration, start: Number.isNaN(start) ? snapUp(nowMs()) : start });
      if (q.trim()) p.set("q", q.trim());
      if (position) {
        p.set("lat", position.coords.latitude.toFixed(5));
        p.set("lng", position.coords.longitude.toFixed(5));
      }
      nav(`/parking?${p}`);
    };
    // Location is an enhancement; if permission is denied, the area/name query
    // still works as a manual fallback against the stored facilities.
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(navigateToResults, () => navigateToResults(null), { timeout: 6000 });
    else navigateToResults(null);
  };

  return (
    <section className="search-container">
      <form className="search-box" onSubmit={go}>
        <div className="field"><FaMapMarkerAlt className="icon" /><input type="text" placeholder="Area or parking name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="field"><FaCar className="icon" />
          <select value={vehicle} onChange={(e) => setVehicle(e.target.value)}><option value="car">Car</option><option value="suv">SUV</option><option value="bike">Bike</option></select></div>
        <div className="field"><FaCalendarAlt className="icon" /><input type="datetime-local" step={1800} min={toLocalInput(nowMs())} value={when} onChange={(e) => setWhen(e.target.value)} /></div>
        <div className="field"><FaClock className="icon" />
          <select value={duration} onChange={(e) => setDuration(e.target.value)}>{DURATIONS.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select></div>
        <button className="search-btn" type="submit"><FaSearch /> Search</button>
      </form>
    </section>
  );
}

export default SearchBar;
