import "../styles/ParkingCard.css";

import parking1 from "../assets/parking1.jpg";
import parking2 from "../assets/parking2.jpg";
import parking3 from "../assets/parking3.jpg";

import {
  FaStar,
  FaMapMarkerAlt,
  FaChargingStation,
  FaShieldAlt
} from "react-icons/fa";

const parkingData = [
  {
    image: parking1,
    name: "City Mall Parking",
    distance: "450m Away",
    price: "₹40 / hour",
    slots: "25 Slots Available"
  },
  {
    image: parking2,
    name: "Airport Parking",
    distance: "1.2 km Away",
    price: "₹70 / hour",
    slots: "13 Slots Available"
  },
  {
    image: parking3,
    name: "Metro Parking",
    distance: "900m Away",
    price: "₹25 / hour",
    slots: "40 Slots Available"
  }
];

function ParkingCard() {
  return (
    <section className="cards">

      {parkingData.map((parking, index) => (

        <div className="card" key={index}>

          <img src={parking.image} alt={parking.name} />

          <div className="rating">
            <FaStar />
            4.9
          </div>

          <h2>{parking.name}</h2>

          <p>
            <FaMapMarkerAlt />
            {parking.distance}
          </p>

          <p>{parking.slots}</p>

          <p>{parking.price}</p>

          <div className="badges">

            <span>
              <FaChargingStation />
              EV
            </span>

            <span>
              <FaShieldAlt />
              CCTV
            </span>

          </div>

          <button>
            Book Now
          </button>

        </div>

      ))}

    </section>
  );
}

export default ParkingCard;