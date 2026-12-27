/**
 * Table — calculatorul. O rețea neuronală mică, antrenată jucând contra ei însăși (tools/antrenare.c).
 * Rețeaua răspunde, pentru cel care urmează să arunce: șansa de câștig, de marț dat și de marț primit.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', R = root.Rules || require('./rules.js').Rules, NET = root.NET || require('./net.js').NET;
  const NI = 200, NH = 96, NO = 3;
  let W = null;
  function load() {
    const bin = node ? Buffer.from(NET.data, 'base64') : Uint8Array.from(atob(NET.data), c => c.charCodeAt(0));
    const q = new Int16Array(new Uint8Array(bin).buffer), f = Float32Array.from(q, (v, i) => v); let k = 0;
    const take = (n, s) => { const o = f.slice(k, k + n); k += n; for (let i = 0; i < n; i++) o[i] *= s; return o; };
    // Stratul întâi stă pe intrări, ca să se adune doar cele nenule
    const w1 = take(NH * NI, NET.s[0]), t = new Float32Array(NI * NH); for (let j = 0; j < NH; j++) for (let i = 0; i < NI; i++) t[i * NH + j] = w1[j * NI + i];
    W = { w1: t, b1: take(NH, NET.s[1]), w2: take(NO * NH, NET.s[2]), b2: take(NO, NET.s[3]) };
  }
  const h = new Float32Array(NH);
  function add(i, v) { const w = W.w1, o = i * NH; for (let j = 0; j < NH; j++) h[j] += w[o + j] * v; }
  /** [câștig, câștig cu marț, pierdere cu marț] pentru jucătorul s, care urmează să arunce. */
  function net(p, s) {
    if (!W) load(); h.set(W.b1); const pip = [0, 0];
    for (let q = 0; q < 2; q++) {
      const b = p[q ? 1 - s : s], z = q * 98; let on = 0;
      for (let i = 0; i < 24; i++) { const c = b[i]; if (!c) continue; pip[q] += c * (i + 1); on += c; const k = z + i * 4; if (c === 1) add(k, 1); else { add(k + 1, 1); if (c > 2) { add(k + 2, 1); if (c > 3) add(k + 3, (c - 3) / 2); } } }
      if (b[24]) { pip[q] += 25 * b[24]; on += b[24]; add(z + 96, b[24] / 2); } if (on < 15) add(z + 97, (15 - on) / 15);
    }
    add(196, pip[0] / 167); add(197, pip[1] / 167); add(198, (pip[1] - pip[0]) / 50); if (R.contact(p)) add(199, 1);
    const o = [0, 0, 0];
    for (let q = 0; q < NO; q++) { let x = W.b2[q]; for (let j = 0; j < NH; j++) x += W.w2[q * NH + j] * (h[j] > 0 ? h[j] : h[j] * .01); o[q] = 1 / (1 + Math.exp(-x)); }
    if (R.off(p[1 - s])) o[1] = 0; if (R.off(p[s])) o[2] = 0; return o;
  }
  /** La fel, dar știe și pozițiile terminate (celălalt tocmai a scos tot). */
  const value = (p, s) => (R.off(p[1 - s]) === 15 ? [0, 0, R.off(p[s]) ? 0 : 1] : net(p, s));

  // ── Cât valorează un marț la scorul de acum ──
  const MET = [];
  function met(a, b) { // șansa de a câștiga meciul când îmi lipsesc a puncte și lui b
    if (a <= 0) return 1; if (b <= 0) return 0; const k = a * 100 + b; if (MET[k] !== undefined) return MET[k];
    const g = .26; return (MET[k] = .5 * ((1 - g) * met(a - 1, b) + g * met(a - 2, b) + (1 - g) * met(a, b - 1) + g * met(a, b - 2)));
  }
  /** Ponderile marțului dat și primit, raportate la o linie. */
  function weights(m, s, v) {
    if (!m || m.len === 1) return [1, 1]; v = v || m.cube.v; const a = m.len - m.score[s], b = m.len - m.score[1 - s];
    const w1 = met(a - v, b), l1 = met(a, b - v), u = (w1 - l1) / 2; return [(met(a - 2 * v, b) - w1) / u, (l1 - met(a, b - 2 * v)) / u];
  }
  const util = (o, g) => 2 * o[0] - 1 + g[0] * o[1] - g[1] * o[2];
  /** Șansa la meci pentru s, dacă partida se joacă până la capăt cu cubul la v. */
  function mwc(m, s, o, v) { const a = m.len - m.score[s], b = m.len - m.score[1 - s]; return (o[0] - o[1]) * met(a - v, b) + o[1] * met(a - 2 * v, b) + (1 - o[0] - o[2]) * met(a, b - v) + o[2] * met(a, b - 2 * v); }

  const ROLLS = []; for (let a = 1; a < 7; a++) for (let b = 1; b <= a; b++) ROLLS.push([a, b, a === b ? 1 / 36 : 2 / 36]);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

  /** Toate mutările, cea mai bună prima: [{ pos, steps, u }]. deep: verifică primele `deep` și cu răspunsul celuilalt. */
  function rank(p, s, a, b, g, deep) {
    const inv = [g[1], g[0]], l = R.plays(p, s, a, b); for (const x of l) x.u = -util(value(x.pos, 1 - s), inv); l.sort((x, y) => y.u - x.u);
    if (deep && l.length > 1) {
      const n = Math.min(deep, l.length); let k = 1; while (k < n && l[0].u - l[k].u < .16) k++;
      const top = l.slice(0, k); for (const x of top) x.u2 = -ahead(x.pos, 1 - s, inv); top.sort((x, y) => y.u2 - x.u2);
      // Restul își păstrează distanța față de cea mai slabă dintre cele verificate
      const lo = Math.min(...top.map(x => x.u2 - x.u)); for (const x of l.slice(k)) x.u += lo; for (const x of top) x.u = x.u2; return top.concat(l.slice(k)).sort((x, y) => y.u - x.u);
    }
    return l;
  }
  /** Valoarea medie pentru s peste toate cele 21 de aruncări. */
  function ahead(p, s, g) {
    if (R.off(p[1 - s]) === 15) return util(value(p, s), g); let t = 0; const inv = [g[1], g[0]];
    for (const [a, b, w] of ROLLS) { let best = -9; for (const x of R.plays(p, s, a, b)) { const u = -util(value(x.pos, 1 - s), inv); if (u > best) best = u; } t += w * best; }
    return t;
  }

  /** Încă un pas înainte: după fiecare aruncare, celălalt răspunde cel mai bine, iar poziția rezultată se verifică și ea. */
  function ahead2(p, s, g) {
    let t = 0; const inv = [g[1], g[0]];
    for (const [a, b, w] of ROLLS) { let q = null, best = -9; for (const x of R.plays(p, s, a, b)) { const u = -util(value(x.pos, 1 - s), inv); if (u > best) { best = u; q = x.pos; } } t += w * (R.off(q[s]) === 15 ? best : -ahead(q, 1 - s, inv)); }
    return t;
  }
  /** Între mutări practic egale (partidă deja hotărâtă, cursă), cea firească: scoate, adu piesele acasă, nu le îngrămădi. */
  function tidy(l, s) {
    if (l.length < 2 || !l.every(x => !R.contact(x.pos))) return l; const n = l.findIndex(x => l[0].u - x.u > .002), k = n < 0 ? l.length : n; if (k < 2) return l;
    const f = x => { const b = x.pos[s]; let out = 0, pile = 0; for (let i = 0; i < 25; i++) { if (i > 5) out += b[i] * (Math.floor(i / 6)); pile += b[i] * b[i]; } return R.off(b) * 1e4 - out * 200 - pile; };
    return l.slice(0, k).sort((x, y) => f(y) - f(x)).concat(l.slice(k));
  }

  /**
   * Fiecare adversar vede mutările în ordinea adevărată, apoi alege dintre cele apropiate de cea mai bună.
   * soft: cât de des se abate de la ea; cap: cât poate costa cel mult o abatere (în puncte), ca să nu iasă mutări fără rost.
   */
  const LEVELS = [null,
    { name: 'Nepotul', desc: 'Știe regulile și mută cu cap, dar încă nu vede mereu ce e mai bine.', soft: .07, cap: .16 },
    { name: 'Vecina', desc: 'Joacă din instinct și îi place să lovească.', soft: .035, cap: .1, hit: .03 },
    { name: 'Nea Vasile', desc: 'Client vechi al parcului. Greșește rar și puțin.', soft: .015, cap: .05 },
    { name: 'Bunicul', desc: 'Știe deschiderile pe de rost, se gândește la răspunsul tău și nu iartă.', soft: 0 },
    { name: 'Campioana', desc: 'Vede două mutări înainte, la toate cele 36 de aruncări.', soft: 0, far: 4 }];

  const api = {
    LEVELS, value, util, weights, rank, ahead, met, mwc, ROLLS,
    /** Mutarea adversarului de nivel n. */
    move(m, n) {
      const s = m.turn, L = LEVELS[n], g = weights(m, s); let l = rank(m.pos, s, m.dice[0], m.dice[1], g, 6); const race = !R.contact(m.pos);
      if (L.far && !race && l.length > 1) { const inv = [g[1], g[0]], top = l.filter((x, i) => i < L.far && l[0].u - x.u < .05); if (top.length > 1) {
        const t0 = Date.now(), seen = []; for (const x of top) { if (seen.length > 1 && Date.now() - t0 > 350) break; x.u = -ahead2(x.pos, 1 - s, inv); seen.push(x); } // pe telefoane lente, mai puține variante
        l = seen.sort((x, y) => y.u - x.u);
      } }
      if (!L.soft || race || l.length < 2) return tidy(l, s)[0].steps; // în cursă nimeni nu greșește de dragul greșelii
      const c = l.filter(x => l[0].u - x.u <= L.cap), w = c.map(x => Math.exp((x.u - l[0].u + (L.hit && x.steps.some(y => y.hit) ? L.hit : 0)) / L.soft));
      let r = Math.random() * w.reduce((x, y) => x + y, 0), i = 0; while (i < c.length - 1 && (r -= w[i]) > 0) i++; return c[i].steps;
    },
    best(m, deep) { return tidy(rank(m.pos, m.turn, m.dice[0], m.dice[1], weights(m, m.turn), deep === undefined ? 6 : deep), m.turn); },
    /** Dublez? (cel la rând, înainte de aruncare) */
    wantsDouble(m, n) {
      const s = m.turn; if (!m.canDouble(s)) return false; const o = value(m.pos, s), v = m.cube.v, a = m.len - m.score[s], b = m.len - m.score[1 - s];
      const nd = mwc(m, s, o, v), dt = mwc(m, s, o, 2 * v), dp = met(a - v, b); if (nd >= dp) return false;
      if (b - v <= 0 && a > v) return true; // dacă pierd partida pierd meciul: n-am ce risca
      return dt > nd && o[0] > (m.cube.owner < 0 ? .7 : .73) + gauss() * LEVELS[n].soft * .6;
    },
    /** Primesc cubul? (cel care NU e la rând) */
    takes(m, n) {
      const s = 1 - m.turn, o = value(m.pos, m.turn), me = [1 - o[0], o[2], o[1]], v = m.cube.v, a = m.len - m.score[s], b = m.len - m.score[1 - s];
      const live = a > 2 * v ? .035 : 0; return mwc(m, s, me, 2 * v) + live + gauss() * LEVELS[n].soft * .4 >= met(a, b - v);
    },
    /** Cât costă cedarea pentru s: 1 (linie) sau 2 (marț), cinstit față de poziție. */
    resignCost(m, s) { if (R.off(m.pos[s])) return 1; const o = value(m.pos, s); return o[2] > .3 * (1 - o[0]) + .1 ? 2 : 1; },
  };
  root.Engine = api;
})(typeof module !== 'undefined' ? module.exports : window);
