import "../styles/Hero.css";
import { motion } from "framer-motion";
import heroVideo from "../assets/videos/hero.mp4";
import { useNavigate } from "react-router-dom";

function Hero() {

  const navigate = useNavigate();

  const scrollToFeatures = () => {

    const section = document.getElementById("features");

    if (section) {
      section.scrollIntoView({
        behavior: "smooth",
      });
    }

  };

  return (

    <section className="hero">

      {/* Background Video */}

      <video
        className="hero-video"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      >
        <source src={heroVideo} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Dark Overlay */}

      <div className="overlay"></div>

      {/* Hero Content */}

      <motion.div
        className="hero-content"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >

        <h1>
          Park <span>Smarter.</span>
          <br />
          Drive Happier.
        </h1>

        <p>
          Discover nearby parking, reserve your spot instantly,
          and enjoy a seamless smart parking experience powered
          by modern technology.
        </p>

        {/* Buttons */}

        <div className="hero-buttons">

          <button
            className="primary-btn"
            onClick={() => navigate("/parking")}
          >
            🚗 Find Parking
          </button>

          <button
            className="secondary-btn"
            onClick={scrollToFeatures}
          >
            ▶ Watch Demo
          </button>

        </div>

      </motion.div>

    </section>

  );

}

export default Hero;