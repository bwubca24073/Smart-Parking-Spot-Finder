import "../styles/Hero.css";
import { motion } from "framer-motion";

function Hero() {
  return (
    <section className="hero">

      <video
        autoPlay
        muted
        loop
        playsInline
        className="hero-video"
      >
        <source src="/videos/hero.mp4" type="video/mp4" />
      </video>

      <div className="overlay"></div>

      <motion.div
        className="hero-content"
        initial={{ opacity:0,y:40 }}
        animate={{ opacity:1,y:0 }}
        transition={{ duration:1 }}
      >

      <h1>
      Park Smarter.
      <br />
      Drive Happier.
      </h1>

      <p>
      AI-powered parking platform for modern cities.
      Find, reserve and navigate to your parking spot in seconds.
      </p>

      <div className="hero-buttons">

      <button className="primary-btn">
      🚗 Find Parking
    </button>

    <button className="secondary-btn">
    ▶ Watch Demo
    </button>

    </div>

      </motion.div>

    </section>
  );
}

export default Hero;