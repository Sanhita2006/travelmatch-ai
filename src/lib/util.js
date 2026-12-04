export const fmt = n => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
export const hash = s => [...String(s).toLowerCase()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const hm = h => { const m = Math.round(h * 60); return m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m} min`; };
export const iso = d => d.toISOString().slice(0, 10);
export const addDays = (n, from = new Date()) => { const d = new Date(from); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const nice = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const median = arr => { const a = [...arr].sort((x, y) => x - y); const m = a.length >> 1; return a.length ? (a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2) : 0; };
export const rt = r => (r == null ? '–' : Number(r).toFixed(1));
export const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const timeAgo = iso => {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago';
  if (s < 86400) return Math.round(s / 3600) + ' h ago'; return Math.round(s / 86400) + ' d ago';
};
export const clock = iso => { try { return new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return iso; } };

// ---------- input validation (used by forms; the database re-checks everything) ----------
export const formError = p => {
  if (!p.from || !p.to) return 'Enter an origin and a destination.';
  if (p.from.trim().toLowerCase() === p.to.trim().toLowerCase()) return 'Origin and destination must differ.';
  if (p.from.length > 80 || p.to.length > 80) return 'City names must be under 80 characters.';
  if (!p.dep || !p.ret || p.ret <= p.dep) return 'Return date must be after departure.';
  if (!(p.travelers >= 1 && p.travelers <= 9)) return 'Travelers must be between 1 and 9.';
  if (!(p.budget >= 100 && p.budget <= 1000000)) return 'Budget must be between $100 and $1,000,000.';
  return '';
};
export const cleanText = (s, max = 120) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
export const validEmail = s => /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(s || '');

export const defaultParams = () => ({ from: 'Delhi', to: 'Bali', dep: addDays(30), ret: addDays(37), travelers: 2, budget: 2500, prefs: [] });
