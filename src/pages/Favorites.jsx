import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import LotCard from "../components/LotCard";
import api, { errMsg } from "../api/client";
import useLiveUpdates, { mergeLive } from "../hooks/useLiveUpdates";
import { toast } from "../lib/notify";

export default function Favorites() {
  const [lots, setLots] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api.get("/favorites").then((r) => setLots(r.data)).catch((e) => setErr(errMsg(e))); }, []);
  useLiveUpdates(useCallback((ev) => setLots((l) => (l ? mergeLive(l, ev) : l)), []));

  const remove = async (id) => {
    try { await api.delete(`/favorites/${id}`); setLots((l) => l.filter((x) => x._id !== id)); toast.info("Removed from favourites"); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Layout>
      <h1>Favourite lots</h1><p className="sub">Your saved places with live availability.</p>
      {err && <div className="alert">{err}</div>}
      {!lots ? <div className="spinner" /> : lots.length === 0 ? (
        <div className="empty"><h3>No favourites yet</h3><p>Tap the heart on any lot to save it here.</p><Link to="/parking" className="btn mt">Browse parking</Link></div>
      ) : <div className="grid grid-3">{lots.map((l) => <LotCard key={l._id} lot={l} isFav onToggleFav={remove} />)}</div>}
    </Layout>
  );
}
