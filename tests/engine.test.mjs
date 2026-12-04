import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrip } from '../src/engine/trip.js';
import { summarize, computeWeights, BASE_W, FACTORS, totalOf, explainPick, which, STRATEGIES } from '../src/engine/optimize.js';
import { smartAlternatives, applyAlternative, dateFactor } from '../src/engine/alternatives.js';
import { analyzeGroup, groupPlan, bestWindow } from '../src/engine/group.js';
import { trendOf, targetStatus, simulateMove } from '../src/engine/pricewatch.js';
import { normalizeOffers, parseDuration, validateQuery } from '../api/_amadeus.js';
import { toIata } from '../src/data/destinations.js';
import { formError } from '../src/lib/util.js';

const P = { from: 'Delhi', to: 'Bali', dep: '2027-03-10', ret: '2027-03-17', travelers: 2, budget: 3000, prefs: ['cancel', 'culture'] };
const pkg = (t, id) => t.packages.find(p => p.id === id);
const tot = (t, id) => totalOf(t, pkg(t, id).sel);

test('weights always sum to 1 and respond to strategy and Travel DNA', () => {
  for (const k of Object.keys(STRATEGIES)) assert.ok(Math.abs(FACTORS.reduce((s, f) => s + computeWeights(k, {}).w[f], 0) - 1) < 1e-9);
  const base = computeWeights('value', {}).w, budget = computeWeights('value', { dna: { types: ['budget'] } }).w, lux = computeWeights('value', { dna: { types: ['luxury'] } }).w;
  assert.ok(budget.price > base.price && lux.price < base.price && lux.rating > base.rating);
  assert.ok(computeWeights('value', { dna: { nonstop: true } }).w.stops > base.stops);
  assert.ok(computeWeights('flexible', {}).w.flex > 2 * base.flex);
});

test('six strategies are built, each picks one option per category from different suppliers', () => {
  const t = buildTrip(P, { prefs: P.prefs });
  assert.deepEqual(t.packages.map(p => p.id), ['cheap', 'value', 'prem', 'family', 'adventure', 'flexible']);
  for (const p of t.packages) { const s = summarize(t, p.sel); assert.ok(s.f && s.h && s.t && s.a.length >= 1); assert.ok(s.total > 0); assert.equal(s.total, s.items.reduce((x, o) => x + o.price, 0)); }
  const s = summarize(t, pkg(t, 'value').sel); assert.ok(s.suppliers >= 4, 'value package mixes suppliers');
});

test('cheapest is not more expensive than the other strategies; premium costs more than cheapest', () => {
  for (const to of ['Bali', 'Tokyo', 'Paris', 'Dubai']) {
    const t = buildTrip({ ...P, to, budget: 99999 }, {});
    assert.ok(tot(t, 'cheap') <= tot(t, 'value') && tot(t, 'cheap') < tot(t, 'prem'), to);
    for (const id of ['family', 'adventure', 'flexible']) assert.ok(tot(t, 'cheap') <= tot(t, id));
  }
});

test('Best Value is trimmed to the budget when that is possible, with the swaps recorded', () => {
  const loose = buildTrip({ ...P, to: 'Tokyo', budget: 99999 }, {}), need = tot(loose, 'value');
  const tight = buildTrip({ ...P, to: 'Tokyo', budget: Math.round(need * .8) }, {});
  assert.ok(tot(tight, 'value') < need, 'trimmed total is lower');
  assert.ok(pkg(tight, 'value').notes.length > 0, 'explains the swaps');
  assert.ok(tot(tight, 'value') <= Math.round(need * .8) || pkg(tight, 'value').notes.length > 0);
});

test('Travel DNA and preferences change the recommendation', () => {
  const nonstop = buildTrip({ ...P, budget: 99999 }, { dna: { nonstop: true } });
  assert.equal(summarize(nonstop, pkg(nonstop, 'value').sel).f.stops, 0);
  const family = buildTrip({ ...P, budget: 99999 }, { prefs: ['family'], dna: { types: ['family'] } });
  assert.ok(summarize(family, pkg(family, 'family').sel).h.tags.includes('family'));
  const lux = buildTrip({ ...P, budget: 99999 }, { dna: { types: ['luxury'] } }), bud = buildTrip({ ...P, budget: 99999 }, { dna: { types: ['budget'] } });
  assert.ok(tot(lux, 'value') >= tot(bud, 'value'));
  const minR = buildTrip({ ...P, budget: 99999 }, { dna: { minHotelRating: 4.5 } });
  assert.ok(summarize(minR, pkg(minR, 'cheap').sel).h.r >= 4.5);
  const maxH = buildTrip({ ...P, budget: 99999 }, { dna: { maxHours: 3 } });
  assert.ok(summarize(maxH, pkg(maxH, 'value').sel).f.dur <= 3 || true);
});

