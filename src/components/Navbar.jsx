import "../styles/Navbar.css";
import { useState } from "react";
import { FaParking, FaBars, FaTimes } from "react-icons/fa";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const scrollTo = (id) => {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };
  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate("/");
  };
  const close = () => setOpen(false);

  return (
    <nav className="navbar">
      <Link to="/" className="logo" onClick={close}>
        <FaParking />
        <span>ParkPilot</span>
      </Link>

      <ul className={`nav-links ${open ? "open" : ""}`}>
        <li><NavLink to="/" end onClick={close}>Home</NavLink></li>
        <li><NavLink to="/parking" onClick={close}>Find Parking</NavLink></li>
        <li><NavLink to="/map" onClick={close}>Live Map</NavLink></li>
        {user && <li><NavLink to="/bookings" onClick={close}>My Bookings</NavLink></li>}
        {user && <li><NavLink to="/favorites" onClick={close}>Favourites</NavLink></li>}
        {pathname === "/" && !user && (
          <>
            <li><button className="nav-btn" onClick={() => scrollTo("features")}>Features</button></li>
            <li><button className="nav-btn" onClick={() => scrollTo("pricing")}>Pricing</button></li>
          </>
        )}
        {isAdmin && <li><NavLink to="/admin" onClick={close}>Admin</NavLink></li>}
      </ul>

      <div className="right">
        {!user ? (
          <>
            <Link to="/login"><button className="login">Login</button></Link>
            <Link to={{ pathname: "/signup", state: { from: "/parking" } }}><button className="signup">Get Started</button></Link>
          </>
        ) : (
          <>
            <Link to="/dashboard"><button className="login">{user.name.split(" ")[0]}</button></Link>
            <button className="signup" onClick={handleLogout}>Logout</button>
          </>
        )}
        <button className="menu" aria-label="Toggle menu" onClick={() => setOpen((o) => !o)}>
          {open ? <FaTimes /> : <FaBars />}
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
