// TravelMatch AI optimization engine. Pure functions, no network, no React: easy to unit test.
//
// Every supplier option is turned into 9 factors between 0 and 1 (1 = best):
//   price, rating, duration, stops, flex (cancellation flexibility), bags, prefs, avail, conv (convenience)
// A factor that does not apply (e.g. "stops" for a hotel, or "rating" for a live flight that has none)
// is skipped and the remaining weights are renormalised. Nothing is invented for missing data.
// The weights change with the strategy (Cheapest, Best Value, ...), the traveller's Travel DNA and
// the preference chips, so the same data produces different answers for different people.
import { clamp, median, hm } from '../lib/util.js';
import { CATS, TAGNAME } from '../data/demo.js';

export const FACTORS = ['price', 'rating', 'duration', 'stops', 'flex', 'bags', 'prefs', 'avail', 'conv'];
export const FACTOR_LABEL = { price: 'Price', rating: 'Rating', duration: 'Travel time', stops: 'Stops', flex: 'Cancellation flexibility', bags: 'Baggage', prefs: 'Your preferences', avail: 'Availability', conv: 'Convenience' };
export const BASE_W = { price: .26, rating: .20, duration: .08, stops: .07, flex: .09, bags: .05, prefs: .12, avail: .04, conv: .09 };

export const STRATEGIES = {
  cheap: { title: 'Cheapest Option', tag: 'Lowest total', color: 'a', desc: 'Lowest price in every category while keeping ratings above 3.5.', m: {}, minRating: 3.5, acts: 1, cheapest: true },
  value: { title: 'Best Value', tag: 'AI pick', color: 'p', desc: 'Highest value score: price, rating, travel time, flexibility and your preferences, trimmed to your budget.', m: {}, acts: 2, fitBudget: true },
  prem: { title: 'Premium Experience', tag: 'Most comfortable', color: 'g', desc: 'Top-rated, most convenient suppliers for comfort and standout experiences.', m: { price: .25, rating: 2.2, duration: 1.3, stops: 1.6, bags: 1.5, conv: 2 }, acts: 2 },
  family: { title: 'Best for Family', tag: 'Family', color: 'g', desc: 'Flexible cancellation, easy logistics and family-friendly stays and activities.', m: { flex: 1.8, conv: 1.6, prefs: 1.6, avail: 1.5, price: .8, stops: 1.4 }, bonusTags: ['family'], acts: 2 },
  adventure: { title: 'Best for Adventure', tag: 'Adventure', color: 'g', desc: 'Adventure-tagged activities and highly rated suppliers, with price a lower priority.', m: { prefs: 1.8, rating: 1.2, price: .8, duration: .7 }, bonusTags: ['adventure'], acts: 2 },
  flexible: { title: 'Most Flexible', tag: 'Flexible', color: 'g', desc: 'Free or partial cancellation everywhere, so plans can change without losing money.', m: { flex: 4, avail: 1.2, price: .7 }, bonusTags: ['cancel'], acts: 2 }
};
export const MAIN = ['cheap', 'value', 'prem'];
export const EXTRA = ['family', 'adventure', 'flexible'];

// Travel DNA: traveller types nudge the weights and add preference tags.
export const DNA_TYPES = {
  budget: { label: 'Budget traveler', m: { price: 1.6 }, tags: [] },
  comfort: { label: 'Comfort traveler', m: { rating: 1.4, conv: 1.4 }, tags: ['comfort'] },
  adventure: { label: 'Adventure seeker', m: { prefs: 1.2 }, tags: ['adventure'] },
  family: { label: 'Family traveler', m: { flex: 1.4, conv: 1.2 }, tags: ['family'] },
  luxury: { label: 'Luxury traveler', m: { rating: 1.8, price: .5, conv: 1.3 }, tags: ['comfort'] },
  food: { label: 'Food explorer', m: { prefs: 1.2 }, tags: ['culture'] },
  nature: { label: 'Nature lover', m: { prefs: 1.2 }, tags: ['eco'] },
  solo: { label: 'Solo traveler', m: { price: 1.1, conv: 1.2 }, tags: ['central'] }
};
export const EMPTY_DNA = { types: [], nonstop: false, flexible: false, minHotelRating: 0, maxHours: null, airlines: [], hotelPrefs: [], access: [] };

