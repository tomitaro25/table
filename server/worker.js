/**
 * Table — serverul jocului online. O cameră (Durable Object) ține un meci între doi oameni:
 * aruncă zarurile, verifică fiecare eveniment cu aceleași reguli ca aplicația și îl trimite celuilalt.
 *
 *  POST /nou { len, cube }     → { code }           cameră nouă
 *  GET  /cam/COD (WebSocket)   mesaje JSON:
 *    client → { t:'join', key, name }   key: secretul locului, ales de telefon; primul venit e jucătorul 0
 *             { t:'ev', n, e }          n = câte evenimente a văzut; e = „o”, „r” (zarurile le pune serverul), „m…”, „d”, „t”, „p”, „q”, „n”
 *             { t:'again' }             revanșă, după ce meciul s-a terminat
 *    server → { t:'state', seat, round, len, cube, log, names, on }   { t:'ev', i, e, round }   { t:'who', names, on }   { t:'no', why }
 */
import { DurableObject } from 'cloudflare:workers';
import engine from '../js/engine.js';
import match from '../js/match.js';
const { Engine } = engine, { Match } = match;

const ORIGINS = [/^https:\/\/tomitaro25\.github\.io$/, /^http:\/\/localhost:\d+$/], KEEP = 30 * 864e5;
const CODE = /^[A-HJ-NP-Z2-9]{8}$/, KEY = /^[a-f0-9]{32}$/, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const die = () => { const a = new Uint8Array(1); do crypto.getRandomValues(a); while (a[0] > 251); return a[0] % 6 + 1; };
const cleanName = s => (typeof s === 'string' ? s.replace(/[^\p{L}\p{N} .\-]/gu, '').trim().slice(0, 16) : '');

export default {
  async fetch(req, env) {
    const u = new URL(req.url), from = req.headers.get('Origin') || '', good = ORIGINS.some(r => r.test(from));
    const cors = good ? { 'Access-Control-Allow-Origin': from, 'Access-Control-Allow-Headers': 'content-type', Vary: 'Origin' } : {}, out = (o, status = 200) => Response.json(o, { status, headers: cors });
    if (u.pathname === '/') return new Response('Table online: serverul merge.'); if (!good) return out({ why: 'origine' }, 403);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (u.pathname === '/nou' && req.method === 'POST') {
      if (env.NEW_LIMIT && !(await env.NEW_LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'local' })).success) return out({ why: 'prea des' }, 429);
      let b; try { b = JSON.parse((await req.text()).slice(0, 200)); } catch { b = null; } if (!b || ![1, 3, 5, 7].includes(b.len)) return out({ why: 'cerere' }, 400);
      for (let i = 0; i < 4; i++) { const code = [...crypto.getRandomValues(new Uint8Array(8))].map(x => ABC[x & 31]).join(''); if (await env.ROOMS.getByName(code).create({ len: b.len, cube: b.cube === true && b.len > 1 })) return out({ code }); }
      return out({ why: 'încearcă iar' }, 503);
    }
    const m = /^\/cam\/([^/]+)$/.exec(u.pathname); if (m && CODE.test(m[1]) && req.headers.get('Upgrade') === 'websocket') return env.ROOMS.getByName(m[1]).fetch(req);
    return out({ why: 'cale' }, 404);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); ctx.blockConcurrencyWhile(async () => { await this.load(); });
  }
  /** Meciul se reface din jurnal după ce camera a adormit. */
  async load() { this.s = (await this.ctx.storage.get('s')) || null; this.m = this.s ? new Match(this.s, this.s.log) : null; }
  async save() { this.s.log = this.m.log; await this.ctx.storage.put('s', this.s); }
  async create(cfg) { if (this.s) return false; this.s = { ...cfg, log: [], keys: [null, null], names: ['', ''], round: 1 }; this.m = new Match(this.s); await this.save(); await this.ctx.storage.setAlarm(Date.now() + KEEP); return true; }
  /** Camera nefolosită 30 de zile se șterge. */
  async alarm() { for (const w of this.ctx.getWebSockets()) w.close(1000, 'expirat'); await this.ctx.storage.deleteAll(); this.s = this.m = null; }

  async fetch() { const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a }); }
  seat(w) { const a = w.deserializeAttachment(); return a ? a.seat : -1; }
  on(but) { const o = [false, false]; for (const w of this.ctx.getWebSockets()) { const k = this.seat(w); if (w !== but && k >= 0 && w.readyState === 1) o[k] = true; } return o; }
  send(w, o) { try { w.send(JSON.stringify(o)); } catch { /* s-a închis între timp */ } }
  all(o) { for (const w of this.ctx.getWebSockets()) if (this.seat(w) >= 0) this.send(w, o); }
  state(w) { const s = this.s; this.send(w, { t: 'state', seat: this.seat(w), round: s.round, len: s.len, cube: s.cube, log: this.m.log, names: s.names, joined: !!s.keys[1], on: this.on() }); }
  who(but) { this.all({ t: 'who', names: this.s.names, joined: !!this.s.keys[1], on: this.on(but) }); }

  async webSocketMessage(w, raw) {
    if (typeof raw !== 'string' || raw.length > 400) { w.close(1009, 'mesaj prea mare'); return; } let q; try { q = JSON.parse(raw); } catch { return; } if (!q || typeof q !== 'object') return;
    const no = why => { this.send(w, { t: 'no', why }); w.close(1000, why); }; if (!this.s) { no('lipsa'); return; } const s = this.s, m = this.m;
    if (q.t === 'join') {
      if (!KEY.test(q.key || '')) { no('cheie'); return; } let k = s.keys.indexOf(q.key); if (k < 0) k = s.keys.indexOf(null); if (k < 0) { no('plin'); return; }
      s.keys[k] = q.key; s.names[k] = cleanName(q.name); w.serializeAttachment({ seat: k }); await this.save(); await this.ctx.storage.setAlarm(Date.now() + KEEP); this.state(w); this.who(); return;
    }
    const k = this.seat(w); if (k < 0) return;
    if (q.t === 'again') { if (m.phase !== 'over') { this.state(w); return; } s.round++; this.m = new Match(s); await this.save(); for (const x of this.ctx.getWebSockets()) if (this.seat(x) >= 0) this.state(x); return; }
    if (q.t !== 'ev' || typeof q.e !== 'string') return;
    // Un eveniment trimis peste o stare veche (apăsat de două ori, legătură întreruptă) nu se aplică; clientul primește starea adevărată
    if (q.n !== m.log.length || q.round !== s.round || !s.keys[1]) { this.state(w); return; }
    let e = q.e; const c = e[0], mine = m.turn === k;
    if (e === 'o') { let a, b; do { a = die(); b = die(); } while (a === b); e = 'o' + a + b; }
    else if (e === 'r' && mine) e = 'r' + die() + die();
    else if ((c === 'm' && mine) || (e === 'd' && mine) || ((e === 't' || e === 'p') && !mine) || e === 'n') { /* cum e scris */ }
    else if (e === 'q' && ['roll', 'move', 'double'].includes(m.phase)) e = `q${k}.${Engine.resignCost(m, k)}`;
    else { this.state(w); return; }
    try { m.apply(e); } catch { this.state(w); return; }
    await this.save(); this.all({ t: 'ev', i: m.log.length - 1, e, round: s.round });
  }
  async webSocketClose(w) { try { w.close(1000); } catch { /* deja închis */ } if (this.s) this.who(w); }
  async webSocketError(w) { if (this.s) this.who(w); }
}
