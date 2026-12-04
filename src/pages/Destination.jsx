import React, { useEffect, useState } from 'react';
import { destInfo, dailyTotal } from '../data/destinations.js';
import { fetchWeather } from '../lib/api.js';
import { CITIES } from '../data/demo.js';
import { fmt, clock, nice } from '../lib/util.js';
import { Notice } from '../components/ui.jsx';

export default function Destination({ query, setQuery, form }) {
  const [text, setText] = useState(query), [w, setW] = useState(undefined);
  const info = destInfo(query);
  useEffect(() => { setText(query); }, [query]);
  useEffect(() => { let on = true; setW(undefined); fetchWeather(query, form.dep, form.ret).then(r => on && setW(r)); return () => { on = false; }; }, [query, form.dep, form.ret]);

  return <section className="sec grid"><h2>Destination guide</h2>
    <form className="row" onSubmit={e => { e.preventDefault(); if (text.trim()) setQuery(text.trim()); }}>
      <input list="dcities" style={{ maxWidth: 280 }} value={text} onChange={e => setText(e.target.value)} aria-label="City" maxLength={80} /><datalist id="dcities">{CITIES.map(c => <option key={c} value={c} />)}</datalist>
      <button className="btn">Look up</button></form>

    <div className="card"><div className="row sp"><h3 style={{ margin: 0 }}>Weather</h3><span className="badge b-live">Live · Open-Meteo</span></div>
      {w === undefined && <p className="mute small">Loading forecast…</p>}
      {w === null && <Notice kind="demo">Weather is unavailable right now (offline, blocked, or city not found).</Notice>}
      {w && <><p className="small mute">{w.name}: {w.forTripDates ? 'forecast for your trip dates' : 'next 7 days (your trip is more than 16 days away, so a forecast for it does not exist yet)'} · fetched {clock(w.fetchedAt)}</p>
        <div className="tw"><table><thead><tr><th>Date</th><th>Conditions</th><th className="num">High / low (°C)</th><th className="num">Rain chance</th></tr></thead>
          <tbody>{w.days.map(d => <tr key={d.date}><td>{d.date}</td><td>{d.text}</td><td className="num">{d.max} / {d.min}</td><td className="num">{d.rain ?? '–'}%</td></tr>)}</tbody></table></div></>}</div>

    {info ? <div className="card grid"><div className="row sp"><h3 style={{ margin: 0 }}>{info.name}, {info.country}</h3><span className="badge b-demo">Curated estimate</span></div>
      <p className="small mute">Hand-written notes for the demo, not live data. Check official sources before travelling.</p>
      <div><b>Best time to visit:</b> {info.best}</div>
      <div><b>Getting around:</b> {info.transit}</div>
      <div><b>Typical daily spend per person:</b> food {fmt(info.daily.food)} + transport {fmt(info.daily.transport)} + activities {fmt(info.daily.activities)} = <b>{fmt(dailyTotal(info.daily))}</b></div>
      <div><b>Top attractions:</b> {info.attractions.join(', ')}</div>
      <div><b>Popular activities:</b> {info.activities.join(', ')}</div>
      {info.near?.length > 0 && <div><b>Nearby alternatives:</b> {info.near.join(', ')}</div>}
    </div> : <Notice kind="info">No curated notes for “{nice(query)}”. Notes cover: {CITIES.join(', ')}. Weather above still works for most cities.</Notice>}
  </section>;
}
