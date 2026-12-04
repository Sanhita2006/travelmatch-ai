import React, { useMemo, useRef } from 'react';
import { CITIES, PREFS } from '../data/demo.js';
import { buildTrip } from '../engine/trip.js';
import { summarize } from '../engine/optimize.js';
import { formError, defaultParams } from '../lib/util.js';
import { Field, Chips, Notice, Count } from '../components/ui.jsx';
import HeroViz from '../components/HeroViz.jsx';

export default function Home({ form, setForm, search, busy, error, dbOn, user, dna }) {
  const set = (k, v) => setForm({ ...form, [k]: v });
  const formRef = useRef(null), howRef = useRef(null);
  const scrollTo = r => r.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // The hero visual is the real Best Value result for whatever is in the form (falls back to a sample trip if the form is incomplete).
  const heroTrip = useMemo(() => {
    const p = formError(form) ? defaultParams() : form;
    return buildTrip(p, { prefs: p.prefs, dna }, null);
  }, [form, dna]);
  const best = summarize(heroTrip, heroTrip.packages.find(k => k.id === 'value').sel);
  const supplierCount = Object.values(heroTrip.cats).reduce((n, l) => n + l.length, 0);

  return (
    <>
      <section className="hero">
        <div>
          <span className="eyebrow rise">Virtual Travel Agent · Powered by TravelMatch AI</span>
          <h1 className="rise" style={{ animationDelay: '.1s' }}>One journey.<br />Every supplier.<br /><em>One perfect plan.</em></h1>
          <p className="lead rise" style={{ animationDelay: '.25s' }}>Your AI travel agent compares hundreds of possibilities, connects the best suppliers and builds a journey optimized around you.</p>
          <div className="row rise" style={{ animationDelay: '.4s', gap: 12 }}>
            <button className="btn" onClick={() => { scrollTo(formRef); }}>Plan My Journey</button>
            <button className="btn sec" onClick={() => scrollTo(howRef)}>Explore Optimization</button>
          </div>
        </div>
        <HeroViz trip={heroTrip} />
      </section>

      <div className="eyebrow" style={{ margin: '0 0 12px' }} ref={formRef}>Interactive trip search</div>
      <form className="search grid" onSubmit={e => { e.preventDefault(); search(form); }} aria-label="Trip search">
        <div className="grid g3">
          <Field label="From"><input list="cities" value={form.from} onChange={e => set('from', e.target.value)} maxLength={80} required /></Field>
          <Field label="Destination"><input list="cities" value={form.to} onChange={e => set('to', e.target.value)} maxLength={80} required /></Field>
          <Field label="Travelers"><input type="number" min="1" max="9" value={form.travelers} onChange={e => set('travelers', +e.target.value)} /></Field>
          <Field label="Departure"><input type="date" value={form.dep} onChange={e => set('dep', e.target.value)} required /></Field>
          <Field label="Return"><input type="date" min={form.dep} value={form.ret} onChange={e => set('ret', e.target.value)} required /></Field>
          <Field label="Budget (USD)"><input type="number" min="100" step="50" value={form.budget} onChange={e => set('budget', +e.target.value)} /></Field>
        </div>
        <datalist id="cities">{CITIES.map(c => <option key={c} value={c} />)}</datalist>
        <Field label="What matters to you?"><Chips options={PREFS} value={form.prefs} onChange={v => set('prefs', v)} /></Field>
        {error && <Notice kind="err">{error}</Notice>}
        <div className="row"><button className="btn acc" disabled={busy}>{busy ? 'Comparing suppliers…' : 'Find My Best Journey'}</button>
          <span className="small mute">{user ? 'Signed in: searches and trips are saved to your account.' : 'No account needed: trips you save stay in this browser.'}</span></div>
      </form>
      {!user && <div style={{ marginTop: 14 }}><Notice kind="info"><b>Local demo mode:</b> trips, price alerts and demo profiles are saved in this browser only. Optionally connect Supabase (Account page) to sync them to an account.</Notice></div>}

      <div className="stats">
        <div><b><Count to={supplierCount} /></b><span>demo suppliers compared</span></div>
        <div><b><Count to={heroTrip.packages.length} /></b><span>optimized strategies</span></div>
        <div><b><Count to={9} /></b><span>scoring factors per option</span></div>
        <div><b><Count to={Math.max(0, Math.round(best.savings))} pre="$" /></b><span>estimated savings vs median options on this trip (demo prices)</span></div>
      </div>

      <section className="sec" ref={howRef} id="how">
        <span className="eyebrow">How optimization works</span>
        <h2 style={{ marginTop: 16 }}>From a wish<br />to <em>a plan.</em></h2>
        <ol className="steps">
          <li><b>Collect.</b> Every supplier option in four categories. Flights can be live from Amadeus; the rest are labelled demo data.</li>
          <li><b>Score.</b> Nine factors: price, rating, time, stops, flexibility, bags, your preferences, availability, convenience. Missing data is skipped, never invented.</li>
          <li><b>Weigh.</b> Weights change with the strategy you pick and your Travel DNA.</li>
          <li><b>Fit the budget.</b> Over budget? Swaps that save the most per point of quality lost are applied first.</li>
          <li><b>Explain.</b> Each pick says why it won and what you give up. Savings are measured against the median-priced option.</li>
        </ol>
      </section>

      <section className="cta">
        <h2>Your next journey deserves <em>a smarter plan.</em></h2>
        <button className="btn" style={{ padding: '16px 34px', fontSize: 16 }} onClick={() => scrollTo(formRef)}>Build My Journey</button>
      </section>
    </>
  );
}
