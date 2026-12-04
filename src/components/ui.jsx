import React from 'react';
import { clock, timeAgo, fmt } from '../lib/util.js';
import { sparkPath } from '../engine/pricewatch.js';

const LABEL = { demo: 'Demo data', live: 'Live', cached: 'Cached', mixed: 'Mixed sources' };
export function Badge({ src, at }) {
  const s = LABEL[src] ? src : 'demo';
  return <span className={'badge b-' + s} title={at ? 'Fetched ' + clock(at) : undefined}>{LABEL[s]}</span>;
}

/** Data-freshness line shown on every result screen. */
export function SourceBanner({ trip }) {
  const kind = trip.source === 'live' || trip.source === 'cached' ? 'live' : 'demo';
  const names = { flights: 'Flights', hotels: 'Hotels', transport: 'Transport', activities: 'Activities' };
  return (
    <div className={'banner ' + kind} role="status">
      <div className="row"><Badge src={trip.source} />
        <span>Last updated {clock(trip.fetchedAt)} ({timeAgo(trip.fetchedAt)}).</span></div>
      <div className="small" style={{ marginTop: 6 }}>
        {Object.entries(trip.sources).map(([c, s]) => <span key={c} style={{ marginRight: 12 }}>{names[c]}: <b>{LABEL[s]}</b></span>)}
      </div>
      {trip.source === 'demo' && <div className="small" style={{ marginTop: 6 }}>These are simulated suppliers and prices for demonstration. They are not real offers and cannot be booked.</div>}
      {trip.flightNote && <div className="small" style={{ marginTop: 6 }}>Flights: {trip.flightNote}</div>}
    </div>
  );
}

export function Field({ label, children }) { return <div><label>{label}</label>{children}</div>; }

export function Chips({ options, value, onChange, max }) {
  const toggle = k => onChange(value.includes(k) ? value.filter(x => x !== k) : (max && value.length >= max ? value : [...value, k]));
  return <div className="chips" role="group">{options.map(([k, l]) => <button type="button" key={k} className={'chip' + (value.includes(k) ? ' on' : '')} aria-pressed={value.includes(k)} onClick={() => toggle(k)}>{l}</button>)}</div>;
}

export function Spark({ values, w = 220, h = 56 }) {
  const { d, pts } = sparkPath(values, w, h), last = pts[pts.length - 1];
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={'Price history: ' + values.map(fmt).join(', ')}>
    <path d={d} fill="none" stroke="var(--acc2)" strokeWidth="2" />{last && <circle cx={last[0]} cy={last[1]} r="3.5" fill="var(--acc)" />}</svg>;
}

export function Notice({ kind = 'info', children }) { return <div className={'banner ' + kind} role={kind === 'err' ? 'alert' : 'status'}>{children}</div>; }
export function Bar({ value }) { return <div className="bar"><i style={{ width: Math.round(Math.max(0, Math.min(1, value)) * 100) + '%' }} /></div>; }

export const Mark = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true"><circle cx="15" cy="15" r="13.5" stroke="#5CE1FF" strokeOpacity=".55" /><path d="M6 19C10 8 20 7 24 12" stroke="#EAF1FF" strokeWidth="1.4" strokeLinecap="round" /><circle cx="6" cy="19" r="2" fill="#5CE1FF" /><circle cx="24" cy="12" r="2" fill="#EAF1FF" /></svg>
);

/** Number that counts up when scrolled into view (static when the user prefers reduced motion). */
export function Count({ to, pre = '', suf = '' }) {
  const ref = React.useRef(null), [v, setV] = React.useState(reducedMotion() ? to : 0);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || typeof IntersectionObserver === 'undefined') { setV(to); return; }
    let raf; const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect(); const t0 = performance.now();
      const f = t => { const k = Math.min(1, (t - t0) / 1500); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(f); };
      raf = requestAnimationFrame(f);
    }, { threshold: .3});
    io.observe(el); return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={ref}>{pre}{v.toLocaleString('en-US')}{suf}</span>;
}
const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
