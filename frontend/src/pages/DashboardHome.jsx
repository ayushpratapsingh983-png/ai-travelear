import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "../config";

function DashboardHome() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [aiOk, setAiOk] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(API.myTrips())
      .then((r) => r.json())
      .then((d) => setTrips(Array.isArray(d) ? d : []))
      .catch(() => setTrips([]))
      .finally(() => setLoading(false));

    fetch(API.health())
      .then((r) => r.json())
      .then((d) => setAiOk(d.ai_configured))
      .catch(() => setAiOk(false));
  }, []);

  const totalBudget = trips.reduce((sum, t) => sum + (t.final_budget || 0), 0);
  const upcoming = trips.filter((t) => t.date && new Date(t.date) >= new Date()).length;
  const currencies = new Set(trips.map((t) => t.currency || "INR"));

  return (
    <div>
      <h1 style={{ marginBottom: 6 }}>
        Welcome <span className="gradient-text">back</span> 👋
      </h1>
      <p className="subtitle" style={{ marginBottom: 32 }}>
        Your AI-powered travel command center.
      </p>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, marginBottom: 36 }}>
        <div className="glass" style={{ borderLeft: "3px solid var(--c-cyan)" }}>
          <div className="summary-label">Total Trips</div>
          <div className="summary-val" style={{ fontSize: "2rem" }}>{trips.length}</div>
        </div>
        <div className="glass" style={{ borderLeft: "3px solid var(--c-purple)" }}>
          <div className="summary-label">Total Budget Planned</div>
          <div className="summary-val" style={{ fontSize: "2rem" }}>{totalBudget.toLocaleString()}</div>
        </div>
        <div className="glass" style={{ borderLeft: "3px solid var(--c-pink)" }}>
          <div className="summary-label">Upcoming</div>
          <div className="summary-val" style={{ fontSize: "2rem" }}>{upcoming}</div>
        </div>
        <div className="glass" style={{ borderLeft: "3px solid var(--c-yellow)" }}>
          <div className="summary-label">Currencies Used</div>
          <div className="summary-val" style={{ fontSize: "2rem" }}>{currencies.size}</div>
        </div>
      </div>

      {/* System Status */}
      <div className="glass" style={{ marginBottom: 24 }}>
        <h3>⚡ System Status</h3>
        <div style={{ display: "flex", gap: 12, marginTop: 14, flexWrap: "wrap" }}>
          <span className={`badge ${aiOk ? "green" : "pink"}`}>
            AI: {aiOk === null ? "checking…" : aiOk ? "Online" : "Offline (set OPENROUTER_API_KEY)"}
          </span>
          <span className="badge green">Backend: Connected</span>
          <span className="badge">Database: SQLite</span>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="glass">
        <h3>🚀 Quick Actions</h3>
        <div style={{ display: "flex", gap: 12, marginTop: 14, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={() => navigate("/dashboard/plan")}>
            + Plan New Trip
          </button>
          <button className="btn" onClick={() => navigate("/dashboard/my-trips")}>
            📍 View My Trips
          </button>
          <button className="btn btn-ghost" onClick={() => navigate("/dashboard/chat")}>
            💬 Open AI Chat
          </button>
        </div>
      </div>
    </div>
  );
}

export default DashboardHome;