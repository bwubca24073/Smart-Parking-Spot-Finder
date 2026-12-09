import "../styles/Stats.css";

<<<<<<< HEAD
function Stats() {
  return (
    <section className="stats">

      <div className="stat-card">
        <h2>500+</h2>
        <p>Parking Lots</p>
      </div>

      <div className="stat-card">
        <h2>10K+</h2>
        <p>Happy Users</p>
      </div>

      <div className="stat-card">
        <h2>98%</h2>
        <p>Success Rate</p>
      </div>

      <div className="stat-card">
        <h2>24/7</h2>
        <p>Support</p>
      </div>

=======
// Real numbers from the API (the original had hard-coded marketing figures)
function Stats({ lots = [] }) {
  const total = lots.reduce((s, l) => s + (l.live?.total || 0), 0);
  const free = lots.reduce((s, l) => s + (l.live?.free || 0), 0);
  const avgSafety = lots.length ? Math.round(lots.reduce((s, l) => s + l.safetyScore, 0) / lots.length) : 0;
  const items = [[lots.length, "Parking lots"], [free.toLocaleString("en-IN"), "Free spaces right now"], [total.toLocaleString("en-IN"), "Total bays monitored"], [`${avgSafety}/100`, "Average safety score"]];
  return (
    <section className="stats">
      {items.map(([v, l]) => (<div className="stat-card" key={l}><h2>{v}</h2><p>{l}</p></div>))}
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
    </section>
  );
}

<<<<<<< HEAD
export default Stats;
=======
export default Stats;
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
