import "../styles/SearchBar.css";
import {
  FaMapMarkerAlt,
  FaCar,
  FaSearch,
  FaCalendarAlt,
} from "react-icons/fa";

function SearchBar({ searchText, setSearchText }) {
  return (
    <section className="search-container">

      <div className="search-box">

        <div className="field">
          <FaMapMarkerAlt className="icon" />
          <input
  type="text"
  placeholder="Search Parking..."
  value={searchText}
  onChange={(e) => setSearchText(e.target.value)}
/>
        </div>

        <div className="field">
          <FaMapMarkerAlt className="icon" />
          <input
  type="text"
  placeholder="Search Parking..."
  value={searchText}
  onChange={(e) => setSearchText(e.target.value)}
/>
        </div>

        <div className="field">
          <FaCar className="icon" />
          <select>
            <option>Car</option>
            <option>Bike</option>
            <option>EV</option>
          </select>
        </div>

        <div className="field">
          <FaCalendarAlt className="icon" />
          <input type="date" />
        </div>

        <button
  className="search-btn"
  onClick={() => {
    const cards = document.querySelector(".cards");

    if (cards) {
      cards.scrollIntoView({
        behavior: "smooth",
      });
    }
  }}
>
  <FaSearch />
  Search
</button>

      </div>

    </section>
  );
}

export default SearchBar;