/** Weights for one strategy + one traveller. Returns {w (sums to 1), notes (why they changed)}. */
export function computeWeights(strategy, ctx = {}) {
  const st = STRATEGIES[strategy] || STRATEGIES.value, dna = { ...EMPTY_DNA, ...(ctx.dna || {}) };
  const w = { ...BASE_W }, notes = [];
  const apply = (m, why) => { let used = false; for (const k in m) { w[k] *= m[k]; used = true; } if (used && why) notes.push(why); };
  apply(st.m, strategy === 'value' ? null : `${st.title} strategy`);
  (dna.types || []).forEach(t => DNA_TYPES[t] && apply(DNA_TYPES[t].m, DNA_TYPES[t].label));
  if (dna.nonstop) apply({ stops: 2.5 }, 'Non-stop preferred');
  if (dna.flexible) apply({ flex: 2 }, 'Flexible cancellation preferred');
  if (dna.maxHours) apply({ duration: 1.5 }, `Max ${dna.maxHours}h travel`);
  const sum = FACTORS.reduce((a, k) => a + w[k], 0);
  FACTORS.forEach(k => { w[k] /= sum; });
  return { w, notes };
}

/** Tags the traveller wants: planner chips + Travel DNA + strategy bonus. */
export function wantedTags(ctx = {}, strategy = 'value') {
  const dna = { ...EMPTY_DNA, ...(ctx.dna || {}) }, set = new Set(ctx.prefs || []);
  (dna.types || []).forEach(t => (DNA_TYPES[t]?.tags || []).forEach(x => set.add(x)));
  (dna.hotelPrefs || []).forEach(x => set.add(x));
  if (dna.nonstop) set.add('direct');
  if (dna.flexible) set.add('cancel');
  (STRATEGIES[strategy]?.bonusTags || []).forEach(x => set.add(x));
  return [...set];
}

export function categoryStats(list) {
  const av = list.filter(o => o.avail), src = av.length ? av : list;
  const prices = src.map(o => o.price), durs = src.map(o => o.dur).filter(d => d > 0);
  return { lo: Math.min(...prices), hi: Math.max(...prices), minDur: durs.length ? Math.min(...durs) : 0 };
}

/** Score one option. Returns {score 0..1, parts [{key,weight,value,points}], flags, matches}. */
export function scoreOption(o, stats, w, want, ctx = {}) {
  const dna = { ...EMPTY_DNA, ...(ctx.dna || {}) };
  const f = {};
  f.price = stats.hi === stats.lo ? 1 : 1 - (o.price - stats.lo) / (stats.hi - stats.lo);
  f.rating = o.r == null ? null : clamp((o.r - 3) / 2);
  f.duration = (o.cat === 'flights' || o.cat === 'transport') && o.dur > 0 && stats.minDur > 0 ? clamp(stats.minDur / o.dur) : null;
  f.stops = o.cat === 'flights' && o.stops != null ? (o.stops === 0 ? 1 : o.stops === 1 ? .5 : 0) : null;
  f.flex = o.flex == null ? null : o.flex;
  f.bags = o.cat === 'flights' && o.bags != null ? (o.bags > 0 ? 1 : 0) : null;
  // preferences: tag matches + preferred airline + accessibility need
  let matches = o.tags.filter(t => want.includes(t)).length, asked = want.length;
  if (o.cat === 'flights' && dna.airlines?.length) { asked += 1; if (dna.airlines.some(a => o.name.toLowerCase().includes(String(a).toLowerCase()))) matches += 1; }
  if (dna.access?.length) { asked += 1; if (o.tags.includes('access')) matches += 1; }
  f.prefs = asked ? clamp(matches / Math.min(2, Math.max(1, asked))) : null;
  f.avail = o.seats >= 10 ? 1 : o.seats >= 5 ? .8 : .5;
  f.conv = o.conv != null ? o.conv : (o.cat === 'flights' && f.stops != null && f.duration != null ? (f.stops + f.duration) / 2 : null);
  let sw = 0, s = 0; const parts = [];
  for (const k of FACTORS) if (f[k] != null) { sw += w[k]; s += w[k] * f[k]; }
  for (const k of FACTORS) if (f[k] != null) parts.push({ key: k, weight: w[k] / sw, value: f[k], points: w[k] / sw * f[k] });
  let score = sw ? s / sw : 0; const flags = [];
  if (o.cat === 'flights' && dna.maxHours && o.dur > dna.maxHours) { score *= .6; flags.push(`Longer than your ${dna.maxHours}h limit`); }
  if (o.cat === 'hotels' && dna.minHotelRating && o.r != null && o.r < dna.minHotelRating) { score *= .5; flags.push(`Below your ${dna.minHotelRating}★ minimum`); }
  if (o.cat === 'flights' && dna.nonstop && o.stops > 0) { score *= .85; flags.push('Not a non-stop flight'); }
  return { score, parts: parts.sort((a, b) => b.points - a.points), flags, matches };
}

