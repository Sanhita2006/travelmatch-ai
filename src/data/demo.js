// Demo (simulated) suppliers. Every option built from this file is labelled "Demo data" in the UI.
import { hash } from '../lib/util.js';

export const CITIES = ['Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Dubai', 'Singapore', 'Bangkok', 'Bali', 'Paris', 'London', 'Tokyo', 'Istanbul', 'Lisbon', 'New York'];
export const PREFS = [['direct', 'Direct flights'], ['cancel', 'Free cancellation'], ['central', 'Central stay'], ['adventure', 'Adventure'], ['culture', 'Culture'], ['family', 'Family-friendly'], ['eco', 'Eco-friendly'], ['comfort', 'Comfort']];
export const TAGNAME = { ...Object.fromEntries(PREFS), access: 'Accessible' };
export const CATS = [['flights', 'Flights', '✈️'], ['hotels', 'Hotels', '🏨'], ['transport', 'Local transport', '🚆'], ['activities', 'Activities', '🎟️']];

// k = price multiplier, r = rating, d = duration multiplier, stops/bags/conv feed the scoring engine
const SUP = {
  flights: [
    { id: 'f1', name: 'SkyBridge Air', k: 1, r: 4.5, d: 1, seats: 12, stops: 0, bags: 1, conv: .8, tags: ['direct'], pro: ['Nonstop route', 'Free changes up to 24h', 'Checked bag included'], con: ['Mid-range fare'] },
    { id: 'f2', name: 'AeroLink Budget', k: .78, r: 3.7, d: 1.3, seats: 30, stops: 1, bags: 0, conv: .4, tags: [], pro: ['Lowest fare', 'Online check-in'], con: ['One stop', 'Paid baggage'] },
    { id: 'f3', name: 'NimbusJet Premier', k: 1.55, r: 4.8, d: .95, seats: 4, stops: 0, bags: 1, conv: 1, tags: ['direct', 'comfort'], pro: ['Lie-flat seats', 'Lounge access', 'Checked bag included'], con: ['Highest fare', 'Few seats left'] },
    { id: 'f4', name: 'Meridian Connect', k: .93, r: 4.1, d: 1.15, seats: 9, stops: 1, bags: 1, conv: .6, tags: [], pro: ['Flexible rebooking', 'Good on-time record', 'Checked bag included'], con: ['One stop', 'Short layover risk'] }],
  hotels: [
    { id: 'h1', name: 'StayNest Plus', k: .7, r: 3.9, d: 0, seats: 18, conv: .3, tags: [], pro: ['Great price', 'Free Wi-Fi'], con: ['Outside the centre', 'Basic rooms'] },
    { id: 'h2', name: 'Harbor & Co Hotel', k: 1, r: 4.4, d: 0, seats: 7, conv: 1, tags: ['central', 'access'], pro: ['Walk to the old town', 'Step-free access'], con: ['Smaller rooms'] },
    { id: 'h3', name: 'Lumen Suites', k: 1.35, r: 4.7, d: 0, seats: 5, conv: .9, tags: ['central', 'family', 'eco', 'access'], pro: ['Family suites', 'Breakfast included', 'Step-free access'], con: ['Higher nightly rate'] },
    { id: 'h4', name: 'Atrium Collection', k: 1.9, r: 4.9, d: 0, seats: 3, conv: 1, tags: ['central', 'comfort', 'access'], pro: ['Spa and pool', 'Concierge', 'Step-free access'], con: ['Premium pricing'] }],
  transport: [
    { id: 't1', name: 'CityGo Transit Pass', k: .6, r: 4, d: 1.1, seats: 99, conv: .5, tags: ['eco'], pro: ['Unlimited local rides', 'Low emissions'], con: ['Slower at peak hours'] },
    { id: 't2', name: 'RideSwift', k: 1, r: 4.3, d: .8, seats: 60, conv: .9, tags: [], pro: ['Door to door', 'Live tracking'], con: ['Surge pricing'] },
    { id: 't3', name: 'MetroLink Cards', k: .8, r: 4.2, d: .95, seats: 80, conv: .8, tags: ['eco', 'central', 'access'], pro: ['Fast on main lines', 'Airport link', 'Step-free stations'], con: ['Fixed routes'] },
    { id: 't4', name: 'Velour Private Transfers', k: 2.1, r: 4.8, d: .7, seats: 6, conv: 1, tags: ['comfort', 'family', 'access'], pro: ['Meet and greet', 'Child seats', 'Wheelchair-accessible vans'], con: ['Pre-book only'] }],
  activities: [
    { id: 'a1', name: 'LocalLoop City Pass', k: .8, r: 4.1, d: 3, seats: 40, conv: .8, tags: ['culture', 'family'], pro: ['Many attractions in one pass', 'Skip-the-line'], con: ['Fixed time slots'] },
    { id: 'a2', name: 'Wanderly Experiences', k: 1, r: 4.4, d: 4, seats: 22, conv: .6, tags: ['culture', 'adventure'], pro: ['Small groups', 'Local guides'], con: ['Meals not included'] },
    { id: 'a3', name: 'Horizon Adventures', k: 1.4, r: 4.7, d: 6, seats: 8, conv: .7, tags: ['adventure'], pro: ['Full-day expedition', 'Transfers included'], con: ['Weather dependent'] },
    { id: 'a4', name: 'ArtisanTrails Food & Craft', k: 1.15, r: 4.5, d: 3.5, seats: 15, conv: .6, tags: ['culture', 'family', 'eco'], pro: ['Tastings included', 'Supports local makers'], con: ['Limited English tours'] }]
};
// policy text, colour class (g free / a partial / r none), flexibility 0..1
const POL = { f1: ['Free cancel within 24h', 'g'], f2: ['Non-refundable', 'r'], f3: ['Fully refundable', 'g'], f4: ['Free cancel within 24h', 'g'], h1: ['Non-refundable', 'r'], h2: ['Free cancel until 48h before', 'g'], h3: ['Free cancel until 72h before', 'g'], h4: ['Fully refundable', 'g'], t1: ['Refundable if unused', 'a'], t2: ['Cancel anytime before ride', 'g'], t3: ['Non-refundable', 'r'], t4: ['Free cancel 24h before', 'g'], a1: ['Non-refundable', 'r'], a2: ['Free cancel 24h before', 'g'], a3: ['50% refund up to 48h', 'a'], a4: ['Free cancel 48h before', 'g'] };
const FLEX = { g: 1, a: .5, r: 0 };
Object.values(SUP).flat().forEach(s => {
  [s.policy, s.pc] = POL[s.id]; s.flex = FLEX[s.pc]; s.free = s.pc === 'g';
  if (s.free) s.tags = [...s.tags, 'cancel'];
});

