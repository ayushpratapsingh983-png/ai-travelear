/**
 * DriveIQ-style central API config.
 * Change BASE_URL here to point at a deployed backend later.
 */
const BASE_URL = "http://localhost:8000";

export const API = {
  base:           BASE_URL,

  // Trip generation
  generateTrip:   () => `${BASE_URL}/generate-trip`,
  chat:           () => `${BASE_URL}/chat`,
  saveTrip:       () => `${BASE_URL}/save-trip`,
  myTrips:        () => `${BASE_URL}/my-trips`,
  tripById:       (id) => `${BASE_URL}/trip/${id}`,
  deleteTrip:     (id) => `${BASE_URL}/delete-trip/${id}`,

  // New
  weather:        (city) => `${BASE_URL}/weather/${encodeURIComponent(city)}`,
  currency:       (amount, fromC, toC) =>
    `${BASE_URL}/currency?amount=${amount}&from_curr=${fromC}&to_curr=${toC}`,
  destinations:   () => `${BASE_URL}/destinations`,
  categories:     () => `${BASE_URL}/categories`,
  stats:          () => `${BASE_URL}/stats`,
  health:         () => `${BASE_URL}/health`,
};

/**
 * Persistent user id for chat memory.
 * Survives page reloads via localStorage.
 */
export const USER_ID = (() => {
  const KEY = "tripsense_user_id";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = "user_" + Math.random().toString(36).slice(2, 11);
    localStorage.setItem(KEY, id);
  }
  return id;
})();