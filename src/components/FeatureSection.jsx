import "../styles/FeatureSection.css";

function FeatureSection() {
  return (
    <section className="features">

      <h2>Why Choose ParkPilot?</h2>

      <div className="feature-grid">

        <div className="feature-card">
          <h3>⚡ Fast Booking</h3>
          <p>Reserve your parking spot instantly.</p>
        </div>

        <div className="feature-card">
          <h3>📍 Live Location</h3>
          <p>Find nearby parking in real time.</p>
        </div>

        <div className="feature-card">
          <h3>🛡 Safe Parking</h3>
          <p>Verified and secure parking spaces.</p>
        </div>

        <div className="feature-card">
          <h3>🤖 Smart Suggestions</h3>
          <p>AI recommends the best parking option.</p>
        </div>

      </div>

    </section>
  );
}

export default FeatureSection;