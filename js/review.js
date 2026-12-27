/** Table — după meci: ce mutări au costat, ce era mai bine și cât au contat zarurile. */
(function () {
  'use strict';
  const R = Rules, NAME = ['', 'Imprecizie', 'Greșeală', 'Gafă'], grade = c => (c >= .2 ? 3 : c >= .1 ? 2 : c >= .05 ? 1 : 0);
  const MEAN = ['', 'costă puțin, dar cealaltă era mai bună', 'schimbă vizibil șansele', 'strică serios poziția'], LEG = '<details class="lg"><summary>Cum se judecă o mutare</summary><p>Calculatorul încearcă toate mutările posibile și, pentru cele mai bune, toate cele 36 de aruncări cu care poate răspunde celălalt. Diferența față de cea mai bună se măsoară în puncte: o linie câștigată face 1 punct, un marț 2.</p><p><b class="q1">Imprecizie</b>: între 0,05 și 0,10 puncte. Nici jucătorii buni nu le văd mereu.</p><p><b class="q2">Greșeală</b>: între 0,10 și 0,20 puncte.</p><p><b class="q3">Gafă</b>: peste 0,20 puncte. Pe acestea merită să le înveți întâi.</p><p>Sub 0,05 mutările se socotesc la fel de bune.</p></details>';
  const ul = l => (l.length ? `<ul class="why">${l.map(x => `<li>${x}</li>`).join('')}</ul>` : '');
  let job = 0;
  /** Prima mutare a partidei, jucată ca la carte: nu se socotește greșeală, orice ar crede rețeaua. */
  const opening = (g, i, m, k) => { if (!i || g.log[i - 1][0] !== 'o') return false; const s = m.turn, d = m.dice.slice().sort((a, b) => b - a).join(), o = OPENINGS.find(x => x.r.join() === d); return o.ok.some(w => { const q = R.clone(m.pos); for (const x of w.split(' ')) { const [f, y] = x.split('.').map(Number); R.push(q, s, f - 1, y); } return R.key(q) === k; }); };
  /** an[i], pentru evenimentul i: { c: costul mutării, b: mutarea mai bună } sau { l: norocul aruncării } */
  async function analyse(g, step, dead) {
    const m = new Match(g), an = []; let t = performance.now();
    for (let i = 0; i < g.log.length; i++) {
      const e = g.log[i]; let x = null;
      if (e[0] === 'r') { const w = Engine.weights(m, m.turn), all = Engine.ahead(m.pos, m.turn, w), l = Engine.rank(m.pos, m.turn, +e[1], +e[2], w); x = { l: +(l[0].u - all).toFixed(3) }; }
      if (e[0] === 'm') { const l = Engine.best(m), n = new Match({ len: 7 }), q = Object.assign(n, { pos: m.pos, turn: m.turn, dice: m.dice, phase: 'move' }); q.apply(e); const mine = R.key(q.pos), p = l.find(y => R.key(y.pos) === mine), c = p ? l[0].u - p.u : 0; x = { c: opening(g, i, m, mine) ? 0 : +Math.max(0, c).toFixed(3) }; if (x.c >= .05) x.b = Match.moveEvent(l[0].steps); }
      an.push(x); m.apply(e); if (performance.now() - t > 40) { step((i + 1) / g.log.length); await new Promise(r => setTimeout(r)); if (dead()) return null; t = performance.now(); }
    }
    return an;
  }

  function mount(el, id) {
    const g = Store.games.find(x => x.id === id), mine = ++job, dead = () => mine !== job;
    if (!g) { el.innerHTML = '<div class="page"><h1>Meciul nu mai e salvat</h1><p>Se păstrează ultimele 60 de meciuri.</p><a class="btn pri" href="#/progres">Vezi meciurile</a></div>'; return; }
    const two = g.mode === '2', nm = s => (two ? (s ? 'Cu ' + color(1, 1) : 'Cu albe') : s && g.mode === 'net' ? g.foe || 'Adversarul' : s ? Engine.LEVELS[g.level].name : 'Tu');
    // Fiecare rând: o tură jucată
    const rows = []; { const m = new Match(g); let no = 1, dice = null; g.log.forEach((e, i) => { if (e[0] === 'm') rows.push({ i, e, no, s: m.turn, dice, pos: R.clone(m.pos), score: m.score.slice() }); else if (e[0] === 'n') no++; m.apply(e); if ('or'.includes(e[0])) dice = m.dice.slice(); if (e[0] === 'm') { const r = rows[rows.length - 1]; r.steps = m.last; r.end = m.result; } }); }
    el.innerHTML = `<div class="stage"><section class="bcol" aria-label="Tabla"><div class="bwrap"><div id="bd"></div></div></section><section class="stack"><div><h1>${two ? 'În doi' : 'Tu contra ' + nm(1)}</h1><p class="dim sm">${new Date(g.date).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' })}${g.score ? ` · ${g.score[0]}–${g.score[1]}` : ''}</p></div><div id="sum"></div><div class="nav4"><button class="btn" data-n="prev" aria-label="Tura dinainte">${icon('back')}</button><button class="btn" data-n="next" aria-label="Tura următoare">${icon('fwd')}</button><button class="btn" data-n="bad">Greșeala următoare</button></div><div class="card" id="exp" aria-live="polite"></div><div class="turns" id="ls"></div></section></div>`;
    const board = new Board($('#bd', el)); let k = 0, shown = null;
    const better = r => { const t = new Turn(r.pos, r.s, ...r.dice); for (const x of g.an[r.i].b.slice(1).split(',')) t.step(...x.split('.').map(Number)); return t.steps; };
    const cost = r => (g.an && g.an[r.i] ? g.an[r.i].c || 0 : 0), counts = r => two || r.s === 0;
    function list() {
      let h = '', no = 0; rows.forEach((r, j) => { if (r.no !== no) { no = r.no; if (rows[rows.length - 1].no > 1) h += `<h3>Partida ${no} <span class="dim">(${r.score[0]}–${r.score[1]})</span></h3>`; } const q = grade(cost(r)); h += `<button data-j="${j}"><i class="dot c${r.s}"></i><b class="num">${r.dice.join('-')}</b><span>${R.text(r.steps)}</span>${q ? `<em class="q${q}">${NAME[q]}</em>` : ''}</button>`; }); $('#ls', el).innerHTML = h;
    }
    function go(j) {
      if (!rows.length) return; k = Math.max(0, Math.min(rows.length - 1, j)); const r = rows[k], c = cost(r), q = grade(c); board.set(r.pos); board.dice({ side: r.s, v: r.dice }); let h;
      const who = two ? nm(r.s) : r.s ? nm(1) : 'Tu', best = q && g.an[r.i].b;
      if (best) {
        const b = better(r), x = Explain.compare(r.pos, r.s, r.steps, b); shown = [r.s, r.steps, b]; board.arrows(b.map(x => [r.s, x.from, x.to]));
        h = `<p><b>${who}: ${R.text(r.steps)}</b> <em class="q${q}">${NAME[q]}</em></p><p>Mai bine: <b>${R.text(b)}</b>. Diferența e de ${dec(c, 2)} puncte în medie: ${MEAN[q]}.</p>
          ${seg('ar', 'Săgețile arată', [['b', 'Mutarea mai bună'], ['m', 'Mutarea jucată']], 'b', true)}<h3>De ce</h3>${ul(x.why)}${x.but ? `<p><b>În schimb:</b> ${x.but} Aici a contat mai puțin.</p>` : ''}
          <p class="dim">${x.nums.join(' ')}</p>${r.s ? '<p class="dim sm">Punctele sunt numărate din partea lui.</p>' : ''}${x.rule ? `<p class="rule"><b>De ținut minte:</b> ${x.rule[0]} <a href="#/lectie/${x.rule[1]}">Vezi lecția</a></p>` : ''}${LEG}`;
      }
      else { board.arrows(r.steps.map(x => [r.s, x.from, x.to])); h = `<p><b>${who}: ${R.text(r.steps)}</b></p><p class="dim">${!g.an ? 'Se analizează…' : r.steps.length ? (R.plays(r.pos, r.s, ...r.dice).length < 2 ? 'Era singura mutare posibilă.' : c > .015 ? 'Mutare bună. Exista una cu puțin mai bună, dar diferența e prea mică să conteze.' : 'Mutare bună, printre cele mai bune posibile.') : 'Zarurile nu lăsau nicio mutare.'}</p>${g.an && r.steps.length ? ul(Explain.merits(r.pos, r.s, r.steps)) : ''}`; }
      $('#exp', el).innerHTML = h; $$('#ls [aria-current]', el).forEach(b => b.removeAttribute('aria-current')); const b = $(`#ls [data-j="${k}"]`, el); if (b) { b.setAttribute('aria-current', 'true'); const l = $('#ls', el); l.scrollTop = b.offsetTop - l.offsetTop - l.clientHeight / 2; }
      $('[data-n=prev]', el).disabled = !k; $('[data-n=next]', el).disabled = k === rows.length - 1;
    }
    function summary() {
      const luck = [0, 0]; { const m = new Match(g); g.log.forEach((e, i) => { if (g.an[i] && g.an[i].l !== undefined) luck[m.turn] += g.an[i].l; m.apply(e); }); }
      const bad = s => { const n = [0, 0, 0, 0]; let t = 0; rows.filter(r => r.s === s).forEach(r => { n[grade(cost(r))]++; t += cost(r); }); return { n, t }; }, d = luck[0] - luck[1], a = Math.abs(d), B = [bad(0), bad(1)];
      const card = s => `<div class="card"><b>${nm(s)}</b><span class="big num">${dec(B[s].t)}</span><span class="dim sm">puncte pierdute din greșeli: ${nr(B[s].n[3], 'gafă', 'gafe')}, ${nr(B[s].n[2], 'greșeală', 'greșeli')}, ${nr(B[s].n[1], 'imprecizie', 'imprecizii')}</span></div>`;
      const lk = a < .3 ? 'Zarurile au fost împărțite cinstit: niciunul n-a avut noroc cât să conteze.' : two ? `Zarurile au ținut cu ${d > 0 ? 'albele' : color(1) === 'negru' ? 'negrele' : 'roșiile'}: ${dec(a)} puncte de noroc.` : d > 0 ? `Zarurile au ținut cu tine: ${dec(a)} puncte de noroc.` : `Zarurile au ținut cu ${nm(1)}: ${dec(a)} puncte de noroc. Nu ți s-a părut.`;
      // Ce greșeală se repetă: tema cea mai grea a fiecărei mutări slabe
      const TH = { scos: 'nu ai scos destule piese', lovit: 'ai ratat o lovitură', descoperit: 'ai lăsat piese descoperite', poarta: 'nu ai făcut o poartă care se putea', strica: 'ai stricat o poartă bună', ancora: 'ai lăsat ancora', zid: 'nu ai ținut zidul', contact: 'nu ai rupt contactul când conduceai', astept: 'ai rupt contactul când erai în urmă', spate: 'ai lăsat piesele în spate', adanc: 'ai băgat piese prea adânc în casă', gramada: 'ai îngrămădit piesele', acasa: 'nu ai adus piesele acasă', goluri: 'ai lăsat goluri în casă' };
      const T = {}; if (!two) for (const r of rows) if (r.s === 0 && grade(cost(r)) && g.an[r.i].b) { const x = Explain.compare(r.pos, 0, r.steps, better(r)).k; if (x) { T[x] = T[x] || { n: 0, c: 0 }; T[x].n++; T[x].c += cost(r); } } const top = Object.entries(T).sort((a, b) => b[1].c - a[1].c)[0];
      const learn = top ? `<p class="rule"><b>Cel mai mult te-a costat:</b> ${TH[top[0]]} (${nr(top[1].n, 'dată', 'ori')}, ${dec(top[1].c, 2)} puncte). ${Explain.RULE[top[0]][0]} <a href="#/lectie/${Explain.RULE[top[0]][1]}">Vezi lecția</a></p>` : '';
      $('#sum', el).innerHTML = `<div class="two2">${card(0)}${card(1)}</div><p class="luck">${lk}</p>${learn}`; $('[data-n=bad]', el).disabled = !rows.some(r => counts(r) && grade(cost(r)));
    }
    $('.nav4', el).onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; if (b.dataset.n === 'prev') go(k - 1); else if (b.dataset.n === 'next') go(k + 1); else { const f = j => rows.findIndex((r, i) => i > j && counts(r) && grade(cost(r))); let j = f(k); if (j < 0) j = f(-1); if (j >= 0) go(j); } };
    $('#exp', el).onchange = e => { if (e.target.name === 'ar') board.arrows(shown[e.target.value === 'm' ? 1 : 2].map(x => [shown[0], x.from, x.to])); };
    $('#ls', el).onclick = e => { const b = e.target.closest('[data-j]'); if (b) go(+b.dataset.j); }; keys = e => { if (e.key === 'ArrowLeft') go(k - 1); if (e.key === 'ArrowRight') go(k + 1); };
    list(); go(0);
    if (g.an) summary(); else {
      $('#sum', el).innerHTML = '<div class="card stack"><p>Calculatorul reia meciul, tură cu tură.</p><div class="bar"><i style="width:0"></i></div></div>'; $('[data-n=bad]', el).disabled = true;
      analyse(g, p => { const b = $('#sum .bar i', el); if (b) b.style.width = p * 100 + '%'; }, dead).then(an => { if (!an || dead()) return; g.an = an; Store.saveGame(g); list(); summary(); const j = rows.findIndex(r => counts(r) && grade(cost(r)) > 1); go(j < 0 ? 0 : j); say('Analiza e gata.'); });
    }
    return () => { job++; keys = null; board.destroy(); };
  }
  let keys = null; window.Review = { mount, key: e => keys && keys(e), analyse };
})();