/** Score every option with the Best Value weights: sets o.value, o.score (0-100), o.rank, o.parts, o.flags, o.match. */
export function scoreTrip(trip, ctx = {}) {
  const { w } = computeWeights('value', ctx), want = wantedTags(ctx, 'value');
  CATS.forEach(([c]) => {
    const list = trip.cats[c], stats = categoryStats(list);
    list.forEach(o => {
      const r = scoreOption(o, stats, w, want, ctx);
      o.value = o.avail ? r.score : 0; o.score = Math.round(100 * o.value); o.parts = r.parts; o.flags = r.flags; o.match = r.matches; o.rank = null;
    });
    list.filter(o => o.avail).sort((a, b) => b.value - a.value).forEach((o, i) => { o.rank = i + 1; });
  });
}

const avail = (trip, c) => trip.cats[c].filter(o => o.avail);
const find = (trip, c, id) => trip.cats[c].find(o => o.id === id);

/** Choose one option per category (and top activities) for a strategy. */
export function pickForStrategy(trip, ctx, key) {
  const st = STRATEGIES[key], { w } = computeWeights(key, ctx), want = wantedTags(ctx, key), dna = { ...EMPTY_DNA, ...(ctx.dna || {}) };
  const scored = {}, sel = {};
  CATS.forEach(([c]) => {
    let pool = avail(trip, c);
    if (c === 'hotels' && dna.minHotelRating) { const ok = pool.filter(o => o.r == null || o.r >= dna.minHotelRating); if (ok.length) pool = ok; }
    if (st.minRating) { const ok = pool.filter(o => o.r == null || o.r >= st.minRating); if (ok.length) pool = ok; }
    const stats = categoryStats(trip.cats[c]);
    const rows = pool.map(o => ({ o, s: scoreOption(o, stats, w, want, ctx).score }));
    rows.sort((a, b) => st.cheapest ? (a.o.price - b.o.price || b.s - a.s) : (b.s - a.s || a.o.price - b.o.price));
    scored[c] = Object.fromEntries(trip.cats[c].map(o => [o.id, scoreOption(o, stats, w, want, ctx).score]));
    if (c === 'activities') sel.activities = rows.slice(0, st.acts).map(r => r.o.id);
    else sel[c] = rows[0]?.o.id;
  });
  return { sel, scored };
}

export const totalOf = (trip, sel) => [find(trip, 'flights', sel.flights), find(trip, 'hotels', sel.hotels), find(trip, 'transport', sel.transport), ...sel.activities.map(id => find(trip, 'activities', id))].filter(Boolean).reduce((s, o) => s + o.price, 0);

/** Budget-aware repair: while over budget, make the swap that saves the most money per point of score lost. */
export function fitToBudget(trip, sel, scored, budget) {
  sel = { ...sel, activities: [...sel.activities] }; const moves = [];
  for (let guard = 0; guard < 30 && totalOf(trip, sel) > budget; guard++) {
    let best = null;
    const consider = (slot, idx, cat, cur) => {
      avail(trip, cat).forEach(alt => {
        if (alt.id === cur.id || alt.price >= cur.price || (cat === 'activities' && sel.activities.includes(alt.id))) return;
        const dP = cur.price - alt.price, dS = Math.max(.001, scored[cat][cur.id] - scored[cat][alt.id]), ratio = dP / dS;
        if (!best || ratio > best.ratio) best = { slot, idx, cat, alt, cur, dP, ratio };
      });
    };
    ['flights', 'hotels', 'transport'].forEach(c => { const cur = find(trip, c, sel[c]); if (cur) consider(c, null, c, cur); });
    sel.activities.forEach((id, i) => { const cur = find(trip, 'activities', id); if (cur) consider('activities', i, 'activities', cur); });
    if (sel.activities.length > 1) { // dropping the pricier extra activity is also a move
      const ex = sel.activities.map(id => find(trip, 'activities', id)).sort((a, b) => b.price - a.price)[0], ratio = ex.price / Math.max(.001, scored.activities[ex.id] * .6);
      if (!best || ratio > best.ratio) best = { slot: 'drop', cat: 'activities', cur: ex, alt: null, dP: ex.price, ratio };
    }
    if (!best) break;
    if (best.slot === 'drop') sel.activities = sel.activities.filter(id => id !== best.cur.id);
    else if (best.slot === 'activities') sel.activities[best.idx] = best.alt.id; else sel[best.slot] = best.alt.id;
    moves.push(best.alt ? `Swapped ${best.cur.name} for ${best.alt.name} (saves $${Math.round(best.dP)})` : `Dropped ${best.cur.name} (saves $${Math.round(best.dP)})`);
  }
  return { sel, moves };
}

export function buildPackages(trip, ctx = {}) {
  return [...MAIN, ...EXTRA].map(key => {
    const st = STRATEGIES[key]; let { sel, scored } = pickForStrategy(trip, ctx, key), moves = [];
    if (st.fitBudget && totalOf(trip, sel) > trip.params.budget) ({ sel, moves } = fitToBudget(trip, sel, scored, trip.params.budget));
    return { id: key, title: st.title, tag: st.tag, desc: st.desc, color: st.color, sel, notes: moves, extra: EXTRA.includes(key) };
  });
}

