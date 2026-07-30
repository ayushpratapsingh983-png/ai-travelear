"""
AI Travelear — FastAPI backend.

Endpoints:
    POST   /generate-trip        → AI builds a trip plan
    POST   /chat                 → Strict travel-only chat with memory
    POST   /save-trip            → Persist a trip to SQLite
    GET    /my-trips             → List all saved trips
    GET    /trip/{trip_id}       → Fetch single trip  ← (was missing!)
    DELETE /delete-trip/{trip_id}→ Remove a trip
    GET    /weather/{city}       → 7-day weather forecast (free, no key)
    GET    /currency             → Currency conversion (free, no key)
    GET    /destinations         → List of curated destinations
    GET    /health               → Liveness check
"""
import os
import re
import json
import requests
from uuid import uuid4
from datetime import datetime
from typing import List, Dict, Optional

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import Column, String, Integer, JSON
from sqlalchemy.orm import Session

from dotenv import load_dotenv
from database import SessionLocal, engine, Base
from utils import (
    optimize_budget, packing_list, hotel_suggestions,
    fallback_itinerary, extract_json,
    get_weather, convert_currency,
)

# ==============================
# LOAD ENV (OPENROUTER KEY)
# ==============================
load_dotenv(override=True)  # Force override so we always read latest .env
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
# Hardcode as fallback - we'll use the model from .env but if not set, use Gemma 4 free
OPENROUTER_MODEL    = os.getenv("OPENROUTER_MODEL") or "google/gemma-4-26b-a4b-it:free"
print(f"[CONFIG] Using AI model: {OPENROUTER_MODEL}")

# ==============================
# APP INIT
# ==============================
app = FastAPI(title="AI Travelear API", version="2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

# ==============================
# DATABASE MODEL
# ==============================
class TripDB(Base):
    __tablename__ = "trips"
    __table_args__ = {'extend_existing': True}
    id            = Column(String(100), primary_key=True, index=True)
    destination   = Column(String(200))
    date          = Column(String(50))
    style         = Column(String(50))
    base_budget   = Column(Integer)
    final_budget  = Column(Integer)
    days          = Column(Integer, default=3)
    currency      = Column(String(10), default="INR")
    itinerary     = Column(JSON)
    budget_breakdown = Column(JSON)
    best_time     = Column(String(200), default="")
    avoid_months  = Column(String(200), default="")
    hidden_gems   = Column(JSON)
    packing       = Column(JSON)
    hotels        = Column(JSON)
    created_at    = Column(String(50), default=lambda: datetime.utcnow().isoformat())

Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ==============================
# PYDANTIC SCHEMAS
# ==============================
class TripRequest(BaseModel):
    destination: str
    date:        str
    budget:      int
    style:       str = "Adventure"
    days:        int = 3
    currency:    str = "INR"


class ChatRequest(BaseModel):
    message: str
    trip:    dict = {}
    user_id: str = "default"


class SavedTrip(BaseModel):
    destination:      str
    date:             str
    style:            str
    base_budget:      int
    final_budget:     int
    itinerary:        List[str]
    budget_breakdown: Dict
    days:             int = 3
    currency:         str = "INR"
    best_time:        str = ""
    avoid_months:     str = ""
    hidden_gems:      List[str] = []
    packing:          List[str] = []
    hotels:           List[dict] = []


class TripResponse(BaseModel):
    id:               str
    destination:      str
    date:             str
    style:            str
    base_budget:      int
    final_budget:     int
    days:             int
    currency:         str
    itinerary:        List[str]
    budget_breakdown: Dict
    best_time:        str
    avoid_months:     str
    hidden_gems:      List[str]
    packing:          List[str]
    hotels:           List[dict]
    created_at:       str


# ==============================
# 🧠 IN-MEMORY CHAT MEMORY
# ==============================
chat_memory: Dict[str, list] = {}

def update_memory(user_id: str, msg: str):
    chat_memory.setdefault(user_id, []).append(msg)

def get_memory(user_id: str) -> list:
    return chat_memory.get(user_id, [])


# ==============================
# 🔥 AI CALL (OPENROUTER)
# ==============================
def call_ai(messages: list, temperature: float = 0.9) -> str:
    """Call OpenRouter chat completion. Returns text or error string."""
    if not OPENROUTER_API_KEY:
        return "⚠️ AI not configured — set OPENROUTER_API_KEY in .env"

    try:
        response = requests.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                "Content-Type":  "application/json",
            },
            json={
                "model":       OPENROUTER_MODEL,
                "messages":    messages,
                "temperature": temperature,
            },
            timeout=20,
        )

        if response.status_code == 200:
            return response.json()["choices"][0]["message"]["content"]

        print("AI STATUS:", response.status_code, response.text[:200])
        return "⚠️ AI error"
    except Exception as e:
        print("AI EXCEPTION:", e)
        return "⚠️ AI failed"


