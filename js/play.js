/** Table — partida: contra calculatorului sau în doi. Zarurile se salvează imediat, deci reîncărcarea nu le schimbă. */
(function () {
  'use strict';
  const R = Rules, L = Engine.LEVELS;
  let cur = null, m = null, turn = null, board = null, root = null, run = 0, busy = false, auto = false, note = '', shown = null;
  const wait = ms => new Promise(r => setTimeout(r, Store.settings.fast ? ms * .45 : ms));
  /** Zar cinstit: 1–6 cu șanse egale. */
  function die() { const a = new Uint8Array(1); do crypto.getRandomValues(a); while (a[0] > 251); return a[0] % 6 + 1; }

  // ── Online: jocul celuilalt vine de la server. Pe fiecare telefon jucătorul 0 e cel de aici, deci locul al doilea vede evenimentele în oglindă ──
  const link = { on: false, joined: false, foe: false, seat: 0 }; let conn = 0, chain = Promise.resolve(), asked = false;
  const net = () => cur.mode === 'net', mir = e => (!link.seat ? e : e[0] === 'o' ? 'o' + e[2] + e[1] : e[0] === 'q' ? `q${1 - e[1]}.${e[3]}` : e);
  const tell = (e, n) => Online.say({ t: 'ev', n, e, round: cur.round });
  /** Evenimentul meu: se aplică aici și, online, pleacă la server. */
  function mine(ev) { const n = m.log.length; if (net()) tell(ev, n); emit(ev); }
  function dial() {
    const id = ++conn; chain = Promise.resolve(); asked = false; Object.assign(link, { on: false, foe: false }); if (!net() || !cur.code) return;
    Online.open(cur.code, cur.key, Store.settings.name, q => { if (id !== conn || !cur || !net()) return; heard(q, id); });
  }
  function heard(q, id) {
    const late = f => { chain = chain.then(() => (id === conn && cur ? f() : 0)).catch(() => {}); };
    if (q.t === 'link') { link.on = false; if (asked) { asked = false; busy = false; } refresh(); return; }
    if (q.t === 'no') { drop(); toast({ lipsa: 'Partida asta nu mai există. Cere un link nou.', plin: 'În partida asta joacă deja doi oameni.' }[q.why] || 'Serverul nu a primit cererea.'); return; }
    if (q.t === 'state') link.seat = q.seat;
    if (q.t === 'state' || q.t === 'who') { const was = link.joined; link.on = true; link.joined = q.joined; link.foe = q.on[1 - link.seat]; const f = Online.name(q.names[1 - link.seat]); if (f) cur.foe = f; if (q.t === 'who' && !was && q.joined && link.seat === 0) { sfx('good'); toast(`${name(1)} a intrat. Puteți începe.`); } if (q.t === 'who') refresh(); }
    if (q.t === 'state') late(() => sync(q)); if (q.t === 'ev') late(() => (q.round !== cur.round || q.i > m.log.length || (q.i < m.log.length && m.log[q.i] !== mir(q.e)) ? again() : q.i === m.log.length ? foreign(mir(q.e)) : 0));
  }
  const again = () => { dial(); };
  async function sync(q) {
    const L = q.log.map(mir), pre = (a, b) => a.every((x, i) => x === b[i]); if (asked) { asked = false; busy = false; }
    if (q.round !== cur.round) { const re = cur.round > 0; Object.assign(cur, { id: `n${cur.code}r${q.round}`, round: q.round, len: q.len, cube: q.cube, date: Date.now(), hints: 0 }); rebuild(L); if (re) toast('Revanșă! Începe un meci nou.'); return; }
    if (pre(m.log, L) && L.length - m.log.length < 3) { if (L.length === m.log.length) { if (!busy) { refresh(); go(); } } else for (const e of L.slice(m.log.length)) await foreign(e); return; }
    if (pre(L, m.log) && m.log.length === L.length + 1 && 'mdtp'.includes(m.log[L.length][0])) { tell(m.log[L.length], L.length); return; } // mutarea mea n-a ajuns
    rebuild(L);
  }
  function rebuild(L) { run++; busy = false; auto = false; note = ''; shown = null; m = new Match(cur, L); newTurn(); if (m.phase === 'over') { if (!Store.games.some(g => g.id === cur.id)) finish(); } else save(); draw(); if (!m.result) go(); }
  /** Un eveniment venit de la server, arătat ca și cum s-ar juca aici. */
  async function foreign(e) {
    const k = e[0], id = conn; if (k === 'o' || k === 'r') { asked = false; await showDice(e); return; }
    if (k === 'm' && turn) {
      busy = true; turn.reset(); refresh(); if (turn.stuck) { note = 'Nicio mutare'; refresh(); await wait(900); }
      for (const t of e.length > 1 ? e.slice(1).split(',') : []) { if (id !== conn) return; const y = turn.step(...t.split('.').map(Number)); if (!y || !board) break; show(); knock(y); await wait(420); }
      if (id !== conn) return; say(`${name(m.turn)} mută ${R.text(turn.steps)}`); busy = false; emit(e); if (m.result) sfx('end'); refresh(); if (m.result) endCard(); else go(); return;
    }
    if (k === 'n') { next(); return; } if (k === 'q') { run++; busy = false; auto = false; } emit(e); if (k === 'd') { sfx('good'); say(name(m.turn) + ' dublează'); }
    if (k === 't') toast(`${name(1)} primește cubul. Se joacă pe ${m.cube.v}.`); if (k === 'p') toast(`${name(1)} refuză cubul.`); if (k === 'q' && m.result.winner === 0) toast(`${name(1)} a cedat.`); if (m.result) sfx('end'); refresh(); go();
  }
  async function share() {
    const url = Online.link(cur.code), text = 'Hai la o partidă de table!'; try { if (navigator.share) { await navigator.share({ title: 'Table', text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('Linkul e copiat. Trimite-l prietenului tău.'); } catch { toast(url); }
  }
  async function host(o) {
    try { const code = await Online.create(o.len, o.cube); begin({ mode: 'net', len: o.len, cube: o.cube, code, key: Store.room(code), round: 1, id: `n${code}r1`, foe: '' }); dial(); } catch { toast('Nu ajung la server. Verifică internetul și mai încearcă.'); return false; } return true;
  }
  /** Pagina deschisă din linkul primit. */
  function invite(el, code) {
    code = code.toUpperCase(); if (cur && net() && cur.code === code && m) { location.replace('#/joaca'); return; }
    if (!Online.enabled || !Online.CODE.test(code)) { el.innerHTML = '<div class="page"><h1>Linkul nu e bun</h1><p>Cere-i prietenului tău să-l trimită din nou.</p><a class="btn pri" href="#/joaca">Joacă altceva</a></div>'; return; }
    el.innerHTML = `<form class="setup stack"><h1>Ești invitat la table</h1><label class="fld"><span class="lbl">Cum te cheamă?</span><input class="inp" name="name" maxlength="16" autocomplete="given-name" value="${Store.settings.name}"></label>${m && !m.result ? '<p class="dim">Ai deja o partidă începută. Dacă intri aici, aceea nu se păstrează.</p>' : ''}<button class="btn pri wide">Intră în partidă</button></form>`;
    $('form', el).onsubmit = e => { e.preventDefault(); Store.set({ name: Online.name(new FormData(e.target).get('name')) }); begin({ mode: 'net', len: 1, cube: false, code, key: Store.room(code), round: 0, id: `n${code}r0`, foe: '' }); location.replace('#/joaca'); };
  }

  const two = () => cur.mode === '2', name = s => (two() ? (s ? cap(color(1)) : 'Alb') : s ? (net() ? cur.foe || 'Prietenul' : L[cur.level].name) : 'Tu'), human = s => two() || s === 0;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function restore() { const c = Store.current; if (!c) return; try { m = new Match(c, c.log); if (m.phase === 'over') throw 0; cur = c; newTurn(); } catch { Store.current = null; m = null; } }
  const newTurn = () => { turn = m.phase === 'move' ? new Turn(m.pos, m.turn, ...m.dice) : null; };
  const save = () => { cur.log = m.log; Store.current = cur; };

  function begin(o) { run++; busy = false; auto = false; note = ''; shown = null; cur = Object.assign({ id: 't' + Date.now().toString(36), log: [], date: Date.now(), hints: 0 }, o); m = new Match(cur); turn = null; save(); draw(); }

  /** Aplică un eveniment, salvează și merge mai departe. */
  function emit(ev) {
    m.apply(ev); newTurn(); note = '';
    if (m.phase === 'over') finish(); else save();
  }
  function finish() {
    const g = { id: cur.id, mode: cur.mode, level: cur.level, len: cur.len, cube: cur.cube, log: m.log, date: Date.now(), hints: cur.hints, foe: cur.foe, score: m.score.slice(), winner: m.score[0] > m.score[1] ? 0 : 1, mart: 0 };
    const t = new Match(g); for (const e of g.log) { t.apply(e); if (t.result && t.result.winner === 0 && t.result.kind === 'mart' && 'm' === e[0]) g.mart++; }
    Store.saveGame(g); Store.active(); Store.current = null; auto = false;
  }

  async function throwDice(first) {
    if (busy || !m) return;
    if (net()) { if (!link.on || !link.joined) return; busy = asked = true; tell(first ? 'o' : 'r', m.log.length); refresh(); return; } // zarurile vin de la server
    let a, b; do { a = die(); b = die(); } while (first && a === b); await showDice((first ? 'o' : 'r') + a + b);
  }
  async function showDice(ev) {
    const id = run, first = ev[0] === 'o', a = +ev[1], b = +ev[2], s = m.turn; busy = true; emit(ev); shown = [a, b]; if (!two() && !first && !(net() && s)) Store.rolled(s ? 'ai' : 'me', a, b);
    refresh(true); if (board) { sfx('dice'); await board.roll(first ? { v: [a, b], open: true } : { side: s, v: [a, b] }, Store.settings.fast ? 260 : 560); }
    if (id !== run) return;
    if (first) { note = `${human(m.turn) && !two() ? 'Începi tu' : 'Începe ' + name(m.turn)} cu ${Math.max(a, b)}-${Math.min(a, b)}`; refresh(true); say(note); await wait(1100); if (id !== run) return; }
    else say(`${name(s)}: ${a} și ${b}`);
    busy = false; go();
  }

  /** Ce urmează: mutarea calculatorului, o tură fără mutări sau așteptarea omului. */
  async function go() {
    refresh(); if (!m || busy || !board) return; if (m.result) { endCard(); return; } const id = run, dead = () => id !== run, s = m.turn; if (net() && !human(m.phase === 'double' ? 1 - s : s)) return;
    if (m.phase === 'double' && !human(1 - s)) {
      busy = true; refresh(); await wait(900); if (dead()) return; const yes = Engine.takes(m, cur.level); busy = false; emit(yes ? 't' : 'p'); toast(yes ? `${name(1)} primește cubul. Se joacă pe ${m.cube.v}.` : `${name(1)} refuză cubul.`); if (!yes) sfx('end'); refresh(); go(); return;
    }
    if (m.phase === 'roll' && (!human(s) || auto)) {
      busy = true; refresh(); await wait(auto ? 250 : 500); if (dead()) return; if (human(s) && !auto) { busy = false; refresh(); return; }
      if (!auto && Engine.wantsDouble(m, cur.level)) { busy = false; emit('d'); sfx('good'); say(name(1) + ' dublează'); refresh(); return; }
      busy = false; throwDice(false); return;
    }
    if (m.phase === 'move' && (!human(s) || auto)) {
      busy = true; refresh(); await wait(auto ? 200 : 350); if (dead()) return; if (human(s) && !auto) { busy = false; refresh(); return; }
      if (turn.stuck) { note = 'Nicio mutare'; refresh(); await wait(1100); if (dead()) return; }
      else {
        const st = human(s) ? Engine.best(m, 0)[0].steps : Engine.move(m, cur.level);
        for (const x of st) { const y = turn.step(x.from, x.die); if (!y) break; show(); knock(y); await wait(auto ? 260 : 460); if (dead()) return; }
        say(`${name(s)} mută ${R.text(turn.steps)}`);
      }
      busy = false; commit(); return;
    }
    if (m.phase === 'move' && turn.stuck) say('Nu ai nicio mutare');
  }
  const knock = x => sfx(x.hit ? 'hit' : x.to < 0 ? 'off' : 'move');
  function commit() { mine(Match.moveEvent(turn.steps)); if (m.result) sfx('end'); refresh(); if (m.result) { say(result().replace(/<[^>]+>/g, '')); endCard(); } else go(); }

  function onMove(from, dice) {
    if (!turn || busy) return; let at = from; for (const d of dice) { const x = turn.step(at, d); if (!x) break; knock(x); at = x.to; } board.arrows([]); note = '';
    if (turn.done && Store.settings.auto) { show(); commit(); } else refresh();
  }
  function hint() {
    if (!turn || busy || turn.stuck || net()) return; turn.reset(); cur.hints++; save(); refresh(); const b = Engine.best(m)[0];
    board.arrows(b.steps.map(x => [m.turn, x.from, x.to])); note = 'Indiciu: ' + R.text(b.steps); strips(); say(note);
  }
  function resign() {
    if (m.phase === 'open') { ask('Oprești meciul?', net() ? 'Poți reveni oricând pe același link, timp de 30 de zile.' : 'Meciul început nu se păstrează.', 'Oprește', drop, 'hot'); return; }
    const s = two() ? (m.phase === 'double' ? 1 - m.turn : m.turn) : 0, k = Engine.resignCost(m, s), pts = k * m.cube.v;
    ask(two() ? `Cedează ${name(s)}?` : 'Cedezi partida?', `${k === 2 ? 'După cum stau piesele, se socotește marț' : 'Se socotește linie'}: ${nr(pts, 'punct', 'puncte')} pentru ${two() ? name(1 - s) : name(1)}.`, 'Cedez', () => { if (!m || m.result) return; if (net()) { if (!tell('q', m.log.length)) toast('Nu e legătură la internet.'); return; } run++; busy = false; auto = false; emit(`q${s}.${k}`); sfx('end'); refresh(); endCard(); }, 'hot');
  }
  function drop() { if (cur && net()) { conn++; Online.close(); } run++; busy = false; auto = false; cur = null; m = null; turn = null; Store.current = null; draw(); }
  function next() { run++; emit('n'); shown = null; draw(); }

  // ── Desen ──
  function who(s) {
    const lost = net() && (s ? link.on && link.joined && !link.foe && 'Deconectat' : !link.on && 'Fără legătură'); const p = turn ? turn.pos : m.pos, act = !m.result && (m.phase === 'double' ? 1 - m.turn : m.turn) === s; let st = '';
    if (lost) st = lost; else if (note && (m.turn === s || m.turn < 0)) st = note; else if (act && busy && !human(s)) st = `<span class="think">${m.phase === 'double' ? 'Se gândește' : 'E la rând'}</span>`;
    else if (act && m.phase === 'move' && turn.stuck) st = 'Nicio mutare'; else if (act) st = two() ? 'La rând' : s ? '' : 'Rândul tău';
    return `<span class="av">${chip(s)}</span><div><b>${name(s)}</b><span class="dim sm num">${nr(R.pips(p[s]), 'pas', 'pași')}<span class="sr"> până la capăt</span></span></div><div class="st ${act ? 'on' : ''}">${st}</div>${cur.len > 1 ? `<div class="sc num" aria-label="Scor ${m.score[s]} din ${cur.len}">${m.score[s]}</div>` : ''}`;
  }
  function strips() { if (!root || !m) return; $('#w1', root).innerHTML = who(1); $('#w0', root).innerHTML = who(0); }
  /** Doar tabla, după fiecare pas. */
  function show() { board.set(turn ? turn.pos : m.pos); if (m.phase === 'move') board.dice({ side: m.turn, v: m.dice, used: turn.used(m.dice) }); strips(); }
  function refresh(rolling) {
    if (!root || !m) return; const p = m.phase, mine = p === 'move' && human(m.turn) && !busy && !auto;
    board.set(turn ? turn.pos : m.pos); if (!rolling) { if (p === 'move') board.dice({ side: m.turn, v: m.dice, used: turn.used(m.dice) }); else board.dice(null); }
    board.cube(m.cubeOn ? m.cube : null); board.o.onRoll = !busy && !auto && (p === 'open' || (p === 'roll' && human(m.turn))) ? () => throwDice(p === 'open') : null;
    board.allow(m.turn < 0 ? 0 : m.turn, mine && !turn.done ? moveOptions(turn.pos, m.turn, turn.left) : null); strips(); acts();
  }
  function acts() {
    log(); const a = $('#acts', root); if (!a) return; const G = $('.stage', root).classList; G.toggle('ask', !!m.result || (m.phase === 'double' && human(1 - m.turn))); G.toggle('more', m.cubeOn || (!R.contact(m.pos) && m.phase !== 'open')); const p = m.phase, my = human(m.turn), race = !R.contact(m.pos) && p !== 'open' && !m.result; a.hidden = !!m.result; $('.alt', root).hidden = !!m.result; if (m.result) return;
    let big;
    if (p === 'double' && human(1 - m.turn)) { a.className = 'offer card stack'; a.innerHTML = `<p class="say"><b>${two() ? name(m.turn) + ' dublează.' : name(1) + ' dublează.'}</b> ${two() ? name(1 - m.turn) + ', primești' : 'Primești'} să jucați pe ${m.cube.v * 2}? Dacă refuzi, pierzi ${nr(m.cube.v, 'punct', 'puncte')}.</p><div class="row-b"><button class="btn pri" data-a="take">Primesc</button><button class="btn hot" data-a="pass">Refuz</button></div>`; a.scrollIntoView({ block: 'nearest' }); return; }
    if (net() && p === 'open' && link.on && !link.joined) {
      a.className = 'offer card stack'; G.add('ask'); a.innerHTML = `<p class="say"><b>Trimite linkul prietenului tău.</b> Partida începe când intră și el.</p><p class="code" aria-label="Codul partidei">${cur.code}</p><div class="row-b"><button class="btn pri" data-a="share">Trimite linkul</button><button class="btn" data-a="resign">Renunță</button></div>`; return;
    }
    if (net() && !link.on) big = ['', 'Se conectează…']; else if (p === 'open') big = ['open', 'Aruncă pentru început']; else if (p === 'roll' && my) big = ['roll', 'Aruncă zarurile']; else if (p === 'move' && my && turn.stuck) big = ['done', 'Mai departe']; else if (p === 'move' && my) big = ['done', 'Gata']; else big = ['', two() ? '…' : 'Mută ' + name(1)];
    const off = !big[0] || busy || auto || (big[0] === 'done' && !turn.done);
    a.className = 'acts'; a.innerHTML = `<button data-a="undo" ${!turn || !turn.steps.length || busy || !my || auto ? 'disabled' : ''}>${icon('undo')}Retrage</button><button data-a="hint" ${p !== 'move' || !my || busy || auto || turn.stuck || net() ? 'disabled' : ''}>${icon('bulb')}Indiciu</button><button data-a="resign">${icon('flag')}${p === 'open' && !m.log.length ? 'Oprește' : 'Cedează'}</button>
      <button class="btn pri big" data-a="${big[0]}" ${off ? 'disabled' : ''}>${big[1]}</button>${m.canDouble(m.turn) && my && !busy && !auto ? `<button class="btn dbl" data-a="double">Dublează la ${m.cube.v * 2}</button>` : ''}${race ? `<button class="btn dbl" data-a="auto" aria-pressed="${auto}">${auto ? 'Oprește jocul automat' : 'Joacă singur finalul'}</button>` : ''}`;
  }
  /** Ultimele ture, pe ecran lat. */
  function log() {
    const e = $('#log', root); if (!e) return; const t = new Match(cur), l = []; let d = ''; for (const x of m.log) { const s = t.turn; t.apply(x); if ('or'.includes(x[0])) d = t.dice.join('-'); if (x[0] === 'm') l.push([s, d, R.text(t.last)]); if (x[0] === 'n') l.length = 0; }
    e.innerHTML = l.slice(-9).reverse().map(([s, d, x]) => `<p><i class="dot c${s}"></i><b class="num">${d}</b><span>${x}</span></p>`).join('');
  }
  function act(k) {
    ({ share, open: () => throwDice(true), roll: () => throwDice(false), undo: () => { if (turn && !busy) { turn.undo(); board.arrows([]); note = ''; refresh(); } }, hint, resign,
      done: () => { if (turn && turn.done && !busy) commit(); }, double: () => { if (busy || !m.canDouble(m.turn)) return; mine('d'); refresh(); go(); },
      take: () => { mine('t'); go(); }, pass: () => { mine('p'); sfx('end'); refresh(); endCard(); }, auto: () => { auto = !auto; if (auto) { if (turn && !busy) turn.reset(); go(); } else refresh(); },
    }[k] || (() => {}))();
  }

  function result() {
    const r = m.result, w = r.winner, K = { linie: 'linie', mart: 'marț', cub: 'cub refuzat', cedare: 'cedare' }, over = m.phase === 'over';
    const h = two() ? `${name(w)} câștigă${over && cur.len > 1 ? ' meciul' : ''}` : w ? (over && cur.len > 1 ? 'Ai pierdut meciul' : 'Ai pierdut') : over && cur.len > 1 ? 'Ai câștigat meciul!' : 'Ai câștigat!';
    return `<h1>${h}</h1><p>${cap(K[r.kind])}${r.pts > 1 || cur.len > 1 ? `, ${nr(r.pts, 'punct', 'puncte')}` : ''}.${cur.len > 1 ? ` Scor ${r.score[0]}–${r.score[1]}${over ? '' : ', se joacă până la ' + cur.len}.` : ''}</p>`;
  }
  function endCard() {
    if (!root || !m || !m.result) return; const over = m.phase === 'over', e = $('#end', root); e.hidden = false; e.className = 'card stack end ' + (two() ? '' : m.result.winner ? 'loss' : 'win');
    e.innerHTML = result() + (over ? `<a class="btn pri wide" href="#/partida/${cur.id}">Vezi greșelile și norocul</a><div class="row-b"><button class="btn" data-e="again">Revanșă</button><button class="btn" data-e="new">Alt meci</button></div>` : '<button class="btn pri wide" data-e="next">Partida următoare</button><button class="btn wide" data-e="stop">Oprește meciul</button>'); e.scrollIntoView({ block: 'nearest' });
  }
  function setup() {
    const s = Store.settings;
    if (s.mode === 'net' && !Online.enabled) s.mode = 'ai'; return `<form class="setup stack" id="setup"><h1>Cu cine joci?</h1>${seg('mode', 'Mod', [['ai', 'Calculatorul'], ['2', 'În doi, aici'], ...(Online.enabled ? [['net', 'Online']] : [])], s.mode, true)}
      <div class="stack" id="ai-only"><fieldset class="foe" aria-label="Adversarul">${L.slice(1).map((x, i) => `<label><input type="radio" name="level" value="${i + 1}" ${s.level === i + 1 ? 'checked' : ''}><span><i class="pile">${'<u></u>'.repeat(i + 1)}</i><small>${x.name}</small></span></label>`).join('')}</fieldset><p id="ldesc" class="dim" style="min-height:3em"></p></div>
      <p id="two-only" class="dim">Pe rând, pe același ecran. Unul joacă cu albele, celălalt cu ${color(1) === 'negru' ? 'negrele' : 'roșiile'}.</p>
      <div id="net-only" class="stack"><p class="dim">Joci cu un prieten, fiecare pe telefonul lui. Primești un link pe care i-l trimiți.</p><label class="fld"><span class="lbl">Cum te cheamă?</span><input class="inp" name="name" maxlength="16" autocomplete="given-name" value="${s.name}"></label></div>
      ${seg('len', 'Cât jucați', [[1, 'O partidă'], [3, 'La 3'], [5, 'La 5'], [7, 'La 7']], s.len)}<div id="cube-only">${sw('cube', 'Cu cub de dublare', s.cube)}</div><button class="btn pri wide">Începe</button></form>`;
  }
  function bindSetup(f) {
    const up = () => {
      const v = Object.fromEntries(new FormData(f)), t = Store.totals()[v.level], n = t ? t.w + t.l : 0; $('#ai-only', f).hidden = v.mode !== 'ai'; $('#net-only', f).hidden = v.mode !== 'net'; $('#two-only', f).hidden = v.mode !== '2'; $('#cube-only', f).hidden = v.len === '1';
      $('#ldesc', f).textContent = L[+v.level].desc + (n ? ` Scorul vostru: ${t.w}–${t.l}.` : ''); return v;
    };
    f.onchange = up; up(); f.onsubmit = async e => { e.preventDefault(); const v = up(), o = { mode: v.mode, level: +v.level, len: +v.len, cube: !!v.cube }; Store.set({ ...o, name: Online.name(v.name) }); if (v.mode === 'net') { const b = $('.pri', f); b.disabled = true; await host(o); b.disabled = false; return; } begin(v.mode === '2' ? { mode: '2', len: o.len, cube: o.cube } : o); board.focusNow(); };
  }
  function draw() {
    if (!root) return; if (board) board.destroy();
    root.innerHTML = `<div class="stage ${m ? '' : 'pre'}"><section class="bcol" aria-label="Tabla">${m ? '<div class="who" id="w1"></div>' : ''}<div class="bwrap"><div id="bd"></div></div>${m ? '<div class="who" id="w0"></div>' : ''}</section><section class="stack" id="side"></section></div>`;
    board = new Board($('#bd', root), { onMove }); const side = $('#side', root);
    if (!m) { board.set(R.start(), false); side.innerHTML = setup(); bindSetup($('#setup', side)); return; }
    side.innerHTML = '<div id="end" hidden></div><div id="acts" class="acts"></div>' + `<button class="btn wide alt" data-e="fresh">${Online.enabled && !net() ? 'Alt meci sau online' : 'Alt meci'}</button>` + (cur.len > 1 ? '<p class="dim sm" id="crw" hidden>Partida Crawford: unul mai are nevoie de un singur punct, așa că acum nu se dublează.</p>' : '') + '<div id="log" class="log" aria-hidden="true"></div>';
    side.onclick = e => {
      const a = e.target.closest('[data-a]'), b = e.target.closest('[data-e]'); if (a) { const kb = !e.detail; act(a.dataset.a); if (kb && !document.activeElement.closest('dialog') && board) { const g = $('.big:not(:disabled)', root); if (g) g.focus({ preventScroll: true }); else board.focusNow(); } }
      if (b && net() && 'next again'.includes(b.dataset.e)) { if (b.dataset.e === 'next' ? tell('n', m.log.length) : Online.say({ t: 'again' })) b.disabled = true; else toast('Nu e legătură la internet.'); return; }
      if (b) ({ next, again: () => begin({ mode: cur.mode, level: cur.level, len: cur.len, cube: cur.cube }), new: drop, fresh: () => ask('Începi alt meci?', net() ? 'La acesta poți reveni pe același link, timp de 30 de zile.' : 'Partida de acum nu se păstrează.', 'Alt meci', drop, 'hot'), stop: () => ask('Oprești meciul?', net() ? 'Poți reveni oricând pe același link, timp de 30 de zile.' : 'Scorul de până acum nu se păstrează.', 'Oprește', drop, 'hot') })[b.dataset.e]();
    };
    if ($('#crw', side)) $('#crw', side).hidden = !m.crawford; board.set(turn ? turn.pos : m.pos, false); refresh(); if (m.result) endCard();
  }
  restore();
  window.Play = {
    mount(el) { root = el; run++; busy = false; if (turn && !human(m.turn)) turn.reset(); draw(); if (m && !m.result) go(); if (m && net()) dial(); return () => { if (cur && net()) { conn++; Online.close(); } run++; busy = false; auto = false; if (board) board.destroy(); root = null; board = null; if (m && m.phase === 'over') { m = null; cur = null; turn = null; } }; },
    key(e) { if (!m || !root || m.result) return; if (e.key === ' ' || e.key === 'Enter') { const b = $('.big:not(:disabled)', root); if (b) { e.preventDefault(); b.click(); } } },
    invite, _link: link,
    reset() { run++; busy = false; cur = null; m = null; turn = null; restore(); }, redraw: draw,
    _state: () => ({ m, turn, busy, cur }), _emit: e => { emit(e); refresh(); },
  };
})();
