import "../styles/Navbar.css";
import { FaParking, FaBars } from "react-icons/fa";

function Navbar() {
  return (
    <nav className="navbar">

      <div className="logo">
        <FaParking />
        <span>ParkPilot</span>
      </div>

      <ul className="nav-links">
        <li><a href="#">Home</a></li>
        <li><a href="#">Find Parking</a></li>
        <li><a href="#">Features</a></li>
        <li><a href="#">Pricing</a></li>
        <li><a href="#">Contact</a></li>
      </ul>

      <div className="right">

        <button className="login">
          Login
        </button>

        <button className="signup">
          Get Started
        </button>

        <FaBars className="menu"/>

      </div>

    </nav>
  );
}

export default Navbar;