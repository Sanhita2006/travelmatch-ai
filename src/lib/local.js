// LOCAL DEMO STORE. Used only when nobody is signed in to Supabase (or Supabase is not configured).
// Data lives in THIS browser's localStorage: it is not shared, not backed up and can be cleared by the browser.
// It mirrors the shapes returned by lib/db.js so the pages work the same way with either backend.
import { cleanText } from './util.js';
import { EMPTY_DNA } from '../engine/optimize.js';

const KEY = 'travelmatch_demo_v1';
const rid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36));
const now = () => new Date().toISOString();
const newProfile = name => ({ id: rid(), name: cleanText(name, 80) || 'Demo traveler', home: '', dna: { ...EMPTY_DNA }, trips: [], bookings: [], alerts: [], history: [], groups: [] });

let mem = null, persistent = true;
function read() {
  if (mem) return mem;
  try { const raw = localStorage.getItem(KEY); if (raw) { const j = JSON.parse(raw); if (j && j.profiles && j.active && j.profiles[j.active]) return (mem = j); } } catch { persistent = false; }
  const p = newProfile('Demo traveler'); return (mem = { active: p.id, profiles: { [p.id]: p } });
}
function write() { try { localStorage.setItem(KEY, JSON.stringify(mem)); persistent = true; } catch { persistent = false; } }
const cur = () => read().profiles[read().active];
const cap = (arr, n) => arr.slice(0, n);

export const isPersistent = () => { read(); return persistent; };

// ------------------------------------------------------------- profiles
export const listProfiles = () => Object.values(read().profiles).map(p => ({ id: p.id, name: p.name, trips: p.trips.length }));
export const activeProfile = () => { const p = cur(); return { id: p.id, name: p.name, home: p.home, dna: { ...EMPTY_DNA, ...p.dna } }; };
export function addProfile(name) { const p = newProfile(name); read().profiles[p.id] = p; mem.active = p.id; write(); return p; }
export function switchProfile(id) { if (read().profiles[id]) { mem.active = id; write(); } }
export function renameProfile(id, name) { const p = read().profiles[id]; if (p) { p.name = cleanText(name, 80) || p.name; write(); } }
export function deleteProfile(id) {
  const m = read(); if (Object.keys(m.profiles).length < 2) return false;
  delete m.profiles[id]; if (m.active === id) m.active = Object.keys(m.profiles)[0]; write(); return true;
}
export function resetAll() { mem = null; try { localStorage.removeItem(KEY); } catch { /* ignore */ } read(); }

export async function getDna() { return { ...EMPTY_DNA, ...cur().dna }; }
export async function saveDna(d) { cur().dna = { ...EMPTY_DNA, ...d }; write(); return cur().dna; }
export async function getProfile() { const p = cur(); return { display_name: p.name, home_city: p.home }; }
export async function saveProfile(x) { const p = cur(); if (x.display_name) p.name = cleanText(x.display_name, 80); p.home = cleanText(x.home_city, 80); write(); }

// ------------------------------------------------------------- trips + itineraries
const itin = (tripId, strategy, sel, s, trip) => ({
  id: rid(), trip_id: tripId, strategy, selection: sel, total_usd: s.total, baseline_usd: s.single, savings_usd: s.savings, score: s.score,
  data_source: trip.source, fetched_at: trip.fetchedAt, created_at: now(),
  items: s.items.map(o => ({ cat: o.cat, id: o.id, name: o.name, price: o.price, rating: o.r, src: o.src, fetchedAt: o.fetchedAt }))
});
export async function saveTrip(p, strategy, sel, summary, trip, title) {
  const t = { id: rid(), title: cleanText(title || `${p.from} to ${p.to}`, 120), origin: cleanText(p.from, 80), destination: cleanText(p.to, 80), depart_date: p.dep, return_date: p.ret, travelers: p.travelers, budget_usd: p.budget, preferences: p.prefs || [], notes: null, created_at: now(), saved_itineraries: [] };
  const i = itin(t.id, strategy, sel, summary, trip); t.saved_itineraries.push(i);
  cur().trips.unshift(t); cur().trips = cap(cur().trips, 50); write();
  return { trip: t, itinerary: i };
}
export async function listTrips() { return cur().trips; }
export async function updateTrip(id, patch) { const t = cur().trips.find(x => x.id === id); if (t) { if (patch.title != null) t.title = cleanText(patch.title, 120); if (patch.notes != null) t.notes = cleanText(patch.notes, 2000); write(); } return t; }
export async function deleteTrip(id) { const c = cur(); c.trips = c.trips.filter(t => t.id !== id); c.alerts = c.alerts.filter(a => a.trip_id !== id); write(); }