/** Package totals, savings vs the baseline, and the optimization score. */
export function summarize(trip, sel) {
  const f = find(trip, 'flights', sel.flights), h = find(trip, 'hotels', sel.hotels), t = find(trip, 'transport', sel.transport), a = sel.activities.map(id => find(trip, 'activities', id)).filter(Boolean);
  const items = [f, h, t, ...a].filter(Boolean), total = items.reduce((s, o) => s + o.price, 0);
  // Baseline = the median-priced available option in each category: what you pay if you pick without comparing.
  const med = c => median(avail(trip, c).map(o => o.price));
  const bl = { flights: Math.round(med('flights')), hotels: Math.round(med('hotels')), transport: Math.round(med('transport')), activities: Math.round(a.length * med('activities')) };
  const single = bl.flights + bl.hotels + bl.transport + bl.activities;
  const rated = items.filter(o => o.r != null), rating = rated.length ? rated.reduce((s, o) => s + o.r, 0) / rated.length : null;
  const over = total > trip.params.budget, overPct = over ? (total - trip.params.budget) / trip.params.budget : 0;
  const base = items.length ? items.reduce((s, o) => s + (o.score || 0), 0) / items.length : 0;
  const score = Math.max(0, Math.round(base - Math.min(20, overPct * 60)));
  const suppliers = new Set(items.map(o => o.name)).size;
  const sources = [...new Set(items.map(o => o.src))];
  return { f, h, t, a, items, total, single, bl, savings: single - total, score, rating, suppliers, over, sources };
}

export const which = (trip, sel) => {
  const same = (a, b) => a.flights === b.flights && a.hotels === b.hotels && a.transport === b.transport && [...a.activities].sort().join() === [...b.activities].sort().join();
  const p = trip.packages.find(p => same(p.sel, sel)); return p ? p.id : 'custom';
};

// ------------------------------------------------------------------ explanations
const PHRASE = {
  price: (o, st) => o.price === st.lo ? 'it is the lowest price in its category' : `it costs ${Math.round((o.price - st.lo) / Math.max(1, st.lo) * 100)}% more than the cheapest option`,
  rating: o => `it is rated ${o.r.toFixed(1)} out of 5`,
  duration: (o, st) => o.dur === st.minDur ? 'it has the shortest travel time' : `its journey takes ${hm(o.dur)}`,
  stops: o => o.stops === 0 ? 'it is non-stop' : `it has ${o.stops} stop${o.stops > 1 ? 's' : ''}`,
  flex: o => `cancellation: ${o.policy.toLowerCase()}`,
  bags: o => o.bags > 0 ? 'a checked bag is included' : 'no checked bag is included',
  prefs: (o, st, want) => `it matches your preferences (${o.tags.filter(t => want.includes(t)).map(t => (TAGNAME[t] || t).toLowerCase()).join(', ') || 'airline or accessibility'})`,
  avail: o => o.seats < 10 ? `only ${o.seats} left` : 'plenty of availability',
  conv: () => 'it is convenient (location and ease of use)'
};
const WEAK = {
  price: (o, st) => `pricier than the cheapest option by $${Math.round(o.price - st.lo)}`,
  rating: o => `rated only ${o.r.toFixed(1)}`, duration: o => `a longer journey (${hm(o.dur)})`, stops: o => `${o.stops} stop${o.stops > 1 ? 's' : ''}`,
  flex: o => o.policy.toLowerCase(), bags: () => 'no checked bag included', prefs: () => 'fewer preference matches', avail: o => `limited availability (${o.seats} left)`, conv: () => 'less convenient'
};

/** Why was `o` picked under `strategy`? Returns {because: [...strong reasons], tradeoffs: [...], rank, ofN, notes}. */
export function explainPick(trip, o, strategy, ctx = {}) {
  const { w, notes } = computeWeights(strategy, ctx), want = wantedTags(ctx, strategy), stats = categoryStats(trip.cats[o.cat]);
  const r = scoreOption(o, stats, w, want, ctx);
  const because = r.parts.filter(p => p.value >= .6).slice(0, 3).map(p => PHRASE[p.key](o, stats, want));
  const trade = r.parts.filter(p => p.value < .55 && p.weight >= .06).sort((a, b) => b.weight * (1 - b.value) - a.weight * (1 - a.value)).slice(0, 2).map(p => WEAK[p.key](o, stats));
  const n = avail(trip, o.cat).length;
  return { because, tradeoffs: trade, rank: o.rank, ofN: n, notes, flags: r.flags };
}
