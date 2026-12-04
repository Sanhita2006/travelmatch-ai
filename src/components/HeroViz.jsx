import React from 'react';
import { summarize } from '../engine/optimize.js';
import { fmt, rt } from '../lib/util.js';

/** Animated globe + route. The floating chips show the real result of the Best Value plan for the current search form. */
export default function HeroViz({ trip }) {
  const s = summarize(trip, trip.packages.find(k => k.id === 'value').sel);
  const fan = (cx, cy, pts) => pts.map(([x, y], i) => (
    <g key={i}><line x1={cx} y1={cy} x2={x} y2={y} stroke="#5CE1FF" strokeOpacity=".28" strokeWidth=".8" />
      <circle cx={x} cy={y} r="3" fill="#EAF1FF"><animate attributeName="opacity" values=".25;1;.25" dur={3 + i * .7 + 's'} repeatCount="indefinite" /></circle></g>));
  const nodes = [[304, 171, 'Flights', [[250, 105], [312, 90], [372, 118]]], [522, 400, 'Hotels', [[566, 345], [574, 425], [540, 468]]], [380, 458, 'Experiences', [[322, 418], [422, 508], [345, 510]]], [236, 492, 'Transport', [[186, 452], [190, 530], [272, 548]]]];
  return (
    <div className="viz" role="img" aria-label="Animated map of one trip connecting flight, hotel, experience and transport suppliers">
      <svg viewBox="0 0 600 600">
        <defs>
          <radialGradient id="gl" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#4F8BFF" stopOpacity=".22" /><stop offset="1" stopColor="#4F8BFF" stopOpacity="0" /></radialGradient>
          <linearGradient id="rtg" x1="0" x2="1"><stop offset="0" stopColor="#4F8BFF" /><stop offset="1" stopColor="#5CE1FF" /></linearGradient>
        </defs>
        <circle cx="300" cy="300" r="290" fill="url(#gl)" />
        <circle cx="300" cy="300" r="232" fill="rgba(79,139,255,.05)" stroke="rgba(150,185,255,.22)" />
        {[70, 140, 200].map(r => <ellipse key={r} cx="300" cy="300" rx={r} ry="232" fill="none" stroke="rgba(150,185,255,.1)" />)}
        {[-140, -70, 0, 70, 140].map(y => <ellipse key={y} cx="300" cy={300 + y} rx={Math.sqrt(232 * 232 - y * y)} ry="22" fill="none" stroke="rgba(150,185,255,.08)" />)}
        <circle cx="300" cy="300" r="272" fill="none" stroke="rgba(92,225,255,.35)" strokeDasharray="1 11" strokeLinecap="round" />
        {nodes.map(([x, y, l, p]) => <g key={l}>{fan(x, y, p)}</g>)}
        {[[490, 250, 522, 400], [490, 250, 380, 458], [490, 250, 236, 492]].map((l, i) => <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="#4F8BFF" strokeOpacity=".5" strokeWidth="1" strokeDasharray="3 5"><animate attributeName="stroke-dashoffset" from="0" to="-32" dur={4 + i + 's'} repeatCount="indefinite" /></line>)}
        <path id="routePath" d="M110 400C200 130 410 110 490 250" fill="none" stroke="url(#rtg)" strokeWidth="2" strokeDasharray="7 7" strokeLinecap="round"><animate attributeName="stroke-dashoffset" from="0" to="-56" dur="3s" repeatCount="indefinite" /></path>
        <circle r="5" fill="#fff" opacity="0"><animate attributeName="opacity" values="0;1" dur="0.01s" begin="0.4s" fill="freeze" /><animateMotion dur="5s" repeatCount="indefinite" begin="0.4s"><mpath href="#routePath" /></animateMotion></circle>
        {[[110, 400, 'ORIGIN'], [490, 250, 'DESTINATION']].map(([x, y, l]) => <g key={l}>
          <circle cx={x} cy={y} r="4" fill="none" stroke="#5CE1FF"><animate attributeName="r" values="4;22" dur="2.6s" repeatCount="indefinite" /><animate attributeName="opacity" values=".8;0" dur="2.6s" repeatCount="indefinite" /></circle>
          <circle cx={x} cy={y} r="6" fill="#5CE1FF" /><text x={x} y={y + (l === 'ORIGIN' ? 24 : -16)} textAnchor="middle" fill="#93A3C6" fontSize="10" letterSpacing="2.4">{l}</text></g>)}
        {nodes.map(([x, y, l]) => <g key={l}><circle cx={x} cy={y} r="9" fill="#040913" stroke="#5CE1FF" strokeWidth="1.2" /><circle cx={x} cy={y} r="3.5" fill="#5CE1FF" /><text x={x} y={y + (l === 'Flights' ? -16 : 24)} textAnchor="middle" fill="#EAF1FF" fontSize="11" letterSpacing="1.2">{l.toUpperCase()}</text></g>)}
      </svg>
      {s.f && <div className="chipf" style={{ top: '3%', left: '45%' }}><span className="mute">{s.f.name}</span><b>{fmt(s.f.price)}</b></div>}
      {s.h && <div className="chipf" style={{ top: '87%', right: 0, animationDelay: '1.5s' }}><span className="mute">{s.h.name}{s.h.r != null ? ' · ★ ' + rt(s.h.r) : ''}</span><b>{fmt(s.h.price)}</b></div>}
      <div className="chipf" style={{ bottom: '3%', left: '10%', animationDelay: '3s', borderColor: 'rgba(74,222,158,.5)' }}><span className="mute">Estimated savings (demo)</span><b style={{ color: 'var(--green)' }}>{s.savings >= 0 ? '+' : ''}{fmt(s.savings)}</b></div>
      <div className="chipf" style={{ top: '30%', left: '-3%', animationDelay: '2.2s' }}><span className="mute">Optimization score</span><b style={{ color: 'var(--cyan)' }}>{s.score}/100</b></div>
    </div>
  );
}
