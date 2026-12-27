/**
 * Table — tabla. Aceeași componentă pentru joc, lecții și analiză.
 * Jucătorul 0 stă mereu jos, cu casa în dreapta. Câmpurile sunt butoane transparente, deci merg cu degetul, mouse-ul, tastatura și cititorul de ecran.
 *
 * Locurile unei piese, din partea jucătorului ei: 0–23 puncte, 24 bara, −1 scoasă.
 */
(function () {
  'use strict';
  const R = Rules, U = 100, TRAY = 95, MID = 90, E = 44, W = 12 * U + MID + TRAY, NS = 'http://www.w3.org/2000/svg';
  const PIP = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
  /** Tabla 3D: lumina vine din stânga sus. Stă în SVG, nu în app.css, fiindcă umplerile trimit la degradeurile de aici. Clasa x3 se vede doar la ea. */
  const lin = (id, a, b, v) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const rad = (id, a, b, c) => `<radialGradient id="${id}" cx=".36" cy=".3" r=".8"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  const DEFS = rad('x-m0', '#fffdf6', '#f4e8cc', '#cfb483') + rad('x-m1', '#d9455f', '#a8213d', '#6d0f25') + lin('x-r0', '#c9ae7c', '#fff9ea') + lin('x-r1', '#6a0e22', '#dd5a72') + lin('x-d0', '#ffffff', '#eadcbd') + lin('x-d1', '#cf3a55', '#8b1730') + lin('x-rim', '#8a5230', '#4a2612') + lin('x-bar', '#6f3f22', '#8a5230') + lin('x-f', '#2b7560', '#174a3b')
    + `<radialGradient id="x-sh"><stop offset=".72" stop-opacity=".5"/><stop offset="1" stop-opacity="0"/></radialGradient>` + lin('x-in', '#000000', '#000000', 1).replace('<stop stop', '<stop stop-opacity=".42" stop').replace('offset="1"', 'offset="1" stop-opacity="0"')
    + '<style>[data-board=relief] { .x3 { display: inline; } .rim { fill: url(#x-rim); } .f { fill: url(#x-f); } .mid { fill: url(#x-bar); } .man .in > circle:first-child { stroke: none; } .man.c0 .in > circle:first-child { fill: url(#x-m0); } .man.c1 .in > circle:first-child { fill: url(#x-m1); } .man.c0 .g { stroke: url(#x-r0); } .man.c1 .g { stroke: url(#x-r1); } .man .g { stroke-width: 5; } .man.c0 .sd { fill: #a98a55; } .man.c1 .sd { fill: #4d0918; } .man.off .x3, .shd.off { display: none; } .man .in, .man .sd { transform: scale(.93); } .man.c0 .slab { fill: url(#x-d0); } .man.c1 .slab { fill: url(#x-d1); } .die .df { stroke: none; } .die.c0 .df { fill: url(#x-d0); } .die.c1 .df { fill: url(#x-d1); } .die.c0 .ds { fill: #b39a68; stroke: none; } .die.c1 .ds { fill: #4d0918; stroke: none; } .l-cube .df { fill: url(#x-d0); stroke: none; } .l-cube .ds { fill: #b39a68; stroke: none; } }</style>';
  const dieSvg = (g, v) => { g.innerHTML = `<rect class="x3 ds" x="-36" y="-25" width="72" height="72" rx="16"/><rect class="df" x="-36" y="-36" width="72" height="72" rx="16"/>` + PIP[v].map(([x, y]) => `<circle cx="${x * 19}" cy="${y * 19}" r="7.500"/>`).join('') + '<path class="x3 gl" d="M-29 -14Q-29 -29 -14 -29H12"/>'; };

  class Board {
    /** o: { onMove(from, die[]), onRoll() } */
    constructor(host, o) {
      this.o = o || {}; this.host = host; host.classList.add('bd'); host.innerHTML = '';
      this.svg = el('svg', { 'aria-hidden': 'true' }); this.svg.innerHTML = `<defs>${DEFS}</defs>`; host.append(this.svg); this.hot = document.createElement('div'); this.hot.className = 'spots'; host.append(this.hot);
      this.men = []; this.pos = null; this.sel = null; this.opts = []; this.moves = null; this.H = 0; this.arr = []; this.cubeS = null; this.diceS = null;
      this.L = {}; for (const k of ['field', 'shade', 'marks', 'men', 'arrows', 'dice', 'cube']) this.L[k] = el('g', { class: 'l-' + k }, this.svg);
      for (let s = 0; s < 2; s++) for (let i = 0; i < 15; i++) { const g = el('g', { class: 'man c' + s }, this.L.men); g.innerHTML = '<ellipse class="x3 sd" cy="7" rx="46" ry="46"/><g class="in"><circle r="46"/><circle class="g" r="32"/><circle class="g" r="16"/><path class="x3 gl" d="M-37 -13A39 39 0 0 1 -6 -39"/></g><rect class="slab" x="-38" y="-9" width="76" height="18" rx="5"/><text dy="1"></text>'; const sh = el('ellipse', { class: 'x3 shd', cx: 7, cy: 13, rx: 52, ry: 50, fill: 'url(#x-sh)' }, this.L.shade); this.men.push({ g, sh, s, loc: null, k: 0 }); } // umbrele stau sub toate piesele
      this.buttons(); this.hot.addEventListener('pointerdown', e => this.down(e)); this.hot.addEventListener('click', e => this.click(e)); this.hot.addEventListener('keydown', e => this.key(e));
      this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(host); this.layout();
    }
    destroy() { this.ro.disconnect(); this.stopRoll(); }
    // ── Geometrie: coordonate în unități, x 0…W, y 0…H ──
    col(i) { const n = i < 12 ? 11 - i : i - 12; return n * U + (n > 5 ? MID : 0) + U / 2; } // centrul coloanei punctului i (văzut de jucătorul 0)
    /** Locul celei de-a k-a piese din n, pe `loc`, pentru jucătorul s. */
    spot(s, loc, k, n) {
      const H = this.H;
      if (loc < 0) return [W - TRAY / 2, s ? 60 + k * 20 : H - 60 - k * 20];
      if (loc === R.BAR) { const st = Math.min(88, (H / 2 - 150 - E) / Math.max(1, n - 1)); return [6 * U + MID / 2, s ? H / 2 - 98 - k * st : H / 2 + 98 + k * st]; }
      const i = s ? 23 - loc : loc, low = i < 12, room = H / 2 - 52 - E - this.gap, st = Math.min(92, n > 1 ? (room - 48) / (n - 1) : 92), y = 48 + E + k * st; return [this.col(i), low ? H - y : y];
    }
    layout() {
      const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; const H = Math.round(W * h / w); if (H === this.H) return; this.H = H; this.gap = Math.max(0, Math.min(50, (H / 2 - 560) / 2));
      this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`); this.field(); this.place(false); this.arrows(this.arr); if (this.diceS) this.dice(this.diceS); if (this.cubeS) this.cube(this.cubeS);
      for (const b of this.hot.children) this.boxFor(b);
    }
    field() {
      const H = this.H, tip = Math.min(H * .43, 500); let s = `<rect class="rim" width="${W}" height="${H}"/><rect class="f" y="${E}" width="${12 * U + MID}" height="${H - 2 * E}"/><rect class="mid" x="${6 * U}" width="${MID}" height="${H}"/><rect class="tray" x="${12 * U + MID + 8}" y="${E}" width="${TRAY - 16}" height="${H - 2 * E}" rx="10"/>`;
      for (let i = 0; i < 24; i++) { const x = this.col(i), low = i < 12, y0 = low ? H - E : E, y1 = low ? H - tip : tip, q = low ? -1 : 1; s += `<path class="p${i % 2}" d="M${x - 46} ${y0}L${x} ${y1}L${x + 46} ${y0}z"/><path class="vein" d="M${x - 26} ${y0}L${x} ${y0 + q * tip * .56}L${x + 26} ${y0}"/><path class="x3" fill="#00000026" d="M${x + 46} ${y0}L${x} ${y1}L${x} ${y0}z"/><text x="${x}" y="${low ? H - E / 2 + 2 : E / 2 + 2}">${i + 1}</text>`; }
      // Rama ridicată: umbră pe marginile postavului, muchie luminată pe lemn
      for (const x of [0, 6 * U + MID]) s += `<g class="x3"><rect x="${x}" y="${E}" width="${6 * U}" height="26" fill="url(#x-in)"/><rect width="${H - 2 * E}" height="20" transform="translate(${x} ${H - E}) rotate(-90)" fill="url(#x-in)"/><path d="M${x} ${H - E + 1.5}H${x + 6 * U}V${E}" fill="none" stroke="#ffe2b04d" stroke-width="3"/></g>`;
      s += `<path class="x3" d="M2 ${H}V2H${W}" fill="none" stroke="#ffe2b066" stroke-width="4"/><path class="x3" d="M${6 * U + 2} ${E}V${H - E}" stroke="#ffe2b04d" stroke-width="3"/>`;
      this.L.field.innerHTML = s + `<path class="hinge" d="M${6 * U + MID / 2} 0V${H}"/>`;
    }
    // ── Piese ──
    /** Arată o poziție. */
    set(pos, anim) {
      this.pos = R.clone(pos); const free = [];
      for (let s = 0; s < 2; s++) {
        const want = new Map(); for (let i = 0; i < 25; i++) if (pos[s][i]) want.set(i, pos[s][i]); const of = R.off(pos[s]); if (of) want.set(-1, of);
        const mine = this.men.filter(m => m.s === s), at = new Map(); mine.forEach(m => { if (!at.has(m.loc)) at.set(m.loc, []); at.get(m.loc).push(m); }); at.forEach(l => l.sort((a, b) => a.k - b.k)); const loose = [], need = [];
        at.forEach((l, loc) => { const n = want.get(loc) || 0; loose.push(...l.splice(n)); }); want.forEach((n, loc) => { for (let k = (at.get(loc) || []).length; k < n; k++) need.push([loc, k]); });
        need.forEach(([loc, k], i) => { const m = loose[i]; m.loc = loc; m.k = k; free.push(m); });
      }
      free.forEach(m => this.L.men.append(m.g)); this.place(anim !== false); this.label();
    }
    place(anim) {
      if (!this.pos || !this.H) return; for (const l of [this.L.men, this.L.shade]) l.classList.toggle('still', !anim); const cnt = {};
      for (const m of this.men) cnt[m.s + ':' + m.loc] = (cnt[m.s + ':' + m.loc] || 0) + 1;
      for (const m of this.men) { if (m.loc === null) continue; const n = cnt[m.s + ':' + m.loc], [x, y] = this.spot(m.s, m.loc, m.k, n); if (!m.drag) m.sh.style.transform = m.g.style.transform = `translate(${x}px,${y}px)`; m.sh.classList.toggle('off', m.loc < 0); m.g.classList.toggle('off', m.loc < 0); m.g.lastChild.textContent = n > 5 && m.k === n - 1 && m.loc >= 0 ? n : ''; }
    }
    top(s, loc) { return this.men.filter(m => m.s === s && m.loc === loc).sort((a, b) => b.k - a.k)[0]; }

    // ── Câmpurile de apăsat ──
    buttons() {
      const add = loc => { const b = document.createElement('button'); b.type = 'button'; b.dataset.l = loc; b.tabIndex = -1; this.hot.append(b); };
      for (let i = 12; i < 24; i++) add(i); for (let i = 11; i >= 0; i--) add(i); add(R.BAR); add(-1); this.hot.children[12].tabIndex = 0;
    }
    boxFor(b) {
      const l = +b.dataset.l; let x, y = 0, w = U, h = this.H;
      if (l < 0) { x = 12 * U + MID; w = TRAY; } else if (l === R.BAR) { x = 6 * U; w = MID; } else { x = this.col(l) - U / 2; h = this.H / 2; y = l < 12 ? h : 0; }
      b.style.cssText = `left:${x / W * 100}%;width:${w / W * 100}%;top:${y / this.H * 100}%;height:${h / this.H * 100}%`;
    }
    btn(loc) { return $(`[data-l="${loc}"]`, this.hot); }
    /** Butonul e numerotat din partea jucătorului 0; în doi, mută și celălalt. */
    toLoc(l) { return l < 0 || l === R.BAR || !this.side ? l : 23 - l; }
    label() {
      const p = this.pos; if (!p) return;
      for (const b of this.hot.children) {
        const l = +b.dataset.l, t = this.opts.some(o => o.to === this.toLoc(l)); let s;
        if (l < 0) s = `Piese scoase: ${R.off(p[0])} albe, ${R.off(p[1])} ${color(1, 1)}`; else if (l === R.BAR) s = `Bara: ${p[0][24]} albe, ${p[1][24]} ${color(1, 1)}`;
        else { const a = p[0][l], c = p[1][23 - l]; s = `Punctul ${this.side ? 24 - l : l + 1}: ${a ? nr(a, 'piesă albă', 'piese albe') : c ? nr(c, 'piesă ' + (color(1) === 'roșu' ? 'roșie' : 'neagră'), 'piese ' + color(1, 1)) : 'gol'}`; }
        b.setAttribute('aria-label', s + (t ? ', mutare posibilă' : '')); b.setAttribute('aria-pressed', this.sel !== null && this.toLoc(l) === this.sel);
      }
    }
    /** moves: Map(from → [{ to, dice:[…], hit }]) sau null când nu se poate muta. */
    allow(side, moves) { this.side = side || 0; this.moves = moves; this.sel = null; this.opts = []; this.host.classList.toggle('live', !!moves); this.marks(); }
    marks() {
      const H = this.H, side = this.side || 0; let s = '';
      const cnt = l => (this.pos ? this.pos[side][l] || 0 : 0);
      if (this.moves && this.sel === null) this.moves.forEach((_, f) => { const n = cnt(f), [x, y] = this.spot(side, f, n - 1, n); s += `<circle class="can" cx="${x}" cy="${y}" r="49"/>`; });
      if (this.sel !== null) { const n = cnt(this.sel), [x, y] = this.spot(side, this.sel, n - 1, n); s += `<circle class="sel" cx="${x}" cy="${y}" r="50"/>`; }
      for (const o of this.opts) {
        if (o.to < 0) { s += `<rect class="to" x="${W - TRAY + 6}" y="${side ? E : H / 2 + 6}" width="${TRAY - 12}" height="${H / 2 - 6 - E}" rx="14"/>`; continue; }
        const n = o.hit ? 0 : cnt(o.to), [x, y] = this.spot(side, o.to, n, n + 1); s += `<circle class="to${o.hit ? ' hit' : ''}" cx="${x}" cy="${y}" r="40"/>`;
      }
      this.L.marks.innerHTML = s; this.L.men.classList.toggle('dimmed', false); this.label();
    }
    pick(from) { this.sel = from; this.opts = from === null ? [] : this.moves.get(from) || []; this.marks(); }
    go(from, to) { const o = (this.moves.get(from) || []).find(x => x.to === to); if (!o) return false; this.sel = null; this.opts = []; this.o.onMove(from, o.dice); return true; }
    tap(l) {
      if (this.o.onRoll && !this.moves) { this.o.onRoll(); return; } if (!this.moves) return; const t = this.toLoc(l);
      if (this.sel !== null && this.opts.some(o => o.to === t)) { this.go(this.sel, t); return; }
      if (this.moves.has(t) && t !== this.sel) { const o = this.moves.get(t); if (o.length === 1) this.go(t, o[0].to); else this.pick(t); return; }
      if (this.sel !== null) this.pick(null);
    }
    click(e) { const b = e.target.closest('button'); if (!b) return; if (this.moved) { this.moved = false; return; } this.focus(b, true); this.tap(+b.dataset.l); }
    focus(b, quiet) { for (const x of this.hot.children) x.tabIndex = x === b ? 0 : -1; if (!quiet) b.focus({ preventScroll: true }); }
    focusNow() { const b = [...this.hot.children].find(x => x.tabIndex === 0); if (b) b.focus({ preventScroll: true }); }
    key(e) {
      const b = e.target.closest('button'); if (!b) return; const l = +b.dataset.l, D = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 9, ArrowDown: 9 }[e.key];
      if (e.key === 'Escape' && this.sel !== null) { this.pick(null); e.stopPropagation(); return; } if (!D) return; e.preventDefault(); e.stopPropagation();
      // Rând de sus: 13…18, bara, 19…24, scoase; rând de jos la fel
      const row = low => { const r = []; for (let c = 0; c < 12; c++) { if (c === 6) r.push(R.BAR); r.push(low ? 11 - c : 12 + c); } r.push(-1); return r; };
      const low = l === R.BAR || l < 0 ? this.lowRow : l < 12, r = row(low), i = r.indexOf(l); this.lowRow = D === 9 ? !low : low; this.focus(this.btn(D === 9 ? row(!low)[i] : r[Math.max(0, Math.min(r.length - 1, i + D))]));
    }
    down(e) {
      this.moved = false; const b = e.target.closest('button'); if (!b || !this.moves || e.button || !e.isPrimary) return; const from = this.toLoc(+b.dataset.l); if (!this.moves.has(from)) return;
      const man = this.top(this.side, from), r = this.host.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, touch = e.pointerType !== 'mouse'; let go = false;
      const mv = ev => {
        if (!go && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 7) return; if (!go) { go = true; man.drag = true; this.moved = true; this.pick(from); this.L.men.append(man.g); man.g.classList.add('drag'); man.sh.classList.add('off'); }
        man.g.style.transform = `translate(${(ev.clientX - r.left) / r.width * W}px,${(ev.clientY - r.top) / r.height * this.H - (touch ? 70 : 0)}px)`;
      };
      const up = ev => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!go) return; man.drag = false; man.g.classList.remove('drag'); setTimeout(() => { this.moved = false; }, 0);
        const y = ev.clientY - (touch ? 70 * r.width / W : 0), x = ev.clientX, t = ev.type === 'pointerup' ? [...this.hot.children].find(q => { const z = q.getBoundingClientRect(); return x >= z.left && x < z.right && y >= z.top && y < z.bottom; }) : null;
        const past = ev.type === 'pointerup' && this.opts.some(o => o.to < 0) && x > r.right - r.width * .1;
        if (!this.moves || !(past ? this.go(from, -1) : t && this.go(from, this.toLoc(+t.dataset.l)))) { this.place(true); if (this.moves) this.pick(null); }
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    }

    // ── Zaruri, cub, săgeți ──
    /** d: { side: 0|1, v:[a,b], used:[bool…], open } sau null. Dubla se vede ca patru zaruri. */
    dice(d) {
      this.diceS = d; this.stopRoll(); const g = this.L.dice; g.innerHTML = ''; if (!d) return []; const H = this.H, y = H / 2, out = [];
      const put = (v, x, s, used, k, sc) => { const o = el('g', { class: `die c${s}${used ? ' used' : ''}`, style: `transform:translate(${x}px,${y}px) rotate(${[-8, 7, -4, 9][k]}deg) scale(${(sc || 1.12) * (this.H > 1450 ? 1.25 : 1)})` }, g); dieSvg(o, v); out.push([o, v]); };
      const cx = s => (s ? 3 * U : 9 * U + MID);
      if (d.open) { put(d.v[0], cx(0), 0, false, 0); put(d.v[1], cx(1), 1, false, 1); return out; }
      const l = d.v[0] === d.v[1] ? [d.v[0], d.v[0], d.v[0], d.v[0]] : d.v, st = (l.length > 2 ? 92 : 104) * (this.H > 1450 ? 1.2 : 1); l.forEach((v, i) => put(v, cx(d.side) + (i - (l.length - 1) / 2) * st, d.side, d.used && d.used[i], i, l.length > 2 ? .98 : 1.12)); return out;
    }
    /** Rostogolește și se oprește pe valori. */
    /** Oprește rostogolirea; cine o aștepta merge mai departe. */
    stopRoll() { clearInterval(this.rollT); this.L.dice.classList.remove('rolling'); const f = this.rolled; this.rolled = null; if (f) f(); }
    roll(d, ms) {
      const l = this.dice(d); if (matchMedia('(prefers-reduced-motion: reduce)').matches || ms < 100) return Promise.resolve();
      this.L.dice.classList.add('rolling'); const t0 = performance.now();
      return new Promise(ok => { this.rolled = ok; this.rollT = setInterval(() => { const end = performance.now() - t0 > ms; l.forEach(([g, v]) => dieSvg(g, end ? v : 1 + Math.random() * 6 | 0)); if (end) this.stopRoll(); }, 65); });
    }
    /** c: { v, owner, offer } sau null */
    cube(c) { this.cubeS = c; const H = this.H; if (!c) { this.L.cube.innerHTML = ''; return; } const y = c.owner < 0 ? H / 2 : c.owner ? 46 : H - 46; this.L.cube.innerHTML = `<g style="transform:translate(${6 * U + MID / 2}px,${y}px)"><rect class="x3 ds" x="-36" y="-27" width="72" height="72" rx="12"/><rect class="df" x="-36" y="-36" width="72" height="72" rx="12"/><text dy="2">${c.v === 1 ? 64 : c.v}</text></g>`; }
    /** l: [[side, from, to]…] */
    arrows(l) {
      this.arr = l || []; if (!this.H) return; const n = {};
      this.L.arrows.innerHTML = this.arr.map(([s, f, t], i) => {
        const at = loc => { const c = this.pos ? (loc < 0 ? R.off(this.pos[s]) : this.pos[s][loc]) : 0; return this.spot(s, loc, Math.max(0, c - 1), Math.max(1, c)); }, k = f + ':' + t; n[k] = (n[k] || 0) + 1; if (n[k] > 1) return '';
        const [x1, y1] = at(f), [x2, y2] = at(t), L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, p = (d, o) => `${(x1 + ux * d - uy * o).toFixed(1)},${(y1 + uy * d + ux * o).toFixed(1)}`, c = this.arr.filter(a => a[1] === f && a[2] === t).length;
        return `<polygon points="${p(0, 9)} ${p(L - 40, 9)} ${p(L - 40, 28)} ${p(L, 0)} ${p(L - 40, -28)} ${p(L - 40, -9)} ${p(0, -9)}"/>` + (c > 1 ? `<g style="transform:translate(${(x1 + x2) / 2}px,${(y1 + y2) / 2}px)"><circle r="30"/><text dy="1">×${c}</text></g>` : '');
      }).join('');
    }
  }
  /** Pentru tablă: de pe fiecare loc, unde se poate ajunge cu unul sau mai multe zaruri. */
  function options(pos, s, dice) {
    const map = new Map();
    const walk = (p, dl, from, at, used, hit) => {
      for (const x of R.steps(p, s, dl)) {
        if (used.length && x.from !== at) continue; const f = used.length ? from : x.from, q = R.clone(p); R.push(q, s, x.from, x.die); const r = dl.slice(); r.splice(r.indexOf(x.die), 1); const u = used.concat(x.die);
        if (!map.has(f)) map.set(f, []); const l = map.get(f), old = l.find(o => o.to === x.to); if (!old) l.push({ to: x.to, dice: u, hit: x.hit, n: u.length }); else if (old.n > u.length) Object.assign(old, { dice: u, hit: x.hit, n: u.length });
        if (x.to >= 0) walk(q, r, f, x.to, u, x.hit);
      }
    };
    walk(pos, dice, null, null, [], false); return map;
  }
  window.Board = Board; window.moveOptions = options;
})();
