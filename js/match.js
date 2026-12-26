/**
 * Table — meciul, ca șir de evenimente scurte. Starea se obține mereu refăcând șirul, așa că
 * salvarea, analiza și (mai târziu) jocul online folosesc același lucru: lista `log`.
 *
 *  o35      aruncarea de început: jucătorul 0 dă 3, jucătorul 1 dă 5 (niciodată egale)
 *  r31      cel la rând aruncă
 *  m23.1,12.3   mută: indicele de plecare și zarul folosit; „m” singur = nu are mutare
 *  d t p    dublează cubul / primește / refuză
 *  q0.1     jucătorul 0 cedează 1 punct (sau 2)
 *  n        partida următoare
 */
(function (root) {
  'use strict';
  const R = root.Rules || require('./rules.js').Rules;

  class Match {
    /** cfg: { len: 1|3|5|7, cube: bool } */
    constructor(cfg, log) {
      this.len = cfg.len; this.cubeOn = !!cfg.cube && cfg.len > 1; this.score = [0, 0]; this.log = []; this.crawfordDone = false; this.games = 0; this.fresh();
      for (const e of log || []) this.apply(e);
    }
    fresh() {
      this.pos = R.start(); this.turn = -1; this.phase = 'open'; this.dice = []; this.cube = { v: 1, owner: -1 }; this.result = null; this.games++;
      this.crawford = this.cubeOn && !this.crawfordDone && this.score.includes(this.len - 1); if (this.crawford) this.crawfordDone = true;
    }
    canDouble(s) { return this.cubeOn && this.phase === 'roll' && this.turn === s && !this.crawford && this.cube.v < 64 && (this.cube.owner < 0 || this.cube.owner === s) && this.score[s] + this.cube.v < this.len; }
    end(winner, mult, kind) {
      const pts = this.cube.v * mult; this.score[winner] += pts; this.result = { winner, pts, kind, score: this.score.slice() };
      this.phase = this.score[winner] >= this.len ? 'over' : 'end'; this.dice = [];
    }
    /** Aplică un eveniment sau aruncă o eroare, fără să schimbe nimic. */
    apply(e) {
      const no = () => { throw new Error('eveniment nepermis: ' + e); }, k = e[0], a = e.slice(1);
      if (k === 'o') { if (this.phase !== 'open' || !/^[1-6][1-6]$/.test(a) || a[0] === a[1]) no(); this.turn = a[0] > a[1] ? 0 : 1; this.dice = [+a[0], +a[1]]; this.phase = 'move'; }
      else if (k === 'r') { if (this.phase !== 'roll' || !/^[1-6][1-6]$/.test(a)) no(); this.dice = [+a[0], +a[1]]; this.phase = 'move'; }
      else if (k === 'm') {
        if (this.phase !== 'move') no(); const q = R.clone(this.pos), dice = R.expand(...this.dice), done = [];
        for (const t of a ? a.split(',') : []) {
          const m = /^(\d+)\.([1-6])$/.exec(t); if (!m || !R.steps(q, this.turn, dice).some(x => x.from === +m[1] && x.die === +m[2])) no();
          done.push(R.push(q, this.turn, +m[1], +m[2])); dice.splice(dice.indexOf(+m[2]), 1);
        }
        if (R.depth(q, this.turn, dice)) no();
        this.pos = q; this.last = done; const s = this.turn;
        if (R.off(q[s]) === 15) this.end(s, R.worth(q, s), R.worth(q, s) === 2 ? 'mart' : 'linie'); else { this.turn = 1 - s; this.phase = 'roll'; this.dice = []; }
      } else if (k === 'd') { if (!this.canDouble(this.turn)) no(); this.phase = 'double'; }
      else if (k === 't') { if (this.phase !== 'double') no(); this.cube = { v: this.cube.v * 2, owner: 1 - this.turn }; this.phase = 'roll'; }
      else if (k === 'p') { if (this.phase !== 'double') no(); this.end(this.turn, 1, 'cub'); }
      else if (k === 'q') { const m = /^([01])\.([12])$/.exec(a); if (!m || !['roll', 'move', 'double'].includes(this.phase)) no(); this.end(1 - m[1], +m[2], 'cedare'); }
      else if (k === 'n') { if (this.phase !== 'end') no(); this.fresh(); }
      else no();
      this.log.push(e); return this;
    }
    static moveEvent(st) { return 'm' + st.map(x => `${x.from}.${x.die}`).join(','); }
  }
  /** Mutarea în curs de făcut: pas cu pas, cu retragere, până se confirmă. */
  class Turn {
    constructor(pos, side, a, b) { this.from = pos; this.side = side; this.all = R.expand(a, b); this.reset(); }
    reset() { this.pos = R.clone(this.from); this.left = this.all.slice(); this.steps = []; }
    get done() { return !R.depth(this.pos, this.side, this.left); }
    get stuck() { return !this.steps.length && this.done; }
    step(from, die) { if (!R.steps(this.pos, this.side, this.left).some(x => x.from === from && x.die === die)) return null; const x = R.push(this.pos, this.side, from, die); this.left.splice(this.left.indexOf(die), 1); this.steps.push(x); return x; }
    undo() { const x = this.steps.pop(); if (!x) return false; R.pull(this.pos, this.side, x); this.left.push(x.die); this.left.sort((p, q) => q - p); return true; }
    /** Care dintre zarurile arătate sunt folosite (în ordinea aruncării). */
    used(shown) { if (this.all.length === 4) return this.all.map((_, i) => i < 4 - this.left.length); const l = this.left.slice(); return shown.map(v => { const i = l.indexOf(v); if (i < 0) return true; l.splice(i, 1); return false; }); }
  }
  root.Match = Match; root.Turn = Turn;
})(typeof module !== 'undefined' ? module.exports : window);
