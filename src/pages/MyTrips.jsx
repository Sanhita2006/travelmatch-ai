import React, { useEffect, useState, useCallback } from 'react';
import * as db from '../lib/data.js';
import { fmt, clock, nice } from '../lib/util.js';
import { Badge, Notice } from '../components/ui.jsx';

export default function MyTrips({ user, search, say }) {
  const [trips, setTrips] = useState(null), [books, setBooks] = useState([]), [hist, setHist] = useState([]), [err, setErr] = useState('');
  const load = useCallback(async () => {
    try { setErr(''); const [t, b, h] = await Promise.all([db.listTrips(), db.listBookings(), db.listHistory(15)]); setTrips(t); setBooks(b); setHist(h); }
    catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); }, [user, load]);

  const rerun = t => search(db.tripParams(t));
  const del = async t => { if (!confirm(`Delete “${t.title}” and its itineraries, alerts and bookings link?`)) return; try { await db.deleteTrip(t.id); say('Trip deleted.'); load(); } catch (e) { setErr(e.message); } };
  const rename = async t => { const title = prompt('New title', t.title); if (!title) return; try { await db.updateTrip(t.id, { title }); load(); } catch (e) { setErr(e.message); } };

  return <section className="sec grid">
    <h2>My trips</h2>
    <Notice kind={db.isCloud() ? 'live' : 'demo'}>{db.isCloud() ? 'Saved to your Supabase account.' : 'Demo mode: trips are saved in this browser only (localStorage). They are not shared or backed up, and clearing site data removes them. Connect Supabase to keep them in an account.'}</Notice>{err && <Notice kind="err">{err}</Notice>}
    {trips === null && !err && <p className="mute">Loading…</p>}
    {trips?.length === 0 && <Notice>No saved trips yet. Run a search and press “Save trip”.</Notice>}
    {trips?.map(t => <div className="card" key={t.id}>
      <div className="row sp"><div><h3 style={{ margin: 0 }}>{t.title}</h3><div className="small mute">{nice(t.origin)} → {nice(t.destination)} · {t.depart_date} to {t.return_date} · {t.travelers} traveler{t.travelers > 1 ? 's' : ''} · budget {fmt(t.budget_usd)}</div></div>
        <div className="row"><button className="btn sm" onClick={() => rerun(t)}>Re-run with fresh prices</button><button className="btn sec sm" onClick={() => rename(t)}>Rename</button><button className="btn sec sm" onClick={() => del(t)}>Delete</button></div></div>
      {(t.saved_itineraries || []).map(i => <div className="small" key={i.id} style={{ marginTop: 8 }}>Saved plan “{i.strategy}”: <b>{fmt(i.total_usd)}</b>, score {i.score}, <Badge src={i.data_source} at={i.fetched_at} /> prices as of {clock(i.fetched_at)}</div>)}
    </div>)}

    <h3 style={{ marginTop: 20 }}>Demo bookings</h3>
    {books.length === 0 ? <p className="mute small">None yet. Bookings are demonstrations only: no payment, no supplier contact.</p> :
      books.map(b => <div className="card" key={b.id}><b>{b.reference}</b> <span className="badge b-demo">Demo booking</span>
        <div className="small mute">{b.trips?.title || 'Trip'} · {fmt(b.total_usd)} · {clock(b.created_at)}</div>
        <ul className="tight small">{(b.summary?.items || []).map((o, i) => <li key={i}>{o.name} ({fmt(o.price)})</li>)}</ul></div>)}

    <div className="row sp"><h3 style={{ margin: '20px 0 0' }}>Search history</h3>
      {hist.length > 0 && <button className="btn sec sm" onClick={async () => { try { await db.clearHistory(); setHist([]); say('History cleared.'); } catch (e) { setErr(e.message); } }}>Clear history</button>}</div>
    {hist.length === 0 ? <p className="mute small">No searches recorded yet.</p> : <div className="card"><ul className="tight small">
      {hist.map(h => <li key={h.id}>{nice(h.origin)} → {nice(h.destination)}, {h.depart_date} · {fmt(h.budget_usd)} · {h.data_source} · {clock(h.created_at)}</li>)}</ul></div>}
  </section>;
}
