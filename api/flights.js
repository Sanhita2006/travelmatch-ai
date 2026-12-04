// Vercel serverless function: GET /api/flights?origin=DEL&destination=DPS&departureDate=2027-01-10&returnDate=2027-01-17&adults=2
// The Amadeus secret lives ONLY in this server environment (Vercel > Project > Settings > Environment Variables).
import { validateQuery, searchFlightOffers, normalizeOffers } from './_amadeus.js';

const cache = new Map();        // key -> { at, offers }   (per server instance; resets on cold start)
const hits = new Map();         // ip  -> [timestamps]     (very small abuse guard, protects your free quota)
const TTL = 10 * 60 * 1000, LIMIT = 20, WINDOW = 60 * 1000;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  const now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < WINDOW);
  if (recent.length >= LIMIT) return res.status(429).json({ mode: 'demo', reason: 'RATE_LIMITED' });
  hits.set(ip, [...recent, now]);

  const v = validateQuery(req.query || {});
  if (!v.ok) return res.status(400).json({ mode: 'demo', reason: 'BAD_REQUEST', detail: v.error });

  const id = process.env.AMADEUS_CLIENT_ID, secret = process.env.AMADEUS_CLIENT_SECRET, env = process.env.AMADEUS_ENV === 'production' ? 'production' : 'test';
  if (!id || !secret) return res.status(200).json({ mode: 'demo', reason: 'NOT_CONFIGURED' });

  const key = JSON.stringify(v.value) + env, hit = cache.get(key);
  if (hit && now - hit.at < TTL) return res.status(200).json({ mode: 'live', cached: true, env, offers: hit.offers, fetchedAt: new Date(hit.at).toISOString() });

  try {
    const fetchedAt = new Date().toISOString();
    const { offers, skipped } = normalizeOffers(await searchFlightOffers(v.value, { id, secret, env }), { fetchedAt });
    if (!offers.length) return res.status(200).json({ mode: 'demo', reason: 'NO_OFFERS', skipped: skipped.length });
    cache.set(key, { at: now, offers });
    return res.status(200).json({ mode: 'live', cached: false, env, offers, skipped: skipped.length, fetchedAt });
  } catch (e) {
    console.error('amadeus error', e.message, e.detail || '');   // server log only; never returned with credentials
    return res.status(200).json({ mode: 'demo', reason: 'AMADEUS_ERROR', detail: String(e.detail || e.message).slice(0, 160) });
  }
}
