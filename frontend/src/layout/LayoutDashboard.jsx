import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

const LayoutDashboard = () => {
  const navigate = useNavigate();

  return (
    <div className="dashboard-shell">

      <aside className="dashboard-sidebar">
        <div className="brand">
          <span style={{ fontSize: "1.4rem", marginRight: 6 }}>✈️</span>
          <span className="gradient-text">TripSense</span>
        </div>

        <NavLink to="/dashboard"        end className={({isActive}) => isActive ? "active" : ""}>
          🏠 Dashboard
        </NavLink>
        <NavLink to="/dashboard/plan"      className={({isActive}) => isActive ? "active" : ""}>
          🧭 Plan a Trip
        </NavLink>
        <NavLink to="/dashboard/my-trips"  className={({isActive}) => isActive ? "active" : ""}>
          📍 My Trips
        </NavLink>
        <NavLink to="/dashboard/chat"      className={({isActive}) => isActive ? "active" : ""}>
          💬 AI Chat
        </NavLink>

        <div style={{ flex: 1 }} />

        <button
          className="btn btn-ghost"
          style={{ width: "100%", justifyContent: "flex-start" }}
          onClick={() => navigate("/")}
        >
          ⬅ Back to Home
        </button>
      </aside>

      <main className="dashboard-main">
        <Outlet />
      </main>
    </div>
  );
};

export default LayoutDashboard;