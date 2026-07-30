import { useState, useEffect } from "react";
import { API } from "../config";
import ChatBox from "./ChatBox";
import "./Result.css";

const POPULAR = [
  { destination: "Goa",        style: "Adventure",  days: 4, currency: "INR", budget: 25000 },
  { destination: "Manali",     style: "Adventure",  days: 5, currency: "INR", budget: 20000 },
  { destination: "Bali",       style: "Luxury",     days: 6, currency: "USD", budget: 1500 },
  { destination: "Paris",      style: "Romance",    days: 4, currency: "EUR", budget: 2000 },
];

function DashboardChat() {
  const [destinations, setDestinations] = useState([]);
  const [pick, setPick] = useState(null);
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(API.destinations())
      .then((r) => r.json())
      .then(setDestinations)
      .catch(() => setDestinations([]));
  }, []);

  const startChatFor = async (dest, opts = {}) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(API.generateTrip(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destination: dest.destination,
          date:        opts.date || "",
          budget:      dest.budget || 10000,
          style:       dest.style,
          days:        dest.days || 3,
          currency:    dest.currency || "INR",
        }),
      });
      if (!res.ok) throw new Error("Could not build trip context");
      const data = await res.json();
      setTrip(data);
      setPick(dest);
    } catch (err) {
      console.error(err);
      setError("Failed to load chat context. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: 6 }}>
        AI <span className="gradient-text">Chat</span> 💬
      </h1>
      <p className="subtitle" style={{ marginBottom: 28 }}>
        Pick a destination — AI becomes your travel assistant for it.
      </p>

      {!trip ? (
        <>
          <div className="glass" style={{ marginBottom: 22 }}>
            <h3>🌍 Popular destinations</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginTop: 14 }}>
              {POPULAR.map((p) => (
                <button
                  key={p.destination}
                  className="glass"
                  style={{ textAlign: "left", padding: 18, cursor: "pointer", background: "rgba(11,14,30,0.5)" }}
                  onClick={() => startChatFor(p)}
                  disabled={loading}
                >
                  <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>{p.destination}</div>
                  <div style={{ color: "var(--c-muted)", fontSize: "0.9rem", marginTop: 4 }}>
                    {p.style} · {p.days}d · {p.currency} {p.budget}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {destinations.length > 0 && (
            <div className="glass">
              <h3>Or pick from curated list</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginTop: 14 }}>
                {destinations.slice(0, 8).map((d) => (
                  <button
                    key={d.name}
                    className="glass"
                    style={{ padding: 14, cursor: "pointer", textAlign: "left" }}
                    onClick={() => startChatFor({ destination: d.name, style: "Adventure", days: 3, currency: "INR", budget: 15000 })}
                    disabled={loading}
                  >
                    <div style={{ fontWeight: 700 }}>{d.name}</div>
                    <div style={{ color: "var(--c-muted)", fontSize: "0.85rem", marginTop: 4 }}>{d.tag}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div style={{ textAlign: "center", padding: 30 }}>
              <div className="typing"><span></span><span></span><span></span></div>
              <p className="subtitle" style={{ marginTop: 14 }}>Building chat context...</p>
            </div>
          )}

          {error && <div className="alert alert-bad" style={{ marginTop: 16 }}>{error}</div>}
        </>
      ) : (
        <>
          <div className="glass" style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <div>
              <span className="badge green">● Chat active</span>
              <h3 style={{ marginTop: 8 }}>{pick.destination}</h3>
              <p className="subtitle" style={{ fontSize: "0.9rem" }}>
                {pick.style} · {pick.days} days · {pick.currency} {pick.budget}
              </p>
            </div>
            <button className="btn btn-ghost" onClick={() => { setTrip(null); setPick(null); }}>
              ← Change destination
            </button>
          </div>

          <div className="result-card glass" style={{ marginTop: 0 }}>
            <h3>💬 Chat with AI about {pick.destination}</h3>
            <p className="subtitle" style={{ marginBottom: 16 }}>
              Memory persists across messages. Try "best cafes?" or "3-day weather?".
            </p>
            <ChatBox trip={trip} />
          </div>
        </>
      )}
    </div>
  );
}

export default DashboardChat;