import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import jsPDF from "jspdf";
import ChatBox from "./ChatBox";
import { API } from "../config";
import "./Result.css";

function Result() {
  const location = useLocation();
  const navigate = useNavigate();
  const data = location.state;

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  if (!data) {
    return (
      <div style={{ padding: "60px 20px", textAlign: "center" }}>
        <div className="glass" style={{ maxWidth: 500, margin: "0 auto" }}>
          <h2>No trip data found</h2>
          <p className="subtitle" style={{ margin: "12px 0 20px" }}>
            Please plan your trip first.
          </p>
          <button className="btn btn-primary" onClick={() => navigate("/plan")}>
            Plan a Trip
          </button>
        </div>
      </div>
    );
  }

  const handleSaveTrip = async () => {
    try {
      setSaving(true);
      setMessage("");

      const tripToSave = {
        destination:      data.destination,
        date:             data.date,
        style:            data.style,
        base_budget:      data.base_budget,
        final_budget:     data.final_budget,
        days:             data.days,
        currency:         data.currency,
        itinerary:        data.itinerary,
        budget_breakdown: data.budget_breakdown,
        best_time:        data.best_time,
        avoid_months:     data.avoid_months,
        hidden_gems:      data.hidden_gems,
        packing:          data.packing,
        hotels:           data.hotels,
      };

      const res = await fetch(API.saveTrip(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tripToSave),
      });

      if (!res.ok) throw new Error("Save failed");
      setMessage("✅ Trip saved successfully!");
    } catch (err) {
      console.error(err);
      setMessage("❌ Failed to save trip.");
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    let y = 50;
    const margin = 50;
    const lineHeight = 18;

    // Header
    doc.setFontSize(22).setFont("helvetica", "bold");
    doc.text(`Trip to ${data.destination}`, margin, y);
    y += 28;

    doc.setFontSize(11).setFont("helvetica", "normal");
    doc.text(`Date: ${data.date || "Flexible"}    Style: ${data.style}    Days: ${data.days}`, margin, y);
    y += 18;
    doc.text(`Budget: ${data.currency} ${data.final_budget}`, margin, y);
    y += 28;

    // Itinerary
    doc.setFontSize(16).setFont("helvetica", "bold");
    doc.text("Itinerary", margin, y); y += 22;
    doc.setFontSize(11).setFont("helvetica", "normal");
    (data.itinerary || []).forEach((day) => {
      const lines = doc.splitTextToSize(day, W - 2 * margin);
      lines.forEach((ln) => {
        if (y > 770) { doc.addPage(); y = 50; }
        doc.text(ln, margin, y); y += lineHeight;
      });
      y += 6;
    });

    // Budget
    if (y > 700) { doc.addPage(); y = 50; }
    y += 14;
    doc.setFontSize(16).setFont("helvetica", "bold");
    doc.text("Budget Breakdown", margin, y); y += 22;
    doc.setFontSize(11).setFont("helvetica", "normal");
    const b = data.budget_breakdown || {};
    [
      ["Stay",       b.accommodation],
      ["Food",       b.food],
      ["Transport",  b.transport],
      ["Activities", b.activities],
    ].forEach(([k, v]) => {
      doc.text(`${k}: ${data.currency} ${v}`, margin, y); y += lineHeight;
    });

    // Best Time / Avoid
    if (y > 700) { doc.addPage(); y = 50; }
    y += 14;
    doc.setFontSize(16).setFont("helvetica", "bold");
    doc.text("Best Time to Visit", margin, y); y += 22;
    doc.setFontSize(11).setFont("helvetica", "normal");
    doc.text(data.best_time || "Year-round", margin, y); y += lineHeight;

    y += 10;
    doc.setFontSize(16).setFont("helvetica", "bold");
    doc.text("Avoid Months", margin, y); y += 22;
    doc.setFontSize(11).setFont("helvetica", "normal");
    doc.text(data.avoid_months || "None", margin, y); y += lineHeight + 10;

    // Hidden gems
    if (data.hidden_gems?.length) {
      if (y > 700) { doc.addPage(); y = 50; }
      doc.setFontSize(16).setFont("helvetica", "bold");
      doc.text("Hidden Gems", margin, y); y += 22;
      doc.setFontSize(11).setFont("helvetica", "normal");
      data.hidden_gems.forEach((g) => {
        if (y > 770) { doc.addPage(); y = 50; }
        doc.text(`• ${g}`, margin, y); y += lineHeight;
      });
    }

    // Packing
    if (data.packing?.length) {
      if (y > 700) { doc.addPage(); y = 50; }
      y += 14;
      doc.setFontSize(16).setFont("helvetica", "bold");
      doc.text("Packing List", margin, y); y += 22;
      doc.setFontSize(11).setFont("helvetica", "normal");
      data.packing.forEach((p) => {
        if (y > 770) { doc.addPage(); y = 50; }
        doc.text(`• ${p}`, margin, y); y += lineHeight;
      });
    }

    // Hotels
    if (data.hotels?.length) {
      if (y > 700) { doc.addPage(); y = 50; }
      y += 14;
      doc.setFontSize(16).setFont("helvetica", "bold");
      doc.text("Hotel Suggestions", margin, y); y += 22;
      doc.setFontSize(11).setFont("helvetica", "normal");
      data.hotels.forEach((h) => {
        if (y > 770) { doc.addPage(); y = 50; }
        const priceInfo = h.price_range ? `  (${h.price_range})` : "";
        const tierInfo = h.tier ? `  [${h.tier}]` : "";
        doc.text(`• ${h.name}${tierInfo}  ⭐ ${h.rating}${priceInfo}`, margin, y); y += lineHeight;
      });
    }

    // Footer
    doc.setFontSize(9).setTextColor(120);
    doc.text(`Generated by TripSense AI · ${new Date().toLocaleDateString()}`, margin, 820);

    doc.save(`TripSense_${data.destination.replace(/\s+/g, "_")}.pdf`);
  };

  const b = data.budget_breakdown || {};
  const cc = data.currency || "INR";

  return (
    <div className="result-page">
      <div className="result-wrapper">

        <header style={{ marginBottom: 32, textAlign: "center" }}>
          <span className="badge green">✓ Trip Generated</span>
          <h1 className="gradient-text" style={{ marginTop: 12 }}>{data.destination}</h1>
          <p className="subtitle">
            {data.days}-day {data.style} trip · {data.date || "Flexible dates"}
          </p>
        </header>

        {/* SUMMARY */}
        <div className="result-card glass">
          <h3>📋 Summary</h3>
          <div className="summary-grid">
            <div><span className="summary-label">Destination</span><span className="summary-val">{data.destination}</span></div>
            <div><span className="summary-label">Style</span><span className="summary-val">{data.style}</span></div>
            <div><span className="summary-label">Days</span><span className="summary-val">{data.days}</span></div>
            <div><span className="summary-label">Budget</span><span className="summary-val">{cc} {data.final_budget}</span></div>
          </div>
        </div>

        {/* ITINERARY */}
        <div className="result-card glass">
          <h3>🗺 Itinerary</h3>
          <ul className="itinerary-list">
            {(data.itinerary || []).map((day, i) => <li key={i}>{day}</li>)}
          </ul>
        </div>

        {/* BUDGET */}
        <div className="result-card glass">
          <h3>💰 Budget Breakdown</h3>
          <div className="budget-grid">
            <div className="budget-tile"><span>🏨 Stay</span><strong>{cc} {b.accommodation}</strong></div>
            <div className="budget-tile"><span>🍽 Food</span><strong>{cc} {b.food}</strong></div>
            <div className="budget-tile"><span>🚕 Travel</span><strong>{cc} {b.transport}</strong></div>
            <div className="budget-tile"><span>🎟 Activities</span><strong>{cc} {b.activities}</strong></div>
          </div>
        </div>

        {/* BEST TIME / AVOID / GEMS */}
        <div className="result-card glass">
          <h3>🌤 Best Time &amp; Season</h3>
          <p style={{ color: "var(--c-muted)" }}>{data.best_time || "Year-round"}</p>
          <h3 style={{ marginTop: 22 }}>⚠ Avoid Months</h3>
          <p style={{ color: "var(--c-muted)" }}>{data.avoid_months || "—"}</p>
          <h3 style={{ marginTop: 22 }}>💎 Hidden Gems</h3>
          <ul className="gem-list">
            {(data.hidden_gems || []).map((g, i) => <li key={i}>{g}</li>)}
          </ul>
        </div>

        {/* PACKING */}
        <div className="result-card glass">
          <h3>🎒 Packing List</h3>
          <ul className="gem-list">
            {(data.packing || []).map((p, i) => <li key={i}>{p}</li>)}
          </ul>
        </div>

        {/* HOTELS */}
        <div className="result-card glass">
          <h3>🏨 Hotel Suggestions</h3>
          <div className="hotel-list">
            {(data.hotels || []).map((h, i) => (
              <div key={i} className="hotel-tile">
                <div>
                  <strong>{h.name}</strong>
                  <span style={{ color: "var(--c-muted)", marginLeft: 8, fontSize: "0.9rem" }}>{h.tier}</span>
                  {h.price_range && (
                    <div style={{ color: "var(--c-muted)", fontSize: "0.85rem", marginTop: 4 }}>{h.price_range}</div>
                  )}
                </div>
                <span className="badge yellow">⭐ {h.rating}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ACTIONS */}
        <div className="result-actions">
          <button className="btn btn-primary" onClick={handleDownloadPDF}>
            📄 Download PDF
          </button>
          <button className="btn" onClick={handleSaveTrip} disabled={saving}>
            {saving ? "Saving..." : "💾 Save Trip"}
          </button>
          <button className="btn btn-ghost" onClick={() => navigate("/plan")}>
            🔄 Plan Another
          </button>
        </div>

        {message && (
          <div className={`alert ${message.startsWith("✅") ? "alert-good" : "alert-bad"}`} style={{ marginTop: 16 }}>
            {message}
          </div>
        )}

        {/* CHAT */}
        <div className="result-card glass">
          <h3>💬 Ask AI About This Trip</h3>
          <p className="subtitle" style={{ marginBottom: 16 }}>
            Chat is scoped to {data.destination} only. Try "best cafes?" or "3-day weather?".
          </p>
          <ChatBox trip={data} />
        </div>

      </div>
    </div>
  );
}

export default Result;