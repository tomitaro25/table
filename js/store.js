/** Table — tot ce se salvează pe dispozitiv (localStorage, prefix „table_”). Datele se verifică la fiecare citire. */
(function () {
  'use strict';
  const V = 'table_', mem = new Map();
  // Cu localStorage blocat sau plin, aplicația merge mai departe din memorie, până la închidere
  const LS = {
    get(k) { if (mem.has(k)) return mem.get(k); try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); mem.delete(k); return true; } catch { mem.set(k, v); return false; } },
    del(k) { mem.delete(k); try { localStorage.removeItem(k); } catch { /* blocat */ } },
    keys() { let l = []; try { l = Object.keys(localStorage); } catch { /* blocat */ } return [...new Set(l.concat([...mem.keys()]))].filter(k => k.startsWith(V)); },
  };
  let warned = false;
  const read = k => { try { return JSON.parse(LS.get(V + k)); } catch { return null; } };
  const write = (k, v) => {
    if (LS.set(V + k, JSON.stringify(v))) return true;
    if (!warned) { warned = true; const tell = () => window.toast('Nu pot salva pe acest dispozitiv: spațiul e plin sau blocat de browser. Progresul nou se pierde la închidere.'); if (typeof window.toast === 'function') tell(); else addEventListener('load', tell); }
    return false;
  };
  const day = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => day(new Date()), addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return day(d); };

  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x), has = (l, x) => l.includes(x);
  const int = (x, lo, hi, d) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d), BIG = 1e7;
  const KEY = /^[a-f0-9]{32}$/, ID = /^[\w-]{1,40}$/, DATE = /^\d{4}-\d\d-\d\d$/, EV = /^([ornqdtp]|m)[\d.,]{0,40}$/;
  const pick = (o, f) => { const r = {}; if (obj(o)) for (const k of Object.keys(o)) { const v = f(k, o[k]); if (v !== undefined) r[k] = v; } return r; };
  const OPT = { theme: ['auto', 'light', 'dark'], board: ['albastru', 'lemn', 'relief'], level: [1, 2, 3, 4, 5], len: [1, 3, 5, 7], mode: ['ai', '2', 'net'], cube: [true, false], sound: [true, false], nums: [true, false], fast: [true, false], auto: [true, false] };
  const DEF = { theme: 'auto', board: 'albastru', level: 2, len: 3, mode: 'ai', cube: false, sound: true, nums: true, fast: false, auto: false, name: '' };
  /** Un meci salvat, fără câmpuri necunoscute, sau null. */
  function cleanGame(g) {
    if (!obj(g) || !ID.test(g.id || '') || !has(OPT.len, g.len) || !has(OPT.mode, g.mode) || (g.mode === 'ai' && !has(OPT.level, g.level)) || !Array.isArray(g.log) || g.log.length > 6000 || !g.log.every(e => typeof e === 'string' && EV.test(e))) return null;
    const r = { id: g.id, mode: g.mode, len: g.len, cube: g.cube === true, log: g.log, date: int(g.date, 0, 8e15, 0), hints: int(g.hints, 0, BIG, 0) }; if (g.mode === 'ai') r.level = g.level;
    if (g.mode === 'net') { r.foe = Online.name(g.foe); if (Online.CODE.test(g.code) && KEY.test(g.key)) Object.assign(r, { code: g.code, key: g.key, round: int(g.round, 0, 99999, 0) }); }
    if (Array.isArray(g.score) && g.score.length === 2) r.score = g.score.map(x => int(x, 0, 999, 0)); if (has([0, 1], g.winner)) r.winner = g.winner; r.mart = int(g.mart, 0, 99, 0);
    if (Array.isArray(g.an) && g.an.length === g.log.length && g.an.every(x => x === null || (obj(x) && Number.isFinite(x.c === undefined ? 0 : x.c) && Number.isFinite(x.l === undefined ? 0 : x.l) && (x.b === undefined || (typeof x.b === 'string' && EV.test(x.b)))))) r.an = g.an;
    return r;
  }
  const dice = o => ({ n: int(o && o.n, 0, BIG, 0), d: int(o && o.d, 0, BIG, 0), s: int(o && o.s, 0, BIG * 12, 0) });
  const CLEAN = {
    settings: o => pick(o, (k, v) => (k === 'name' ? Online.name(v) : OPT[k] && has(OPT[k], v) ? v : undefined)),
    base: o => pick(o, (k, v) => (/^[12345]$/.test(k) && obj(v) ? { w: int(v.w, 0, BIG, 0), l: int(v.l, 0, BIG, 0), m: int(v.m, 0, BIG, 0) } : undefined)),
    lessons: o => pick(o, k => (ID.test(k) ? 1 : undefined)),
    cards: o => pick(o, (k, c) => (ID.test(k) && obj(c) && DATE.test(c.due) ? { n: int(c.n, 0, 99, 0), due: c.due } : undefined)),
    days: o => pick(o, (k, v) => (DATE.test(k) ? int(v, 0, BIG, 0) : undefined)),
    rooms: o => pick(o, (k, v) => (Online.CODE.test(k) && KEY.test(v) ? v : undefined)),
    dice: o => ({ me: dice(obj(o) && o.me), ai: dice(obj(o) && o.ai) }),
  };
  const sec = k => CLEAN[k](read(k));

  const S = {
    today, addDays,
    get settings() { return Object.assign({}, DEF, sec('settings')); }, set(o) { write('settings', Object.assign(S.settings, o)); },
    get current() { return cleanGame(read('current')); }, set current(g) { if (g) write('current', g); else LS.del(V + 'current'); },
    get games() { const l = read('games'); return (Array.isArray(l) ? l : []).map(cleanGame).filter(Boolean); },
    /** Totalurile pe adversari: { nivel: { w, l, m (marțuri date) } } — din meciurile ieșite din listă. */
    get base() { return sec('base'); },
    drop(g, b) { if (g.mode === 'ai' && g.winner !== undefined) { const x = b[g.level] || (b[g.level] = { w: 0, l: 0, m: 0 }); x[g.winner ? 'l' : 'w']++; x.m += g.mart; } },
    saveGame(g) { const l = S.games, i = l.findIndex(x => x.id === g.id); if (i >= 0) l[i] = g; else l.unshift(g); if (l.length > 60) { const b = S.base; while (l.length > 60) S.drop(l.pop(), b); write('base', b); } write('games', l); },
    totals() { const b = S.base; S.games.forEach(g => S.drop(g, b)); return b; },
    /** Secretul locului meu dintr-o cameră online; același la reintrarea pe link. */
    room(code) { const r = sec('rooms'); if (r[code]) return r[code]; const l = Object.entries(r).slice(-19); l.push([code, Online.newKey()]); write('rooms', Object.fromEntries(l)); return l[l.length - 1][1]; },
    get lessons() { return sec('lessons'); }, lessonDone(id) { const l = S.lessons; l[id] = 1; write('lessons', l); S.active(); },
    get cards() { return sec('cards'); },
    grade(id, ok) { const a = S.cards, c = a[id] || { n: 0 }, STEP = [1, 3, 7, 16, 35, 80]; if (ok) { c.due = addDays(STEP[Math.min(c.n, 5)]); c.n++; } else { c.n = 0; c.due = today(); } a[id] = c; write('cards', a); S.active(); return c; },
    isDue: c => !!c && c.due <= today(),
    get dice() { return sec('dice'); }, rolled(who, a, b) { const d = S.dice, x = d[who]; x.n++; x.s += a === b ? 4 * a : a + b; if (a === b) x.d++; write('dice', d); },
    get days() { return sec('days'); }, active() { const d = S.days, t = today(); d[t] = (d[t] || 0) + 1; write('days', d); },
    streak() { const d = S.days; let n = 0, i = d[today()] ? 0 : -1; while (d[addDays(i)]) { n++; i--; } return n; },

    backup() { const data = {}; for (const k of LS.keys()) data[k.slice(V.length)] = read(k.slice(V.length)); return JSON.stringify({ app: 'table', v: 1, date: today(), data }, null, 1); },
    /** Verifică tot înainte să scrie ceva, apoi înlocuiește progresul. Dacă nu încape, pune la loc ce era. */
    restore(txt) {
      let j; try { j = JSON.parse(txt); } catch { return false; } if (!obj(j) || j.app !== 'table' || !obj(j.data)) return false;
      const d = j.data, out = {}, good = g => { const c = cleanGame(g); try { new Match(c, c.log); return c; } catch { return null; } };
      for (const k of Object.keys(CLEAN)) if (d[k]) { if (!obj(d[k])) return false; out[k] = CLEAN[k](d[k]); }
      if (d.games) { if (!Array.isArray(d.games)) return false; out.games = d.games.map(good); if (out.games.includes(null)) return false; }
      if (d.current && !(out.current = good(d.current))) return false; if (!Object.keys(out).length) return false;
      const old = LS.keys().map(k => [k, LS.get(k)]); LS.keys().forEach(k => { if (k !== V + 'settings') LS.del(k); });
      if (Object.keys(out).every(k => write(k, out[k]))) return true;
      LS.keys().forEach(LS.del); old.forEach(([k, v]) => LS.set(k, v)); return false;
    },
    wipe() { LS.keys().forEach(LS.del); },
  };
  window.Store = S;
})();
