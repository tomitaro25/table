/** Verificări fără browser: regulile, meciul, motorul și lecțiile. Rulare: node tools/test.js */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), W = { Math, console, atob }; W.window = W; vm.createContext(W);
for (const f of ['rules', 'match', 'net', 'engine', 'data-lessons', 'explain']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), W);
const { Rules: R, Match, Turn, Engine, LESSONS, OPENINGS, Explain } = W; let bad = 0, n = 0;
const ok = (c, t) => { n++; if (!c) { bad++; console.log('✗ ' + t); } }, d6 = () => 1 + Math.floor(Math.random() * 6), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const side = t => { const b = new Array(25).fill(0); for (const x of t.split(' ').filter(Boolean)) { const [p, k] = x.split(':').map(Number); b[p - 1] = k; } return b; };
const throws = f => { try { f(); return false; } catch { return true; } };

// 1. Meciuri la întâmplare: fiecare mutare pas cu pas trebuie să fie în lista mutărilor; salvarea refăcută dă aceeași poziție
for (let g = 0; g < 150; g++) {
  const len = [1, 3, 5, 7][g % 4], m = new Match({ len, cube: g % 2 === 1 }); let k = 0;
  while (m.phase !== 'over' && k++ < 6000) {
    if (m.phase === 'open') { let a, b; do { a = d6(); b = d6(); } while (a === b); m.apply('o' + a + b); }
    else if (m.phase === 'roll') { if (m.canDouble(m.turn) && Math.random() < .08) m.apply('d'); else m.apply('r' + d6() + d6()); }
    else if (m.phase === 'double') m.apply(Math.random() < .6 ? 't' : 'p');
    else if (m.phase === 'end') m.apply('n');
    else {
      const t = new Turn(m.pos, m.turn, ...m.dice), start = R.key(m.pos), all = R.plays(m.pos, m.turn, ...m.dice); while (!t.done) { const s = R.steps(t.pos, t.side, t.left), x = s[Math.floor(Math.random() * s.length)]; ok(t.step(x.from, x.die), 'pas legal refuzat'); }
      ok(all.some(p => R.key(p.pos) === R.key(t.pos)), 'mutare lipsă din listă'); const e = R.key(t.pos), st = t.steps.slice(); while (t.undo()); ok(R.key(t.pos) === start && t.left.length === t.all.length, 'retragerea nu reface poziția'); m.apply(Match.moveEvent(st)); if (m.phase === 'roll') ok(R.key(m.pos) === e, 'poziție greșită după mutare');
      if (m.phase === 'roll') for (const s of [0, 1]) ok(m.pos[s].every(x => x >= 0) && m.pos[s].reduce((x, y) => x + y, 0) + R.off(m.pos[s]) === 15, 'nu sunt 15 piese');
    }
  }
  ok(m.phase === 'over' && Math.max(...m.score) >= len, 'meci neterminat'); const c = new Match({ len, cube: g % 2 === 1 }, m.log); ok(same(c.score, m.score) && same(c.pos, m.pos), 'refacerea din jurnal diferă');
}
// 2. Evenimente imposibile
{ const m = new Match({ len: 3, cube: false }); for (const e of ['r31', 'd', 'o33', 'o71', 'm1.1', 'x', '', 'n', 't']) ok(throws(() => m.apply(e)), 'acceptă ' + e); m.apply('o31'); for (const e of ['m', 'm23.6', 'm7.3', 'r11', 'q5.1']) ok(throws(() => m.apply(e)), 'acceptă ' + e); }
// 3. Lecțiile: 15 piese cel mult, nicio piesă suprapusă, mutările cerute legale și bune
const play = (p, w, dice) => { const t = new Turn(p, 0, ...dice); for (const x of w.split(' ')) { const [f, d] = x.split('.').map(Number); if (!t.step(f - 1, d)) return null; } return t.done ? t : null; };
const cost = (p, w, dice) => { const l = Engine.ahead ? Engine.best(Object.assign(new Match({ len: 7 }), { pos: p, turn: 0, dice, phase: 'move' })) : [], k = R.key(play(p, w, dice).pos), x = l.find(y => R.key(y.pos) === k); return x ? l[0].u - x.u : 9; };
const ids = new Set();
for (const l of LESSONS.flatMap(c => c.lessons)) { ok(!ids.has(l.id), 'id dublat ' + l.id); ids.add(l.id); l.steps.forEach((x, i) => {
  const at = `${l.id}/${i + 1}`, p = [side(x.me), side(x.op)]; for (const s of p) ok(s.reduce((a, b) => a + b, 0) <= 15, at + ': prea multe piese'); for (let k = 0; k < 24; k++) ok(!(p[0][k] && p[1][23 - k]), `${at}: piese suprapuse pe ${k + 1}`);
  if (x.dice) { ok(R.plays(p, 0, ...x.dice).length, at + ': nicio mutare'); for (const [j, w] of (x.want || []).entries()) { ok(play(p, w, x.dice), `${at}: ${w} ilegală`); const c = play(p, w, x.dice) ? cost(p, w, x.dice) : 0; ok(c < (j ? .12 : .06), `${at}: ${w} costă ${c.toFixed(3)}`); } ok(x.want || x.any, at + ': fără răspuns'); }
  if (x.q) ok(x.q[x.right] && x.ok, at + ': întrebare fără răspuns');
}); }
ok(OPENINGS.length === 15 && new Set(OPENINGS.map(o => o.r.join())).size === 15, '15 deschideri'); for (const o of OPENINGS) for (const w of o.ok) { ok(play(R.start(), w, o.r), `deschidere ${o.r}: ${w} ilegală`); const c = play(R.start(), w, o.r) ? cost(R.start(), w, o.r) : 0; ok(c < .06, `deschidere ${o.r}: ${w} costă ${c.toFixed(3)}`); }
// 4. Șansele de lovire din lecția „Cât de des ești lovit” (o piesă singură, fără nimic la mijloc)
{ const hits = d => { let k = 0; const p = [new Array(25).fill(0), new Array(25).fill(0)]; p[0][20] = 1; p[1][23 - (20 - d)] = 1; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) if (R.plays(p, 0, a, b).some(x => x.steps.some(s => s.hit))) k++; return k; }; ok(hits(1) === 11, 'lovire la 1: ' + hits(1)); ok(hits(4) === 15 || hits(4) === 14, 'lovire la 4: ' + hits(4)); ok(hits(6) === 17, 'lovire la 6: ' + hits(6)); ok(hits(7) === 6, 'lovire la 7: ' + hits(7)); console.log('lovire la 1/4/6/7:', hits(1), hits(4), hits(6), hits(7)); }
// 5. Calculatorul: abaterile stau sub limita nivelului, iar în cursă joacă mereu cea mai bună mutare
for (let g = 0; g < 10; g++) {
  const m = new Match({ len: 1 }); { let a, b; do { a = d6(); b = d6(); } while (a === b); m.apply('o' + a + b); }
  while (m.phase !== 'over') {
    if (m.phase === 'roll') { m.apply('r' + d6() + d6()); continue; }
    const s = m.turn, lv = 1 + g % 5, st = Engine.move(m, lv), race = !R.contact(m.pos), q = R.clone(m.pos); for (const x of st) R.push(q, s, x.from, x.die);
    const l = Engine.rank(m.pos, s, ...m.dice, Engine.weights(m, s), 6), x = l.find(y => R.key(y.pos) === R.key(q)), c = l[0].u - x.u, L = Engine.LEVELS[lv];
    ok(c <= (race ? .0021 : L.far ? .05 : L.soft ? L.cap + 1e-9 : .0021), `${L.name}: mutare care costă ${c.toFixed(3)}`); m.apply(Match.moveEvent(st));
  }
}
{ const p = [side('6:1 5:1 3:2'), side('1:2')], m = Object.assign(new Match({ len: 1 }), { pos: p, turn: 0, dice: [6, 5], phase: 'move' }); for (let lv = 1; lv < 6; lv++) ok(Engine.move(m, lv).every(x => x.to < 0), 'nu scoate piesele la final'); }
// 6. Zarurile din joc: cele 36 de perechi au șanse egale, iar o aruncare nu depinde de cea dinainte (hi pătrat, 35 de grade; 90 = o alarmă falsă la peste 100.000 de rulări)
{ const src = /function die\(\) \{.*\}/.exec(fs.readFileSync(path.join(__dirname, '../js/play.js'), 'utf8'))[0], die = new Function('crypto', src + '; return die;')(require('crypto').webcrypto), N = 360000, l = Array.from({ length: N + 3 }, die);
  const chi = lag => { const c = new Array(36).fill(0); for (let i = 0; i < N; i++) c[(l[i] - 1) * 6 + l[i + lag] - 1]++; return c.reduce((t, x) => t + (x - N / 36) ** 2 / (N / 36), 0); }; ok(l.every(x => x >= 1 && x <= 6), 'zar în afara 1–6'); for (const k of [1, 2, 3]) { const x = chi(k); ok(x < 90, `zaruri neuniforme (pas ${k}): ${x.toFixed(1)}`); console.log(`zaruri, hi pătrat la pasul ${k}: ${x.toFixed(1)} (așteptat în jur de 35)`); } }
