import React from "react";
import { NavLink, Outlet } from "react-router-dom";

const LayoutPublic = () => {
  return (
    <>
      <nav className="app-nav">
        <NavLink to="/" className="brand">
          <span style={{ fontSize: "1.6rem" }}>✈️</span>
          <span className="gradient-text">TripSense</span>
        </NavLink>

        <div className="links">
          <NavLink to="/"        end className={({isActive}) => isActive ? "active" : ""}>Home</NavLink>
          <NavLink to="/plan"       className={({isActive}) => isActive ? "active" : ""}>Plan Trip</NavLink>
          <NavLink to="/about"      className={({isActive}) => isActive ? "active" : ""}>About</NavLink>
          <NavLink to="/dashboard"  className="cta-link">Dashboard</NavLink>
        </div>
      </nav>

      <Outlet />
    </>
  );
};

export default LayoutPublic;