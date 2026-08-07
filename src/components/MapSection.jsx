import "../styles/MapSection.css";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import L from "leaflet";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function MapSection() {

  const parkingSpots = [

    {
      id:1,
      name:"City Mall Parking",
      position:[22.5726,88.3639],
      slots:25,
      price:"₹40/hr"
    },

    {
      id:2,
      name:"Airport Parking",
      position:[22.6547,88.4467],
      slots:13,
      price:"₹70/hr"
    },

    {
      id:3,
      name:"Metro Parking",
      position:[22.5852,88.3468],
      slots:40,
      price:"₹25/hr"
    }

  ];

  return (

    <section className="map-section">

      <h2>Find Parking Near You</h2>

      <p>
        Live parking locations with available slots.
      </p>

      <MapContainer
        center={[22.5726,88.3639]}
        zoom={13}
        scrollWheelZoom={false}
        className="parking-map"
      >

        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {parkingSpots.map((spot)=>(

          <Marker
            key={spot.id}
            position={spot.position}
          >

            <Popup>

              <h3>{spot.name}</h3>

              <p>🟢 {spot.slots} Slots</p>

              <p>{spot.price}</p>

              <button>
                Book Now
              </button>

            </Popup>

          </Marker>

        ))}

      </MapContainer>

    </section>

  );

}

export default MapSection;