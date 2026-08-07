import { BrowserRouter, Routes, Route } from "react-router-dom";
import Favorites from "./pages/Favorites";
import Settings from "./pages/Settings";
import Home from "./pages/Home";
import Parking from "./pages/Parking";
import Booking from "./pages/Booking";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Admin from "./pages/Admin";
import ProtectedRoute from "./components/ProtectedRoute";
import MapPage from "./pages/MapPage";
import NotFound from "./pages/NotFound";
import ParkingDetails from "./pages/ParkingDetails";
function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/parking" element={<Parking />} />

        <Route path="/parking/:id" element={<ParkingDetails />} />

        <Route path="/booking" element={<Booking />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <Admin />
            </ProtectedRoute>
          }
        />

        <Route path="/login" element={<Login />} />

        <Route path="/signup" element={<Signup />} />

        <Route path="/favorites" element={<Favorites />} />

        <Route path="/settings" element={<Settings />} />

        <Route path="/map" element={<MapPage />} />

        <Route path="*" element={<NotFound />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;