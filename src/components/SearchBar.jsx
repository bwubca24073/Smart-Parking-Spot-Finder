import "../styles/SearchBar.css";
import { FaMapMarkerAlt, FaCar, FaSearch } from "react-icons/fa";

function SearchBar() {
  return (
    <section className="search-container">

      <div className="search-box">

        <div className="field">
          <FaMapMarkerAlt className="icon" />
          <input type="text" placeholder="Current Location" />
        </div>

        <div className="field">
          <FaMapMarkerAlt className="icon" />
          <input type="text" placeholder="Destination" />
        </div>

        <div className="field">
          <FaCar className="icon" />
          <select>
            <option>Car</option>
            <option>Bike</option>
            <option>EV</option>
          </select>
        </div>

        <button className="search-btn">
          <FaSearch />
          Search
        </button>

      </div>

    </section>
  );
}

export default SearchBar;