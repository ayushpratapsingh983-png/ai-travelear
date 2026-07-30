import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { API } from "../config";
import "./MyTrips.css";

const DESTINATION_IMAGES = {
  goa:        "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&q=80",
  manali:     "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80",
  jaipur:     "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&q=80",
  kerala:     "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&q=80",
  "leh-ladakh":"https://images.unsplash.com/photo-1591019479261-1a103585c559?w=800&q=80",
  ladakh:     "https://images.unsplash.com/photo-1591019479261-1a103585c559?w=800&q=80",
  andaman:    "https://images.unsplash.com/photo-1583212292454-1fe6229603b7?w=800&q=80",
  shimla:     "https://images.unsplash.com/photo-1626714324015-39b85f33e3b4?w=800&q=80",
  varanasi:   "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=800&q=80",
  bali:       "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",
  paris:      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80",
  tokyo:      "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80",
  dubai:      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&q=80",
};

function imgFor(dest) {
  if (!dest) return "https://placehold.co/600x400/0b0e1e/00F5D4?text=Trip";
  const k = dest.toLowerCase().trim();
  return DESTINATION_IMAGES[k] || `https://placehold.co/600x400/0b0e1e/00F5D4?text=${encodeURIComponent(dest)}`;
}

function MyTrips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => { fetchTrips(); }, []);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const res = await fetch(API.myTrips());
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setTrips(data);
    } catch (err) {
      console.error(err);
      setError("Could not load trips. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  const deleteTrip = async (id, name) => {
    if (!window.confirm(`Delete trip to ${name}? This cannot be undone.`)) return;
    try {
      const res = await fetch(API.deleteTrip(id), { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setTrips((t) => t.filter((x) => x.id !== id));
    } catch (err) {
      console.error(err);
      alert("Failed to delete trip.");
    }
  };

  return (
    <div>
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{ marginBottom: 8 }}
      >
        My Trips
      </motion.h1>
      <p className="subtitle" style={{ marginBottom: 32 }}>
        {trips.length === 0
          ? "No trips saved yet — go plan one!"
          : `${trips.length} saved trip${trips.length === 1 ? "" : "s"}`}
      </p>

      {error && <div className="alert alert-bad">{error}</div>}

      {loading ? (
        <div style={{ textAlign: "center", padding: 60 }}>
          <div className="typing"><span></span><span></span><span></span></div>
          <p className="subtitle" style={{ marginTop: 16 }}>Loading your trips...</p>
        </div>
      ) : trips.length === 0 ? (
        <div className="glass" style={{ textAlign: "center", padding: 50 }}>
          <div style={{ fontSize: "3rem", marginBottom: 16 }}>🧳</div>
          <h3>No trips yet</h3>
          <p className="subtitle" style={{ margin: "10px 0 22px" }}>
            Plan your first trip and save it to see it here.
          </p>
          <button className="btn btn-primary" onClick={() => navigate("/dashboard/plan")}>
            + Plan a Trip
          </button>
        </div>
      ) : (
        <motion.div
          className="trip-grid"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.1 } },
          }}
        >
          {trips.map((trip) => (
            <motion.div
              key={trip.id}
              className="trip-card glass"
              variants={{
                hidden: { opacity: 0, y: 40 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              <div className="trip-image">
                <img src={imgFor(trip.destination)} alt={trip.destination}
                     onError={(e) => { e.currentTarget.src = imgFor(""); }} />
                <div className="overlay">
                  <h2>{trip.destination}</h2>
                  <p>{trip.style} · {trip.currency || "INR"} {trip.final_budget}</p>
                </div>
              </div>

              <div className="trip-content">
                <div className="trip-meta">
                  <span className="badge">{trip.days} days</span>
                  <span className="badge green">{trip.date || "Flexible"}</span>
                </div>

                <h4 style={{ marginTop: 16, marginBottom: 8 }}>Itinerary</h4>
                <ul>
                  {(trip.itinerary || []).slice(0, 2).map((day, i) => (
                    <li key={i}>{day}</li>
                  ))}
                </ul>
                {trip.itinerary && trip.itinerary.length > 2 && (
                  <p className="more-text">+ {trip.itinerary.length - 2} more days</p>
                )}

                <div className="btn-group">
                  <button className="btn btn-primary" onClick={() => navigate(`/dashboard/trip/${trip.id}`)}>
                    View Trip →
                  </button>
                  <button className="btn btn-danger" onClick={() => deleteTrip(trip.id, trip.destination)}>
                    🗑
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

export default MyTrips;