// 7. Explicațiile: fiecare greșeală primește un motiv, fraze întregi, iar lecția trimisă există; ce spun lecțiile despre lovituri se verifică
{ for (const [k, [t, id]] of Object.entries(Explain.RULE)) ok(t && ids.has(id), `regula ${k}: lecția ${id} lipsește`); for (const l of LESSONS.flatMap(c => c.lessons)) l.steps.forEach((x, i) => ok(x.more, `${l.id}/${i + 1}: fără explicație pe larg`)); for (const o of OPENINGS) ok(o.more, 'deschidere fără explicație ' + o.r);
  for (let g = 0; g < 8; g++) { const m = new Match({ len: 1 }); m.apply('o31'); while (m.phase !== 'over') { if (m.phase === 'roll') { m.apply('r' + d6() + d6()); continue; } const l = Engine.rank(m.pos, m.turn, ...m.dice, [1, 1]), a = l[Math.floor(Math.random() * Math.min(9, l.length))];
    if (a !== l[0]) { const x = Explain.compare(m.pos, m.turn, a.steps, l[0].steps), t = x.why.concat(x.nums, x.but || [], Explain.merits(m.pos, m.turn, a.steps)); ok(x.why.length && t.every(s => /^[A-ZȘÎ].*\.$/.test(s) && !/undefined|NaN|null/.test(s)), 'explicație stricată: ' + t.join(' | ')); } m.apply(Match.moveEvent(a.steps)); } } }
console.log(`${n} verificări, ${bad} greșeli`); process.exit(bad ? 1 : 0);
