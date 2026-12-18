import "../styles/ParkingCard.css";
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { getDistance } from "geolib";
import Swal from "sweetalert2";
import {
  FaStar,
  FaMapMarkerAlt,
  FaChargingStation,
  FaShieldAlt,
  FaHeart
} from "react-icons/fa";

const parkingImages = [
  "https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=800",
  "https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?w=800",
  "https://images.unsplash.com/photo-1519583272095-6433daf26b6e?w=800",
  "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800",
  "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=800"
];

function ParkingCard({ searchText }) {
  const [parkingData, setParkingData] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const navigate = useNavigate();

  const handleFavorite = async (parkingId) => {
    const token = localStorage.getItem("token");

    if (!token) {
      Swal.fire({
  icon: "warning",
  title: "Login Required",
  text: "Please login first.",
  confirmButtonColor: "#2563eb",
});
      navigate("/login");
      return;
    }

    try {
      await axios.post(
        "http://localhost:5000/api/favorites",
        { parkingId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      Swal.fire({
  icon: "success",
  title: "Added to Favorites!",
  text: "Parking has been added to your favorites.",
  confirmButtonColor: "#2563eb",
});
    } catch (error) {
      console.log(error);
      Swal.fire({
  icon: "error",
  title: "Failed",
  text: error.response?.data?.message || "Failed to add favorite",
  confirmButtonColor: "#2563eb",
});
    }
  };

  const fetchParking = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/parking");
      setParkingData(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    // This legacy card is retained for backwards-compatible imports.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchParking();
  }, []);
  useEffect(() => {

  navigator.geolocation.getCurrentPosition(

    (position) => {

      setUserLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });

    },

    (error) => {

      console.log(error);

    }

  );

}, []);

  const handleBooking = async (parkingId) => {
    const token = localStorage.getItem("token");

    if (!token) {
      Swal.fire({
  icon: "warning",
  title: "Login Required",
  text: "Please login first.",
  confirmButtonColor: "#2563eb",
});
      navigate("/login");
      return;
    }

    try {
      await axios.post(
        "http://localhost:5000/api/bookings",
        { parkingId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      Swal.fire({
  icon: "success",
  title: "Booking Successful!",
  text: "Your parking has been reserved.",
  confirmButtonColor: "#2563eb",
});
      fetchParking(); // Refreshes the parking list data automatically
    } catch (error) {
      console.log(error);
      Swal.fire({
  icon: "error",
  title: "Booking Failed",
  text: error.response?.data?.message || "Something went wrong.",
  confirmButtonColor: "#2563eb",
});
    }
  };

  // Filters both by name and address as defined in your variable
  const filteredParking = parkingData
  .filter((parking) =>
    parking.name.toLowerCase().includes(searchText.toLowerCase()) ||
    parking.address.toLowerCase().includes(searchText.toLowerCase())
  )
  .sort((a, b) => {

    if (!userLocation) return 0;

    const distanceA = getDistance(
      userLocation,
      {
        latitude: a.latitude,
        longitude: a.longitude,
      }
    );

    const distanceB = getDistance(
      userLocation,
      {
        latitude: b.latitude,
        longitude: b.longitude,
      }
    );

    return distanceA - distanceB;

  });
const calculateDistance = (parking) => {

  if (!userLocation) return null;

  const distance = getDistance(
    userLocation,
    {
      latitude: parking.latitude,
      longitude: parking.longitude,
    }
  );

  return (distance / 1000).toFixed(1);

};
  return (
    <section className="cards">
      {filteredParking.map((parking, index) => (
        <div className="card" key={parking._id}>
          <div className="image-container">
            <img
              src={
                parking.image ||
                parkingImages[index % parkingImages.length]
              }
              alt={parking.name}
            />

            <button
              className="favorite"
              onClick={() => handleFavorite(parking._id)}
            >
              <FaHeart />
            </button>

            <div className="rating">
              <FaStar />
              <span>4.8</span>
            </div>

            <div className="available">🟢 Available</div>
          </div>

          <div className="card-content">
            <h2>{parking.name}</h2>

            <p className="location">
  <FaMapMarkerAlt />
  {parking.address}
</p>

{userLocation && (
  <p
    style={{
      color: "#2563eb",
      fontWeight: "600",
      marginTop: "6px",
      marginBottom: "10px"
    }}
  >
    📍 {calculateDistance(parking)} km away
  </p>
)}

            <p className="slots">
              {parking.availableSlots} Slots Available
            </p>

            <div className="badges">
              <span>
                <FaChargingStation />
                EV Charging
              </span>
              <span>
                <FaShieldAlt />
                CCTV
              </span>
            </div>

            <div className="price">
              <div>
                <small>Starting From</small>
                <h3>₹{parking.price} / hour</h3>
              </div>

              <div
  style={{
    display: "flex",
    gap: "10px",
    flexDirection: "column",
  }}
>

  <button
    className="book-btn"
    onClick={() => navigate(`/parking/${parking._id}`)}
  >
    View Details
  </button>

  <button
    className="book-btn"
    onClick={() => handleBooking(parking._id)}
  >
    Book Now
  </button>

</div>
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}

export default ParkingCard;
