<<<<<<< HEAD
import Navbar from "../components/Navbar";
import Map from "../components/Map";

function MapPage() {

  return (

    <>
      <Navbar />

      <div style={{ marginTop: "90px" }}>

        <Map />

      </div>

    </>

  );

}

export default MapPage;
=======
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { FaCrosshairs } from "react-icons/fa";
import "../lib/leafletIcons";
import Layout from "../components/Layout";
import api, { errMsg } from "../api/client";
import useLiveUpdates, { mergeLive } from "../hooks/useLiveUpdates";
import { inr } from "../lib/format";
import { toast } from "../lib/notify";

const MAP_TILE_URL = import.meta.env.VITE_MAP_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const MAP_ATTRIBUTION = import.meta.env.VITE_MAP_ATTRIBUTION || "&copy; OpenStreetMap contributors";

const pin = (lot) =>
  L.divIcon({
    className: "",
    html: `<div class="pin ${lot.live?.status || "available"}"><span>${lot.live?.free ?? ""}</span></div>`,
    iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -30],
  });

function FitBounds({ lots, me }) {
  const map = useMap();
  useEffect(() => {
    if (me) { map.flyTo(me, 14); return; }
    if (lots.length) map.fitBounds(L.latLngBounds(lots.map((l) => [l.latitude, l.longitude])), { padding: [60, 60], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lots.length, me]);
  return null;
}

export default function MapPage() {
  const [lots, setLots] = useState([]);
  const [me, setMe] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => { api.get("/parking").then((r) => setLots(r.data)).catch((e) => setErr(errMsg(e))); }, []);
  useLiveUpdates(useCallback((ev) => setLots((l) => mergeLive(l, ev)), []));

  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => setMe([p.coords.latitude, p.coords.longitude]),
      () => toast.error("Couldn't get your location. Check browser permission."),
      { timeout: 8000 }
    );

  return (
    <Layout>
      <div className="row between mb">
        <div><h1>Live map</h1><p className="sub" style={{ margin: 0 }}>Pin number = free spaces right now. Colours update in real time.</p></div>
        <div className="row"><span className="chip available">● Plenty</span><span className="chip moderate">● Filling</span><span className="chip busy">● Almost full</span><span className="chip full">● Full</span>
          <button className="btn ghost sm" onClick={locate}><FaCrosshairs /> Find me</button></div>
      </div>
      {err && <div className="alert mb">{err}</div>}
      <div className="map-box">
        <MapContainer center={[22.5726, 88.3639]} zoom={11} style={{ height: "100%", width: "100%" }}>
          <TileLayer url={MAP_TILE_URL} attribution={MAP_ATTRIBUTION} />
          <FitBounds lots={lots} me={me} />
          {me && <Marker position={me}><Popup>📍 You are here</Popup></Marker>}
          {lots.map((l) => (
            <Marker key={l._id + l.live?.status} position={[l.latitude, l.longitude]} icon={pin(l)}>
              <Popup minWidth={230}>
                <div style={{ color: "#0b1220" }}>
                  <b>{l.name}</b><div style={{ fontSize: 12, color: "#475569", marginBottom: 8 }}>{l.address}</div>
                  <div style={{ marginBottom: 6 }}>{inr(l.pricePerHour)}/hr · safety {l.safetyScore}/100</div>
                  <div style={{ marginBottom: 10 }}><b>{l.live?.free}</b> of {l.live?.total} free</div>
                  <Link to={`/parking/${l._id}`} style={{ background: "#2563eb", color: "#fff", padding: "7px 12px", borderRadius: 8, fontSize: 13, display: "inline-block" }}>View & book</Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </Layout>
  );
}
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