export function buildDemoCats(p, fetchedAt) {
  const seed = hash(p.from + '>' + p.to);
  const days = Math.max(2, Math.round((new Date(p.ret) - new Date(p.dep)) / 864e5) + 1), nights = days - 1, n = Math.max(1, +p.travelers || 1);
  const base = { flights: 140 + seed % 300, hotels: 65 + seed % 80, transport: 12 + seed % 12, activities: 45 + seed % 60 };
  const cats = {};
  CATS.forEach(([c]) => {
    const sold = hash(p.to + c) % 5; // one supplier per category may be sold out for these dates
    cats[c] = SUP[c].map((s, i) => {
      let price, dur;
      if (c === 'flights') { price = base.flights * s.k * n; dur = (2 + seed % 8) * s.d; }
      else if (c === 'hotels') { price = base.hotels * s.k * nights * Math.ceil(n / 2); dur = nights; }
      else if (c === 'transport') { price = base.transport * s.k * days * n; dur = (.4 + (seed % 5) / 10) * s.d; }
      else { price = base.activities * s.k * n; dur = s.d; }
      const seats = sold === i ? 0 : s.seats;
      return { ...s, cat: c, price: Math.round(price), dur, seats, avail: seats > 0, low: seats > 0 && seats <= 6, src: 'demo', fetchedAt };
    });
  });
  return { cats, days, nights, n, seed };
}
