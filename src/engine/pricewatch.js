// Price Watch maths: trend, target check and a demo-only market simulator.
import { hash } from '../lib/util.js';

/** snapshots: [{price_usd, recorded_at}] */
export function trendOf(snaps) {
  const s = [...snaps].sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at)), prices = s.map(x => +x.price_usd);
  if (s.length < 2) return { direction: 'insufficient', count: s.length, last: prices[0] ?? null, min: prices[0] ?? null, max: prices[0] ?? null };
  const first = prices[0], last = prices[prices.length - 1], prev = prices[prices.length - 2];
  const pct = first ? (last - first) / first : 0, recentPct = prev ? (last - prev) / prev : 0;
  return { direction: Math.abs(pct) < .015 ? 'flat' : pct > 0 ? 'rising' : 'falling', pct, recentPct, first, last, prev, min: Math.min(...prices), max: Math.max(...prices), count: s.length };
}
export const targetStatus = (target, price) => ({ met: price <= target, gap: price - target, pct: target ? (price - target) / target : 0 });

/** DEMO ONLY: a deterministic pseudo-random move of 2-8% up or down. Stored with simulated=true and always labelled. */
export function simulateMove(lastPrice, key, n) {
  const h = hash(key + ':' + n), mag = .02 + (h % 7) / 100, dir = (h >> 3) % 2 ? 1 : -1;
  return Math.max(1, Math.round(lastPrice * (1 + dir * mag)));
}

export function sparkPath(values, w = 220, h = 56, pad = 4) {
  if (!values.length) return { d: '', pts: [] };
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
  const pts = values.map((v, i) => [pad + (values.length === 1 ? (w - 2 * pad) / 2 : i * (w - 2 * pad) / (values.length - 1)), h - pad - (v - lo) / span * (h - 2 * pad)]);
  return { d: pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' '), pts };
}
