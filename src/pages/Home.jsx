<<<<<<< HEAD
import { useState } from "react";
import HomeSections from "../components/HomeSections";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import SearchBar from "../components/SearchBar";
import ParkingCard from "../components/ParkingCard";
import Footer from "../components/Footer";
function Home() {

  const [searchText, setSearchText] = useState("");

  return (
    <>
      <Navbar />

      <Hero />

      <SearchBar
        searchText={searchText}
        setSearchText={setSearchText}
      />

      <ParkingCard
        searchText={searchText}
      />
      <HomeSections />
      <Footer />
    </>
  );

}

export default Home;
=======
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import Hero from "../components/Hero";
import SearchBar from "../components/SearchBar";
import Stats from "../components/Stats";
import LotCard from "../components/LotCard";
import HomeSections from "../components/HomeSections";
import api from "../api/client";
import useLiveUpdates, { mergeLive } from "../hooks/useLiveUpdates";
import useFavorites from "../hooks/useFavorites";

function Home() {
  const [lots, setLots] = useState([]);
  const { ids, toggle } = useFavorites();
  useEffect(() => { api.get("/parking").then((r) => setLots(r.data)).catch(() => {}); }, []);
  useLiveUpdates(useCallback((ev) => setLots((l) => mergeLive(l, ev)), []));

  return (
    <Layout bare>
      <Hero />
      <SearchBar />
      <Stats lots={lots} />
      {lots.length > 0 && (
        <section style={{ background: "#0b1220", padding: "20px 70px 90px" }}>
          <div className="row between mb"><div><h2 style={{ color: "#fff", fontSize: 28 }}>Top picks right now</h2><p className="muted">Ranked by distance, price, safety and free space.</p></div>
            <Link to="/parking" className="btn ghost">See all →</Link></div>
          <div className="grid grid-3">{lots.slice(0, 3).map((l) => <LotCard key={l._id} lot={l} isFav={ids.has(l._id)} onToggleFav={toggle} />)}</div>
        </section>
      )}
      <HomeSections />
    </Layout>
  );
}

export default Home;
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