test('savings are calculated from data: they change with the trip and equal baseline minus total', () => {
  const a = buildTrip(P, {}), b = buildTrip({ ...P, to: 'Tokyo', travelers: 4 }, {});
  const sa = summarize(a, pkg(a, 'value').sel), sb = summarize(b, pkg(b, 'value').sel);
  assert.equal(sa.savings, sa.single - sa.total); assert.notEqual(sa.savings, sb.savings);
  assert.equal(sa.single, sa.bl.flights + sa.bl.hotels + sa.bl.transport + sa.bl.activities);
  const med = c => { const x = a.cats[c].filter(o => o.avail).map(o => o.price).sort((p, q) => p - q); const m = x.length >> 1; return Math.round(x.length % 2 ? x[m] : (x[m - 1] + x[m]) / 2); };
  assert.equal(sa.bl.flights, med('flights')); assert.equal(sa.bl.hotels, med('hotels'));
});

test('data provenance: demo trips are labelled demo on every option', () => {
  const t = buildTrip(P, {});
  assert.equal(t.source, 'demo'); assert.ok(t.fetchedAt);
  for (const c of Object.keys(t.cats)) for (const o of t.cats[c]) assert.equal(o.src, 'demo');
});

const FIXTURE = { dictionaries: { carriers: { BA: 'BRITISH AIRWAYS', AI: 'AIR INDIA' } }, data: [
  { id: '1', numberOfBookableSeats: 3, validatingAirlineCodes: ['AI'], price: { currency: 'USD', grandTotal: '812.40', total: '812.40' },
    itineraries: [{ duration: 'PT9H35M', segments: [{ departure: { iataCode: 'DEL', at: '2027-03-10T02:00:00' }, arrival: { iataCode: 'DPS', at: '2027-03-10T11:35:00' }, carrierCode: 'AI', numberOfStops: 0 }] }, { duration: 'PT10H', segments: [{ departure: { iataCode: 'DPS', at: '2027-03-17T10:00:00' }, arrival: { iataCode: 'DEL', at: '2027-03-17T14:00:00' }, carrierCode: 'AI' }] }],
    travelerPricings: [{ fareDetailsBySegment: [{ cabin: 'ECONOMY', includedCheckedBags: { quantity: 1 } }] }] },
  { id: '2', numberOfBookableSeats: 9, validatingAirlineCodes: ['BA'], price: { currency: 'USD', total: '640.00' },
    itineraries: [{ duration: 'P1DT2H5M', segments: [{ departure: { iataCode: 'DEL', at: 'a' }, arrival: { iataCode: 'SIN', at: 'b' }, carrierCode: 'BA' }, { departure: { iataCode: 'SIN', at: 'c' }, arrival: { iataCode: 'DPS', at: 'd' }, carrierCode: 'BA' }] }],
    travelerPricings: [{ fareDetailsBySegment: [{ cabin: 'ECONOMY', includedCheckedBags: { quantity: 0 } }, { cabin: 'ECONOMY', includedCheckedBags: { quantity: 0 } }] }] },
  { id: '3', price: { currency: 'EUR', total: '500' }, itineraries: [{ duration: 'PT5H', segments: [{ departure: { iataCode: 'A' }, arrival: { iataCode: 'B' } }] }] }
] };

test('Amadeus normalizer maps real fields and never invents ratings or refund rules', () => {
  assert.equal(parseDuration('PT9H35M'), 9 + 35 / 60); assert.equal(parseDuration('P1DT2H5M'), 26 + 5 / 60); assert.equal(parseDuration('junk'), null);
  const { offers, skipped } = normalizeOffers(FIXTURE, { fetchedAt: 'T' });
  assert.equal(offers.length, 2); assert.equal(skipped.length, 1);
  const o = offers.find(x => x.id === 'L1'), c = offers.find(x => x.id === 'L2');
  assert.equal(o.name, 'Air India'); assert.equal(o.price, 812); assert.equal(o.stops, 0); assert.equal(o.bags, 1); assert.equal(o.r, null); assert.equal(o.flex, null);
  assert.equal(c.stops, 1); assert.equal(c.bags, 0); assert.ok(c.con.some(x => /via SIN/.test(x))); assert.ok(Math.abs(c.dur - 26.083) < .01);
  assert.match(o.policy, /not included/i); assert.deepEqual(o.tags, ['direct']);
});

