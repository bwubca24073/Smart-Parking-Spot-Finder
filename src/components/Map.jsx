import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap
} from "react-leaflet";
import axios from "axios";
import "leaflet/dist/leaflet.css";

import { useEffect, useState } from "react";
function LocationMarker() {

  const [position, setPosition] = useState(null);

  const map = useMap();

  useEffect(() => {

    navigator.geolocation.getCurrentPosition(

      (position) => {

        const currentLocation = [
          position.coords.latitude,
          position.coords.longitude
        ];

        setPosition(currentLocation);

        map.flyTo(currentLocation, 16);

      },

      (error) => {

        console.log(error);

      }

    );

  }, [map]);

  return position ? (

    <Marker position={position}>

      <Popup>

        📍 You are here

      </Popup>

    </Marker>

  ) : null;

}
function Map() {
    const [parkings, setParkings] = useState([]);
    useEffect(() => {

  const fetchParking = async () => {

    try {

      const res = await axios.get(
        "http://localhost:5000/api/parking"
      );

      setParkings(res.data);

    } catch (error) {

      console.log(error);

    }

  };

  fetchParking();

}, []);
  return (

    <MapContainer
      center={[22.7234, 88.4812]}
      zoom={15}
      style={{
        height: "600px",
        width: "100%"
      }}
    >

      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <LocationMarker />
      {parkings.map((parking) => (

  <Marker
    key={parking._id}
    position={[
      Number(parking.latitude),
      Number(parking.longitude)
    ]}
  >

    <Popup>

  <h3>{parking.name}</h3>

  <p>{parking.address}</p>

  <p>₹{parking.price} / hour</p>

  <p>
    Available Slots: {parking.availableSlots}
  </p>

  <button
    style={{
      marginTop: "10px",
      padding: "8px 14px",
      background: "#2563eb",
      color: "white",
      border: "none",
      borderRadius: "8px",
      cursor: "pointer"
    }}
    onClick={() => {

      window.open(

        `https://www.google.com/maps/dir/?api=1&destination=${parking.latitude},${parking.longitude}`,

        "_blank"

      );

    }}
  >
    🧭 Navigate
  </button>

</Popup>

  </Marker>

))}
    </MapContainer>

  );

}

export default Map;