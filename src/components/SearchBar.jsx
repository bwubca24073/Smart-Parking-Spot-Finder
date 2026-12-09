import "../styles/SearchBar.css";
<<<<<<< HEAD
import {
  FaMapMarkerAlt,
  FaCar,
  FaSearch,
  FaCalendarAlt,
} from "react-icons/fa";

function SearchBar({ searchText, setSearchText }) {
  return (
    <section className="search-container">

      <div className="search-box">

        <div className="field">
          <FaMapMarkerAlt className="icon" />
          <input
  type="text"
  placeholder="Search Parking..."
  value={searchText}
  onChange={(e) => setSearchText(e.target.value)}
/>
        </div>

        <div className="field">
          <FaMapMarkerAlt className="icon" />
          <input
  type="text"
  placeholder="Search Parking..."
  value={searchText}
  onChange={(e) => setSearchText(e.target.value)}
/>
        </div>

        <div className="field">
          <FaCar className="icon" />
          <select>
            <option>Car</option>
            <option>Bike</option>
            <option>EV</option>
          </select>
        </div>

        <div className="field">
          <FaCalendarAlt className="icon" />
          <input type="date" />
        </div>

        <button
  className="search-btn"
  onClick={() => {
    const cards = document.querySelector(".cards");

    if (cards) {
      cards.scrollIntoView({
        behavior: "smooth",
      });
    }
  }}
>
  <FaSearch />
  Search
</button>

      </div>

=======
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
    const p = new URLSearchParams({ vehicle, duration, start: Number.isNaN(start) ? snapUp(nowMs()) : start });
    if (q.trim()) p.set("q", q.trim());
    nav(`/parking?${p}`);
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
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
    </section>
  );
}

<<<<<<< HEAD
export default SearchBar;
=======
export default SearchBar;
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
