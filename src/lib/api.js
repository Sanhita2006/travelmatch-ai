import { toIata } from '../data/destinations.js';
import { destInfo } from '../data/destinations.js';

export const REASON_TEXT = {
  NOT_CONFIGURED: 'Live flight search is not set up yet (no Amadeus keys on the server).',
  UNKNOWN_AIRPORT: 'This city has no known airport code, so flights are simulated. Type a 3-letter code such as DEL to try live search.',
  API_UNREACHABLE: 'The flight search server could not be reached (are you running without the /api functions?).',
  NO_OFFERS: 'The flight API returned no offers for this route and date (the Amadeus test environment has limited data).',
  AMADEUS_ERROR: 'The flight API returned an error.',
  RATE_LIMITED: 'Too many searches in a short time. Try again in a minute.',
  BAD_REQUEST: 'The search was not valid for the flight API.'
};

/** Ask OUR server for live flights. The browser never sees an Amadeus key. Always resolves; falls back to {mode:'demo'}. */
export async function fetchFlights(p, f = fetch) {
  const o = toIata(p.from), d = toIata(p.to);
  if (!o || !d || o === d) return { mode: 'demo', reason: 'UNKNOWN_AIRPORT' };
  const q = new URLSearchParams({ origin: o, destination: d, departureDate: p.dep, returnDate: p.ret, adults: String(p.travelers) });
  try {
    const r = await f('/api/flights?' + q, { signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined });
    const ct = r.headers?.get?.('content-type') || '';
    if (!ct.includes('json')) return { mode: 'demo', reason: 'API_UNREACHABLE' };
    const j = await r.json();
    return j.mode === 'live' || j.mode === 'demo' ? j : { mode: 'demo', reason: 'API_UNREACHABLE' };
  } catch { return { mode: 'demo', reason: 'API_UNREACHABLE' }; }
}

const WMO = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm' };
/** Live weather from Open-Meteo (free, no key). Returns null if unavailable. If the trip is within 16 days it forecasts your dates, otherwise the next 7 days. */
export async function fetchWeather(city, dep, ret, f = fetch) {
  try {
    let lat, lon, name = city;
    const info = destInfo(city);
    if (info) { lat = info.lat; lon = info.lon; name = info.name; }
    else {
      const g = await (await f(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`)).json();
      if (!g.results?.length) return null; ({ latitude: lat, longitude: lon, name } = g.results[0]);
    }
    const today = new Date().toISOString().slice(0, 10), within = dep && dep >= today && (new Date(dep) - new Date(today)) / 864e5 <= 15;
    const q = new URLSearchParams({ latitude: lat, longitude: lon, daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weathercode', timezone: 'auto' });
    if (within) { q.set('start_date', dep); q.set('end_date', ret && ret <= new Date(Date.now() + 15 * 864e5).toISOString().slice(0, 10) ? ret : new Date(Date.now() + 15 * 864e5).toISOString().slice(0, 10)); } else q.set('forecast_days', '7');
    const j = await (await f('https://api.open-meteo.com/v1/forecast?' + q)).json();
    if (!j.daily?.time) return null;
    return { name, forTripDates: !!within, fetchedAt: new Date().toISOString(), days: j.daily.time.map((t, i) => ({ date: t, max: Math.round(j.daily.temperature_2m_max[i]), min: Math.round(j.daily.temperature_2m_min[i]), rain: j.daily.precipitation_probability_max[i], text: WMO[j.daily.weathercode[i]] || '' })) };
  } catch { return null; }
}
