import "../styles/Navbar.css";
import { FaParking, FaBars } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";

function Navbar() {

  const navigate = useNavigate();

  const token = localStorage.getItem("token");

  const scrollToSection = (id) => {

    const section = document.getElementById(id);

    if (section) {

      section.scrollIntoView({
        behavior: "smooth",
      });

    }

  };

  const handleLogout = () => {

    localStorage.removeItem("token");

    localStorage.removeItem("user");

    navigate("/");

  };

  return (

    <nav className="navbar">

      <div className="logo">
        <FaParking />
        <span>ParkPilot</span>
      </div>

      <ul className="nav-links">

        <li>
          <Link to="/">Home</Link>
        </li>

        <li>
          <Link to="/parking">Find Parking</Link>
        </li>

        <li>
          <button
            className="nav-btn"
            onClick={() => scrollToSection("features")}
          >
            Features
          </button>
        </li>

        <li>
          <button
            className="nav-btn"
            onClick={() => scrollToSection("pricing")}
          >
            Pricing
          </button>
        </li>

        <li>
          <button
            className="nav-btn"
            onClick={() => scrollToSection("contact")}
          >
            Contact
          </button>
        </li>

      </ul>

      <div className="right">

        {!token ? (

          <>
            <Link to="/login">
              <button className="login">
                Login
              </button>
            </Link>

            <Link to="/signup">
              <button className="signup">
                Get Started
              </button>
            </Link>
          </>

        ) : (

          <>
            <Link to="/dashboard">
              <button className="login">
                Dashboard
              </button>
            </Link>

            <button
              className="signup"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>

        )}

        <FaBars className="menu" />

      </div>

    </nav>

  );

}

export default Navbar;