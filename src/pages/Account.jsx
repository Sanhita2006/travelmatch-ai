import React, { useState, useEffect } from 'react';
import * as cloud from '../lib/db.js';
import * as data from '../lib/data.js';
import * as local from '../lib/local.js';
import { validEmail, cleanText } from '../lib/util.js';
import { DNA_TYPES } from '../engine/optimize.js';
import { PREFS } from '../data/demo.js';
import { Field, Chips, Notice } from '../components/ui.jsx';

export default function Account({ user, setUser, dna, setDna, profile, setProfile, say, dbOn, refreshLocal }) {
  const [mode, setMode] = useState('in'), [email, setEmail] = useState(''), [pw, setPw] = useState(''), [name, setName] = useState('');
  const [err, setErr] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const [loc, setLoc] = useState(dna), [home, setHome] = useState(profile?.home_city || ''), [airlines, setAirlines] = useState((dna.airlines || []).join(', '));
  const [newName, setNewName] = useState('');
  useEffect(() => { setLoc(dna); setAirlines((dna.airlines || []).join(', ')); }, [dna]);
  useEffect(() => { setHome(profile?.home_city || ''); }, [profile]);

  const demo = !user, profiles = demo ? local.listProfiles() : [], active = demo ? local.activeProfile() : null;

  const submit = async e => {
    e.preventDefault(); setErr(''); setMsg('');
    if (!validEmail(email)) return setErr('Enter a valid email address.');
    if (pw.length < 8) return setErr('Password must be at least 8 characters.');
    setBusy(true);
    try {
      if (mode === 'up') { const r = await cloud.auth.signUp(email, pw, name || email.split('@')[0]); if (r.needsConfirm) setMsg('Account created. Check your email and click the confirmation link, then sign in.'); else setUser(r.user); }
      else setUser(await cloud.auth.signIn(email, pw));
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const saveDna = async () => {
    setErr('');
    const d = { ...loc, airlines: airlines.split(',').map(s => cleanText(s, 40)).filter(Boolean) };
    try {
      await data.saveDna(d); setDna(d);
      if (home !== (profile?.home_city || '')) { await data.saveProfile({ display_name: profile?.display_name, home_city: home }); setProfile({ ...profile, home_city: home }); }
      say('Travel DNA saved to ' + data.where() + '.');
    } catch (x) { setErr(x.message); }
  };
  const set = (k, v) => setLoc({ ...loc, [k]: v });
  const act = fn => () => { fn(); refreshLocal(); };

  return (
    <section className="sec grid">
      <h2>Account and Travel DNA</h2>
      <div className="grid g2">
        <div className="card grid">
          {demo ? <>
            <div><h3>Demo profile</h3>
              <p className="small mute">No sign-in needed. Profiles, trips, bookings, price alerts and groups are saved in this browser only (localStorage). Switch profiles to keep separate sets of trips and Travel DNA.</p>
              {!local.isPersistent() && <Notice kind="err">This browser is blocking storage, so demo data will be lost when you close the tab.</Notice>}</div>
            <div className="chips" role="radiogroup" aria-label="Demo profiles">
              {profiles.map(p => <button key={p.id} role="radio" aria-checked={p.id === active.id} className={'chip' + (p.id === active.id ? ' on' : '')} onClick={act(() => local.switchProfile(p.id))}>{p.name} · {p.trips} trip{p.trips === 1 ? '' : 's'}</button>)}
            </div>
            <div className="row">
              <input style={{ maxWidth: 200 }} placeholder="New profile name" value={newName} maxLength={80} onChange={e => setNewName(e.target.value)} aria-label="New profile name" />
              <button className="btn sm" disabled={!newName.trim()} onClick={act(() => { local.addProfile(newName); setNewName(''); say('Profile created and selected.'); })}>Add profile</button>
            </div>
            <div className="row">
              <button className="btn sec sm" onClick={act(() => { const n = prompt('Rename profile', active.name); if (n) local.renameProfile(active.id, n); })}>Rename</button>
              <button className="btn sec sm" disabled={profiles.length < 2} title={profiles.length < 2 ? 'You need at least one profile.' : ''} onClick={act(() => { if (confirm(`Delete profile “${active.name}” and everything saved in it?`)) local.deleteProfile(active.id); })}>Delete profile</button>
              <button className="btn sec sm" onClick={act(() => { if (confirm('Erase ALL demo profiles and data in this browser?')) { local.resetAll(); say('Demo data erased.'); } })}>Erase all demo data</button>
            </div>
          </> : <>
            <h3>Signed in</h3><p>{user.email}</p><p className="small mute">Your trips, alerts, bookings and Travel DNA are saved to your Supabase account.</p>
            <div><button className="btn sec" onClick={async () => { await cloud.auth.signOut(); setUser(null); say('Signed out. Back to the local demo profile.'); }}>Sign out</button></div>
          </>}
          {demo && <details className="small" open={!dbOn}>
            <summary style={{ cursor: 'pointer', color: 'var(--cyan)' }}>Optional: sync to a Supabase account</summary>
            {dbOn ? <form className="grid" onSubmit={submit} style={{ marginTop: 12 }}>
              <p className="mute">Signing in switches saving from this browser to your account. Demo data stays here and is not copied over.</p>
              {mode === 'up' && <Field label="Display name"><input value={name} maxLength={80} onChange={e => setName(e.target.value)} /></Field>}
              <Field label="Email"><input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></Field>
              <Field label="Password (8+ characters)"><input type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} /></Field>
              {err && <Notice kind="err">{err}</Notice>}{msg && <Notice>{msg}</Notice>}
              <div className="row"><button className="btn" disabled={busy}>{mode === 'in' ? 'Sign in' : 'Sign up'}</button>
                <button type="button" className="btn sec" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(''); }}>{mode === 'in' ? 'Need an account?' : 'Have an account?'}</button></div>
            </form> : <div style={{ marginTop: 10 }}>
              <p className="mute">No Supabase keys were found, so everything runs in local demo mode, which is fully usable. To add real accounts: copy <code>.env.example</code> to <code>.env</code>, fill in <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, run <code>supabase/schema.sql</code> in the Supabase SQL editor, then restart <code>npm run dev</code>. Full steps are in the README.</p>
            </div>}
          </details>}
        </div>

        <div className="card grid">
          <h3>Travel DNA {demo && <span className="badge b-demo">This browser</span>}</h3>
          <p className="small mute">Tells the optimizer who you are. It changes the scoring weights for every strategy.</p>
          <Field label="Traveler type (up to 3)"><Chips options={Object.entries(DNA_TYPES).map(([k, v]) => [k, v.label])} value={loc.types} max={3} onChange={v => set('types', v)} /></Field>
          <div className="row"><label className="row" style={{ margin: 0 }}><input type="checkbox" style={{ width: 'auto' }} checked={loc.nonstop} onChange={e => set('nonstop', e.target.checked)} /> Non-stop flights only</label>
            <label className="row" style={{ margin: 0 }}><input type="checkbox" style={{ width: 'auto' }} checked={loc.flexible} onChange={e => set('flexible', e.target.checked)} /> Flexible cancellation</label></div>
          <div className="grid g2">
            <Field label="Minimum hotel rating"><select value={loc.minHotelRating} onChange={e => set('minHotelRating', +e.target.value)}>{[0, 3, 3.5, 4, 4.5].map(v => <option key={v} value={v}>{v ? v + '+' : 'Any'}</option>)}</select></Field>
            <Field label="Max travel hours (optional)"><input type="number" min="1" max="60" value={loc.maxHours || ''} onChange={e => set('maxHours', e.target.value ? +e.target.value : null)} /></Field>
          </div>
          <Field label="Preferred airlines (comma separated)"><input value={airlines} onChange={e => setAirlines(e.target.value)} maxLength={200} /></Field>
          <Field label="Hotel preferences"><Chips options={PREFS.filter(p => ['central', 'family', 'eco', 'comfort'].includes(p[0]))} value={loc.hotelPrefs} onChange={v => set('hotelPrefs', v)} /></Field>
          <Field label="Accessibility"><Chips options={[['access', 'Step-free access']]} value={loc.access} onChange={v => set('access', v)} /></Field>
          <Field label="Home city (optional)"><input value={home} maxLength={80} onChange={e => setHome(e.target.value)} /></Field>
          {err && !demo && <Notice kind="err">{err}</Notice>}
          <button className="btn acc" onClick={saveDna}>Save Travel DNA</button>
        </div>
      </div>
    </section>
  );
}
