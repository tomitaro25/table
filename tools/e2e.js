/**
 * Verificări în browser. Rulare: python3 -m http.server 8300 (din rădăcina proiectului), apoi node tools/e2e.js [grup…]
 * Grupuri: meci, atingeri, cub, final, reluare, lectii, asezare, date, offline. Cere Playwright.
 */
'use strict';
const { chromium } = require('playwright'), URL0 = process.env.TABLE_URL || 'http://localhost:8300/', only = process.argv.slice(2);
let bad = 0, n = 0; const ok = (c, t) => { n++; if (!c) { bad++; console.log('  ✗ ' + t); } };
const G = {
  async meci(b) {
    await Promise.all([{ mode: 'ai', level: 1, len: 3, cube: true }, { mode: '2', len: 3, cube: true }, { mode: 'ai', level: 5, len: 1, cube: false }].map(async o => {
      const p = await open(b, { width: 390, height: 844 }, o.level === 5); await p.evaluate(o => { Store.set({ fast: true }); const w = setTimeout; window.setTimeout = (f, t, ...a) => w(f, (t || 0) / 15, ...a); Store.current = { id: 't1', log: [], date: 1, hints: 0, ...o }; Play.reset(); route(); }, o);
      let i = 0, prev = '', same = 0;
      for (; i < 6000; i++) {
        const s = await p.evaluate(() => { const { m, turn } = Play._state(); if (!m || m.phase === 'over') return null; const q = x => !!document.querySelector(x); return { k: m.log.length + ':' + (turn ? turn.steps.length : 0), next: q('#end:not([hidden]) [data-e=next]'), take: q('[data-a=take]'), dbl: q('[data-a=double]'), big: q('.big:not(:disabled)'), best: window.finishFast && turn && !turn.steps.length && !turn.stuck && q('.bd.live') ? Engine.best(m, 0)[0].steps.map(x => m.turn && x.from < 24 ? 23 - x.from : x.from) : null, mv: q('.bd.live') ? [...moveOptions(turn.pos, m.turn, turn.left)].map(([f, l]) => [m.turn && f < 24 ? 23 - f : f, l.map(x => (x.to < 0 ? -1 : m.turn ? 23 - x.to : x.to))]) : null }; });
        if (i === 1500) await p.evaluate(() => { window.finishFast = true; }); // la întâmplare, un meci poate să nu se mai termine: de aici se mută bine
        if (!s) break; same = s.k === prev ? same + 1 : 0; prev = s.k; if (same > 500) { ok(false, 'blocat ' + JSON.stringify(s)); break; }
        const tap = x => p.locator(`[data-l="${x}"]`).tap({ position: { x: 8, y: 14 } });
        if (s.next) await p.tap('[data-e=next]'); else if (s.take) await p.tap(i > 1500 || Math.random() < .7 ? '[data-a=take]' : '[data-a=pass]');
        else if (s.best) await p.evaluate(() => { const { m, turn } = Play._state(); for (const x of Engine.best(m, 0)[0].steps) turn.step(x.from, x.die); Play.redraw(); });
        else if (s.mv) { const [f, l] = s.mv[Math.floor(Math.random() * s.mv.length)]; await tap(f); if (l.length > 1) await tap(l[Math.floor(Math.random() * l.length)]); }
        else if (s.dbl && Math.random() < .15) await p.tap('[data-a=double]'); else if (s.big) await p.tap('.big'); else await p.waitForTimeout(5);
      }
      ok(i < 6000, 'meciul nu se termină în 6000 de pași'); await p.waitForSelector('#end:not([hidden])'); ok(await p.evaluate(() => Store.games.length === 1 && !Store.current && (() => { const g = Store.games[0]; return new Match(g, g.log).phase === 'over'; })()), 'meciul nu e salvat');
      await p.tap('text=Vezi greșelile'); await p.waitForSelector('.luck', { timeout: 60000 }); ok(await p.evaluate(() => Store.games[0].an.length === Store.games[0].log.length), 'analiza nesalvată'); await p.reload(); await p.waitForSelector('.luck'); await done(p);
    }));
  },
  async atingeri(b) {
    const p = await open(b, { width: 390, height: 844 }); await put(p, ['o31'], { len: 1 });
    await p.locator('[data-l="7"]').tap(); ok(await p.evaluate(() => document.querySelectorAll('.to').length >= 2), 'destinațiile nu apar'); await p.locator('[data-l="4"]').tap(); ok(await st(p) === '7.3', 'mutarea pe atins ' + await st(p));
    await p.tap('[data-a=undo]'); ok(await st(p) === '', 'retragerea'); ok(await p.isDisabled('.big'), 'Gata activ prea devreme');
    const a = await p.locator('[data-l="7"]').boundingBox(), z = await p.locator('[data-l="4"]').boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + a.height - 20); await p.mouse.down(); await p.mouse.move(a.x + 40, a.y + 60, { steps: 4 }); await p.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 6 }); await p.mouse.up(); ok(await st(p) === '7.3', 'tragerea ' + await st(p));
    await p.tap('[data-a=undo]'); await p.tap('[data-a=hint]'); ok(await p.locator('.l-arrows > *').count() > 0, 'indiciul nu arată săgeți'); await p.locator('[data-l="7"]').tap(); await p.locator('[data-l="4"]').tap(); await p.locator('[data-l="5"]').tap(); ok(!(await p.isDisabled('.big')), 'Gata inactiv ' + await st(p)); await p.tap('.big'); await p.waitForFunction(() => Play._state().m.turn === 0 && !Play._state().busy, null, { timeout: 20000 }); ok(await p.innerText('.big') === 'Aruncă zarurile', 'nu revine rândul');
    await p.tap('[data-a=resign]'); await p.waitForSelector('dialog[open]'); await p.goBack(); await p.waitForTimeout(400); ok(!(await p.locator('dialog[open]').count()) && p.url().includes('joaca'), 'Înapoi nu închide fereastra'); await p.tap('[data-a=resign]'); await p.tap('dialog button:text-is("Cedez")'); await p.waitForSelector('#end:not([hidden])'); ok(await p.evaluate(() => Store.games[0].winner === 1), 'cedarea'); await done(p);
    const k = await open(b, { width: 1200, height: 800 }); await put(k, ['o31']); await k.evaluate(() => { document.querySelector('.spots [tabindex="0"]').focus(); }); for (const x of ['ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowUp']) await k.keyboard.press(x); ok(await k.evaluate(() => document.activeElement.dataset.l !== undefined && /\d|bar/i.test(document.activeElement.getAttribute('aria-label') || '')), 'tastatura pe tablă'); await k.locator('[data-l="7"]').focus(); await k.keyboard.press('Enter'); await k.locator('[data-l="4"]').focus(); await k.keyboard.press('Enter'); ok(await st(k) === '7.3', 'mutarea din tastatură ' + await st(k)); await done(k);
  },
  /** Calculatorul primește sau refuză cubul: refuzul trebuie să ducă la cartonașul de sfârșit. */
  async cub(b) {
    for (const yes of [true, false]) { const p = await open(b, { width: 390, height: 844 }); await put(p, ['o31', 'm7.3,5.1', 'r21', 'm12.2,23.1'], { len: 5, cube: true, level: 4 }); await p.evaluate(y => { Engine.takes = () => y; }, yes); await p.tap('[data-a=double]'); if (yes) { await p.waitForFunction(() => Play._state().m.cube.v === 2); ok(await p.innerText('.big') === 'Aruncă zarurile', 'după cub primit'); } else { await p.waitForSelector('#end:not([hidden])'); await p.tap('[data-e=next]'); ok(await p.innerText('.big') === 'Aruncă pentru început', 'partida următoare'); } await done(p); }
    const q = await open(b, { width: 390, height: 844 }); await q.evaluate(() => { Engine.wantsDouble = () => true; }); await put(q, ['o31', 'm7.3,5.1'], { len: 5, cube: true, level: 4 }); await q.waitForSelector('[data-a=pass]'); await q.tap('[data-a=pass]'); await q.waitForSelector('#end:not([hidden])'); ok(await q.evaluate(() => Play._state().m.score.join() === '0,1'), 'refuzul meu'); await done(q);
  },
  /** Finalul fără contact, jucat singur, oprit și pornit la loc. */
  async final(b) {
    await Promise.all(['ai', '2'].map(async mode => {
      const p = await open(b, { width: 390, height: 844 }); const log = await p.evaluate(() => { const d = () => 1 + Math.floor(Math.random() * 6); for (;;) { const m = new Match({ len: 1 }); m.apply('o31'); while (m.phase !== 'over' && (Rules.contact(m.pos) || m.turn || m.phase !== 'roll')) { if (m.phase === 'roll') m.apply('r' + d() + d()); m.apply(Match.moveEvent(Engine.move(m, 4))); } if (m.phase !== 'over' && Rules.pips(m.pos[0]) > 40) return m.log; } });
      await put(p, log, { len: 1, mode }); await p.tap('[data-a=auto]'); await p.waitForTimeout(900); await p.tap('[data-a=auto]'); await p.waitForFunction(() => !Play._state().busy, null, { timeout: 15000 }); await p.waitForTimeout(900); ok(await p.evaluate(() => { const s = Play._state(); return s.m.phase === 'over' || !s.busy; }), 'nu se oprește'); await p.evaluate(() => { const w = setTimeout; window.setTimeout = (f, t, ...a) => w(f, (t || 0) / 15, ...a); }); if (await p.locator('[data-a=auto]').count()) await p.tap('[data-a=auto]'); await p.waitForSelector('#end:not([hidden])', { timeout: 40000 }); await done(p);
    }));
  },
  async reluare(b) {
    const p = await open(b, { width: 390, height: 844 }); await put(p, ['o31', 'm7.3,5.1'], { mode: '2' }); await p.tap('.big'); await p.waitForTimeout(60); const d = await p.evaluate(() => Store.current.log.join()); await p.reload(); await p.waitForTimeout(500); ok(await p.evaluate(() => Store.current.log.join()) === d && /r\d\d$/.test(d), 'zarurile se schimbă la reîncărcare ' + d);
    ok(await p.locator('.die').count() >= 2, 'zarurile nu apar după reîncărcare'); await done(p);
    const q = await open(b, { width: 390, height: 844 }); await put(q, ['o13']); await q.waitForTimeout(100); await q.evaluate(() => { location.hash = '#/invata'; }); await q.waitForTimeout(1500); await q.evaluate(() => { location.hash = '#/joaca'; }); await q.waitForFunction(() => Play._state().m.turn === 0 && !Play._state().busy, null, { timeout: 15000 }); ok(await q.evaluate(() => Play._state().m.log.length === 2), 'plecat din pagină în timpul mutării'); await done(q);
    const r = await open(b, { width: 390, height: 844 }); await r.evaluate(() => { Store.current = { id: 'z', mode: 'ai', level: 2, len: 1, cube: false, log: ['o31', 'm0.6'], date: 1, hints: 0 }; }); await r.reload(); ok(await r.locator('#setup').count() === 1, 'partidă stricată'); await done(r);
  },
  async lectii(b) {
    const p = await open(b, { width: 390, height: 844 }); const ids = await p.evaluate(() => LESSONS.flatMap(c => c.lessons.map(l => l.id)));
    for (const id of ids) {
      await p.evaluate(i => { location.hash = '#/lectie/' + i; }, id); await p.waitForTimeout(60);
      for (let i = 0; i < 40; i++) {
        if (await p.evaluate(i => !!Store.lessons[i], id)) break;
        const w = await p.evaluate(i => { const s = document.querySelectorAll('.pips .d').length, l = LESSONS.flatMap(c => c.lessons).find(x => x.id === i); return { s, x: l.steps[s] }; }, id);
        if (await p.locator('[data-n]').count()) await p.tap('[data-n]'); else if (await p.locator('.opts').count()) { const wrong = w.x.right ? 0 : 1; await p.tap(`[data-q="${wrong}"]`); ok(await p.locator('.say.no').count() === 1, id + ': răspuns greșit neanunțat'); await p.tap(`[data-q="${w.x.right}"]`); }
        else { const m = w.x.want ? w.x.want[0] : await p.evaluate(x => { const q = Learn._pos(x); return Rules.plays(q, 0, ...x.dice)[0].steps.map(y => `${y.from + 1}.${y.die}`).join(' '); }, w.x); await p.tap('[data-h]'); for (const y of m.split(' ')) { const [f, d] = y.split('.').map(Number); await p.locator(`[data-l="${f - 1}"]`).tap({ position: { x: 8, y: 14 } }); if (await p.locator('.to').count()) await p.locator(`[data-l="${Math.max(-1, f - 1 - d)}"]`).tap({ position: { x: 8, y: 14 } }); } ok(!(await p.isDisabled('[data-ok]')), id + ': Gata inactiv'); await p.tap('[data-ok]'); }
      } ok(await p.evaluate(i => !!Store.lessons[i], id), 'lecția nu se termină: ' + id);
    }
    await p.evaluate(() => { location.hash = '#/deschideri'; }); await p.waitForTimeout(100);
    for (let i = 0; i < 5; i++) { const m = await p.evaluate(() => { const [a, b] = document.querySelector('#m').innerText.match(/(\d)-(\d)/).slice(1).map(Number); return OPENINGS.find(o => o.r[0] === a && o.r[1] === b).ok[0]; }); for (const y of m.split(' ')) { const [f, d] = y.split('.').map(Number); await p.locator(`[data-l="${f - 1}"]`).tap({ position: { x: 8, y: 14 } }); if (await p.locator('.to').count()) await p.locator(`[data-l="${f - 1 - d}"]`).tap({ position: { x: 8, y: 14 } }); } await p.tap('[data-ok]'); await p.tap('[data-n]'); }
    ok(/5 din 5/.test(await p.innerText('#m')), 'deschideri: ' + await p.innerText('#m')); ok(await p.evaluate(() => Object.keys(Store.cards).length === 5 && Learn.due() === 0), 'repetarea'); await done(p);
  },
  async asezare(b) {
    const LUM = `(()=>{const L=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};const P=s=>{const m=s.match(/[\\d.]+/g).map(Number);if(s.startsWith('color('))return [m[0]*255,m[1]*255,m[2]*255,m[3]===undefined?1:m[3]];return [m[0],m[1],m[2],m[3]===undefined?1:m[3]]};const out=[];for(const e of document.querySelectorAll('#view *, .top *, #nav *')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||e.closest('svg')||e.closest('.sr')||e.closest(':disabled'))continue;const r=e.getBoundingClientRect();if(!r.width)continue;const s=getComputedStyle(e);let q=e,bg=null;while(q){const c=P(getComputedStyle(q).backgroundColor);if(c[3]>.9){bg=c;break}q=q.parentElement}if(!bg)bg=P(getComputedStyle(document.body).backgroundColor);const a=L(P(s.color)),z=L(bg),k=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);if(k<4.5)out.push(e.className+':'+e.textContent.trim().slice(0,20)+' '+k.toFixed(2))}return out})()`;
    await Promise.all([[360, 640], [390, 844], [844, 390], [820, 1180], [1440, 900]].flatMap(([w, h]) => ['light', 'dark'].map(async t => {
      const p = await open(b, { width: w, height: h }, false, t); const chk = async at => { const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#view button:not([data-l]), #view a, .top button, #nav a')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 40 || r.width < 40); }).map(e => e.outerHTML.slice(0, 60)) })); ok(r.over <= 0, `${w}×${h} ${at}: iese din ecran cu ${r.over}`); ok(!r.small.length, `${w}×${h} ${at}: ținte mici ${r.small.slice(0, 2)}`); const c = await p.evaluate(LUM); ok(!c.length, `${w}×${h} ${t} ${at}: contrast ${c.slice(0, 3)}`); };
      await chk('start'); await put(p, ['o31'], { len: 5, cube: true }); await chk('joc'); const vis = await p.evaluate(() => { const a = document.querySelector('.big').getBoundingClientRect(), nav = document.querySelector('#nav').getBoundingClientRect(); return a.bottom - (nav.top > 100 ? nav.top : innerHeight); }); ok(vis <= 1, `${w}×${h}: butonul mare iese cu ${vis}`);
      await put(p, ['o31', 'm7.3,5.1', 'd'], { len: 5, cube: true, mode: '2' }); await chk('cub'); await put(p, ['o31', 'q1.1'], { len: 5 }); await chk('sfârșit');
      for (const x of ['invata', 'lectie/drum', 'deschideri', 'progres']) { await p.evaluate(x => { location.hash = '#/' + x; }, x); await p.waitForTimeout(80); await chk(x); } await done(p);
    })));
  },
  async date(b) {
    const p = await open(b, { width: 390, height: 844 }); const L = ['null', '[]', '{"app":"table"}', '{"app":"table","data":{"games":[{"id":"<img src=x onerror=alert(1)>","mode":"ai","level":1,"len":1,"log":[]}]}}', '{"app":"table","data":{"games":[{"id":"a","mode":"ai","level":1,"len":1,"log":["o31","m1.1"]}]}}', '{"app":"table","data":{"settings":[]}}'];
    for (const t of L) ok(await p.evaluate(t => !Store.restore(t), t), 'acceptă ' + t.slice(0, 80)); await p.evaluate(() => { Store.lessonDone('drum'); Store.rolled('me', 3, 3); }); const c = await p.evaluate(() => { const c = Store.backup(); Store.wipe(); return c; }); ok(await p.evaluate(c => Store.restore(c) && Store.lessons.drum === 1 && Store.dice.me.d === 1, c), 'copia nu se reface');
    await p.evaluate(() => { for (const k of ['settings', 'games', 'cards', 'days', 'dice', 'lessons', 'base', 'current']) localStorage.setItem('table_' + k, '{"x":[1,null],"n":"<b>"}'); }); for (const h of ['joaca', 'invata', 'progres', 'deschideri', 'partida/x', 'constructor', '%E0%A4%A']) { await p.goto(URL0 + '#/' + h); await p.reload(); ok((await p.innerText('#view')).length > 10, 'pagină goală ' + h); } await done(p);
    const x = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), q = await x.newPage(); q.errs = []; q.on('pageerror', e => q.errs.push(e.message)); await q.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocat', 'SecurityError'); } })); await q.goto(URL0); await q.click('text=Începe'); await q.waitForSelector('.big'); await done(q);
  },
  async offline(b) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(URL0); await p.waitForFunction(() => navigator.serviceWorker.ready.then(r => r.active.state === 'activated')); await p.waitForTimeout(300); await c.setOffline(true); await p.reload(); await p.click('text=Începe'); await p.click('.big'); await p.waitForTimeout(1500); ok(await p.locator('.die').count() > 0, 'nu merge fără internet'); await done(p);
  },
};
async function open(b, viewport, noTouch, colorScheme = 'light') { const c = await b.newContext({ viewport, hasTouch: true, colorScheme, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(15000); p.errs = []; p.on('pageerror', e => p.errs.push(e.stack.slice(0, 200))); p.on('console', m => m.type() === 'error' && p.errs.push(m.text().slice(0, 200))); await p.goto(URL0); return p; }
async function put(p, log, o) { await p.evaluate(([log, o]) => { Store.set({ fast: true }); Store.current = Object.assign({ id: 't1', mode: 'ai', level: 2, len: 3, cube: false, log, date: 1, hints: 0 }, o); Play.reset(); route(); }, [log, o]); await p.waitForTimeout(450); }
const st = p => p.evaluate(() => Play._state().turn.steps.map(x => x.from + '.' + x.die).join());
async function done(p) { ok(!p.errs.length, 'erori: ' + p.errs.join(' / ')); await p.context().close(); }
(async () => { const b = await chromium.launch(); await Promise.all(Object.keys(G).filter(k => !only.length || only.includes(k)).map(async k => { try { await G[k](b); console.log('· ' + k); } catch (e) { ok(false, k + ': ' + e.message.slice(0, 500)); } })); await b.close(); console.log(`${n} verificări, ${bad} greșeli`); process.exit(bad ? 1 : 0); })();
