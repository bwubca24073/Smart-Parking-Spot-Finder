import "../styles/HomeSections.css";
import {
  FaParking,
  FaMoneyBillWave,
  FaPhoneAlt,
  FaShieldAlt,
  FaMapMarkedAlt,
  FaClock,
} from "react-icons/fa";

function HomeSections() {
  return (
    <div className="home-sections">

      <section id="features" className="feature-card">

        <div className="feature-icon">
          <FaParking />
        </div>

        <h2>Smart Features</h2>

        <p>
<<<<<<< HEAD
          Find nearby parking instantly, reserve slots in real time,
          manage bookings, save favorites and navigate using an
          interactive map.
=======
          Live IoT availability, conflict-free reservations, QR tickets,
          safety scores, demand forecasts and an interactive live map.
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
        </p>

        <div className="feature-list">
          <span><FaMapMarkedAlt /> Live Parking Search</span>
          <span><FaClock /> Instant Booking</span>
<<<<<<< HEAD
          <span><FaShieldAlt /> Secure Login</span>
=======
          <span><FaShieldAlt /> Safety-rated lots</span>
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
        </div>

      </section>

      <section id="pricing" className="feature-card">

        <div className="feature-icon">
          <FaMoneyBillWave />
        </div>

        <h2>Affordable Pricing</h2>

        <p>
<<<<<<< HEAD
          Transparent parking charges with no hidden fees.
          Pay only for the time you park.
=======
          Pay only for the time you book. Prices adapt to demand: quieter
          hours and nights cost less, rush hours cost more. You always see
          the full price before you pay.
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
        </p>

        <div className="price-box">

<<<<<<< HEAD
          <h1>₹20</h1>
=======
          <h1>from ₹20</h1>
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)

          <span>/ hour</span>

        </div>

      </section>

      <section id="contact" className="feature-card">

        <div className="feature-icon">
          <FaPhoneAlt />
        </div>

        <h2>Need Help?</h2>

        <p>We're always here to help you.</p>

        <div className="contact-box">

          <p>📧 support@parkpilot.com</p>

          <p>📞 +91 XXXXX XXXXX</p>

        </div>

      </section>

    </div>
  );
}

export default HomeSections;