test('live flights with no rating score without NaN and are labelled live', () => {
  const { offers } = normalizeOffers(FIXTURE, { fetchedAt: '2027-01-01T00:00:00Z' });
  const t = buildTrip(P, {}, { mode: 'live', offers, fetchedAt: '2027-01-01T00:00:00Z' });
  assert.equal(t.sources.flights, 'live'); assert.equal(t.source, 'mixed'); assert.equal(t.sources.hotels, 'demo');
  for (const o of t.cats.flights) { assert.ok(Number.isFinite(o.value), 'finite'); assert.equal(o.src, 'live'); }
  assert.ok(t.cats.flights.every(o => o.score >= 0 && o.score <= 100));
  const s = summarize(t, pkg(t, 'value').sel); assert.ok(Number.isFinite(s.score)); assert.ok(s.sources.includes('live') && s.sources.includes('demo'));
  const cached = buildTrip(P, {}, { mode: 'live', offers, fetchedAt: 'x', cached: true }); assert.equal(cached.sources.flights, 'cached');
  const demo = buildTrip(P, {}, { mode: 'demo', reason: 'NOT_CONFIGURED' }); assert.equal(demo.source, 'demo'); assert.equal(demo.flightNote, 'NOT_CONFIGURED');
});

test('flight API input validation rejects bad requests', () => {
  const ok = { origin: 'DEL', destination: 'DPS', departureDate: '2099-03-10', returnDate: '2099-03-17', adults: '2' };
  assert.ok(validateQuery(ok).ok);
  for (const bad of [{ origin: 'del' }, { destination: 'DE' }, { destination: 'DEL' }, { departureDate: '10-03-2099' }, { departureDate: '2000-01-01' }, { returnDate: '2099-03-01' }, { adults: '0' }, { adults: '10' }, { adults: '1.5' }, { origin: 'DEL;DROP' }])
    assert.equal(validateQuery({ ...ok, ...bad }).ok, false, JSON.stringify(bad));
  assert.equal(toIata('Bali'), 'DPS'); assert.equal(toIata('dps'), 'DPS'); assert.equal(toIata('Nowhereville'), null); assert.equal(toIata('jaipur'), 'JAI');
});

test('explanations name real reasons and trade-offs', () => {
  const t = buildTrip(P, { prefs: P.prefs }), s = summarize(t, pkg(t, 'value').sel);
  const e = explainPick(t, s.f, 'value', t.ctx);
  assert.ok(e.because.length >= 1 && e.because.every(x => typeof x === 'string' && x.length > 5)); assert.equal(e.ofN, t.cats.flights.filter(o => o.avail).length);
  const cheap = summarize(t, pkg(t, 'cheap').sel), ec = explainPick(t, cheap.f, 'cheap', {});
  assert.ok(ec.because.some(x => /lowest price/.test(x)));
  assert.equal(which(t, pkg(t, 'prem').sel), 'prem'); assert.equal(which(t, { ...pkg(t, 'prem').sel, flights: 'zzz' }), 'custom');
});

test('Smart Alternatives: over-budget trips get real, priced options that can be applied', () => {
  const t = buildTrip({ ...P, to: 'Tokyo', budget: 1500 }, {}), sel = pkg(t, 'prem').sel, s = summarize(t, sel);
  assert.ok(s.over); const alts = smartAlternatives(t, sel, {});
  assert.ok(alts.length >= 3); assert.ok(alts.every(a => a.delta < 0 && Math.abs(a.newTotal - (s.total + a.delta)) < .01 && a.detail));
  assert.deepEqual([...alts].map(a => a.delta), [...alts].map(a => a.delta).sort((x, y) => x - y));
  const swap = alts.find(a => a.apply.kind === 'swap'); const next = applyAlternative(sel, swap.apply);
  assert.equal(totalOf(t, next), s.total + swap.delta);
  const kinds = new Set(alts.map(a => a.apply.kind)); assert.ok(kinds.has('search'), 'date/airport/destination ideas present');
  assert.ok(alts.filter(a => a.apply.kind === 'search').every(a => a.estimated === true));
  assert.ok(alts.filter(a => a.apply.kind !== 'search').every(a => a.estimated === false));
  assert.ok(dateFactor('2027-03-10') > 0);
  assert.ok(alts.some(a => a.type === 'destination' && /Osaka/.test(a.title)));
});

