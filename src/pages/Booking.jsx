import { useEffect, useState } from "react";
import axios from "axios";

function Booking() {

  const [bookings, setBookings] = useState([]);

  // ==========================
  // Fetch Bookings
  // ==========================

  const fetchBookings = async () => {

    try {

      const token = localStorage.getItem("token");

      const res = await axios.get(
        "http://localhost:5000/api/bookings/my",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setBookings(res.data);

    } catch (error) {

      console.log(error);

    }

  };

  // ==========================
  // Load Bookings
  // ==========================

  useEffect(() => {
    // Legacy page retained for backwards-compatible imports.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchBookings();

  }, []);

  // ==========================
  // Cancel Booking
  // ==========================

  const handleCancel = async (bookingId) => {

    try {

      const token = localStorage.getItem("token");

      await axios.put(
        `http://localhost:5000/api/bookings/cancel/${bookingId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert("✅ Booking Cancelled!");

      // Refresh bookings from backend
      fetchBookings();

    } catch (error) {

      console.log(error);

      alert(
        error.response?.data?.message ||
        "Failed to Cancel Booking"
      );

    }

  };

  return (

    <div style={{ padding: "40px" }}>

      <h1>📅 My Bookings</h1>

      {bookings.length === 0 ? (

        <p>No Bookings Yet.</p>

      ) : (

        bookings.map((booking) => (

          <div
            key={booking._id}
            style={{
              border: "1px solid #ccc",
              padding: "20px",
              marginTop: "20px",
              borderRadius: "10px",
            }}
          >

            <h2>{booking.parking?.name}</h2>

            <p>📍 {booking.parking?.address}</p>

            <p>Status: {booking.status}</p>

            {booking.status !== "Cancelled" && (

              <button
                onClick={() => handleCancel(booking._id)}
                style={{
                  marginTop: "15px",
                  padding: "10px 20px",
                  cursor: "pointer",
                  background: "#ff4444",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                }}
              >
                Cancel Booking
              </button>

            )}

            <p style={{ marginTop: "15px" }}>
              Booked On:{" "}
              {new Date(booking.bookingTime).toLocaleString()}
            </p>

          </div>

        ))

      )}

    </div>

  );

}

export default Booking;
