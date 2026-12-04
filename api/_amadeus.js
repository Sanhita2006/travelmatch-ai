// Amadeus Self-Service helpers. Runs ONLY on the server (Vercel function). Never import this from src/.

export const BASE = env => (env === 'production' ? 'https://api.amadeus.com' : 'https://test.api.amadeus.com');

/** ISO-8601 duration like "PT14H35M" or "P1DT2H" -> hours (number), or null. */
export function parseDuration(iso) {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(iso || '');
  if (!m) return null;
  return (+(m[1] || 0)) * 24 + (+(m[2] || 0)) + (+(m[3] || 0)) / 60;
}

/**
 * Turn an Amadeus /v2/shopping/flight-offers response into the app's option shape.
 * Only real fields are used. Rating and refund rules are NOT in this API, so they stay null / "not provided".
 */
export function normalizeOffers(resp, { fetchedAt = new Date().toISOString() } = {}) {
  const carriers = resp?.dictionaries?.carriers || {};
  const offers = [], skipped = [];
  for (const o of resp?.data || []) {
    const its = o.itineraries || [], out = its[0], segs = out?.segments || [];
    const total = Number(o.price?.grandTotal ?? o.price?.total), currency = o.price?.currency;
    if (!segs.length || !Number.isFinite(total)) { skipped.push({ id: o.id, why: 'incomplete' }); continue; }
    if (currency !== 'USD') { skipped.push({ id: o.id, why: 'currency ' + currency }); continue; }
    const stops = Math.max(...its.map(i => (i.segments || []).length - 1 + (i.segments || []).reduce((s, g) => s + (g.numberOfStops || 0), 0)));
    const code = o.validatingAirlineCodes?.[0] || segs[0].carrierCode, name = carriers[code] ? titleCase(carriers[code]) : code;
    const fares = o.travelerPricings?.[0]?.fareDetailsBySegment || [];
    const bagVals = fares.map(f => f.includedCheckedBags).filter(Boolean).map(b => (b.quantity != null ? b.quantity : b.weight != null ? (b.weight > 0 ? 1 : 0) : null)).filter(v => v != null);
    const bags = bagVals.length ? Math.min(...bagVals) : null;
    const hours = parseDuration(out.duration), seats = Number(o.numberOfBookableSeats) || 9;
    const layovers = segs.slice(0, -1).map(s => s.arrival?.iataCode).filter(Boolean);
    const pro = [], con = [];
    if (stops === 0) pro.push('Non-stop'); else con.push(`${stops} stop${stops > 1 ? 's' : ''}${layovers.length ? ' via ' + layovers.join(', ') : ''}`);
    if (bags > 0) pro.push(`${bags} checked bag${bags > 1 ? 's' : ''} included`); else if (bags === 0) con.push('No checked bag in this fare'); else con.push('Baggage not stated by the API');
    if (hours && hours > 14) con.push(`Long journey (${Math.round(hours)}h)`);
    if (seats <= 4) con.push(`Only ${seats} seat${seats > 1 ? 's' : ''} left at this price`);
    offers.push({
      id: 'L' + o.id, name, cat: 'flights', price: Math.round(total), r: null, dur: hours || 0, stops, seats, avail: true, low: seats <= 6,
      tags: stops === 0 ? ['direct'] : [], bags, flex: null, conv: null, pro, con, policy: 'Refund rules not included in search results', pc: 'n', free: false,
      meta: { route: `${segs[0].departure.iataCode} → ${segs[segs.length - 1].arrival.iataCode}`, depart: segs[0].departure.at, arrive: segs[segs.length - 1].arrival.at, cabin: fares[0]?.cabin || null, carrier: code, layovers, currency },
      fetchedAt
    });
  }
  return { offers: offers.sort((a, b) => a.price - b.price).slice(0, 8), skipped };
}
const titleCase = s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

let tokenCache = { token: null, exp: 0, env: null };
export async function getToken({ id, secret, env }) {
  if (tokenCache.token && tokenCache.env === env && Date.now() < tokenCache.exp - 30000) return tokenCache.token;
  const r = await fetch(BASE(env) + '/v1/security/oauth2/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }), signal: AbortSignal.timeout(10000)
  });
  if (!r.ok) throw new Error('AUTH_' + r.status);
  const j = await r.json();
  tokenCache = { token: j.access_token, exp: Date.now() + (j.expires_in || 1700) * 1000, env };
  return tokenCache.token;
}

export async function searchFlightOffers(q, cfg) {
  const token = await getToken(cfg);
  const params = new URLSearchParams({ originLocationCode: q.origin, destinationLocationCode: q.destination, departureDate: q.departureDate, adults: String(q.adults), currencyCode: 'USD', max: '12' });
  if (q.returnDate) params.set('returnDate', q.returnDate);
  const r = await fetch(`${BASE(cfg.env)}/v2/shopping/flight-offers?${params}`, { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(15000) });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error('AMADEUS_' + r.status); e.detail = body?.errors?.[0]?.detail || body?.errors?.[0]?.title || ''; throw e; }
  return body;
}

/** Validate query-string input. Returns {ok, value} or {ok:false, error}. */
export function validateQuery(q) {
  const code = s => /^[A-Z]{3}$/.test(s || '');
  const date = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s));
  const adults = Number(q.adults);
  if (!code(q.origin) || !code(q.destination)) return { ok: false, error: 'origin and destination must be 3-letter IATA codes' };
  if (q.origin === q.destination) return { ok: false, error: 'origin and destination must differ' };
  if (!date(q.departureDate)) return { ok: false, error: 'departureDate must be YYYY-MM-DD' };
  if (q.returnDate && (!date(q.returnDate) || q.returnDate <= q.departureDate)) return { ok: false, error: 'returnDate must be after departureDate' };
  if (!Number.isInteger(adults) || adults < 1 || adults > 9) return { ok: false, error: 'adults must be 1 to 9' };
  if (q.departureDate < new Date().toISOString().slice(0, 10)) return { ok: false, error: 'departureDate is in the past' };
  return { ok: true, value: { origin: q.origin, destination: q.destination, departureDate: q.departureDate, returnDate: q.returnDate || null, adults } };
}
