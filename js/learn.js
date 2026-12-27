/** Table — lecțiile și antrenamentul primei mutări. */
(function () {
  'use strict';
  const R = Rules, FLAT = LESSONS.flatMap(c => c.lessons);
  const side = t => { const b = new Array(25).fill(0); for (const x of t.split(' ').filter(Boolean)) { const [p, n] = x.split(':').map(Number); b[p - 1] = n; } return b; };
  const pos = s => [side(s.me), side(s.op)], id = o => 'op-' + o.r.join('');
  const after = (p, w) => { const q = R.clone(p); for (const x of w.split(' ')) { const [f, d] = x.split('.').map(Number); if (!R.push(q, 0, f - 1, d)) throw new Error('mutare imposibilă ' + w); } return R.key(q); };
  const steps = (p, w) => { const t = new Turn(p, 0, ...w.d); for (const x of w.m.split(' ')) { const [f, d] = x.split('.').map(Number); t.step(f - 1, d); } return t.steps; };
  const dueOps = () => { const c = Store.cards; return OPENINGS.filter(o => Store.isDue(c[id(o)])); };

  function home(el) {
    const done = Store.lessons, next = FLAT.find(l => !done[l.id]), c = Store.cards, known = OPENINGS.filter(o => c[id(o)] && c[id(o)].n).length, due = dueOps().length;
    const pts = Array.from({ length: 5 }, (_, i) => `<path d="M${i * 40} 0l20 ${i % 2 ? 100 : 120}l20-${i % 2 ? 100 : 120}z" fill="${i % 2 ? 'var(--pb)' : 'var(--pa)'}"/>`).join('');
    el.innerHTML = `<div class="page"><section class="card hero"><svg class="art" viewBox="0 0 200 130" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">${pts}</svg><h1>${next ? (Object.keys(done).length ? 'Continuă: ' : 'Începe cu: ') + next.title : 'Ai terminat toate lecțiile'}</h1><p>${next ? 'Lecții scurte, jucate pe tablă.' : 'Repetă primele mutări, ca să-ți vină din reflex.'}</p><a class="btn" href="#/${next ? 'lectie/' + next.id : 'deschideri'}">${next ? 'Deschide lecția' : 'Prima mutare'}</a></section>
      <section><div class="chd"><h2>Prima mutare</h2><span class="dim sm num">${known} din 15 știute</span></div><a class="it" href="#/deschideri"><span class="no num">15</span><div><b>Ce muți la început?</b><span class="dim sm">${due ? `${nr(due, 'aruncare', 'aruncări')} de repetat azi` : 'Cele 15 aruncări de deschidere și cum se joacă bine'}</span></div>${icon('fwd')}</a></section>
      ${LESSONS.map(s => `<section><div class="chd"><h2>${s.title}</h2><span class="dim sm num">${s.lessons.filter(l => done[l.id]).length} din ${s.lessons.length}</span></div><div class="lst">${s.lessons.map(l => `<a class="it ${l === next ? 'nx' : ''}" href="#/lectie/${l.id}"><span class="no num">${FLAT.indexOf(l) + 1}</span><div><b>${l.title}</b><span class="dim sm">${nr(l.steps.length, 'pas', 'pași')}</span></div>${done[l.id] ? `<span class="ok">${icon('check')}<span class="sr">terminată</span></span>` : ''}</a>`).join('')}</div></section>`).join('')}</div>`;
  }

  /** Cadrul comun: tabla și un text; `play` cere o mutare și spune dacă e bună. */
  function frame(el, title) {
    el.innerHTML = `<div class="stage less"><section class="bcol" aria-label="Tabla"><div class="bwrap"><div id="bd"></div></div></section><section class="stack"><div class="lh"><a class="ibtn" href="#/invata" aria-label="Înapoi la lecții">${icon('back')}</a><h1>${title}</h1></div><div class="pips"></div><div class="stack" id="tx"></div></section></div>`;
    const tx = $('#tx', el), f = { turn: null, dead: false, tx }; f.board = new Board($('#bd', el), { onMove: (from, dice) => { let at = from; for (const d of dice) { const x = f.turn.step(at, d); if (!x) break; at = x.to; sfx(x.hit ? 'hit' : x.to < 0 ? 'off' : 'move'); } f.board.arrows([]); f.draw(); } });
    f.pips = (n, i, res) => { $('.pips', el).innerHTML = Array.from({ length: n }, (_, k) => `<i class="${res && res[k] !== undefined ? (res[k] ? 'd' : 'x') : k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join(''); };
    const nb = t => t.replace(/\d-\d/g, x => `<span class="nb">${x}</span>`);
    f.text = (t, h) => { tx.innerHTML = `<p class="say" id="m" tabindex="-1">${nb(t)}</p>${h || ''}`; say(t); };
    f.msg = (t, c) => { const m = $('#m', tx); m.innerHTML = nb(t); m.className = 'say ' + (c || ''); const w = $('#why', tx); if (w) w.remove(); say(t); };
    /** Explicația mai lungă, sub text. */
    f.why = h => { $('#m', tx).insertAdjacentHTML('afterend', `<div id="why" class="stack more-t">${nb(h)}</div>`); };
    f.draw = () => { const t = f.turn; f.board.set(t.pos); f.board.dice({ side: 0, v: f.shown, used: t.used(f.shown) }); f.board.allow(0, t.done ? null : moveOptions(t.pos, 0, t.left)); const g = $('[data-ok]', tx), u = $('[data-u]', tx); if (g) g.disabled = !t.done; if (u) u.disabled = !t.steps.length; };
    /** Cere o mutare; good(cheia poziției) → bun?; then(bun, prima încercare) */
    f.play = (p, dice, good, sol, then) => {
      f.shown = dice; f.turn = new Turn(p, 0, ...dice); let first = true; const kb = document.createElement('div'); kb.className = 'row-b'; kb.innerHTML = `<button class="btn" data-u>${icon('undo')}Retrage</button><button class="btn" data-h>${icon('bulb')}Arată</button><button class="btn pri" data-ok>Gata</button>`; tx.append(kb);
      $('[data-u]', kb).onclick = () => { f.turn.undo(); f.draw(); }; $('[data-h]', kb).onclick = () => { first = false; f.turn.reset(); f.draw(); f.board.arrows(sol().map(x => [0, x.from, x.to])); };
      $('[data-ok]', kb).onclick = () => { if (good(R.key(f.turn.pos))) { f.board.allow(0, null); kb.remove(); sfx('good'); then(true, first); } else { const nope = first, x = Explain.compare(p, 0, f.turn.steps, sol()); first = false; sfx('bad'); f.turn.reset(); f.draw(); f.msg('Se poate, dar nu asta căutăm. Mai încearcă.', 'no'); f.why(`<ul class="why">${x.why.slice(0, 2).map(t => `<li>${t}</li>`).join('')}</ul>`); if (nope) then(false, true); } }; f.draw();
    };
    f.stop = () => { f.dead = true; f.board.destroy(); }; return f;
  }

  function lesson(el, lid) {
    const l = FLAT.find(x => x.id === lid); if (!l) { location.replace('#/invata'); return; } const f = frame(el, l.title), nx = FLAT[FLAT.indexOf(l) + 1]; let s = -1;
    const go = b => { const n = $(b, f.tx); if (n) n.focus({ preventScroll: true }); };
    const cont = (t, more) => { f.msg(t, 'ok'); if (more) f.why(`<p>${more}</p>`); const b = document.createElement('button'); b.className = 'btn pri wide'; b.dataset.n = ''; b.textContent = 'Mai departe'; b.onclick = next; f.tx.append(b); b.focus({ preventScroll: true }); };
    function next() {
      s++; f.pips(l.steps.length, s); f.board.arrows([]); f.board.allow(0, null);
      if (s >= l.steps.length) { Store.lessonDone(l.id); sfx('end'); f.text('Lecția e gata.', `${nx ? `<a class="btn pri wide" data-n href="#/lectie/${nx.id}">Urmează: ${nx.title}</a>` : '<a class="btn pri wide" data-n href="#/deschideri">Urmează: prima mutare</a>'}<div class="row-b"><button class="btn" data-r>${icon('redo')}Încă o dată</button><a class="btn" href="#/joaca">Joacă</a></div>`); $('[data-r]', f.tx).onclick = () => { s = -1; next(); }; go('[data-n]'); return; }
      const x = l.steps[s], p = pos(x); f.board.set(p, s > 0); f.board.dice(null);
      if (x.dice) { f.text(x.t); const ok = x.want && x.want.map(w => after(p, w)); f.play(p, x.dice, k => !ok || ok.includes(k), () => (x.want ? steps(p, { d: x.dice, m: x.want[0] }) : R.plays(p, 0, ...x.dice)[0].steps), good => { if (good) cont(x.ok, x.more); }); return; }
      if (x.q) {
        f.text(x.t, `<div class="opts">${x.q.map((q, i) => `<button class="btn" data-q="${i}">${q}</button>`).join('')}</div>`);
        $('.opts', f.tx).onclick = e => { const b = e.target.closest('[data-q]'); if (!b || b.disabled) return; if (+b.dataset.q === x.right) { sfx('good'); $('.opts', f.tx).remove(); cont(x.ok, x.more); } else { sfx('bad'); b.disabled = true; f.msg('Nu asta. ' + x.t, 'no'); if (x.no) f.why(`<p>${x.no}</p>`); } }; return;
      }
      if (x.arrows) f.board.arrows(x.arrows); f.text(x.t, '<button class="btn pri wide" data-n>Mai departe</button>'); if (x.more) f.why(`<p>${x.more}</p>`); $('[data-n]', f.tx).onclick = next; if (s) go('[data-n]');
    }
    next(); return f.stop;
  }

  function openings(el) {
    const f = frame(el, 'Prima mutare'), c = Store.cards, mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]); const due = mix(dueOps()), fresh = OPENINGS.filter(o => !c[id(o)]), rest = mix(OPENINGS.filter(o => c[id(o)] && !due.includes(o)));
    const list = due.concat(mix(fresh), rest).slice(0, 5), res = []; let n = 0;
    function ask1() {
      const o = list[n], p = R.start(), ok = o.ok.map(w => after(p, w)); f.pips(list.length, n, res); f.board.arrows([]); f.board.set(p); f.text(`Începi cu ${o.r[0]}-${o.r[1]}. Ce muți?`);
      f.play(p, o.r, k => ok.includes(k), () => steps(p, { d: o.r, m: o.ok[0] }), (good, first) => {
        if (first || res[n] === undefined) { if (res[n] === undefined) { res[n] = good && first; Store.grade(id(o), res[n]); f.pips(list.length, n, res); } } if (!good) return;
        const others = o.ok.filter((_, i) => ok[i] !== R.key(f.turn.pos)).map(m => R.text(steps(p, { d: o.r, m }))); f.msg(o.why, 'ok'); if (o.more) f.why(`<p>${o.more}</p>`);
        f.tx.insertAdjacentHTML('beforeend', `${others.length ? `<p class="dim">La fel de bune: ${others.join(' sau ')}.</p>` : ''}<button class="btn pri wide" data-n>${n + 1 < list.length ? 'Următoarea' : 'Vezi rezultatul'}</button>`); const b = $('[data-n]', f.tx); b.onclick = () => { if (++n < list.length) { ask1(); } else end(); }; b.focus({ preventScroll: true });
      });
    }
    function end() { const k = res.filter(Boolean).length; f.pips(list.length, n, res); f.board.set(R.start()); f.board.dice(null); sfx('end'); f.text(`${k} din ${list.length} din prima.${k < list.length ? ' Ce ai greșit revine tura viitoare.' : ''}`, '<button class="btn pri wide" data-m>Încă cinci</button><a class="btn wide" href="#/joaca">Joacă un meci</a>'); $('[data-m]', f.tx).onclick = () => { f.stop(); cur = openings(el); }; $('[data-m]', f.tx).focus({ preventScroll: true }); }
    let cur = f.stop; ask1(); return () => cur();
  }
  window.Learn = { home, lesson, openings, due: () => dueOps().length, total: FLAT.length, _after: after, _pos: pos };
})();
