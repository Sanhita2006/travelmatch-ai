// Group Travel Optimizer: finds the best compromise for people with different budgets, dates, tastes and comfort levels.
import { clamp, addDays, nice, hash } from '../lib/util.js';
import { buildTrip } from './trip.js';
import { summarize } from './optimize.js';
import { destKey } from '../data/destinations.js';

export const GROUP_ACTS = [['adventure', 'Adventure'], ['culture', 'Culture and food'], ['family', 'Family-friendly'], ['eco', 'Nature and eco']];
const day = s => Math.round(new Date(s + 'T00:00:00Z').getTime() / 864e5);
const dayIso = n => new Date(n * 864e5).toISOString().slice(0, 10);

/** Best window of dates: the longest run where the most members are free. */
export function bestWindow(members) {
  const ranged = members.filter(m => m.dep && m.ret && m.ret >= m.dep);
  if (!ranged.length) return null;
  const lo = Math.min(...ranged.map(m => day(m.dep))), hi = Math.min(Math.max(...ranged.map(m => day(m.ret))), lo + 180);
  const count = d => members.filter(m => !(m.dep && m.ret) || (day(m.dep) <= d && d <= day(m.ret))).length;
  let M = 0; for (let d = lo; d <= hi; d++) M = Math.max(M, count(d));
  let best = null, run = null;
  for (let d = lo; d <= hi + 1; d++) {
    if (d <= hi && count(d) === M) { run = run ? { ...run, end: d } : { start: d, end: d }; }
    else if (run) { const len = run.end - run.start + 1; if (!best || len > best.days) best = { start: dayIso(run.start), end: dayIso(run.end), days: len, count: M }; run = null; }
  }
  return best;
}

export function analyzeGroup(members) {
  const n = members.length;
  if (n < 2) return { n, ready: false, conflicts: [], compatibility: 0 };
  const budgets = members.map(m => +m.budget || 0), avgBudget = budgets.reduce((a, b) => a + b, 0) / n, minBudget = Math.min(...budgets), maxBudget = Math.max(...budgets);
  const budgetSpread = maxBudget ? (maxBudget - minBudget) / maxBudget : 0;
  const window = bestWindow(members);
  const votes = {};
  members.forEach(m => (m.destinations || []).slice(0, 3).forEach((d, i) => { const k = destKey(d); if (!k) return; votes[k] = votes[k] || { dest: nice(d.trim()), score: 0, voters: [] }; votes[k].score += 3 - i; votes[k].voters.push(m.name); }));
  const destVotes = Object.values(votes).sort((a, b) => b.score - a.score || b.voters.length - a.voters.length || a.dest.localeCompare(b.dest));
  const topDest = destVotes[0] || null;
  const tagCount = {}; members.forEach(m => (m.activities || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; }));
  const need = Math.ceil(n / 2), sharedTags = Object.keys(tagCount).filter(t => tagCount[t] >= need);
  const comforts = members.map(m => +m.comfort || 3), comfortAvg = comforts.reduce((a, b) => a + b, 0) / n, comfortSpread = Math.max(...comforts) - Math.min(...comforts);
  const hotelMin = Math.max(...members.map(m => +m.hotelMin || 0));
  const conflicts = [];
  const lowName = members[budgets.indexOf(minBudget)].name, highName = members[budgets.indexOf(maxBudget)].name;
  if (budgetSpread > .3) conflicts.push({ type: 'budget', severity: budgetSpread > .5 ? 'high' : 'medium', text: `${lowName}'s budget is ${Math.round(budgetSpread * 100)}% lower than ${highName}'s. The plan is sized to the lowest budget so nobody is priced out.` });
  if (!window) conflicts.push({ type: 'dates', severity: 'low', text: 'Nobody entered dates, so we picked a default week. Add dates for a better match.' });
  else if (window.count < n) { const out = members.filter(m => m.dep && m.ret && !(m.dep <= window.end && m.ret >= window.start)).map(m => m.name); conflicts.push({ type: 'dates', severity: 'high', text: `No dates work for everyone. The best window (${window.start} to ${window.end}) leaves out ${out.join(', ') || 'someone'}.` }); }
  else if (window.days < 3) conflicts.push({ type: 'dates', severity: 'medium', text: `Everyone is only free together for ${window.days} day${window.days > 1 ? 's' : ''}.` });
  if (!topDest) conflicts.push({ type: 'destination', severity: 'high', text: 'No destination preferences were entered.' });
  else if (topDest.voters.length < n) { const out = members.filter(m => !topDest.voters.includes(m.name)).map(m => m.name); conflicts.push({ type: 'destination', severity: topDest.voters.length <= n / 2 ? 'high' : 'medium', text: `${topDest.dest} is the top pick but ${out.join(', ')} did not list it.` }); }
  if (comfortSpread >= 2) conflicts.push({ type: 'comfort', severity: comfortSpread >= 3 ? 'high' : 'medium', text: `Comfort expectations range from ${Math.min(...comforts)} to ${Math.max(...comforts)} out of 5, so the stay and transport are a middle ground.` });
  members.forEach(m => { const miss = (m.activities || []).filter(t => !sharedTags.includes(t)); if (miss.length && sharedTags.length) conflicts.push({ type: 'activities', severity: 'low', text: `${m.name} wants ${miss.map(t => GROUP_ACTS.find(a => a[0] === t)?.[1] || t).join(', ')}, which fewer than half of the group chose.` }); });
  const shortest = Math.min(...members.filter(m => m.dep && m.ret).map(m => day(m.ret) - day(m.dep) + 1), 99);
  const datesScore = !window ? .6 : (window.count / n) * clamp(window.days / Math.min(shortest, 7));
  const destScore = topDest ? topDest.score / (n * 3) : .5;
  const actScore = sharedTags.length ? members.reduce((s, m) => s + ((m.activities || []).length ? (m.activities.filter(t => sharedTags.includes(t)).length / m.activities.length) : 1), 0) / n : .5;
  const parts = { dates: datesScore, destination: destScore, budget: 1 - budgetSpread, comfort: 1 - comfortSpread / 4, activities: actScore };
  const compatibility = Math.round(100 * Object.values(parts).reduce((a, b) => a + b, 0) / 5);
  return { n, ready: true, avgBudget, minBudget, maxBudget, budgetSpread, window, destVotes, topDest, sharedTags, comfortAvg, comfortSpread, hotelMin, conflicts, parts, compatibility };
}