// ------------------------------------------------------------- history
export async function logSearch(p, source) {
  const c = cur(); c.history.unshift({ id: rid(), origin: cleanText(p.from, 80), destination: cleanText(p.to, 80), depart_date: p.dep, return_date: p.ret, travelers: p.travelers, budget_usd: p.budget, data_source: source, created_at: now() });
  c.history = cap(c.history, 50); write();
}
export async function listHistory(limit = 20) { return cur().history.slice(0, limit); }
export async function clearHistory() { cur().history = []; write(); }

// ------------------------------------------------------------- price watch
export async function createAlert(tripId, target, strategy, firstPrice, source) {
  const t = cur().trips.find(x => x.id === tripId);
  const a = { id: rid(), trip_id: tripId, strategy, target_price_usd: Math.max(1, +target), active: true, triggered_at: null, created_at: now(), trips: t, price_snapshots: [] };
  cur().alerts.unshift(a); await addSnapshot(a.id, firstPrice, source, false); return a;
}
export async function listAlerts() { return cur().alerts.map(a => ({ ...a, trips: cur().trips.find(t => t.id === a.trip_id) || a.trips })); }
export async function addSnapshot(alertId, price, source, simulated) {
  const a = cur().alerts.find(x => x.id === alertId); const s = { id: rid(), alert_id: alertId, price_usd: price, data_source: source, simulated: !!simulated, recorded_at: now() };
  a.price_snapshots.push(s); a.price_snapshots = a.price_snapshots.slice(-60); write(); return s;
}
export async function updateAlert(id, patch) { const a = cur().alerts.find(x => x.id === id); Object.assign(a, patch); write(); return a; }
export async function deleteAlert(id) { cur().alerts = cur().alerts.filter(a => a.id !== id); write(); }

// ------------------------------------------------------------- bookings (demo only, as everywhere)
export async function createBooking(tripId, itineraryId, summary, trip, label, reference) {
  const t = cur().trips.find(x => x.id === tripId);
  const b = { id: rid(), trip_id: tripId, itinerary_id: itineraryId, reference, status: 'demo_confirmed', total_usd: summary.total, created_at: now(),
    summary: { label, source: trip.source, items: summary.items.map(o => ({ cat: o.cat, name: o.name, price: o.price, src: o.src })) },
    trips: t ? { title: t.title, origin: t.origin, destination: t.destination, depart_date: t.depart_date, return_date: t.return_date } : null };
  cur().bookings.unshift(b); write(); return b;
}
export async function listBookings() { return cur().bookings; }

// ------------------------------------------------------------- group trips
export async function listGroups() { return cur().groups.map(g => ({ id: g.id, name: g.name, created_at: g.created_at })); }
export async function createGroup(name) { const g = { id: rid(), name: cleanText(name, 100) || 'My group', created_at: now(), members: [] }; cur().groups.unshift(g); write(); return g; }
export async function deleteGroup(id) { cur().groups = cur().groups.filter(g => g.id !== id); write(); }
export async function loadGroupMembers(gid) { return (cur().groups.find(g => g.id === gid)?.members || []).map(m => ({ ...m })); }
export async function saveMember(gid, m) {
  const g = cur().groups.find(x => x.id === gid); const id = m.id || rid();
  const row = { id, name: cleanText(m.name, 60), budget: Math.max(1, +m.budget || 1), destinations: (m.destinations || []).map(d => cleanText(d, 60)).filter(Boolean).slice(0, 5), dep: m.dep || '', ret: m.ret || '', hotelMin: +m.hotelMin || 0, activities: (m.activities || []).slice(0, 8), comfort: Math.min(5, Math.max(1, +m.comfort || 3)) };
  const i = g.members.findIndex(x => x.id === id); if (i < 0) g.members.push(row); else g.members[i] = row; write(); return id;
}
export async function deleteMember(id) { cur().groups.forEach(g => { g.members = g.members.filter(m => m.id !== id); }); write(); }
