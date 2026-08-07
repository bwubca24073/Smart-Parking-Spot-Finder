import { useState, useEffect } from "react";
import axios from "axios";

function Admin() {

  const [formData, setFormData] = useState({
    name: "",
    address: "",
    price: "",
    totalSlots: "",
    availableSlots: "",
    latitude: "",
    longitude: "",
    image: ""
  });

  const [parkings, setParkings] = useState([]);
  const [editingId, setEditingId] = useState(null);

  // ===========================
  // Fetch All Parkings
  // ===========================

  const fetchParkings = async () => {

    try {

      const res = await axios.get(
        "http://localhost:5000/api/parking"
      );

      setParkings(res.data);

    } catch (error) {

      console.log(error);

    }

  };

  useEffect(() => {

    fetchParkings();

  }, []);

  // ===========================
  // Handle Form Change
  // ===========================

  const handleChange = (e) => {

    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });

  };

  // ===========================
  // Add / Update Parking
  // ===========================

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      if (editingId) {

        await axios.put(
          `http://localhost:5000/api/parking/${editingId}`,
          formData
        );

        alert("✏️ Parking Updated Successfully!");

      } else {

        await axios.post(
          "http://localhost:5000/api/parking",
          formData
        );

        alert("✅ Parking Added Successfully!");

      }

      fetchParkings();

      setFormData({
        name: "",
        address: "",
        price: "",
        totalSlots: "",
        availableSlots: "",
        latitude: "",
        longitude: "",
        image: ""
      });

      setEditingId(null);

    } catch (error) {

      console.log(error);

      alert("❌ Failed");

    }

  };

  // ===========================
  // Edit Parking
  // ===========================

  const handleEdit = (parking) => {

    setEditingId(parking._id);

    setFormData({
      name: parking.name,
      address: parking.address,
      price: parking.price,
      totalSlots: parking.totalSlots,
      availableSlots: parking.availableSlots,
      latitude: parking.latitude,
      longitude: parking.longitude,
      image: parking.image || ""
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  };

  // ===========================
  // Delete Parking
  // ===========================

  const handleDelete = async (parkingId) => {

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this parking?"
    );

    if (!confirmDelete) return;

    try {

      await axios.delete(
        `http://localhost:5000/api/parking/${parkingId}`
      );

      alert("🗑 Parking Deleted Successfully!");

      fetchParkings();

    } catch (error) {

      console.log(error);

      alert("❌ Failed to Delete Parking");

    }

  };

  return (

    <div style={{ padding: "40px" }}>

      <h1>🛠️ Admin Panel</h1>

      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "15px",
          maxWidth: "500px"
        }}
      >

        <input name="name" placeholder="Parking Name" value={formData.name} onChange={handleChange} />
        <input name="address" placeholder="Address" value={formData.address} onChange={handleChange} />
        <input name="price" placeholder="Price" value={formData.price} onChange={handleChange} />
        <input name="totalSlots" placeholder="Total Slots" value={formData.totalSlots} onChange={handleChange} />
        <input name="availableSlots" placeholder="Available Slots" value={formData.availableSlots} onChange={handleChange} />
        <input name="latitude" placeholder="Latitude" value={formData.latitude} onChange={handleChange} />
        <input name="longitude" placeholder="Longitude" value={formData.longitude} onChange={handleChange} />

        <button type="submit">
          {editingId ? "💾 Update Parking" : "➕ Add Parking"}
        </button>

      </form>

      <hr style={{ margin: "40px 0" }} />

      <h2>🚗 All Parkings</h2>

      {parkings.map((parking) => (

        <div
          key={parking._id}
          style={{
            border: "1px solid #ccc",
            padding: "15px",
            marginTop: "15px",
            borderRadius: "10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}
        >

          <div>

            <h3>{parking.name}</h3>
            <p>{parking.address}</p>
            <p>₹{parking.price}/hour</p>
            <p>
              {parking.availableSlots} / {parking.totalSlots} Slots
            </p>

          </div>

          <div style={{ display: "flex", gap: "10px" }}>

            <button
              onClick={() => handleEdit(parking)}
              style={{
                background: "#2563eb",
                color: "white",
                border: "none",
                padding: "10px 18px",
                borderRadius: "8px",
                cursor: "pointer"
              }}
            >
              ✏ Edit
            </button>

            <button
              onClick={() => handleDelete(parking._id)}
              style={{
                background: "#ff4444",
                color: "white",
                border: "none",
                padding: "10px 18px",
                borderRadius: "8px",
                cursor: "pointer"
              }}
            >
              🗑 Delete
            </button>

          </div>

        </div>

      ))}

    </div>

  );

}

export default Admin;