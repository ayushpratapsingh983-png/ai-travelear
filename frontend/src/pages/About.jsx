function About() {
  return (
    <div style={{ padding: "80px 8%", maxWidth: 1100, margin: "0 auto", minHeight: "100vh" }}>
      <header style={{ textAlign: "center", marginBottom: 50 }}>
        <span className="badge green">About</span>
        <h1 className="gradient-text" style={{ marginTop: 14 }}>
          AI Travelear ✈️
        </h1>
        <p className="subtitle" style={{ marginTop: 10, maxWidth: 600, marginLeft: "auto", marginRight: "auto" }}>
          Your intelligent travel companion that turns a destination name
          into a complete, budget-aware, day-by-day trip plan.
        </p>
      </header>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 22, marginBottom: 40 }}>
        <div className="glass">
          <h3>🧠 AI-Powered</h3>
          <p className="subtitle" style={{ marginTop: 10 }}>
            Uses OpenRouter LLMs to generate real, specific itineraries with hidden gems.
          </p>
        </div>
        <div className="glass">
          <h3>💸 Budget-Aware</h3>
          <p className="subtitle" style={{ marginTop: 10 }}>
            Smart allocation across stay, food, transport, and activities.
          </p>
        </div>
        <div className="glass">
          <h3>🌦️ Live Weather</h3>
          <p className="subtitle" style={{ marginTop: 10 }}>
            7-day forecast for any city — no API key needed.
          </p>
        </div>
        <div className="glass">
          <h3>💱 Multi-Currency</h3>
          <p className="subtitle" style={{ marginTop: 10 }}>
            Plan in INR, USD, EUR, JPY, AED… and convert instantly.
          </p>
        </div>
        <div className="glass">
          <h3>💬 Trip Chat</h3>
          <p className="subtitle" style={{ marginTop: 10 }}>
            Ask anything about your destination. Strictly on-topic.
          </p>
        </div>
        <div className="glass">
          <h3>📄 PDF Export</h3>
          <p className="subtitle" style={{ marginTop: 10 }}>
            Download your trip plan and take it offline.
          </p>
        </div>
      </section>

      <section className="glass" style={{ marginBottom: 30 }}>
        <h3>🛠 Tech Stack</h3>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
          <span className="badge">FastAPI</span>
          <span className="badge">SQLAlchemy + SQLite</span>
          <span className="badge green">React 19 + Vite</span>
          <span className="badge pink">OpenRouter LLM</span>
          <span className="badge yellow">Open-Meteo</span>
          <span className="badge">Exchangerate.host</span>
          <span className="badge green">jsPDF</span>
          <span className="badge pink">Framer Motion</span>
        </div>
      </section>

      <section className="glass">
        <h3>📡 Endpoints</h3>
        <ul style={{ marginTop: 12, color: "var(--c-muted)", lineHeight: 1.9 }}>
          <li><code style={{ color: "var(--c-cyan)" }}>POST /generate-trip</code> — AI trip generator</li>
          <li><code style={{ color: "var(--c-cyan)" }}>POST /chat</code> — strict travel chat with memory</li>
          <li><code style={{ color: "var(--c-cyan)" }}>POST /save-trip</code> — persist to SQLite</li>
          <li><code style={{ color: "var(--c-cyan)" }}>GET /my-trips</code> — list saved trips</li>
          <li><code style={{ color: "var(--c-cyan)" }}>GET /trip/{'{id}'}</code> — fetch a trip</li>
          <li><code style={{ color: "var(--c-cyan)" }}>DELETE /delete-trip/{'{id}'}</code> — remove a trip</li>
          <li><code style={{ color: "var(--c-cyan)" }}>GET /weather/{'{city}'}</code> — 7-day forecast</li>
          <li><code style={{ color: "var(--c-cyan)" }}>GET /currency</code> — live conversion</li>
          <li><code style={{ color: "var(--c-cyan)" }}>GET /destinations</code> — curated list</li>
          <li><code style={{ color: "var(--c-cyan)" }}>GET /categories</code> — distinct travel categories</li>
          <li><code style={{ color: "var(--c-cyan)" }}>GET /stats</code> — public app stats</li>
          <li><code style={{ color: "var(--c-cyan)" }}>GET /health</code> — liveness check</li>
        </ul>
      </section>
    </div>
  );
}

export default About;