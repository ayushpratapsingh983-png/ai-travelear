"""
Trip generation utilities — used as fallback when AI fails.
Also powers packing list, budget allocation, hotel suggestions,
weather queries, and currency conversion so the app stays useful
even without an API key.
"""
import re
import json
import requests
from datetime import datetime

# ================= BUDGET ALLOCATION =================
def optimize_budget(budget: int, days: int = 3) -> dict:
    """Allocate budget across travel categories. Per-day-aware."""
    # Per-day cost (in INR)
    per_day = max(1, budget // max(1, days))
    return {
        "accommodation": int(per_day * 0.40 * days),
        "food":          int(per_day * 0.25 * days),
        "transport":     int(per_day * 0.20 * days),
        "activities":    int(per_day * 0.15 * days),
        "per_day":       per_day,
    }


# ================= PACKING LIST =================
def packing_list(style: str, destination: str = "") -> list:
    base = ["🧳 Clothes", "🧴 Toiletries", "🔌 Phone Charger", "💊 Medicines",
            "🪪 ID / Passport", "💳 Wallet & Cash"]

    style = (style or "").lower()
    dest  = (destination or "").lower()

    if "luxury" in style:
        base += ["👔 Formal Wear", "👞 Dress Shoes", "💄 Grooming Kit"]
    if "adventure" in style:
        base += ["🥾 Trekking Shoes", "🎒 Backpack", "🧥 Windcheater", "🧤 Gloves"]
    if "budget" in style:
        base += ["🥪 Reusable Water Bottle", "🍪 Snacks"]
    if "family" in style:
        base += ["🧸 Kids Items", "🎮 Entertainment", "🦴 Pet Supplies (if any)"]

    # Destination-based additions
    if any(w in dest for w in ["manali", "shimla", "ladakh", "kashmir", "snow"]):
        base += ["🧣 Woollens", "❄ Heavy Jacket"]
    if any(w in dest for w in ["goa", "andaman", "bali", "beach", "kerala"]):
        base += ["👙 Swimwear", "🕶 Sunglasses", "🧴 Sunscreen"]

    return base


# ================= HOTEL SUGGESTIONS =================
def hotel_suggestions(destination: str, budget: int) -> list:
    """Mock hotel suggestions — real API integration possible later."""
    dest = destination or "Your Destination"
    per_night = budget // 4
    return [
        {"name": f"{dest} Residency",      "price_range": f"₹{int(per_night*0.4)}–{int(per_night*0.6)}/night", "rating": 4.2, "tier": "Budget"},
        {"name": f"{dest} Comfort Inn",    "price_range": f"₹{int(per_night*0.7)}–{int(per_night*0.9)}/night", "rating": 4.4, "tier": "Mid-range"},
        {"name": f"{dest} Grand Hotel",    "price_range": f"₹{int(per_night*1.0)}–{int(per_night*1.4)}/night", "rating": 4.6, "tier": "Premium"},
    ]


# ================= ITINERARY FALLBACK =================
def fallback_itinerary(destination: str, days: int, style: str) -> dict:
    """Used when AI call fails. Still produces a useful plan."""
    dest = destination or "your destination"
    activities_by_style = {
        "adventure": ["Trekking", "River rafting", "Camping", "Bonfire", "Paragliding"],
        "luxury":    ["Spa session", "Fine dining", "Private tour", "Yacht cruise", "Helicopter ride"],
        "budget":    ["Local market visit", "Street food walk", "Free walking tour", "Public park", "Sunset point"],
        "family":    ["Amusement park", "Museum visit", "Boat ride", "Zoo", "Aquarium"],
    }
    acts = activities_by_style.get(style.lower(), ["Sightseeing", "Local cuisine", "Photo walk", "Souvenir shopping"])

    itinerary = []
    for day in range(1, max(1, days) + 1):
        a = acts[(day - 1) % len(acts)]
        itinerary.append(f"Day {day}: {a} in {dest}")

    return {
        "itinerary":    itinerary,
        "best_time":    "October to March (most destinations)",
        "avoid_months": "Peak monsoon / summer heat — check local weather",
        "hidden_gems":  [f"Old town walk in {dest}",
                         f"Local cafe frequented by residents",
                         f"Sunset viewpoint near {dest}"],
    }


# ================= JSON EXTRACTION =================
def extract_json(text: str):
    """Pull JSON out of AI response even when wrapped in markdown."""
    text = re.sub(r"```json|```", "", text)
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except Exception:
            pass
    return None


# ================= WEATHER (Open-Meteo, no API key) =================
def get_weather(destination: str):
    """
    Free weather lookup using Open-Meteo (no API key required).
    1) Geocode city → lat/lon
    2) Fetch 7-day forecast
    """
    try:
        # Step 1 — geocode
        geo = requests.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": destination, "count": 1, "language": "en", "format": "json"},
            timeout=8,
        ).json()

        if not geo.get("results"):
            return None

        lat = geo["results"][0]["latitude"]
        lon = geo["results"][0]["longitude"]
        city = geo["results"][0]["name"]
        country = geo["results"][0].get("country", "")

        # Step 2 — forecast
        wx = requests.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": lat, "longitude": lon,
                "current_weather": "true",
                "daily": "temperature_2m_max,temperature_2m_min,weathercode,precipitation_sum",
                "timezone": "auto", "forecast_days": 7,
            },
            timeout=8,
        ).json()

        cur = wx.get("current_weather", {})
        days = []
        for i, date in enumerate(wx.get("daily", {}).get("time", [])):
            days.append({
                "date":     date,
                "max":      wx["daily"]["temperature_2m_max"][i],
                "min":      wx["daily"]["temperature_2m_min"][i],
                "code":     wx["daily"]["weathercode"][i],
                "precip":   wx["daily"]["precipitation_sum"][i],
            })

        return {
            "city":    city,
            "country": country,
            "current": {
                "temp": cur.get("temperature"),
                "wind": cur.get("windspeed"),
                "code": cur.get("weathercode"),
            },
            "daily":   days,
        }
    except Exception as e:
        print("WEATHER ERROR:", e)
        return None


# ================= CURRENCY (exchangerate.host, no key) =================
def convert_currency(amount: float, from_curr: str = "INR", to_curr: str = "USD") -> dict:
    """Free conversion using exchangerate.host (no API key)."""
    try:
        r = requests.get(
            "https://api.exchangerate.host/convert",
            params={"from": from_curr, "to": to_curr, "amount": amount},
            timeout=8,
        ).json()
        return {
            "from":   from_curr,
            "to":     to_curr,
            "amount": amount,
            "result": round(r.get("result", 0), 2),
            "rate":   r.get("info", {}).get("rate", 0),
        }
    except Exception as e:
        print("CURRENCY ERROR:", e)
        return None
