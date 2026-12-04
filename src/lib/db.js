// All database access lives here. Every call goes through Supabase with the signed-in user's token,
// so Row Level Security (supabase/schema.sql) decides what each user can see. No localStorage is used for app data.
import { supabase, dbEnabled } from './supabase.js';
import { cleanText } from './util.js';
import { EMPTY_DNA } from '../engine/optimize.js';

export { dbEnabled };
const need = () => { if (!supabase) throw new Error('Accounts are not configured. Add your Supabase keys (see README).'); return supabase; };
const ck = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const uid = async () => { const { data } = await need().auth.getUser(); if (!data?.user) throw new Error('Please sign in first.'); return data.user.id; };

// ---------------------------------------------------------------- auth
export const auth = {
  async signUp(email, password, name) {
    const { data, error } = await need().auth.signUp({ email, password, options: { data: { display_name: cleanText(name, 80) } } });
    if (error) throw new Error(error.message);
    return { user: data.user, needsConfirm: !data.session };
  },
  async signIn(email, password) { const { data, error } = await need().auth.signInWithPassword({ email, password }); if (error) throw new Error(error.message); return data.user; },
  async signOut() { if (supabase) await supabase.auth.signOut(); },
  async current() { if (!supabase) return null; const { data } = await supabase.auth.getSession(); return data.session?.user || null; },
  onChange(cb) { if (!supabase) return () => {}; const { data } = supabase.auth.onAuthStateChange((_e, s) => cb(s?.user || null)); return () => data.subscription.unsubscribe(); }
};

// ---------------------------------------------------------------- Travel DNA
const dnaFromRow = r => r ? { types: r.traveler_types || [], nonstop: !!r.nonstop_only, flexible: !!r.flexible_cancellation, minHotelRating: Number(r.min_hotel_rating) || 0, maxHours: r.max_travel_hours == null ? null : Number(r.max_travel_hours), airlines: r.preferred_airlines || [], hotelPrefs: r.hotel_preferences || [], access: r.accessibility || [] } : { ...EMPTY_DNA };
export async function getDna() { const u = await uid(); return dnaFromRow(ck(await need().from('travel_preferences').select('*').eq('user_id', u).maybeSingle())); }
export async function saveDna(d) {
  const u = await uid();
  const row = { user_id: u, traveler_types: (d.types || []).slice(0, 8), nonstop_only: !!d.nonstop, flexible_cancellation: !!d.flexible, min_hotel_rating: Math.min(5, Math.max(0, +d.minHotelRating || 0)), max_travel_hours: d.maxHours ? Math.min(60, Math.max(1, +d.maxHours)) : null, preferred_airlines: (d.airlines || []).map(x => cleanText(x, 40)).filter(Boolean).slice(0, 10), hotel_preferences: (d.hotelPrefs || []).slice(0, 10), accessibility: (d.access || []).slice(0, 10), updated_at: new Date().toISOString() };
  ck(await need().from('travel_preferences').upsert(row, { onConflict: 'user_id' }));
  return dnaFromRow(row && { ...row });
}
export async function getProfile() { const u = await uid(); return ck(await need().from('profiles').select('*').eq('id', u).maybeSingle()); }
export async function saveProfile(p) { const u = await uid(); ck(await need().from('profiles').upsert({ id: u, display_name: cleanText(p.display_name, 80), home_city: cleanText(p.home_city, 80) || null })); }

// ---------------------------------------------------------------- trips + itineraries
const tripRow = p => ({ origin: cleanText(p.from, 80), destination: cleanText(p.to, 80), depart_date: p.dep, return_date: p.ret, travelers: p.travelers, budget_usd: p.budget, preferences: p.prefs || [] });
export const tripParams = t => ({ from: t.origin, to: t.destination, dep: t.depart_date, ret: t.return_date, travelers: t.travelers, budget: Number(t.budget_usd), prefs: t.preferences || [] });
const itinRow = (tripId, strategy, sel, s, trip) => ({
  trip_id: tripId, strategy, selection: sel, total_usd: s.total, baseline_usd: s.single, savings_usd: s.savings, score: s.score,
  data_source: trip.source, fetched_at: trip.fetchedAt,
  items: s.items.map(o => ({ cat: o.cat, id: o.id, name: o.name, price: o.price, rating: o.r, src: o.src, fetchedAt: o.fetchedAt }))
});
export async function saveTrip(params, strategy, sel, summary, trip, title) {
  const trow = ck(await need().from('trips').insert({ ...tripRow(params), title: cleanText(title || `${params.from} to ${params.to}`, 120) }).select().single());
  const irow = ck(await need().from('saved_itineraries').insert(itinRow(trow.id, strategy, sel, summary, trip)).select().single());
  return { trip: trow, itinerary: irow };
}
export async function addItinerary(tripId, strategy, sel, summary, trip) { return ck(await need().from('saved_itineraries').insert(itinRow(tripId, strategy, sel, summary, trip)).select().single()); }
export async function listTrips() { return ck(await need().from('trips').select('*, saved_itineraries(*)').order('created_at', { ascending: false })); }
export async function updateTrip(id, patch) {
  const row = { updated_at: new Date().toISOString() };
  if (patch.title != null) row.title = cleanText(patch.title, 120);
  if (patch.notes != null) row.notes = cleanText(patch.notes, 2000);
  if (patch.budget != null) row.budget_usd = Math.max(1, +patch.budget);
  if (patch.travelers != null) row.travelers = Math.min(9, Math.max(1, +patch.travelers));
  return ck(await need().from('trips').update(row).eq('id', id).select().single());
}
export async function deleteTrip(id) { ck(await need().from('trips').delete().eq('id', id)); }

