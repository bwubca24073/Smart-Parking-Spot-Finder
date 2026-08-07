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