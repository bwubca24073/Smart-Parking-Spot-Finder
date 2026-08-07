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
          Find nearby parking instantly, reserve slots in real time,
          manage bookings, save favorites and navigate using an
          interactive map.
        </p>

        <div className="feature-list">
          <span><FaMapMarkedAlt /> Live Parking Search</span>
          <span><FaClock /> Instant Booking</span>
          <span><FaShieldAlt /> Secure Login</span>
        </div>

      </section>

      <section id="pricing" className="feature-card">

        <div className="feature-icon">
          <FaMoneyBillWave />
        </div>

        <h2>Affordable Pricing</h2>

        <p>
          Transparent parking charges with no hidden fees.
          Pay only for the time you park.
        </p>

        <div className="price-box">

          <h1>₹20</h1>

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