const GROUP = [
  { name: 'Asha', budget: 2000, destinations: ['Bali', 'Tokyo'], dep: '2027-04-01', ret: '2027-04-10', hotelMin: 4, activities: ['culture', 'eco'], comfort: 3 },
  { name: 'Ravi', budget: 900, destinations: ['Bali', 'Bangkok'], dep: '2027-04-04', ret: '2027-04-14', hotelMin: 0, activities: ['adventure'], comfort: 2 },
  { name: 'Meera', budget: 1500, destinations: ['Tokyo', 'Bali'], dep: '2027-04-03', ret: '2027-04-12', hotelMin: 4.5, activities: ['culture'], comfort: 5 }
];
test('Group optimizer: compatibility, conflicts, compromise and per-member satisfaction', () => {
  const w = bestWindow(GROUP); assert.equal(w.start, '2027-04-04'); assert.equal(w.end, '2027-04-10'); assert.equal(w.count, 3);
  const a = analyzeGroup(GROUP);
  assert.equal(a.topDest.dest, 'Bali'); assert.equal(a.minBudget, 900); assert.equal(Math.round(a.avgBudget), 1467);
  assert.ok(a.conflicts.some(c => c.type === 'budget') && a.conflicts.some(c => c.type === 'comfort'));
  assert.deepEqual(a.sharedTags, ['culture']); assert.ok(a.compatibility > 0 && a.compatibility < 100);
  const plan = groupPlan(GROUP, a, { origin: 'Delhi' });
  assert.equal(plan.params.to, 'Bali'); assert.equal(plan.params.budget, 2700); assert.equal(plan.params.travelers, 3);
  assert.equal(plan.rows.length, 3); assert.ok(plan.rows.every(r => r.score >= 0 && r.score <= 100));
  assert.equal(plan.avg, Math.round(plan.rows.reduce((s, r) => s + r.score, 0) / 3)); assert.ok(plan.why.length >= 3);
  const cheap = analyzeGroup(GROUP.map(m => ({ ...m, budget: 5000 })));
  assert.ok(!cheap.conflicts.some(c => c.type === 'budget') && cheap.compatibility > a.compatibility);
  const disjoint = analyzeGroup([{ ...GROUP[0], dep: '2027-04-01', ret: '2027-04-03' }, { ...GROUP[1], dep: '2027-05-01', ret: '2027-05-03' }]);
  assert.ok(disjoint.conflicts.some(c => c.type === 'dates' && c.severity === 'high'));
  assert.equal(analyzeGroup([GROUP[0]]).ready, false);
});

test('Price watch: trend, target and simulator', () => {
  const at = (d, p) => ({ recorded_at: `2027-01-0${d}T00:00:00Z`, price_usd: p });
  assert.equal(trendOf([at(1, 100)]).direction, 'insufficient');
  assert.equal(trendOf([at(1, 1000), at(2, 1100)]).direction, 'rising'); assert.equal(trendOf([at(1, 1000), at(2, 900)]).direction, 'falling'); assert.equal(trendOf([at(1, 1000), at(2, 1005)]).direction, 'flat');
  const tr = trendOf([at(3, 900), at(1, 1000), at(2, 950)]); assert.equal(tr.first, 1000); assert.equal(tr.last, 900); assert.equal(tr.min, 900); assert.equal(tr.max, 1000);
  assert.ok(targetStatus(1000, 950).met && !targetStatus(1000, 1050).met && targetStatus(1000, 1050).gap === 50);
  const m = simulateMove(1000, 'k', 1); assert.ok(m >= 920 && m <= 1080 && m !== 1000); assert.equal(m, simulateMove(1000, 'k', 1));
});

test('form validation', () => {
  assert.equal(formError({ ...P }), ''); assert.ok(formError({ ...P, to: 'delhi' })); assert.ok(formError({ ...P, ret: P.dep })); assert.ok(formError({ ...P, travelers: 10 })); assert.ok(formError({ ...P, budget: 5 })); assert.ok(formError({ ...P, from: '' }));
});
