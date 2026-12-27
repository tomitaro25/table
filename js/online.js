/** Table — legătura cu serverul jocului online (server/worker.js). Cu URL gol, varianta online nu apare nicăieri. */
(function () {
  'use strict';
  const ONLINE_URL = 'https://table-online.tun-app.workers.dev'; // adresa serverului; apare și în Content-Security-Policy din index.html
  const URL0 = window.ONLINE_URL || ONLINE_URL, wsUrl = URL0.replace(/^http/, 'ws');
  const CODE = /^[A-HJ-NP-Z2-9]{8}$/, name = s => String(s || '').replace(/[^\p{L}\p{N} .\-]/gu, '').trim().slice(0, 16);
  let ws = null, want = null, tries = 0, timer = null, beat = null, heard = 0;
  const say = o => { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; };
  function dial() {
    clearTimeout(timer); if (!want) return; const w = new WebSocket(`${wsUrl}/cam/${want.code}`); ws = w; heard = Date.now();
    w.onopen = () => say({ t: 'join', key: want.key, name: want.name });
    w.onmessage = e => { if (w !== ws || !want) return; heard = Date.now(); if (e.data === 'pong') return; let q; try { q = JSON.parse(e.data); } catch { return; } if (q.t === 'state') tries = 0; const f = want.on; if (q.t === 'no') close(); f(q); };
    w.onclose = () => { if (w !== ws || !want) return; ws = null; want.on({ t: 'link', on: false }); timer = setTimeout(dial, Math.min(15000, 600 * 2 ** tries++)); };
    // Pe telefon, o legătură moartă nu anunță: dacă nu mai răspunde, se reia
    clearInterval(beat); beat = setInterval(() => { if (!ws || ws.readyState !== 1) return; if (Date.now() - heard > 25000) { const x = ws; x.onclose(); x.close(); return; } ws.send('ping'); }, 10000);
  }
  function close() { want = null; clearTimeout(timer); clearInterval(beat); if (ws) { const w = ws; ws = null; w.close(); } }
  const wake = () => { if (want && !document.hidden && (!ws || ws.readyState > 1)) { tries = 0; dial(); } };
  addEventListener('online', wake); document.addEventListener('visibilitychange', wake);
  window.Online = {
    enabled: !!URL0, CODE, name, close, say,
    newKey: () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''),
    link: code => `${location.origin}${location.pathname}#/intra/${code}`,
    async create(len, cube) { const r = await fetch(URL0 + '/nou', { method: 'POST', body: JSON.stringify({ len, cube }) }); if (!r.ok) throw new Error(r.status); const q = await r.json(); if (!CODE.test(q.code)) throw new Error('cod'); return q.code; },
    open(code, key, nm, on) { close(); want = { code, key, name: nm, on }; tries = 0; dial(); },
  };
})();
