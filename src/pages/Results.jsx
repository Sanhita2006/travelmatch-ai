import React, { useState, useMemo } from 'react';
import * as db from '../lib/data.js';
import { summarize, which, explainPick, STRATEGIES, FACTOR_LABEL } from '../engine/optimize.js';
import { smartAlternatives, applyAlternative } from '../engine/alternatives.js';
import { CATS } from '../data/demo.js';
import { destInfo, dailyTotal } from '../data/destinations.js';
import { fmt, rt, hm, clock, nice } from '../lib/util.js';
import { Badge, SourceBanner, Notice } from '../components/ui.jsx';

const TABS = [['plan', 'Your plan'], ['why', 'Why this plan'], ['suppliers', 'All suppliers'], ['cost', 'Cost breakdown'], ['alts', 'Smart alternatives']];
const catLabel = c => CATS.find(x => x[0] === c)?.[1] || c;

export default function Results({ trip, search, busy, say, go, openDest }) {
  const [pkgId, setPkgId] = useState('value');
  const [sel, setSel] = useState(() => trip.packages.find(p => p.id === 'value').sel);
  const [tab, setTab] = useState('plan');
  const [saved, setSaved] = useState(null); // {trip, itinerary} after saving
  const [booking, setBooking] = useState(null);
  const [target, setTarget] = useState('');
  const [err, setErr] = useState(''), [working, setWorking] = useState(false);

  const s = useMemo(() => summarize(trip, sel), [trip, sel]);
  const key = which(trip, sel), strat = key === 'custom' ? 'value' : key;
  const pick = id => { setPkgId(id); setSel(trip.packages.find(p => p.id === id).sel); setSaved(null); setBooking(null); };
  const alts = useMemo(() => smartAlternatives(trip, sel, trip.ctx), [trip, sel]);
  const p = trip.params;

  const ensureSaved = async () => {
    if (saved) return saved;
    const r = await db.saveTrip(p, strat, sel, s, trip); setSaved(r); return r;
  };
  const run = async fn => { setErr(''); setWorking(true); try { await fn(); } catch (e) { setErr(e.message); } finally { setWorking(false); } };
  const save = () => run(async () => { await ensureSaved(); say('Trip saved to ' + db.where() + '.'); });
  const watch = () => run(async () => {
    const t = +target || Math.round(s.total * .9);
    if (!(t > 0)) throw new Error('Enter a target price above 0.');
    const r = await ensureSaved(); await db.createAlert(r.trip.id, t, strat, s.total, trip.source);
    say('Price watch created. Open the Price watch tab to check prices.');
  });
  const book = () => run(async () => {
    const label = STRATEGIES[strat].title;
    const r = await ensureSaved(); const b = await db.createBooking(r.trip.id, r.itinerary.id, s, trip, label); setBooking({ ref: b.reference });
  });
  const apply = a => {
    if (a.apply.kind === 'search') search({ ...p, ...a.apply.params });
    else { setSel(applyAlternative(sel, a.apply)); setSaved(null); say('Alternative applied. Totals updated.'); }
  };

  return (
    <section className="sec grid">
      <div className="row sp"><div><h2 style={{ marginBottom: 0 }}>{nice(p.from)} → {nice(p.to)}</h2>
        <div className="mute small">{p.dep} to {p.ret} · {trip.days} days · {p.travelers} traveler{p.travelers > 1 ? 's' : ''} · budget {fmt(p.budget)}</div></div>
        <button className="btn sec sm" onClick={() => go('home')}>Change search</button></div>
      <SourceBanner trip={trip} />

      <div className="grid g3" role="radiogroup" aria-label="Strategy">
        {trip.packages.map(k => { const ks = summarize(trip, k.sel); return (
          <button key={k.id} role="radio" aria-checked={pkgId === k.id && key === k.id} className={'pkg' + (key === k.id ? ' on' : '')} onClick={() => pick(k.id)}>
            <div className="row sp"><b>{k.title}</b><span className="score" title="Optimization score">{ks.score}</span></div>
            <div className="big">{fmt(ks.total)}</div>
            <div className={'small ' + (ks.over ? 'bad' : 'good')}>{ks.over ? `${fmt(ks.total - p.budget)} over budget` : `${fmt(p.budget - ks.total)} under budget`}</div>
            <div className="small mute">{k.desc}</div>
          </button>); })}
      </div>
      {key === 'custom' && <Notice>You changed this plan with an alternative, so it no longer matches a preset strategy. Pick a strategy above to reset.</Notice>}

      <div className="card row sp">
        <div><div className="small mute">Plan total</div><div className="big">{fmt(s.total)}</div>
          <div className="small">{s.savings >= 0 ? <span className="good">Saves {fmt(s.savings)}</span> : <span className="bad">{fmt(-s.savings)} above</span>} vs the median-priced options ({fmt(s.single)})</div></div>
        <div><div className="small mute">Optimization score</div><div className="big">{s.score}/100</div><div className="small">{s.suppliers} suppliers{s.rating != null ? ` · avg rating ${rt(s.rating)}` : ''}</div></div>
        <div className="row">
          <button className="btn sec" disabled={working || !!saved} onClick={save}>{saved ? 'Saved ✓' : 'Save trip'}</button>
          <button className="btn acc" disabled={working || s.over} onClick={book} title={s.over ? 'This plan is over budget. Choose another strategy or alternative.' : ''}>Confirm demo booking</button>
        </div>
      </div>
      {s.over && <Notice kind="err">This plan is {fmt(s.total - p.budget)} over your budget. Try the Smart alternatives tab.</Notice>}
      {err && <Notice kind="err">{err}</Notice>}
      {booking && <div className="banner live" role="status"><b>Demo booking confirmed: {booking.ref}</b><div className="small">This is a demonstration. No payment was taken and no supplier was contacted. The record is saved under My trips in {db.where()}.</div></div>}

      <div className="tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>)}</div>

      {tab === 'plan' && <div className="grid">
        {s.items.map(o => <div className="card" key={o.cat + o.id}>
          <div className="row sp"><div><span className="mute small">{catLabel(o.cat)}</span><h3 style={{ margin: 0 }}>{o.name}</h3></div>
            <div style={{ textAlign: 'right' }}><div className="big">{fmt(o.price)}</div><Badge src={o.src} at={o.fetchedAt} /></div></div>
          <div className="small mute">{o.r != null ? `Rating ${rt(o.r)} · ` : 'No rating in source data · '}{o.cat === 'flights' && o.stops != null ? (o.stops === 0 ? 'Non-stop' : o.stops + ' stop' + (o.stops > 1 ? 's' : '')) + ' · ' : ''}{o.cat === 'flights' && o.dur ? hm(o.dur) + ' · ' : ''}{o.policy}</div>
          <ul className="tight small">{(o.pro || []).slice(0, 3).map(x => <li key={x}>{x}</li>)}{(o.con || []).slice(0, 1).map(x => <li key={x} className="mute">{x}</li>)}</ul>
        </div>)}
        <div className="row"><button className="btn sec" onClick={() => openDest(p.to)}>Destination guide for {nice(p.to)}</button></div>
      </div>}

      {tab === 'why' && <div className="grid">
        {s.items.map(o => { const e = explainPick(trip, o, strat, trip.ctx); return <div className="card" key={o.cat + o.id}>
          <b>{catLabel(o.cat)}: {o.name}</b> <span className="mute small">(ranked {e.rank} of {e.ofN})</span>
          {e.because.length > 0 && <ul className="tight">{e.because.map(x => <li key={x}>Because {x}</li>)}</ul>}
          {e.tradeoffs.length > 0 && <div className="small mute">Trade-offs: {e.tradeoffs.join('; ')}.</div>}
          {e.notes.length > 0 && <div className="small mute">Weights adjusted for: {e.notes.join(', ')}.</div>}
        </div>; })}
        {STRATEGIES[strat] && trip.packages.find(k => k.id === strat)?.notes.length > 0 && <div className="card"><b>Budget fixes applied</b><ul className="tight">{trip.packages.find(k => k.id === strat).notes.map(n => <li key={n}>{n}</li>)}</ul></div>}
      </div>}

      {tab === 'suppliers' && <div className="grid">
        {CATS.map(([c, l]) => <div className="card tw" key={c}><h3>{l}</h3>
          <table><thead><tr><th>Supplier</th><th className="num">Price</th><th className="num">Rating</th><th className="num">Score</th><th>Source</th><th /></tr></thead>
            <tbody>{[...trip.cats[c]].sort((a, b) => (a.rank || 99) - (b.rank || 99)).map(o => <tr key={o.id}>
              <td>{o.name}{!o.avail && <span className="bad small"> sold out</span>}{o.low && <span className="small mute"> only {o.seats} left</span>}</td>
              <td className="num">{fmt(o.price)}</td><td className="num">{rt(o.r)}</td><td className="num">{o.avail ? o.score : '–'}</td>
              <td><Badge src={o.src} at={o.fetchedAt} /></td>
              <td>{o.avail && (c === 'activities' ? (sel.activities.includes(o.id) ? <span className="small good">In plan</span> : <button className="btn sec sm" onClick={() => { setSel({ ...sel, activities: [...sel.activities.slice(-1), o.id] }); setSaved(null); }}>Add</button>) : sel[c] === o.id ? <span className="small good">In plan</span> : <button className="btn sec sm" onClick={() => { setSel({ ...sel, [c]: o.id }); setSaved(null); }}>Use</button>)}</td>
            </tr>)}</tbody></table></div>)}
      </div>}

      {tab === 'cost' && <CostTab trip={trip} s={s} />}

      {tab === 'alts' && <div className="grid">
        <p className="mute small">Concrete ways to lower the total. Items marked <b>Estimate</b> come from a rule of thumb or the demo price model, not a live quote.</p>
        {alts.length === 0 && <Notice>No cheaper alternatives found for this plan.</Notice>}
        {alts.map(a => <div className="card row sp" key={a.id}><div style={{ flex: 1, minWidth: 200 }}><b>{a.title}</b> {a.estimated && <span className="badge b-demo">Estimate</span>}
          <div className="small mute">{a.detail}</div></div>
          <div style={{ textAlign: 'right' }}><div className="big good">{fmt(a.delta)}</div><div className="small">{fmt(a.newTotal)} total{a.fits ? ' · fits budget' : ''}</div></div>
          <button className="btn sec sm" disabled={busy} onClick={() => apply(a)}>{a.apply.kind === 'search' ? 'Search this' : 'Apply'}</button></div>)}
      </div>}

      <div className="card grid"><b>Price watch</b>
        <div className="row"><div style={{ maxWidth: 180 }}><label>Alert me below (USD)</label><input type="number" min="1" placeholder={String(Math.round(s.total * .9))} value={target} onChange={e => setTarget(e.target.value)} /></div>
<button className="btn sec" disabled={working} onClick={watch}>Watch this plan</button></div>
        <div className="small mute">Prices are re-checked when you press “Check now” on the Price watch page. There is no background monitoring and no email or push notifications. Alerts are saved in {db.where()}.</div>
      </div>
    </section>
  );
}

