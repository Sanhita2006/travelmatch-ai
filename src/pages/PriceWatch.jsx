import React, { useEffect, useState, useCallback } from 'react';
import * as db from '../lib/data.js';
import { searchTrip } from '../lib/search.js';
import { summarize } from '../engine/optimize.js';
import { trendOf, targetStatus, simulateMove } from '../engine/pricewatch.js';
import { fmt, clock, nice } from '../lib/util.js';
import { Badge, Notice, Spark } from '../components/ui.jsx';

export default function PriceWatch({ user, dna, say }) {
  const [alerts, setAlerts] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState('');
  const load = useCallback(async () => { try { setErr(''); setAlerts(await db.listAlerts()); } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { load(); }, [user, load]);

  const act = (id, fn) => async () => { setBusy(id); setErr(''); try { await fn(); await load(); } catch (e) { setErr(e.message); } finally { setBusy(''); } };
  const mark = async (a, price) => { if (price <= a.target_price_usd && !a.triggered_at) { await db.updateAlert(a.id, { triggered_at: new Date().toISOString() }); say('Target price reached (shown here only; no notification is sent).'); } };
  const check = a => act(a.id, async () => {
    const p = db.tripParams(a.trips), t = await searchTrip(p, { prefs: p.prefs, dna }, { signedIn: db.isCloud() });
    const pkg = t.packages.find(k => k.id === a.strategy) || t.packages.find(k => k.id === 'value'), price = summarize(t, pkg.sel).total;
    await db.addSnapshot(a.id, price, t.source, false); await mark(a, price);
    say(t.source === 'demo' ? 'Checked. Demo prices do not move by themselves; try “Simulate market move”.' : 'Checked with live data.');
  });
  const sim = a => act(a.id, async () => {
    const snaps = a.price_snapshots || [], last = [...snaps].sort((x, y) => new Date(y.recorded_at) - new Date(x.recorded_at))[0], price = simulateMove(+last.price_usd, a.id, snaps.length);
    await db.addSnapshot(a.id, price, 'demo', true); await mark(a, price);
  });

  return <section className="sec grid"><h2>Price watch</h2>
    <Notice>Prices are re-checked only when you press “Check now”. No background monitoring, no email or push notifications. Alerts are saved in {db.where()}.</Notice>
    {err && <Notice kind="err">{err}</Notice>}
    {alerts === null && !err && <p className="mute">Loading…</p>}
    {alerts?.length === 0 && <Notice>No alerts yet. Open a plan and use “Watch this plan”.</Notice>}
    {alerts?.map(a => { const snaps = [...(a.price_snapshots || [])].sort((x, y) => new Date(x.recorded_at) - new Date(y.recorded_at)), tr = trendOf(snaps), last = tr.last, st = last != null ? targetStatus(+a.target_price_usd, last) : null;
      return <div className="card grid" key={a.id}>
        <div className="row sp"><div><h3 style={{ margin: 0 }}>{a.trips?.title}</h3><div className="small mute">{nice(a.trips?.origin)} → {nice(a.trips?.destination)} · plan “{a.strategy}” · target {fmt(a.target_price_usd)}</div></div>
          <div style={{ textAlign: 'right' }}><div className="big">{last != null ? fmt(last) : '–'}</div>{st && <div className={'small ' + (st.met ? 'good' : 'mute')}>{st.met ? 'Target reached' : `${fmt(st.gap)} above target`}</div>}</div></div>
        <div className="row"><Spark values={snaps.map(x => +x.price_usd)} /><div className="small mute">{tr.direction === 'insufficient' ? 'Only one price recorded so far.' : `Trend: ${tr.direction} (${(tr.pct * 100).toFixed(1)}% since first check). Low ${fmt(tr.min)}, high ${fmt(tr.max)}.`}</div></div>
        <ul className="tight small">{[...snaps].reverse().slice(0, 5).map(x => <li key={x.id}>{fmt(x.price_usd)} · {clock(x.recorded_at)} · <Badge src={x.data_source} />{x.simulated && <span className="badge b-demo" style={{ marginLeft: 4 }}>Simulated</span>}</li>)}</ul>
        <div className="row"><button className="btn sm" disabled={busy === a.id} onClick={check(a)}>Check now</button>
          <button className="btn sec sm" disabled={busy === a.id || !snaps.length} onClick={sim(a)} title="Demo only: records a made-up price move, clearly marked Simulated">Simulate market move (demo)</button>
          <button className="btn sec sm" onClick={act(a.id, () => db.deleteAlert(a.id))}>Delete</button></div>
      </div>; })}
  </section>;
}
