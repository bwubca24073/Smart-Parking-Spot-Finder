import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import SearchBar from "./components/SearchBar";
import ParkingCard from "./components/ParkingCard";
import FeatureSection from "./components/FeatureSection";
import Footer from "./components/Footer";
import Stats from "./components/Stats";

function App() {
  return (
    <>
      <Navbar />
      <Hero />
      <SearchBar />
      <ParkingCard />
      <FeatureSection />
      <Stats />
      <Footer />
    </>
  );
}

export default App;