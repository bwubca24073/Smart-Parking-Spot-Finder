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
          Live IoT availability, conflict-free reservations, QR tickets,
          safety scores, demand forecasts and an interactive live map.
        </p>

        <div className="feature-list">
          <span><FaMapMarkedAlt /> Live Parking Search</span>
          <span><FaClock /> Instant Booking</span>
          <span><FaShieldAlt /> Safety-rated lots</span>
        </div>

      </section>

      <section id="pricing" className="feature-card">

        <div className="feature-icon">
          <FaMoneyBillWave />
        </div>

        <h2>Affordable Pricing</h2>

        <p>
          Pay only for the time you book. Prices adapt to demand: quieter
          hours and nights cost less, rush hours cost more. You always see
          the full price before you pay.
        </p>

        <div className="price-box">

          <h1>from â‚¹20</h1>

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

          <p>ðŸ“§ support@parkpilot.com</p>

          <p>ðŸ“ž +91 XXXXX XXXXX</p>

        </div>

      </section>

    </div>
  );
}

export default HomeSections;