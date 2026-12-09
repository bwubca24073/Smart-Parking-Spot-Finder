<<<<<<< HEAD
import { useEffect, useState } from "react";
import axios from "axios";
import { FaHeart, FaMapMarkerAlt, FaTrash } from "react-icons/fa";

function Favorites() {
  const [favorites, setFavorites] = useState([]);

  const token = localStorage.getItem("token");

  // ===========================
  // Fetch Favorites
  // ===========================

  const fetchFavorites = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/favorites",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setFavorites(res.data);

    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  // ===========================
  // Remove Favorite
  // ===========================

  const removeFavorite = async (id) => {

    try {

      await axios.delete(
        `http://localhost:5000/api/favorites/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert("❤️ Favorite Removed");

      fetchFavorites();

    } catch (error) {

      console.log(error);

    }

  };

  // ===========================
  // Book Parking
  // ===========================

  const bookParking = async (parkingId) => {

    try {

      await axios.post(
        "http://localhost:5000/api/bookings",
        {
          parkingId,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert("🎉 Booking Successful!");

    } catch (error) {

      alert(
        error.response?.data?.message ||
        "Booking Failed"
      );

    }

  };

  return (

    <div
      style={{
        padding: "40px",
        background: "#081018",
        minHeight: "100vh",
        color: "white",
      }}
    >

      <h1
        style={{
          marginBottom: "30px",
        }}
      >
        ❤️ My Favorite Parking
      </h1>

      {favorites.length === 0 ? (

        <h2>No Favorite Parking Found.</h2>

      ) : (

        favorites.map((fav) => (

          <div
            key={fav._id}
            style={{
              background: "#111827",
              borderRadius: "15px",
              padding: "20px",
              marginBottom: "20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >

            <div>

              <h2>{fav.parking.name}</h2>

              <p>
                <FaMapMarkerAlt />
                {" "}
                {fav.parking.address}
              </p>

              <p>
                ₹{fav.parking.price}/hour
              </p>

              <p>
                Available Slots :
                {" "}
                {fav.parking.availableSlots}
              </p>

            </div>

            <div
              style={{
                display: "flex",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >

              <button
                onClick={() =>
                  bookParking(fav.parking._id)
                }
                style={{
                  padding: "10px 18px",
                  border: "none",
                  borderRadius: "8px",
                  background: "#2563eb",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                Book
              </button>

              <button
                onClick={() =>
                  window.open(
                    `https://www.google.com/maps/dir/?api=1&destination=${fav.parking.latitude},${fav.parking.longitude}`,
                    "_blank"
                  )
                }
                style={{
                  padding: "10px 18px",
                  border: "none",
                  borderRadius: "8px",
                  background: "#16a34a",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                Navigate
              </button>

              <button
                onClick={() =>
                  removeFavorite(fav._id)
                }
                style={{
                  padding: "10px 18px",
                  border: "none",
                  borderRadius: "8px",
                  background: "#dc2626",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                <FaTrash />
              </button>

            </div>

          </div>

        ))

      )}

    </div>

  );

}

export default Favorites;
=======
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
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