function CostTab({ trip, s }) {
  const n = trip.n, info = destInfo(trip.params.to);
  return <div className="grid">
    <div className="card tw"><table><thead><tr><th>Item</th><th>Supplier</th><th className="num">Total</th><th className="num">Per person</th><th>Source</th><th>Fetched</th></tr></thead>
      <tbody>{s.items.map(o => <tr key={o.cat + o.id}><td>{catLabel(o.cat)}</td><td>{o.name}</td><td className="num">{fmt(o.price)}</td><td className="num">{fmt(o.price / n)}</td><td><Badge src={o.src} /></td><td className="small">{clock(o.fetchedAt)}</td></tr>)}
        <tr><td colSpan="2"><b>Plan total</b></td><td className="num"><b>{fmt(s.total)}</b></td><td className="num"><b>{fmt(s.total / n)}</b></td><td colSpan="2" /></tr>
        <tr><td colSpan="2">Baseline (median-priced option per category)</td><td className="num">{fmt(s.single)}</td><td colSpan="3" className="small mute">{Object.entries(s.bl).map(([c, v]) => `${catLabel(c)} ${fmt(v)}`).join(' · ')}</td></tr>
        <tr><td colSpan="2">Savings vs baseline</td><td className={'num ' + (s.savings >= 0 ? 'good' : 'bad')}>{fmt(s.savings)}</td><td colSpan="3" /></tr>
        <tr><td colSpan="2">Budget remaining</td><td className={'num ' + (s.over ? 'bad' : 'good')}>{fmt(trip.params.budget - s.total)}</td><td colSpan="3" /></tr></tbody></table></div>
    {info && <div className="card"><b>Not included: daily spending in {info.name}</b>
      <div className="small mute">Curated estimate per person per day: food {fmt(info.daily.food)}, local transport {fmt(info.daily.transport)}, activities {fmt(info.daily.activities)}. For {trip.days} days and {n} traveler{n > 1 ? 's' : ''} that is about {fmt(dailyTotal(info.daily) * trip.days * n)} on top of the plan. This is a hand-written estimate, not live data.</div></div>}
    <div className="small mute">Prices exclude taxes and fees unless the supplier included them. Factors used for scoring: {Object.values(FACTOR_LABEL).join(', ')}.</div>
  </div>;
}
