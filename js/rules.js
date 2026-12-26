/**
 * Table — regulile. Fără nimic de interfață, ca să poată fi folosite și pentru jocul online.
 *
 * Poziția: [a, b], câte un vector de 25 pentru fiecare jucător, văzut din partea LUI:
 * indicele 0–23 = punctele 1–24 (casa lui e 1–6), indicele 24 = bara. Ce lipsește până la 15 a fost scos.
 * Punctul i al unui jucător e punctul 23 − i al celuilalt.
 */
(function (root) {
  'use strict';
  const BAR = 24, START = [0, 0, 0, 0, 0, 5, 0, 3, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0];
  const start = () => [START.slice(), START.slice()];
  const clone = p => [p[0].slice(), p[1].slice()];
  const off = b => { let s = 15; for (let i = 0; i < 25; i++) s -= b[i]; return s; };
  const pips = b => { let s = 0; for (let i = 0; i < 25; i++) s += b[i] * (i + 1); return s; };
  const rear = b => { let i = 24; while (i >= 0 && !b[i]) i--; return i; };
  /** Mai pot piesele să se lovească? */
  const contact = p => rear(p[0]) + rear(p[1]) >= 23;
  const key = p => p[0].join() + '|' + p[1].join();

  /** Poate muta piesa de pe `from` cu zarul `d`? Întoarce ținta (−1 = scoasă) sau null. */
  function target(p, s, from, d) {
    const m = p[s], o = p[1 - s];
    if (!m[from] || (m[BAR] && from !== BAR)) return null;
    const t = from - d;
    if (t >= 0) return o[23 - t] > 1 ? null : t;
    const r = rear(m); if (r > 5) return null;
    return t === -1 || r === from ? -1 : null;
  }
  /** Face un pas direct pe poziția dată. Întoarce { from, die, to, hit }. */
  function push(p, s, from, d) {
    const to = target(p, s, from, d); if (to === null) return null;
    const m = p[s], o = p[1 - s]; let hit = false; m[from]--;
    if (to >= 0) { m[to]++; if (o[23 - to] === 1) { o[23 - to] = 0; o[BAR]++; hit = true; } }
    return { from, die: d, to, hit };
  }
  function pull(p, s, x) { const m = p[s], o = p[1 - s]; if (x.to >= 0) { m[x.to]--; if (x.hit) { o[BAR]--; o[23 - x.to] = 1; } } m[x.from]++; }

  /** Câte zaruri din cele rămase se mai pot juca, în cel mai bun caz. */
  function depth(p, s, dice) {
    if (!dice.length) return 0; let best = 0;
    const same = dice.every(d => d === dice[0]);
    for (let k = 0; k < (same ? 1 : dice.length); k++) {
      const d = dice[k], rest = dice.slice(); rest.splice(k, 1);
      for (let i = p[s][BAR] ? BAR : 23; i >= 0; i--) {
        const x = push(p, s, i, d); if (x) { const n = 1 + depth(p, s, rest); pull(p, s, x); if (n > best) best = n; if (best === dice.length) return best; }
        if (i === BAR) break;
      }
    }
    return best;
  }
  /** Pașii permiși acum: se joacă toate zarurile care se pot juca, iar dacă merge doar unul, cel mare. */
  function steps(p, s, dice) {
    const need = depth(p, s, dice), out = []; if (!need) return out;
    for (const d of new Set(dice)) {
      const rest = dice.slice(); rest.splice(rest.indexOf(d), 1);
      for (let i = p[s][BAR] ? BAR : 23; i >= 0; i--) {
        const x = push(p, s, i, d); if (x) { const n = 1 + depth(p, s, rest); pull(p, s, x); if (n === need) out.push(x); }
        if (i === BAR) break;
      }
    }
    if (need === 1 && dice.length === 2 && dice[0] !== dice[1]) { const hi = Math.max(...dice); if (out.some(x => x.die === hi)) return out.filter(x => x.die === hi); }
    return out;
  }
  const expand = (a, b) => (a === b ? [a, a, a, a] : [Math.max(a, b), Math.min(a, b)]);

  /** Toate felurile de a juca o aruncare, câte unul pentru fiecare poziție finală: [{ pos, steps }]. */
  function plays(p, s, a, b) {
    let best = 0, seen = new Map(); const q = clone(p), dbl = a === b;
    const rec = (dice, k, from, path) => {
      let any = false;
      if (k < dice.length) {
        const m = q[s], bar = m[BAR];
        for (let i = bar ? BAR : from; i >= 0; i--) {
          const x = push(q, s, i, dice[k]);
          if (x) { any = true; path.push(x); rec(dice, k + 1, dbl ? (m[BAR] ? BAR : i === BAR ? 23 : i) : 23, path); path.pop(); pull(q, s, x); }
          if (i === BAR) break;
        }
      }
      if (!any && k >= best) { if (k > best) { best = k; seen = new Map(); } const h = key(q); if (!seen.has(h)) seen.set(h, { pos: clone(q), steps: path.slice() }); }
    };
    const d = expand(a, b); rec(d, 0, 23, []);
    if (!dbl) {
      if (best === 1) { const hi = seen; best = 0; seen = new Map(); rec([d[1], d[0]], 0, 23, []); if (best < 2) seen = hi; } else rec([d[1], d[0]], 0, 23, []);
    }
    return [...seen.values()];
  }
  /** Câte puncte valorează o partidă câștigată: 1 linie, 2 marț (celălalt n-a scos nicio piesă). */
  const worth = (p, winner) => (off(p[1 - winner]) ? 1 : 2);

  /** Pașii scriși ca „24/18, 13/8*” — aceleași piese și drumuri legate la un loc. */
  function text(st) {
    const l = st.map(x => ({ from: x.from, to: x.to, hit: x.hit }));
    for (let again = true; again;) { again = false; for (let i = 0; i < l.length && !again; i++) for (let j = 0; j < l.length; j++) if (i !== j && l[i].to === l[j].from && l[i].to >= 0 && !l[i].hit) { l[i].to = l[j].to; l[i].hit = l[j].hit; l.splice(j, 1); again = true; break; } }
    const n = i => (i === BAR ? 'bară' : i < 0 ? 'afară' : i + 1), c = new Map();
    l.sort((x, y) => y.from - x.from || y.to - x.to).forEach(x => { const t = `${n(x.from)}/${n(x.to)}${x.hit ? '*' : ''}`; c.set(t, (c.get(t) || 0) + 1); });
    return [...c].map(([t, k]) => t + (k > 1 ? ` (${k})` : '')).join(', ') || 'nicio mutare';
  }

  root.Rules = { BAR, start, clone, off, pips, rear, contact, key, target, push, pull, depth, steps, expand, plays, worth, text };
})(typeof module !== 'undefined' ? module.exports : window);
