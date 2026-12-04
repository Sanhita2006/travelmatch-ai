// Smart Alternatives: concrete ways to cut the cost of a trip, each with the price change and the trade-off.
import { summarize, totalOf } from './optimize.js';
import { buildTrip } from './trip.js';
import { destInfo, destKey, NEARBY_ORIGIN } from '../data/destinations.js';
import { addDays, nice, hm } from '../lib/util.js';

// Typical weekday pattern for airfares (cheaper midweek, dearer Fri/Sun). A rule of thumb, NOT a quote.
const DOW = { 0: 1.10, 1: .97, 2: .92, 3: .90, 4: .96, 5: 1.08, 6: 1.04 };
export const dateFactor = iso => DOW[new Date(iso + 'T00:00:00Z').getUTCDay()];
const avail = (trip, c) => trip.cats[c].filter(o => o.avail);

function describeSwap(cur, alt) {
  const bits = [];
  if (cur.r != null && alt.r != null && Math.abs(cur.r - alt.r) >= .1) bits.push(`rating ${alt.r > cur.r ? 'up' : 'down'} ${Math.abs(alt.r - cur.r).toFixed(1)}`);
  if (cur.stops != null && alt.stops != null && alt.stops !== cur.stops) bits.push(alt.stops > cur.stops ? `${alt.stops} stop${alt.stops > 1 ? 's' : ''}` : 'fewer stops');
  if (cur.dur && alt.dur && cat(cur) !== 'hotels' && Math.abs(alt.dur - cur.dur) >= .25 && cur.cat !== 'activities') bits.push(alt.dur > cur.dur ? `${hm(alt.dur - cur.dur)} longer` : `${hm(cur.dur - alt.dur)} shorter`);
  if (alt.flex != null && cur.flex != null && alt.flex !== cur.flex) bits.push(alt.flex < cur.flex ? 'less flexible cancellation' : 'more flexible cancellation');
  if (alt.bags != null && cur.bags != null && alt.bags < cur.bags) bits.push('no checked bag');
  return bits.length ? 'Trade-off: ' + bits.join(', ') + '.' : 'Similar quality at a lower price.';
}
const cat = o => o.cat;

/** `trip` + current `sel`. Returns alternatives sorted by saving (biggest first). Only genuine savings are returned. */
export function smartAlternatives(trip, sel, ctx = {}) {
  const s = summarize(trip, sel), budget = trip.params.budget, out = [];
  const push = a => { if (a.delta < -0.5) out.push({ ...a, newTotal: s.total + a.delta, fits: s.total + a.delta <= budget }); };
  const slots = [['flights', s.f, 'Choose another flight', 'flight'], ['hotels', s.h, 'Reduce hotel category', 'hotel'], ['transport', s.t, 'Choose cheaper local transport', 'transport']];
  slots.forEach(([c, cur, title, type]) => {
    if (!cur) return;
    const cheaper = avail(trip, c).filter(o => o.id !== cur.id && o.price < cur.price);
    const bestScore = [...cheaper].sort((a, b) => b.value - a.value)[0], cheapest = [...cheaper].sort((a, b) => a.price - b.price)[0];
    [...new Set([bestScore, cheapest].filter(Boolean))].forEach(alt => push({
      id: `${type}-${alt.id}`, type, title: `${title}: ${alt.name}`, delta: alt.price - cur.price, estimated: false,
      detail: `${cur.name} to ${alt.name}. ${describeSwap(cur, alt)}`, apply: { kind: 'swap', cat: c, id: alt.id }
    }));
  });
  if (s.a.length) {
    const priciest = [...s.a].sort((a, b) => b.price - a.price)[0];
    const cheaperActs = avail(trip, 'activities').filter(o => !sel.activities.includes(o.id) && o.price < priciest.price).sort((a, b) => b.value - a.value)[0];
    if (cheaperActs) push({ id: 'act-swap', type: 'activity', title: `Change activity: ${cheaperActs.name}`, delta: cheaperActs.price - priciest.price, estimated: false, detail: `${priciest.name} to ${cheaperActs.name}. ${describeSwap(priciest, cheaperActs)}`, apply: { kind: 'swap-activity', from: priciest.id, id: cheaperActs.id } });
    if (s.a.length > 1) push({ id: 'act-drop', type: 'activity', title: `Skip ${priciest.name}`, delta: -priciest.price, estimated: false, detail: 'Keep your other activities and drop the most expensive one. You do less, but spend less.', apply: { kind: 'drop', id: priciest.id } });
  }
  // Dates: shift the whole trip, keep its length. Only flight prices move in this estimate.
  if (s.f) {
    const p = trip.params, len = Math.round((new Date(p.ret) - new Date(p.dep)) / 864e5), cur = dateFactor(p.dep);
    [-3, -2, -1, 1, 2, 3].map(d => ({ d, dep: addDays(d, new Date(p.dep + 'T00:00:00Z')) })).filter(x => x.dep > new Date().toISOString().slice(0, 10))
      .map(x => ({ ...x, delta: Math.round(s.f.price * (dateFactor(x.dep) / cur - 1)) })).sort((a, b) => a.delta - b.delta).slice(0, 2)
      .forEach(x => push({ id: 'date' + x.d, type: 'dates', title: `Depart ${x.d < 0 ? Math.abs(x.d) + ' day' + (x.d < -1 ? 's earlier' : ' earlier') : x.d + ' day' + (x.d > 1 ? 's later' : ' later')} (${x.dep})`, delta: x.delta, estimated: true, detail: 'Estimate from a typical weekday fare pattern (midweek is usually cheaper). Search again to see the real price for these dates.', apply: { kind: 'search', params: { dep: x.dep, ret: addDays(len, new Date(x.dep + 'T00:00:00Z')) } } }));
  }
  // Nearby airport / destination: price both with the same demo model and compare like with like.
  const demoValue = params => { const t = buildTrip(params, ctx, null); return totalOf(t, t.packages.find(k => k.id === 'value').sel); };
  const base = demoValue(trip.params);
  (NEARBY_ORIGIN[destKey(trip.params.from)] || []).forEach(city => {
    const d = demoValue({ ...trip.params, from: city }) - base;
    push({ id: 'org-' + city, type: 'airport', title: `Fly from ${city} instead of ${nice(trip.params.from)}`, delta: d, estimated: true, detail: 'Nearby airport. Estimated with the demo price model and before the cost of getting to that airport. Search again to confirm.', apply: { kind: 'search', params: { from: city } } });
  });
  (destInfo(trip.params.to)?.near || []).forEach(city => {
    const d = demoValue({ ...trip.params, to: city }) - base;
    push({ id: 'dst-' + city, type: 'destination', title: `Consider ${city} instead of ${nice(trip.params.to)}`, delta: d, estimated: true, detail: 'A nearby destination with a similar feel. Estimated with the demo price model. Search again to confirm.', apply: { kind: 'search', params: { to: city } } });
  });
  return out.sort((a, b) => a.delta - b.delta);
}

export function applyAlternative(sel, apply) {
  const next = { ...sel, activities: [...sel.activities] };
  if (apply.kind === 'swap') next[apply.cat] = apply.id;
  else if (apply.kind === 'drop') next.activities = next.activities.filter(id => id !== apply.id);
  else if (apply.kind === 'swap-activity') next.activities = next.activities.map(id => (id === apply.from ? apply.id : id));
  return next;
}
