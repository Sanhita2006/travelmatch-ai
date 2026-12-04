import React, { useState, useEffect, useMemo, useCallback } from 'react';
import * as db from '../lib/data.js';
import { analyzeGroup, groupPlan, GROUP_ACTS } from '../engine/group.js';
import { CITIES } from '../data/demo.js';
import { fmt, addDays, cleanText } from '../lib/util.js';
import { Field, Chips, Notice, Bar, Badge } from '../components/ui.jsx';

const blank = (name = '') => ({ name, budget: 1500, dest: '', dep: addDays(40), ret: addDays(48), hotelMin: 0, activities: [], comfort: 3 });
const EXAMPLE = [
  { name: 'Aisha', budget: 1400, dest: 'Bali, Bangkok', dep: addDays(40), ret: addDays(50), hotelMin: 4, activities: ['culture', 'eco'], comfort: 3 },
  { name: 'Ben', budget: 2200, dest: 'Bali, Tokyo', dep: addDays(42), ret: addDays(52), hotelMin: 3.5, activities: ['adventure', 'culture'], comfort: 4 },
  { name: 'Chen', budget: 1000, dest: 'Bangkok, Bali', dep: addDays(41), ret: addDays(48), hotelMin: 0, activities: ['culture'], comfort: 2 }
];
const toEngine = m => ({ ...m, destinations: String(m.dest || '').split(',').map(s => cleanText(s, 60)).filter(Boolean).slice(0, 5) });

export default function Group({ user, dna, say }) {
  const [members, setMembers] = useState(EXAMPLE), [name, setName] = useState('My group'), [saved, setSaved] = useState([]), [gid, setGid] = useState(null), [err, setErr] = useState('');
  const eng = useMemo(() => members.map(toEngine), [members]);
  const a = useMemo(() => analyzeGroup(eng), [eng]);
  const plan = useMemo(() => (a.ready ? groupPlan(eng, a, { dna }) : null), [eng, a, dna]);
  const upd = (i, k, v) => setMembers(members.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  const loadList = useCallback(async () => { try { setSaved(await db.listGroups()); } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { loadList(); }, [user, loadList]);

  const save = async () => {
    setErr('');
    try {
      let id = gid;
      if (!id) { id = (await db.createGroup(name)).id; setGid(id); }
      const ids = [];
      for (const m of eng) ids.push(await db.saveMember(id, { ...m, budget: +m.budget }));
      setMembers(members.map((m, i) => ({ ...m, id: ids[i] }))); say('Group saved.'); loadList();
    } catch (e) { setErr(e.message); }
  };
  const load = async g => {
    try { const ms = await db.loadGroupMembers(g.id); setMembers(ms.map(m => ({ ...m, dest: (m.destinations || []).join(', ') }))); setName(g.name); setGid(g.id); say('Group loaded.'); }
    catch (e) { setErr(e.message); }
  };

  return <section className="sec grid"><h2>Group travel optimizer</h2>
    <p className="mute">Enter each person's budget, dates, destinations and tastes. We find the best compromise and show how happy each person would be.</p>
    <Notice>The example group below is editable sample data. Saved groups go to {db.where()}.</Notice>
    {err && <Notice kind="err">{err}</Notice>}
    <div className="grid g2">{members.map((m, i) => <div className="card grid" key={i}>
      <div className="row sp"><b>Member {i + 1}</b>{members.length > 2 && <button className="btn sec sm" onClick={async () => { if (m.id) { try { await db.deleteMember(m.id); } catch (e) { setErr(e.message); } } setMembers(members.filter((_, j) => j !== i)); }}>Remove</button>}</div>
      <Field label="Name"><input value={m.name} maxLength={60} onChange={e => upd(i, 'name', e.target.value)} /></Field>
      <div className="grid g2"><Field label="Budget per person (USD)"><input type="number" min="1" value={m.budget} onChange={e => upd(i, 'budget', +e.target.value)} /></Field>
        <Field label="Comfort level (1-5)"><input type="number" min="1" max="5" value={m.comfort} onChange={e => upd(i, 'comfort', Math.min(5, Math.max(1, +e.target.value || 3)))} /></Field>
        <Field label="Free from"><input type="date" value={m.dep} onChange={e => upd(i, 'dep', e.target.value)} /></Field>
        <Field label="Free until"><input type="date" value={m.ret} onChange={e => upd(i, 'ret', e.target.value)} /></Field></div>
      <Field label="Destinations in order of preference (comma separated)"><input list="gcities" value={m.dest} onChange={e => upd(i, 'dest', e.target.value)} /></Field>
      <Field label="Minimum hotel rating"><select value={m.hotelMin} onChange={e => upd(i, 'hotelMin', +e.target.value)}>{[0, 3, 3.5, 4, 4.5].map(v => <option key={v} value={v}>{v ? v + '+' : 'Any'}</option>)}</select></Field>
      <Field label="Activities"><Chips options={GROUP_ACTS} value={m.activities} onChange={v => upd(i, 'activities', v)} /></Field>
    </div>)}</div>
    <datalist id="gcities">{CITIES.map(c => <option key={c} value={c} />)}</datalist>
    <div className="row">{members.length < 8 && <button className="btn sec" onClick={() => setMembers([...members, blank('Member ' + (members.length + 1))])}>Add member</button>}
<input style={{ maxWidth: 200 }} value={name} maxLength={100} onChange={e => setName(e.target.value)} aria-label="Group name" /><button className="btn" onClick={save}>Save group</button></div>

    {a.ready && plan && <div className="grid">
      <div className="card"><div className="row sp"><div><div className="small mute">Group compatibility</div><div className="big">{a.compatibility}/100</div></div>
        <div className="small mute" style={{ maxWidth: 420 }}>Average of date overlap, destination votes, budget spread, comfort spread and shared activities.</div></div>
        {a.conflicts.length === 0 ? <p className="good small">No conflicts found.</p> : <ul className="tight small">{a.conflicts.map((c, i) => <li key={i}><b className={c.severity === 'high' ? 'bad' : ''}>{c.type} ({c.severity}):</b> {c.text}</li>)}</ul>}</div>
      <div className="card"><h3>Best compromise: {plan.params.to}</h3>
        <div className="small mute">{plan.params.dep} to {plan.params.ret} · {plan.params.travelers} people · {fmt(plan.summary.total)} total, {fmt(plan.perPerson)} each · <Badge src="demo" /> prices</div>
        <ul className="tight small">{plan.summary.items.map(o => <li key={o.cat + o.id}>{o.name} ({fmt(o.price)})</li>)}</ul>
        <b>Satisfaction (0-100)</b>
        {plan.rows.map(r => <div key={r.name} style={{ margin: '8px 0' }}><div className="row sp small"><span>{r.name}</span><span>{r.score}</span></div><Bar value={r.score / 100} /></div>)}
        <div className="small mute">Average {plan.avg}, lowest {plan.min}.</div>
        <ul className="tight small">{plan.why.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
    </div>}

    {saved.length > 0 && <div className="card"><b>Saved groups</b>{saved.map(g => <div className="row sp small" key={g.id} style={{ marginTop: 8 }}><span>{g.name}</span>
      <span className="row"><button className="btn sec sm" onClick={() => load(g)}>Load</button><button className="btn sec sm" onClick={async () => { try { await db.deleteGroup(g.id); if (gid === g.id) setGid(null); loadList(); } catch (e) { setErr(e.message); } }}>Delete</button></span></div>)}</div>}
  </section>;
}
