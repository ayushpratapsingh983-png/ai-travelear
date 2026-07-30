import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import LayoutPublic from "./layout/LayoutPublic";
import LayoutDashboard from "./layout/LayoutDashboard";

import Home from "./Home";
import PlanTrip from "./pages/PlanTrip";
import About from "./pages/About";
import Result from "./pages/Result";
import MyTrips from "./pages/MyTrips";
import DashboardHome from "./pages/DashboardHome";
import TripDetails from "./pages/TripDetails";
import DashboardChat from "./pages/DashboardChat";

function App() {
  return (
    <Router>
      <Routes>

        {/* PUBLIC WEBSITE */}
        <Route path="/" element={<LayoutPublic />}>
          <Route index element={<Home />} />
          <Route path="plan" element={<PlanTrip />} />
          <Route path="about" element={<About />} />
          <Route path="result" element={<Result />} />
        </Route>

        {/* DASHBOARD */}
        <Route path="/dashboard" element={<LayoutDashboard />}>
          <Route index element={<DashboardHome />} />
          <Route path="plan" element={<PlanTrip />} />
          <Route path="my-trips" element={<MyTrips />} />
          <Route path="trip/:id" element={<TripDetails />} />
          <Route path="chat" element={<DashboardChat />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={
          <div style={{ padding: "80px 20px", textAlign: "center", color: "white" }}>
            <h1>404</h1>
            <p>Page not found.</p>
          </div>
        } />

      </Routes>
    </Router>
  );
}

export default App;