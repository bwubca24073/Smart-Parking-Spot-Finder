<<<<<<< HEAD
import { useState } from "react";

import Navbar from "../components/Navbar";
import SearchBar from "../components/SearchBar";
import ParkingCard from "../components/ParkingCard";

function Parking() {

  const [searchText, setSearchText] = useState("");

  return (

    <>

      <Navbar />

      <div style={{ marginTop: "120px" }}>

  <div
    style={{
      textAlign: "center",
      marginBottom: "40px",
    }}
  >
    <h1
      style={{
        fontSize: "42px",
        fontWeight: "700",
        color: "#174a9b",
      }}
    >
      Find Your Perfect Parking Spot 🚗
    </h1>

    <p
      style={{
        color: "#64748b",
        fontSize: "18px",
        marginTop: "10px",
      }}
    >
      Search, compare and reserve nearby parking spaces instantly.
    </p>
  </div>

        <SearchBar
          searchText={searchText}
          setSearchText={setSearchText}
        />

        <ParkingCard
          searchText={searchText}
        />

      </div>

    </>

  );

}

export default Parking;
=======
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaCrosshairs, FaSearch } from "react-icons/fa";
import Layout from "../components/Layout";
import LotCard from "../components/LotCard";
import { AMENITY_ITEMS } from "../lib/amenities";
import api, { errMsg } from "../api/client";
import useLiveUpdates, { mergeLive } from "../hooks/useLiveUpdates";
import useFavorites from "../hooks/useFavorites";
import { DURATIONS, snapUp, toLocalInput, nowMs } from "../lib/format";
import { toast } from "../lib/notify";

const SORTS = [["smart", "Best match"], ["distance", "Nearest"], ["price", "Cheapest"], ["safety", "Safest"], ["availability", "Most space"]];

export default function Parking() {
  const [sp, setSp] = useSearchParams();
  const [lots, setLots] = useState([]);
  const [loadedKey, setLoadedKey] = useState(null);
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const { ids, toggle } = useFavorites();

  // all filter state lives in the URL, so results are shareable and survive refresh
  const startMs = Number(sp.get("start")) || snapUp(nowMs());
  const f = {
    q: sp.get("q") || "", vehicle: sp.get("vehicle") || "car", duration: Number(sp.get("duration")) || 120,
    sort: sp.get("sort") || "smart", maxPrice: sp.get("maxPrice") || "", features: (sp.get("features") || "").split(",").filter(Boolean),
    lat: sp.get("lat"), lng: sp.get("lng"),
  };
  const set = (patch) => {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) (v === "" || v == null || (Array.isArray(v) && !v.length)) ? next.delete(k) : next.set(k, Array.isArray(v) ? v.join(",") : v);
    setSp(next, { replace: true });
  };

  const [qText, setQText] = useState(f.q);
  useEffect(() => { const t = setTimeout(() => qText !== f.q && set({ q: qText }), 350); return () => clearTimeout(t); }); // debounce typing
  const key = sp.toString();
  const loading = loadedKey !== key;

  useEffect(() => {
    let alive = true;
    const params = { duration: f.duration, vehicleType: f.vehicle, sort: f.sort, start: startMs };
    if (f.q) params.q = f.q;
    if (f.maxPrice) params.maxPrice = f.maxPrice;
    if (f.features.length) params.features = f.features.join(",");
    if (f.lat && f.lng) { params.lat = f.lat; params.lng = f.lng; }
    api.get("/parking", { params })
      .then((r) => { if (alive) { setLots(r.data); setError(""); } })
      .catch((e) => alive && setError(errMsg(e)))
      .finally(() => alive && setLoadedKey(key));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useLiveUpdates(useCallback((ev) => setLots((l) => mergeLive(l, ev)), []));

  const locate = () => {
    if (!navigator.geolocation) return toast.error("Your browser doesn't support location");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { set({ lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5), sort: f.sort === "smart" ? "smart" : f.sort }); setLocating(false); toast.success("Using your location"); },
      () => { setLocating(false); toast.error("Couldn't get your location. Check browser permission."); },
      { timeout: 8000 }
    );
  };

  const toggleFeature = (k) => set({ features: f.features.includes(k) ? f.features.filter((x) => x !== k) : [...f.features, k] });
  const search = useMemo(() => `?start=${startMs}&duration=${f.duration}&vehicle=${f.vehicle}`, [startMs, f.duration, f.vehicle]);

  return (
    <Layout>
      <h1>Find parking</h1>
      <p className="sub">Prices and availability are calculated for the exact time you choose.</p>

      <div className="card filters mb">
        <div className="filter-grid">
          <label className="f">Search<input className="input" placeholder="Area or lot name" value={qText} onChange={(e) => setQText(e.target.value)} /></label>
          <label className="f">Arrive
            <input className="input" type="datetime-local" step={1800} min={toLocalInput(nowMs())} value={toLocalInput(startMs)}
              onChange={(e) => { const ms = snapUp(new Date(e.target.value).getTime()); if (!Number.isNaN(ms)) set({ start: ms }); }} />
          </label>
          <label className="f">Stay for
            <select className="input" value={f.duration} onChange={(e) => set({ duration: e.target.value })}>{DURATIONS.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select>
          </label>
          <label className="f">Vehicle
            <select className="input" value={f.vehicle} onChange={(e) => set({ vehicle: e.target.value })}><option value="car">Car</option><option value="suv">SUV</option><option value="bike">Bike</option></select>
          </label>
          <label className="f">Max ₹/hour<input className="input" type="number" min="0" placeholder="Any" value={f.maxPrice} onChange={(e) => set({ maxPrice: e.target.value })} /></label>
          <label className="f">Sort by
            <select className="input" value={f.sort} onChange={(e) => set({ sort: e.target.value })}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <button className="btn ghost" onClick={locate} disabled={locating}><FaCrosshairs /> {f.lat ? "Location set" : locating ? "Locating…" : "Use my location"}</button>
        </div>
        <div className="feature-pills">
          {AMENITY_ITEMS.map(([k, label, Icon]) => (
            <button key={k} className={`pill ${f.features.includes(k) ? "on" : ""}`} onClick={() => toggleFeature(k)}><Icon /> {label}</button>
          ))}
        </div>
      </div>

      {error && <div className="alert mb">{error}</div>}
      {loading && !lots.length ? (
        <div className="grid grid-3">{[1, 2, 3].map((i) => <div key={i} className="skeleton" />)}</div>
      ) : lots.length === 0 ? (
        <div className="empty"><FaSearch size={28} /><h3>No parking matches those filters</h3><p>Try a different time, remove a feature filter, or raise your price limit.</p></div>
      ) : (
        <>
          <p className="muted small mb">{lots.length} lot{lots.length > 1 ? "s" : ""} · live availability <span className="dot" /></p>
          <div className="grid grid-3" style={{ opacity: loading ? 0.6 : 1, transition: ".2s" }}>
            {lots.map((l) => <LotCard key={l._id} lot={l} isFav={ids.has(l._id)} onToggleFav={toggle} search={search} />)}
          </div>
        </>
      )}
    </Layout>
  );
}
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
