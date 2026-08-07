import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";

function ParkingDetails() {

  const { id } = useParams();

  const navigate = useNavigate();

  const [parking, setParking] = useState(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {

    const fetchParking = async () => {

      try {

        const res = await axios.get(
          `http://localhost:5000/api/parking/${id}`
        );

        setParking(res.data);

      }

      catch (error) {

        console.log(error);

      }

      finally {

        setLoading(false);

      }

    };

    fetchParking();

  }, [id]);

  if (loading) {

    return <h2 style={{ padding: "40px" }}>Loading...</h2>;

  }

  if (!parking) {

    return <h2 style={{ padding: "40px" }}>Parking Not Found</h2>;

  }

  return (

    <div
      style={{
        maxWidth: "900px",
        margin: "120px auto",
        padding: "30px",
        background: "#fff",
        borderRadius: "18px",
        boxShadow: "0 10px 30px rgba(0,0,0,.1)"
      }}
    >

      <img
  src={
    parking.image ||
    "https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=1200"
  }
  alt={parking.name}
  style={{
    width: "100%",
    height: "350px",
    objectFit: "cover",
    borderRadius: "16px",
    marginBottom: "25px",
  }}
/>

<h1>{parking.name}</h1>

<hr />

      <div style={{ marginTop: "25px", lineHeight: "2" }}>

  <h3>📍 {parking.address}</h3>

  <h2 style={{ color: "#2563eb" }}>
    ₹{parking.price} / hour
  </h2>

  <p>
    🚗 <strong>Total Slots:</strong> {parking.totalSlots}
  </p>

  <p>
    🟢 <strong>Available Slots:</strong> {parking.availableSlots}
  </p>

  <p>
    ⭐ Rating: 4.8 / 5
  </p>

  <p>
    🔒 CCTV Protected
  </p>

  <p>
    ⚡ EV Charging Available
  </p>

</div>

      <div
  style={{
    display: "flex",
    gap: "15px",
    marginTop: "30px",
  }}
>

  <button
    onClick={() => navigate("/parking")}
    style={{
      padding: "12px 25px",
      border: "none",
      background: "#6b7280",
      color: "white",
      borderRadius: "10px",
      cursor: "pointer",
    }}
  >
    ← Back
  </button>

  <button
    style={{
      padding: "12px 25px",
      border: "none",
      background: "#2563eb",
      color: "white",
      borderRadius: "10px",
      cursor: "pointer",
      fontWeight: "bold",
    }}
  >
    🚗 Book Now
  </button>

</div>

    </div>

  );

}

export default ParkingDetails;