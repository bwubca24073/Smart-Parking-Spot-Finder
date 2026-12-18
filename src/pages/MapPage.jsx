import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { FaCrosshairs, FaSearch } from "react-icons/fa";
import "../lib/leafletIcons";
import Layout from "../components/Layout";
import api, { errMsg } from "../api/client";
import useLiveUpdates, { mergeLive } from "../hooks/useLiveUpdates";
import { inr } from "../lib/format";
import { toast } from "../lib/notify";

const MAP_TILE_URL = import.meta.env.VITE_MAP_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const MAP_ATTRIBUTION = import.meta.env.VITE_MAP_ATTRIBUTION || "&copy; OpenStreetMap contributors";
const DEFAULT_CENTER = [22.5726, 88.3639];

const pin = (lot) => L.divIcon({
  className: "",
  html: `<div class="pin ${lot.live?.status || "available"}"><span>${lot.window?.free ?? lot.live?.free ?? ""}</span></div>`,
  iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -30],
});

function FitBounds({ lots, me }) {
  const map = useMap();
  useEffect(() => {
    if (lots.length) {
      const points = lots.map((lot) => [lot.latitude, lot.longitude]);
      if (me) points.push(me);
      map.fitBounds(L.latLngBounds(points), { padding: [50, 50], maxZoom: 15 });
    } else if (me) map.flyTo(me, 14);
  }, [lots, me, map]);
  return null;
}

function FocusLot({ lot }) {
  const map = useMap();
  useEffect(() => {
    if (lot) map.flyTo([lot.latitude, lot.longitude], Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [lot, map]);
  return null;
}

function lotDistance(lot) {
  return lot.distanceKm == null ? "Distance unavailable" : `${lot.distanceKm} km away`;
}

export default function MapPage() {
  const [lots, setLots] = useState([]);
  const [me, setMe] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async (position = me, textQuery = query) => {
    setLoading(true); setErr("");
    try {
      if (position) await api.get("/parking/nearby", { params: { lat: position[0], lng: position[1], radius: 5000 } });
      const { data } = await api.get("/parking", {
        params: { lat: position?.[0], lng: position?.[1], radius: 5000, q: textQuery || undefined, sort: "distance" },
      });
      setLots(data);
      setSelectedId(data[0]?._id || null);
    } catch (e) {
      setErr(errMsg(e));
      setLots([]);
    } finally { setLoading(false); }
  }, [me, query]);

  useEffect(() => {
    // The initial data load synchronizes the page with browser location.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!navigator.geolocation) { load(null, ""); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { const position = [p.coords.latitude, p.coords.longitude]; setMe(position); load(position, ""); },
      () => { setLoading(false); setErr("Location permission was denied. Search by parking name or area below."); load(null, ""); },
      { timeout: 8000 }
    );
    // load is intentionally called once on mount; later searches are explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLiveUpdates(useCallback((ev) => setLots((current) => mergeLive(current, ev)), []));

  const locate = () => {
    if (!navigator.geolocation) { toast.error("Your browser does not support location"); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { const position = [p.coords.latitude, p.coords.longitude]; setMe(position); setQuery(""); load(position, "").finally(() => setLocating(false)); },
      () => { setLocating(false); toast.error("Couldn't get your location. Search by area instead."); },
      { timeout: 8000 }
    );
  };

  const searchLocation = async (event) => {
    event.preventDefault();
    if (!query.trim()) { load(me, ""); return; }
    try {
      const { data } = await api.get("/parking/geocode", { params: { q: query.trim() } });
      const position = [data.latitude, data.longitude];
      setMe(position);
      setQuery("");
      await load(position, "");
    } catch (e) { setErr(errMsg(e)); }
  };

  const selected = lots.find((lot) => lot._id === selectedId) || null;

  return (
    <Layout>
      <div className="row between mb">
        <div><h1>Live map</h1><p className="sub" style={{ margin: 0 }}>OpenStreetMap locations with DEMO availability.</p></div>
        <div className="row"><span className="chip available">● Available</span><span className="chip moderate">● Filling</span><span className="chip full">● Full</span>
          <button className="btn ghost sm" onClick={locate} disabled={locating}><FaCrosshairs /> {locating ? "Finding you…" : "Find me"}</button></div>
      </div>
      <form className="card row mb" onSubmit={searchLocation}>
        <FaSearch className="muted" /><input className="input grow" placeholder="Search an area or parking name" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="btn" type="submit">Search</button>
      </form>
      <div className="alert info mb"><b>DEMO:</b> parking locations come from OpenStreetMap; availability and occupancy are simulated from ParkPilot reservations.</div>
      {err && <div className="alert mb">{err}</div>}
      <div className="map-box">
        <MapContainer center={DEFAULT_CENTER} zoom={12} style={{ height: "100%", width: "100%" }}>
          <TileLayer url={MAP_TILE_URL} attribution={MAP_ATTRIBUTION} />
          <FitBounds lots={lots} me={me} />
          <FocusLot lot={selected} />
          {me && <Marker position={me}><Popup>📍 You are here</Popup></Marker>}
          {lots.map((lot) => (
            <Marker key={lot._id} position={[lot.latitude, lot.longitude]} icon={pin(lot)} eventHandlers={{ click: () => setSelectedId(lot._id) }}>
              <Popup minWidth={240}>
                <div style={{ color: "#0b1220" }}><b>{lot.name}</b><div style={{ fontSize: 12, color: "#475569", marginBottom: 8 }}>{lot.address}</div>
                  <div style={{ marginBottom: 6 }}>{lotDistance(lot)} · {inr(lot.pricePerHour)}/hr</div>
                  <div style={{ marginBottom: 10 }}><b>{lot.window?.free ?? lot.live?.free ?? "—"}</b> demo slots available</div>
                  <Link to={`/parking/${lot._id}`} style={{ background: "#2563eb", color: "#fff", padding: "7px 12px", borderRadius: 8, fontSize: 13, display: "inline-block" }}>View details / book</Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
      {loading ? <div className="spinner mt" /> : lots.length === 0 ? (
        <div className="empty mt"><h3>No nearby parking locations found</h3><p>Try a broader area or allow location access. Search results are limited to 5 km when a location is available.</p></div>
      ) : (
        <div className="grid grid-3 mt">{lots.map((lot) => <article key={lot._id} className={`lot ${selectedId === lot._id ? "map-card-selected" : ""}`} onClick={() => setSelectedId(lot._id)}>
          <div className="body"><h3>{lot.name}</h3><div className="addr">{lot.address}</div><div className="muted small mt">{lotDistance(lot)}</div>
            <div className="row between mt"><b>{inr(lot.pricePerHour)}/hr</b><span className="chip available">{lot.window?.free ?? lot.live?.free ?? 0} demo free</span></div>
            <div className="actions mt"><Link className="btn ghost grow" to={`/parking/${lot._id}`}>View details</Link><Link className="btn grow" to={`/parking/${lot._id}`}>Book</Link></div>
          </div>
        </article>)}</div>
      )}
    </Layout>
  );
}
