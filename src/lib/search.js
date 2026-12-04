// One entry point for "search for a trip": cache -> live API -> demo fallback -> score -> log.
import { buildTrip } from '../engine/trip.js';
import { fetchFlights } from './api.js';
import { toIata } from '../data/destinations.js';
import * as db from './db.js';
import * as data from './data.js';

export const searchKey = p => [toIata(p.from) || p.from, toIata(p.to) || p.to, p.dep, p.ret, p.travelers].join('|').toLowerCase();

export async function searchTrip(p, ctx = {}, { signedIn = false, fetcher = fetchFlights } = {}) {
  const key = searchKey(p); let live = null;
  if (signedIn && db.dbEnabled) {
    const c = await db.getCachedSearch(key);
    if (c && c.payload?.offers?.length) live = { mode: 'live', offers: c.payload.offers, fetchedAt: c.fetched_at, cached: true };
  }
  if (!live) {
    live = await fetcher(p);
    if (live.mode === 'live' && signedIn && db.dbEnabled && !live.cached) db.putCachedSearch(key, { offers: live.offers }, 'live', live.fetchedAt);
  }
  const trip = buildTrip(p, ctx, live);
  data.logSearch(p, trip.source).catch(() => {});
  return trip;
}