const SAT_W = { budget: .25, destination: .20, dates: .15, hotel: .10, activities: .15, comfort: .15 };
const level = r => clamp(Math.round(1 + (r - 3.5) / 1.5 * 4), 1, 5);

/** Build the compromise trip and score how happy each member would be (0-100) with it. */
export function groupPlan(members, a, ctxBase = {}) {
  const n = members.length, dest = a.topDest?.dest || 'Bali';
  const w = a.window; let dep, ret;
  if (w) { dep = w.start; ret = w.days > 8 ? addDays(6, new Date(dep + 'T00:00:00Z')) : (w.days < 2 ? addDays(3, new Date(dep + 'T00:00:00Z')) : w.end); }
  else { dep = addDays(45); ret = addDays(52); }
  const origin = ctxBase.origin || 'Delhi';
  const params = { from: origin, to: dest, dep, ret, travelers: n, budget: Math.round(a.minBudget * n), prefs: [...a.sharedTags, ...(a.comfortAvg >= 4 ? ['comfort'] : [])] };
  const ctx = { prefs: params.prefs, dna: { ...(ctxBase.dna || {}), minHotelRating: a.hotelMin || 0 } };
  const trip = buildTrip(params, ctx, null), pkg = trip.packages.find(p => p.id === 'value'), s = summarize(trip, pkg.sel);
  const perPerson = s.total / n, pkgLevel = level(s.rating ?? 4);
  const rows = members.map(m => {
    const b = +m.budget || 1, destList = (m.destinations || []).map(destKey), di = destList.indexOf(destKey(dest));
    const f = {
      budget: perPerson <= b ? 1 : Math.max(0, 1 - (perPerson - b) / b),
      destination: !destList.length ? .6 : di < 0 ? .2 : [1, .75, .5][di] ?? .4,
      dates: !(m.dep && m.ret) ? 1 : Math.max(0, Math.min(day(m.ret), day(ret)) - Math.max(day(m.dep), day(dep)) + 1) / Math.max(1, day(ret) - day(dep) + 1),
      hotel: !m.hotelMin || (s.h?.r ?? 0) >= m.hotelMin ? 1 : Math.max(0, 1 - (m.hotelMin - s.h.r) / 2),
      activities: !(m.activities || []).length ? .7 : m.activities.filter(t => s.a.some(o => o.tags.includes(t))).length / m.activities.length,
      comfort: 1 - Math.abs((+m.comfort || 3) - pkgLevel) / 4
    };
    const score = Math.round(100 * Object.keys(SAT_W).reduce((t, k) => t + SAT_W[k] * f[k], 0));
    return { name: m.name, score, parts: f };
  });
  const scores = rows.map(r => r.score), avg = Math.round(scores.reduce((x, y) => x + y, 0) / n);
  const why = [];
  why.push(a.topDest ? `${a.topDest.dest} won the destination vote (${a.topDest.voters.length} of ${n} members listed it).` : 'No destination was voted for, so a default was used.');
  why.push(`Budget is set to $${Math.round(a.minBudget).toLocaleString('en-US')} per person, the lowest in the group, so everyone can afford it. Average stated budget is $${Math.round(a.avgBudget).toLocaleString('en-US')}.`);
  if (a.sharedTags.length) why.push(`Activities favour what at least half the group wants: ${a.sharedTags.map(t => GROUP_ACTS.find(x => x[0] === t)?.[1] || t).join(', ')}.`);
  const low = rows.slice().sort((x, y) => x.score - y.score)[0];
  if (low) why.push(`${low.name} is the least satisfied (${low.score}/100), mainly on ${Object.entries(low.parts).sort((x, y) => x[1] - y[1])[0][0]}.`);
  return { params, trip, sel: pkg.sel, summary: s, perPerson, rows, avg, min: Math.min(...scores), max: Math.max(...scores), why };
}
