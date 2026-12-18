import "../styles/Stats.css";

// Real numbers from the API (the original had hard-coded marketing figures)
function Stats({ lots = [] }) {
  const total = lots.reduce((s, l) => s + (l.live?.total || 0), 0);
  const free = lots.reduce((s, l) => s + (l.live?.free || 0), 0);
  const avgSafety = lots.length ? Math.round(lots.reduce((s, l) => s + l.safetyScore, 0) / lots.length) : 0;
  const items = [[lots.length, "Parking lots"], [free.toLocaleString("en-IN"), "Free spaces right now"], [total.toLocaleString("en-IN"), "Total bays monitored"], [`${avgSafety}/100`, "Average safety score"]];
  return (
    <section className="stats">
      {items.map(([v, l]) => (<div className="stat-card" key={l}><h2>{v}</h2><p>{l}</p></div>))}
    </section>
  );
}

export default Stats;
