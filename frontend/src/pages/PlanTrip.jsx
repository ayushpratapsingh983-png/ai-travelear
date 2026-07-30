import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { API } from "../config";
import "./PlanTrip.css";

const LOADING_MESSAGES = [
  "🌍 Finding best destinations...",
  "💸 Optimizing your budget...",
  "📍 Planning day-wise itinerary...",
  "💎 Discovering hidden gems...",
  "✨ Almost ready for your trip..."
];

function PlanTrip() {
  const navigate = useNavigate();
  const location = useLocation();

  const [destination, setDestination] = useState(location.state?.destination || "");
  const [date, setDate] = useState("");
  const [budget, setBudget] = useState("");
  const [style, setStyle] = useState("Adventure");
  const [days, setDays] = useState(3);
  const [currency, setCurrency] = useState("INR");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    if (loading) {
      const interval = setInterval(() => {
        setMsgIndex((p) => (p + 1) % LOADING_MESSAGES.length);
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [loading]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (Number(budget) <= 0) {
      setError("Budget must be greater than 0");
      return;
    }

    if (date && new Date(date) < new Date(new Date().toDateString())) {
      setError("Please select a future date");
      return;
    }

    const tripData = {
      destination,
      date,
      budget: Number(budget),
      style,
      days: Number(days),
      currency,
    };

    try {
      setLoading(true);
      const response = await fetch(API.generateTrip(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tripData),
      });

      if (!response.ok) throw new Error("Server error");

      const result = await response.json();
      navigate("/result", { state: result });
    } catch (err) {
      console.error(err);
      setError("Backend not connected or server error. Make sure uvicorn is running on port 8000.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="formWrapper">
        <div className="formCard glass">

          {!loading ? (
            <>
              <h1 className="gradient-text">Plan Your Dream Trip</h1>
              <p className="subtitle">
                Tell us your preferences — AI will craft the perfect itinerary.
              </p>

              {error && <div className="alert alert-bad">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Destination</label>
                  <input
                    type="text"
                    placeholder="e.g. Goa, Manali, Bali"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    required
                  />
                </div>

                <div className="row">
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Travel Date</label>
                    <input
                      type="date"
                      value={date}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Days</label>
                    <input
                      type="number"
                      min="1"
                      max="14"
                      value={days}
                      onChange={(e) => setDays(e.target.value)}
                    />
                  </div>
                </div>

                <div className="row">
                  <div className="form-group" style={{ flex: 2 }}>
                    <label>Budget</label>
                    <input
                      type="number"
                      placeholder="Enter your budget"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Currency</label>
                    <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                      <option>INR</option>
                      <option>USD</option>
                      <option>EUR</option>
                      <option>GBP</option>
                      <option>JPY</option>
                      <option>AED</option>
                      <option>SGD</option>
                      <option>AUD</option>
                      <option>CAD</option>
                      <option>THB</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Travel Style</label>
                  <select value={style} onChange={(e) => setStyle(e.target.value)}>
                    <option>Adventure</option>
                    <option>Luxury</option>
                    <option>Budget</option>
                    <option>Family</option>
                    <option>Romance</option>
                    <option>Heritage</option>
                    <option>Spiritual</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 10 }}>
                  Generate Trip Plan →
                </button>
              </form>
            </>
          ) : (
            <div className="aiLoading">
              <div className="typing"><span></span><span></span><span></span></div>
              <h2 style={{ marginTop: 24 }}>{LOADING_MESSAGES[msgIndex]}</h2>
              <p className="subtitle">AI is crafting your perfect journey...</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default PlanTrip;