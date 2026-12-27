/**
 * Table — de ce o mutare e mai bună decât alta, în cuvinte. Compară ce se vede pe tablă după fiecare
 * (lovituri, piese descoperite, porți, ziduri, cursă) și șansele calculate. Fără nimic de interfață.
 */
(function (root) {
  'use strict';
  const R = root.Rules || require('./rules.js').Rules, E = root.Engine || require('./engine.js').Engine;
  const and = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' și ' + l[l.length - 1]), of36 = n => (n ? `${n} din 36` : 'niciuna din 36'), cnt = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

  /** Ce se vede pe tablă după mutarea `steps` a jucătorului s. */
  function facts(pos, s, steps) {
    const p = R.clone(pos); let hits = []; for (const x of steps) { const y = R.push(p, s, x.from, x.die); if (y.hit) hits.push(y.to); }
    const me = p[s], op = p[1 - s], contact = R.contact(p), reach = R.rear(op); let shots = 0, blots = [], doors = [], run = 0, wall = 0, pile = 0, deep = 0, out = 0, gaps = 0;
    for (let i = 0; i < 24; i++) {
      if (me[i] === 1 && reach > 23 - i) blots.push(i); if (me[i] > 1) { doors.push(i); wall = Math.max(wall, ++run); } else run = 0;
      if (i !== 5 || me[i] > 6) pile = Math.max(pile, me[i]); if (i < 2) deep += me[i]; if (i > 5) out += me[i]; if (i < 6 && !me[i]) gaps++;
    }
    if (contact && blots.length) for (const [a, b] of E.ROLLS) if (R.plays(p, 1 - s, a, b).some(x => x.steps.some(y => y.hit))) shots += a === b ? 1 : 2;
    return { p, hits, shots, blots, doors, wall, pile, deep, out, gaps, contact, back: me.slice(18).reduce((x, y) => x + y, 0), off: R.off(me), bar: op[24], pips: R.pips(me), them: R.pips(op) };
  }
  /** Șansele lui s după mutare, peste toate aruncările celuilalt: [câștig, marț dat, marț primit]. */
  function odds(p, s) {
    if (R.off(p[s]) === 15) return [1, R.off(p[1 - s]) ? 0 : 1, 0]; const t = [0, 0, 0], o = 1 - s;
    for (const [a, b, w] of E.ROLLS) { let v = null, best = 9; for (const x of R.plays(p, o, a, b)) { const y = E.value(x.pos, s), u = E.util(y, [1, 1]); if (u < best) { best = u; v = y; } } v.forEach((x, i) => { t[i] += w * x; }); }
    return t;
  }
  const PT = i => `pe ${i + 1}`;
  /** Prin ce o întrece x pe y: [{ k: tema, w: cât atârnă, t: fraza }], pornind de la poziția a. A = numele lui x, B = al lui y. */
  function over(x, y, a, A, B) {
    const l = [], add = (k, w, t) => l.push({ k, w, t }), home = x.doors.filter(i => i < 6).length;
    if (x.off > y.off) add('scos', 6 + x.off - y.off, `${A} scoate ${cnt(x.off, 'o piesă', 'piese')} până aici, ${B} ${y.off ? 'doar ' + y.off : 'niciuna'}. La final contează câte piese mai ai, nu câți pași.`);
    const h = x.hits.filter(i => !y.hits.includes(i));
    if (x.hits.length > y.hits.length && h.length) { const n = h.reduce((t, i) => t + i + 1, 0); add('lovit', 5 + n / 10, `${A} lovește ${h.length > 1 ? 'piesele' : 'piesa'} de ${and(h.map(PT))}. Celălalt ${n === 1 ? 'pierde un pas' : `pierde ${n} ${n % 100 > 19 || (n > 99 && !(n % 100)) ? 'de ' : ''}pași`} și trebuie întâi să intre de pe bară${home > 2 ? `, iar în casă are deja ${home} porți închise în față` : ''}.`); }
    if (y.shots - x.shots >= 3) add('descoperit', 2 + (y.shots - x.shots) / 4, `${B} lasă ${y.blots.length > 1 ? 'singure piesele' : 'singură piesa'} de ${and(y.blots.map(PT))}: celălalt lovește cu ${of36(y.shots)} de aruncări. ${A} ${x.shots ? `îi lasă numai ${of36(x.shots)}` : 'nu-i lasă nimic de lovit'}.`);
    const more = x.doors.filter(i => !y.doors.includes(i)), made = more.filter(i => a.doors.indexOf(i) < 0), kept = more.filter(i => a.doors.includes(i));
    const val = i => (i < 6 ? (i > 2 ? 4 : 2.2) : i < 9 ? 3 : i > 17 ? (i < 21 ? 3.6 : 1.8) : 1.4), sum = q => Math.max(...q.map(val)) + (q.length - 1) * .5;
    const role = i => (i < 6 ? 'închide un punct din casă, deci celălalt intră mai greu când e lovit' : i < 9 ? 'îi taie drumul pieselor din spate' : i > 17 ? 'e ancoră: ai mereu unde intra dacă ești lovit' : 'e un loc sigur pe drum');
    if (x.contact && made.length) { const b = made.slice().sort((p, q) => val(q) - val(p))[0]; add(b > 17 ? 'ancora' : 'poarta', sum(made), `${A} face ${made.length > 1 ? 'porțile' : 'poarta'} de ${and(made.map(PT))}. ${made.length > 1 ? `Cea de ${PT(b)}` : 'Ea'} ${role(b)}.`); }
    if (x.contact && kept.length) { const b = kept.slice().sort((p, q) => val(q) - val(p))[0]; add(b > 17 ? 'ancora' : 'strica', sum(kept) - .3, `${B} strică ${kept.length > 1 ? 'porțile' : 'poarta'} de ${and(kept.map(PT))}, care ${kept.length > 1 ? 'erau deja făcute' : 'era deja făcută'}. ${kept.length > 1 ? `Cea de ${PT(b)}` : 'Ea'} ${role(b)}.`); }
    if (x.contact && x.wall > 3 && x.wall > y.wall) add('zid', 1 + x.wall * .7, `${A} ${x.wall > a.wall ? 'ridică' : 'păstrează'} un zid de ${x.wall} porți la rând, ${B} ${y.wall > 1 ? `rămâne cu ${y.wall}` : 'nu mai are niciunul'}. Cu cât zidul e mai lung, cu atât mai puține zaruri îl sar.`);
    if (!x.contact && y.contact) { const d = x.them - x.pips; add('contact', d > 0 ? 3.5 : 1, `${A} rupe contactul: de aici nu mai poți fi lovit și rămâne doar cursa${d > 0 ? `, în care ești cu ${cnt(d, 'un pas', d > 19 ? 'de pași' : 'pași')} înainte` : ''}.`); }
    if (x.contact && !y.contact && x.pips > x.them) add('astept', 3.5, `${B} rupe contactul deși ești în urmă la pași. ${A} rămâne în joc și mai poate lovi.`);
    if (x.contact && x.back < y.back) add('spate', 1.6 + y.back - x.back, `${A} scoate ${cnt(y.back - x.back, 'o piesă', 'piese')} din casa celuilalt. Cu cât stau mai mult acolo, cu atât le închide mai ușor.`);
    if (x.contact && y.deep > x.deep) add('adanc', 1.2 + (y.deep - x.deep) * .6, `${B} duce ${cnt(y.deep - x.deep, 'o piesă', 'piese')} în plus la capătul casei, pe 1 sau 2. De acolo nu mai blochează pe nimeni și nu mai face porți.`);
    if (y.pile > 5 && y.pile > x.pile) add('gramada', 1, `${B} lasă ${y.pile} piese grămadă pe un singur punct. Împrăștiate, ar avea din ce face porți.`);
    if (!x.contact && !y.contact) {
      if (x.out < y.out) add('acasa', 2, `${A} aduce ${cnt(y.out - x.out, 'o piesă', 'piese')} în plus în casă. Nu poți scoate nimic până nu ajung toate.`);
      if (x.off === y.off && x.gaps < y.gaps) add('goluri', 1.2, `${B} lasă mai multe puncte goale în casă, deci mai multe zaruri irosite când scoți.`);
    }
    return l.sort((p, q) => q.w - p.w);
  }
  const RULE = {
    scos: ['Când toate piesele sunt acasă, scoate cât de multe poți.', 'scos'], lovit: ['O lovitură îi ia celuilalt pașii și jumătate din rând. Caut-o mereu întâi pe ea.', 'loveste'], descoperit: ['Înainte de „Gata”, uită-te la piesele singure și numără cu câte zaruri sunt lovite.', 'sanse'],
    poarta: ['Porțile de pe 5, 4 și 7 sunt cele mai valoroase. Dacă poți face una, de obicei o faci.', 'porti'], strica: ['Nu strica o poartă bună fără un câștig clar.', 'porti'], ancora: ['Cu o ancoră în casa celuilalt poți juca mai îndrăzneț în rest.', 'ancora'], zid: ['Porțile legate valorează mai mult decât porțile răzlețe.', 'sase'],
    contact: ['Când conduci la pași, fugi și rupe contactul.', 'pasi'], astept: ['Când ești în urmă la pași, nu rupe contactul: așteaptă o lovitură.', 'pasi'], spate: ['Pornește piesele din spate devreme, cât zidul celuilalt e încă slab.', 'plan'], adanc: ['Piesele de pe 1 și 2 sunt scoase din joc. Du-le acolo cât mai târziu.', 'constructori'], gramada: ['Folosește piesele de prisos drept constructori.', 'constructori'],
    acasa: ['În cursă, întâi aduci toate piesele acasă, apoi umpli golurile.', 'cursa'], goluri: ['În casă, întinde piesele pe cât mai multe puncte.', 'cursa'],
  };
  const pc = x => `${Math.round(x * 100)}%`;
  /** Compară mutarea jucată cu una mai bună. good, bad: pașii ({ from, die }) fiecăreia. */
  function compare(pos, s, bad, good) {
    const a = facts(pos, s, []), x = facts(pos, s, good), y = facts(pos, s, bad), A = 'Mutarea mai bună', B = 'mutarea jucată', cap = t => t.replace(/(^|\. )m/g, (_, q) => q + 'M');
    const why = over(x, y, a, A, B).slice(0, 3), but = over(y, x, a, B, A)[0], o = [odds(x.p, s), odds(y.p, s)], nums = [`Șansa de câștig: ${pc(o[1][0])} cu mutarea jucată, ${pc(o[0][0])} cu cea mai bună.`];
    if (Math.abs(o[0][1] - o[1][1]) >= .025) nums.push(`Șansa de marț dat: ${pc(o[1][1])} față de ${pc(o[0][1])}.`); if (Math.abs(o[0][2] - o[1][2]) >= .025) nums.push(`Riscul de marț primit: ${pc(o[1][2])} față de ${pc(o[0][2])}.`);
    return { nums, why: why.length ? why.map(r => cap(r.t)) : ['Avantajul ei nu se vede dintr-o privire: iese când încerci toate cele 36 de aruncări cu care poate răspunde celălalt.'], but: but ? cap(but.t) : '', rule: why.length ? RULE[why[0].k] : null, k: why.length ? why[0].k : '' };
  }
  /** Ce face bine o mutare bună, față de poziția dinainte. */
  function merits(pos, s, steps) {
    const a = facts(pos, s, []), x = facts(pos, s, steps), l = []; if (x.hits.length) l.push(`Lovește ${x.hits.length > 1 ? 'piesele' : 'piesa'} de ${and(x.hits.map(PT))}.`);
    const made = x.contact ? x.doors.filter(i => !a.doors.includes(i)) : []; if (made.length) l.push(`Face ${made.length > 1 ? 'porțile' : 'poarta'} de ${and(made.map(PT))}.`); if (x.contact && x.wall > 3 && x.wall > a.wall) l.push(`Zidul ajunge la ${x.wall} porți la rând.`);
    if (x.contact && x.back < a.back) l.push(`Scoate ${cnt(a.back - x.back, 'o piesă', 'piese')} din casa celuilalt.`);
    if (a.contact && !x.contact) l.push('Rupe contactul: de aici e doar cursă.'); else if (x.contact) l.push(x.shots ? `Rămâne un risc: celălalt lovește cu ${of36(x.shots)} de aruncări.${x.shots > 10 ? ' Celelalte variante erau însă mai slabe.' : ''}` : 'Nu lasă nimic de lovit la aruncarea următoare.');
    if (x.off > a.off) l.push(`Scoate ${cnt(x.off - a.off, 'o piesă', 'piese')}.`); return l;
  }
  root.Explain = { compare, merits, facts, odds, RULE };
})(typeof module !== 'undefined' ? module.exports : window);