// ---------------------------------------------------------------- search history + cache
export async function logSearch(p, source) {
  try { ck(await need().from('search_history').insert({ ...tripRow(p), data_source: source })); }
  catch (e) { console.warn('search history not saved:', e.message); }   // never block a search because history failed
}
export async function listHistory(limit = 20) { return ck(await need().from('search_history').select('*').order('created_at', { ascending: false }).limit(limit)); }
export async function clearHistory() { const u = await uid(); ck(await need().from('search_history').delete().eq('user_id', u)); }
export async function getCachedSearch(key, maxAgeMs = 15 * 60 * 1000) {
  try {
    const r = ck(await need().from('supplier_search_results').select('*').eq('search_key', key).maybeSingle());
    return r && Date.now() - new Date(r.fetched_at).getTime() < maxAgeMs ? r : null;
  } catch { return null; }
}
export async function putCachedSearch(key, payload, source, fetchedAt) {
  try { const u = await uid(); ck(await need().from('supplier_search_results').upsert({ user_id: u, search_key: key, payload, data_source: source, fetched_at: fetchedAt }, { onConflict: 'user_id,search_key' })); } catch (e) { console.warn('cache not saved:', e.message); }
}

// ---------------------------------------------------------------- price watch
export async function createAlert(tripId, target, strategy, firstPrice, source) {
  const alert = ck(await need().from('price_alerts').insert({ trip_id: tripId, target_price_usd: Math.max(1, +target), strategy }).select().single());
  await addSnapshot(alert.id, firstPrice, source, false);
  return alert;
}
export async function listAlerts() { return ck(await need().from('price_alerts').select('*, trips(*), price_snapshots(*)').order('created_at', { ascending: false })); }
export async function addSnapshot(alertId, price, source, simulated) { return ck(await need().from('price_snapshots').insert({ alert_id: alertId, price_usd: price, data_source: source, simulated: !!simulated }).select().single()); }
export async function updateAlert(id, patch) { return ck(await need().from('price_alerts').update(patch).eq('id', id).select().single()); }
export async function deleteAlert(id) { ck(await need().from('price_alerts').delete().eq('id', id)); }

// ---------------------------------------------------------------- bookings (demo only)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const makeReference = () => 'TM-' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => ALPHABET[b % ALPHABET.length]).join('');
export async function createBooking(tripId, itineraryId, summary, trip, label) {
  const row = { trip_id: tripId, itinerary_id: itineraryId, total_usd: summary.total, summary: { label, source: trip.source, items: summary.items.map(o => ({ cat: o.cat, name: o.name, price: o.price, src: o.src })) } };
  for (let i = 0; i < 4; i++) {
    const { data, error } = await need().from('bookings').insert({ ...row, reference: makeReference() }).select().single();
    if (!error) return data;
    if (!/duplicate|unique/i.test(error.message)) throw new Error(error.message);
  }
  throw new Error('Could not generate a unique reference. Try again.');
}
export async function listBookings() { return ck(await need().from('bookings').select('*, trips(title, origin, destination, depart_date, return_date)').order('created_at', { ascending: false })); }

// ---------------------------------------------------------------- group trips
const memberFromRow = r => ({ id: r.id, name: r.member_name, ...(r.group_preferences ? { budget: Number(r.group_preferences.budget_usd), destinations: r.group_preferences.destinations || [], dep: r.group_preferences.depart_date || '', ret: r.group_preferences.return_date || '', hotelMin: Number(r.group_preferences.hotel_min_rating) || 0, activities: r.group_preferences.activities || [], comfort: r.group_preferences.comfort_level } : {}) });
export async function listGroups() { return ck(await need().from('group_trips').select('*').order('created_at', { ascending: false })); }
export async function createGroup(name) { return ck(await need().from('group_trips').insert({ name: cleanText(name, 100) }).select().single()); }
export async function deleteGroup(id) { ck(await need().from('group_trips').delete().eq('id', id)); }
export async function loadGroupMembers(groupId) {
  const rows = ck(await need().from('group_trip_members').select('*, group_preferences(*)').eq('group_id', groupId).order('created_at'));
  return rows.map(r => memberFromRow({ ...r, group_preferences: Array.isArray(r.group_preferences) ? r.group_preferences[0] : r.group_preferences }));
}
const prefRow = (id, m) => ({ member_id: id, budget_usd: Math.max(1, +m.budget || 1), destinations: (m.destinations || []).map(d => cleanText(d, 60)).filter(Boolean).slice(0, 5), depart_date: m.dep || null, return_date: m.ret || null, hotel_min_rating: Math.min(5, Math.max(0, +m.hotelMin || 0)), activities: (m.activities || []).slice(0, 8), comfort_level: Math.min(5, Math.max(1, +m.comfort || 3)) });
export async function saveMember(groupId, m) {
  let id = m.id;
  if (id) ck(await need().from('group_trip_members').update({ member_name: cleanText(m.name, 60) }).eq('id', id));
  else id = ck(await need().from('group_trip_members').insert({ group_id: groupId, member_name: cleanText(m.name, 60) }).select().single()).id;
  ck(await need().from('group_preferences').upsert(prefRow(id, m), { onConflict: 'member_id' }));
  return id;
}
export async function deleteMember(id) { ck(await need().from('group_trip_members').delete().eq('id', id)); }

// ---------------------------------------------------------------- feedback
export async function sendFeedback(rating, message, tripId = null) { ck(await need().from('user_feedback').insert({ rating: Math.min(5, Math.max(1, +rating)), message: cleanText(message, 1000) || null, trip_id: tripId })); }