# ==============================
# 🚫 TRIP-FILTER
# ==============================
def is_trip_related(message: str, trip: dict) -> bool:
    msg = message.lower()
    keywords = [
        "trip", "travel", "itinerary", "hotel", "food", "place", "visit",
        "budget", "transport", "stay", "plan", "days", "route",
        "weather", "temperature", "rain", "best time", "season",
        "restaurant", "cafe", "museum", "beach", "mountain", "visa",
        "flight", "train", "bus", "currency", "money", "language",
    ]
    destination = (trip.get("destination") or "").lower()
    return any(w in msg for w in keywords) or (destination and destination in msg)


# ==============================
# 🎯 CURATED DESTINATIONS (30+ — trending 2026)
# ==============================
DESTINATIONS = [
    # ── India ──
    {"name": "Goa",            "country": "India",   "tag": "Beach",       "region": "Asia",      "image": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&q=80",     "blurb": "Sun-kissed beaches, Portuguese forts, and vibrant nightlife."},
    {"name": "Manali",         "country": "India",   "tag": "Mountain",    "region": "Asia",      "image": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80",     "blurb": "Snowy peaks, pine valleys, and the gateway to Spiti."},
    {"name": "Jaipur",         "country": "India",   "tag": "Heritage",    "region": "Asia",      "image": "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&q=80",     "blurb": "The Pink City — palaces, bazaars, and royal Rajasthani culture."},
    {"name": "Kerala",         "country": "India",   "tag": "Backwaters",  "region": "Asia",      "image": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&q=80",     "blurb": "Houseboats, tea hills, and Ayurveda on the Malabar Coast."},
    {"name": "Leh-Ladakh",     "country": "India",   "tag": "Adventure",   "region": "Asia",      "image": "https://images.unsplash.com/photo-1591019479261-1a103585c559?w=800&q=80",     "blurb": "High-altitude desert, Pangong Lake, and Himalayan motorbike trips."},
    {"name": "Andaman",        "country": "India",   "tag": "Island",      "region": "Asia",      "image": "https://images.unsplash.com/photo-1583212292454-1fe6229603b7?w=800&q=80",     "blurb": "Coral reefs, scuba diving, and pristine white sand."},
    {"name": "Shimla",         "country": "India",   "tag": "Hill Station","region": "Asia",      "image": "https://images.unsplash.com/photo-1626714324015-39b85f33e3b4?w=800&q=80",     "blurb": "Colonial charm, toy train, and pine-scented mornings."},
    {"name": "Varanasi",       "country": "India",   "tag": "Spiritual",   "region": "Asia",      "image": "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=800&q=80",     "blurb": "Ancient ghats, Ganga aarti, and the soul of India."},
    {"name": "Rishikesh",      "country": "India",   "tag": "Spiritual",   "region": "Asia",      "image": "https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=800&q=80",     "blurb": "Yoga capital of the world, white-water rafting on the Ganges."},
    {"name": "Udaipur",        "country": "India",   "tag": "Heritage",    "region": "Asia",      "image": "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&q=80",     "blurb": "City of Lakes — royal palaces and rooftop dining."},
    {"name": "Darjeeling",     "country": "India",   "tag": "Hill Station","region": "Asia",      "image": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80",     "blurb": "Tea gardens, toy train, and views of Kanchenjunga."},
    {"name": "Hampi",          "country": "India",   "tag": "Heritage",    "region": "Asia",      "image": "https://images.unsplash.com/photo-1605648916361-9bc12ad6a569?w=800&q=80",     "blurb": "UNESCO ruins of the Vijayanagara empire amid boulder-strewn landscape."},

    # ── Asia ──
    {"name": "Bali",           "country": "Indonesia","tag": "Island",     "region": "Asia",      "image": "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",     "blurb": "Tropical paradise with rice terraces, surf, and temples. Tripadvisor's #1 destination 2026."},
    {"name": "Tokyo",          "country": "Japan",   "tag": "Urban",       "region": "Asia",      "image": "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80",     "blurb": "Neon-lit Shibuya, ancient shrines, and the world's best food."},
    {"name": "Kyoto",          "country": "Japan",   "tag": "Heritage",    "region": "Asia",      "image": "https://images.unsplash.com/photo-1493780474015-ba834fd0ce2f?w=800&q=80",     "blurb": "Geisha districts, golden temples, and bamboo groves."},
    {"name": "Seoul",          "country": "South Korea","tag": "Urban",    "region": "Asia",      "image": "https://images.unsplash.com/photo-1538485399081-7191377e8241?w=800&q=80",     "blurb": "K-pop, palaces, street food, and the new Dongseo coast-to-coast trail."},
    {"name": "Bangkok",        "country": "Thailand","tag": "Urban",       "region": "Asia",      "image": "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800&q=80",     "blurb": "Tuk-tuks, temples, and legendary street food."},
    {"name": "Maldives",       "country": "Maldives","tag": "Island",      "region": "Asia",      "image": "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800&q=80",     "blurb": "Overwater villas, crystal lagoons, and pure barefoot luxury."},
    {"name": "Singapore",      "country": "Singapore","tag": "Urban",      "region": "Asia",      "image": "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800&q=80",     "blurb": "Gardens by the Bay, hawker food, and a futuristic skyline."},

    # ── Europe ──
    {"name": "Paris",          "country": "France",  "tag": "Romance",     "region": "Europe",    "image": "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80",     "blurb": "The City of Light — Eiffel Tower, art, and patisserie."},
    {"name": "Milan",          "country": "Italy",   "tag": "Urban",       "region": "Europe",    "image": "https://images.unsplash.com/photo-1543429776-2782fc8e1acd?w=800&q=80",     "blurb": "2026 Winter Olympics host. Fashion, Duomo, and Italian dolce vita."},
    {"name": "Dolomites",      "country": "Italy",   "tag": "Mountain",    "region": "Europe",    "image": "https://images.unsplash.com/photo-1551524559-8af4e6624178?w=800&q=80",     "blurb": "Jagged alpine peaks — skiing, hiking, and the 2026 Winter Olympics."},
    {"name": "Santorini",      "country": "Greece",  "tag": "Island",      "region": "Europe",    "image": "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=800&q=80",     "blurb": "Whitewashed villages, blue domes, and caldera sunsets."},
    {"name": "Istanbul",       "country": "Türkiye","tag": "Heritage",    "region": "Europe",    "image": "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=800&q=80",     "blurb": "Hagia Sophia, bazaars, and the meeting point of two continents."},
    {"name": "Tbilisi",        "country": "Georgia", "tag": "Heritage",    "region": "Europe",    "image": "https://images.unsplash.com/photo-1591801074660-d6d80acaef0d?w=800&q=80",     "blurb": "Tripadvisor's #2 trending 2026. Cobblestone charm and sulfur baths."},
    {"name": "Budapest",       "country": "Hungary", "tag": "Urban",       "region": "Europe",    "image": "https://images.unsplash.com/photo-1551867633-194f125bddfa?w=800&q=80",     "blurb": "Thermal baths, the Danube, and stunning Art Nouveau architecture."},
    {"name": "Madeira",        "country": "Portugal","tag": "Island",      "region": "Europe",    "image": "https://images.unsplash.com/photo-1601581875309-fafbf2d3ed3a?w=800&q=80",     "blurb": "Tripadvisor's #1 trending 2026. Volcanic hikes and natural pools."},
    {"name": "Amsterdam",      "country": "Netherlands","tag":"Urban",      "region": "Europe",    "image": "https://images.unsplash.com/photo-1534351590666-13e3e96c5017?w=800&q=80",     "blurb": "Canals, museums, and cycling through storybook streets."},
    {"name": "Stockholm",      "country": "Sweden",  "tag": "Urban",       "region": "Europe",    "image": "https://images.unsplash.com/photo-1509356843151-3e7d96241e11?w=800&q=80",     "blurb": "An archipelago city of design, saunas, and northern lights in winter."},

    # ── Middle East & Africa ──
    {"name": "Dubai",          "country": "UAE",     "tag": "Luxury",      "region": "Middle East","image": "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&q=80",     "blurb": "Burj Khalifa, desert safaris, and the world's tallest skyline."},
    {"name": "Abu Dhabi",      "country": "UAE",     "tag": "Luxury",      "region": "Middle East","image": "https://images.unsplash.com/photo-1582719471384-894fbb16e074?w=800&q=80",     "blurb": "Tripadvisor top 2026 pick. Sheikh Zayed Mosque and Louvre Abu Dhabi."},
    {"name": "Cape Town",      "country": "South Africa","tag":"Adventure", "region": "Africa",    "image": "https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=800&q=80",     "blurb": "Table Mountain, Cape Point, and wine country."},
    {"name": "Marrakech",      "country": "Morocco", "tag": "Heritage",    "region": "Africa",    "image": "https://images.unsplash.com/photo-1539020140153-e479b8c5e0c2?w=800&q=80",     "blurb": "Souks, riads, and the gateway to the Atlas Mountains."},

    # ── Americas ──
    {"name": "New York",       "country": "USA",     "tag": "Urban",       "region": "Americas",  "image": "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=800&q=80",     "blurb": "Times Square, Central Park, and the city that never sleeps."},
    {"name": "Banff",          "country": "Canada",  "tag": "Mountain",    "region": "Americas",  "image": "https://images.unsplash.com/photo-1503614472-8c93d56e92ce?w=800&q=80",     "blurb": "NatGeo Readers' Choice winner. Turquoise lakes and snowy peaks."},
    {"name": "Rio de Janeiro", "country": "Brazil",  "tag": "Beach",       "region": "Americas",  "image": "https://images.unsplash.com/photo-1483729558449-99ef09a8c325?w=800&q=80",     "blurb": "Christ the Redeemer, Copacabana, and samba nights."},
    {"name": "Mexico City",    "country": "Mexico",  "tag": "Urban",       "region": "Americas",  "image": "https://images.unsplash.com/photo-1518105779142-d975f22f1b0a?w=800&q=80",     "blurb": "Frida Kahlo, tacos al pastor, and ancient Aztec ruins."},

    # ── Oceania ──
    {"name": "Sydney",         "country": "Australia","tag": "Urban",      "region": "Oceania",   "image": "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=800&q=80",     "blurb": "Opera House, Bondi Beach, and the Harbour Bridge."},
    {"name": "Fiji",           "country": "Fiji",    "tag": "Island",      "region": "Oceania",   "image": "https://images.unsplash.com/photo-1559128010-7c1ad6e1b6a5?w=800&q=80",     "blurb": "Sustainable island escapes with coral reefs and warm hospitality."},
]


# ==============================
# 🚀 ROUTES
# ==============================
@app.get("/health")
def health():
    return {
        "status":    "ok",
        "ai_configured": bool(OPENROUTER_API_KEY),
        "model":     OPENROUTER_MODEL,
        "version":   "2.0",
        "time":      datetime.utcnow().isoformat(),
    }


@app.get("/destinations")
def list_destinations():
    return DESTINATIONS


@app.get("/categories")
def list_categories():
    """Distinct travel categories derived from the curated list."""
    seen = []
    for d in DESTINATIONS:
        if d["tag"] not in seen:
            seen.append(d["tag"])
    return seen


@app.get("/stats")
def app_stats():
    """Public-facing stats shown on the home page."""
    countries = sorted({d["country"] for d in DESTINATIONS})
    regions   = sorted({d["region"] for d in DESTINATIONS})
    return {
        "destinations":  len(DESTINATIONS),
        "countries":     len(countries),
        "regions":       len(regions),
        "trip_styles":   ["Adventure", "Luxury", "Budget", "Family", "Romance", "Spiritual", "Heritage"],
        "currencies":    ["INR", "USD", "EUR", "GBP", "JPY", "AED", "SGD", "AUD", "THB", "CAD"],
    }


# ---------- GENERATE TRIP ----------
@app.post("/generate-trip")
def generate_trip(req: TripRequest):
    days     = max(1, min(req.days, 14))
    prompt = f"""You are a professional travel expert.

Create a UNIQUE and REALISTIC travel plan for:

Destination: {req.destination}
Budget: {req.currency} {req.budget}
Days: {days}
Style: {req.style}

RULES:
- Give REAL places only (well-known landmarks, real cafes, real viewpoints)
- Hidden gems must be specific (not generic)
- Avoid boring answers

Return ONLY valid JSON in this exact format:

{{
  "itinerary": ["Day 1: ...", "Day 2: ...", ...up to {days} days],
  "best_time": "specific months/seasons for this destination",
  "avoid_months": "specific months to avoid",
  "hidden_gems": ["...", "...", "..."]
}}
"""
    ai_text = call_ai([{"role": "user", "content": prompt}], temperature=0.8)
    ai_data = extract_json(ai_text)

    if not ai_data:
        ai_data = fallback_itinerary(req.destination, days, req.style)

    # Ensure itinerary has exactly `days` items
    if len(ai_data.get("itinerary", [])) < days:
        extras = fallback_itinerary(req.destination, days, req.style)["itinerary"]
        ai_data["itinerary"] = (ai_data["itinerary"] + extras)[:days]

    return {
        "destination":      req.destination,
        "date":             req.date,
        "style":            req.style,
        "base_budget":      req.budget,
        "final_budget":     req.budget,
        "days":             days,
        "currency":         req.currency,
        "itinerary":        ai_data["itinerary"],
        "budget_breakdown": optimize_budget(req.budget, days),
        "best_time":        ai_data.get("best_time", ""),
        "avoid_months":     ai_data.get("avoid_months", ""),
        "hidden_gems":      ai_data.get("hidden_gems", []),
        "packing":          packing_list(req.style, req.destination),
        "hotels":           hotel_suggestions(req.destination, req.budget),
    }


# ---------- CHAT ----------
@app.post("/chat")
def chat(req: ChatRequest):
    if not is_trip_related(req.message, req.trip):
        return {"type": "chat", "data": "🚫 This chat is only for your selected trip. Ask travel-related questions only."}

    memory = get_memory(req.user_id)
    prompt = f"""You are a strict travel assistant. ONLY answer travel-related questions.

Trip context:
{json.dumps(req.trip, indent=2, default=str)}

Previous chat with this user:
{chr(10).join(memory[-6:])}

User: {req.message}

Answer concisely (max 4 sentences) and stay strictly on-topic.
"""
    reply = call_ai([
        {"role": "system", "content": "Travel assistant — concise, on-topic."},
        {"role": "user",   "content": prompt},
    ], temperature=0.7)

    update_memory(req.user_id, f"User: {req.message}")
    update_memory(req.user_id, f"AI: {reply}")

    return {"type": "chat", "data": reply}


# ---------- SAVE / LIST / GET / DELETE ----------
@app.post("/save-trip")
def save_trip(trip: SavedTrip, db: Session = Depends(get_db)):
    new_trip = TripDB(
        id=str(uuid4()),
        destination=trip.destination, date=trip.date, style=trip.style,
        base_budget=trip.base_budget, final_budget=trip.final_budget,
        days=trip.days, currency=trip.currency,
        itinerary=trip.itinerary, budget_breakdown=trip.budget_breakdown,
        best_time=trip.best_time, avoid_months=trip.avoid_months,
        hidden_gems=trip.hidden_gems, packing=trip.packing, hotels=trip.hotels,
    )
    db.add(new_trip); db.commit(); db.refresh(new_trip)
    return {"message": "Trip saved", "id": new_trip.id}


@app.get("/my-trips", response_model=List[TripResponse])
def get_trips(db: Session = Depends(get_db)):
    rows = db.query(TripDB).order_by(TripDB.created_at.desc()).all()
    return rows


@app.get("/trip/{trip_id}", response_model=TripResponse)
def get_trip(trip_id: str, db: Session = Depends(get_db)):
    trip = db.query(TripDB).filter(TripDB.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip


@app.delete("/delete-trip/{trip_id}")
def delete_trip(trip_id: str, db: Session = Depends(get_db)):
    trip = db.query(TripDB).filter(TripDB.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    db.delete(trip); db.commit()
    return {"message": "Trip deleted"}


# ---------- WEATHER ----------
@app.get("/weather/{city}")
def weather(city: str):
    data = get_weather(city)
    if not data:
        raise HTTPException(status_code=404, detail=f"Could not fetch weather for '{city}'")
    return data


# ---------- CURRENCY ----------
@app.get("/currency")
def currency(amount: float = 1000, from_curr: str = "INR", to_curr: str = "USD"):
    data = convert_currency(amount, from_curr, to_curr)
    if not data:
        raise HTTPException(status_code=502, detail="Currency service unavailable")
    return data


# ---------- ENTRY ----------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
