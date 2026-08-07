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