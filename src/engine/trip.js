import { buildDemoCats } from '../data/demo.js';
import { scoreTrip, buildPackages } from './optimize.js';

/**
 * Build a trip: demo suppliers for every category, with flights replaced by live offers when the server returned some.
 * `live` = { mode: 'live' | 'demo', offers: [...], fetchedAt, cached, reason } from lib/api.js (or null).
 * ctx    = { prefs: [tags], dna: {...Travel DNA...} }
 */
export function buildTrip(p, ctx = {}, live = null) {
  const fetchedAt = live?.fetchedAt || new Date().toISOString();
  const base = buildDemoCats(p, fetchedAt);
  const sources = { flights: 'demo', hotels: 'demo', transport: 'demo', activities: 'demo' };
  if (live && live.mode === 'live' && live.offers?.length) {
    base.cats.flights = live.offers.map(o => ({ ...o, src: live.cached ? 'cached' : 'live', fetchedAt }));
    sources.flights = live.cached ? 'cached' : 'live';
  }
  const vals = Object.values(sources), source = vals.every(s => s === 'demo') ? 'demo' : vals.every(s => s === vals[0]) ? vals[0] : 'mixed';
  const trip = { params: p, days: base.days, nights: base.nights, n: base.n, cats: base.cats, seed: base.seed, fetchedAt, sources, source, flightNote: live?.reason || null, ctx };
  scoreTrip(trip, ctx);
  trip.packages = buildPackages(trip, ctx);
  return trip;
}
