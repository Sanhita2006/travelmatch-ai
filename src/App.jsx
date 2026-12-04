import React, { useState, useEffect, useCallback, useMemo } from 'react';
import * as db from './lib/db.js';
import * as data from './lib/data.js';
import * as local from './lib/local.js';
import { searchTrip } from './lib/search.js';
import { formError, defaultParams } from './lib/util.js';
import { EMPTY_DNA } from './engine/optimize.js';
import Home from './pages/Home.jsx';
import Results from './pages/Results.jsx';
import Account from './pages/Account.jsx';
import MyTrips from './pages/MyTrips.jsx';
import PriceWatch from './pages/PriceWatch.jsx';
import Group from './pages/Group.jsx';
import Destination from './pages/Destination.jsx';
import { Notice, Mark } from './components/ui.jsx';

const NAV = [['home', 'Plan a Journey'], ['trips', 'My trips'], ['watch', 'Price watch'], ['groups', 'Group'], ['dest', 'Destinations'], ['account', 'Account']];

export default function App() {
  const [page, setPage] = useState('home');
  const [user, setUser] = useState(null);
  const [dna, setDna] = useState({ ...EMPTY_DNA });
  const [profile, setProfile] = useState(null);
  const [trip, setTrip] = useState(null);
  const [form, setForm] = useState(defaultParams);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [destQuery, setDestQuery] = useState('Bali');
  const [epoch, setEpoch] = useState(0); // bumps when the local demo profile changes
  data.setCloud(!!user); // route saves to Supabase when signed in, otherwise to the local demo store

  const say = useCallback(m => { setToast(m); setTimeout(() => setToast(''), 3500); }, []);

  useEffect(() => {
    let off = () => {};
    db.auth.current().then(setUser).catch(() => {});
    off = db.auth.onChange(setUser);
    return off;
  }, []);
  useEffect(() => {
    if (user) {
      db.getDna().then(setDna).catch(() => {});
      db.getProfile().then(setProfile).catch(() => {});
    } else {
      const p = local.activeProfile();
      setDna(p.dna); setProfile({ display_name: p.name, home_city: p.home });
    }
  }, [user, epoch]);

  const go = p => { setPage(p); window.scrollTo(0, 0); };

  const search = useCallback(async p => {
    const err = formError(p);
    if (err) { setError(err); return false; }
    setError(''); setBusy(true); setForm(p);
    try {
      const t = await searchTrip(p, { prefs: p.prefs, dna }, { signedIn: !!user });
      setTrip(t); setPage('results'); window.scrollTo(0, 0); return true;
    } catch (e) { setError('Search failed: ' + e.message); return false; }
    finally { setBusy(false); }
  }, [dna, user]);

  const shared = { user, dna, setDna, profile, setProfile, say, go, dbOn: db.dbEnabled, refreshLocal: () => setEpoch(e => e + 1) };
  const view = useMemo(() => {
    switch (page) {
      case 'results': return trip ? <Results {...shared} trip={trip} search={search} busy={busy} openDest={c => { setDestQuery(c); go('dest'); }} /> : null;
      case 'trips': return <MyTrips {...shared} search={search} setForm={setForm} />;
      case 'watch': return <PriceWatch {...shared} />;
      case 'groups': return <Group {...shared} />;
      case 'dest': return <Destination {...shared} query={destQuery} setQuery={setDestQuery} form={form} />;
      case 'account': return <Account {...shared} setUser={setUser} />;
      default: return <Home {...shared} form={form} setForm={setForm} search={search} busy={busy} error={error} />;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, trip, user, dna, profile, busy, error, form, destQuery, search]);

  return (
    <>
      <header className="nav"><div className="in">
        <button className="logo" onClick={() => go('home')} aria-label="Virtual Travel Agent, powered by TravelMatch AI: home"><Mark /><span><b>Virtual Travel Agent</b><small>Powered by TravelMatch AI</small></span></button>
        <nav className="links" aria-label="Main">
          {NAV.map(([k, l]) => <button key={k} className={'nl' + (page === k || (k === 'home' && page === 'results') ? ' on' : '')} onClick={() => go(k)}>{k === 'account' && user ? 'Account ✓' : l}</button>)}
        </nav>
        <button className="btn sm navcta" onClick={() => go('home')}>Plan Your Journey</button>
      </div></header>
      <main className="wrap">{view || <section className="sec grid"><Notice>No search yet.</Notice><div><button className="btn" onClick={() => go('home')}>Plan a journey</button></div></section>}</main>
      <footer className="wrap foot">
        Hackathon prototype. No real bookings or payments. Hotels, transport and activities are demo data; flights are live only when the server has Amadeus test keys. Demo trips are stored in this browser.
      </footer>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
