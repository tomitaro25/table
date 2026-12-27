/** Table — pagini, setări și actualizări. */
(function () {
  'use strict';
  const NAV = [['joaca', 'play', 'Joacă'], ['invata', 'book', 'Învață'], ['progres', 'chart', 'Progres']], view = $('#view'); let off = null, page = '', last = null;
  $('#gear').innerHTML = icon('gear');
  function nav() { const on = { lectie: 'invata', deschideri: 'invata', partida: 'progres', intra: 'joaca' }[page] || page, due = Learn.due(); $('#nav').innerHTML = NAV.map(([k, i, t]) => `<a href="#/${k}" ${k === on ? 'aria-current="page"' : ''}>${icon(i)}<span>${t}</span>${k === 'invata' && due ? `<b aria-label="${due} de repetat">${due}</b>` : ''}</a>`).join(''); }
  window.route = function () {
    const h = location.hash, [, p, arg] = h.split('/'), same = last === h; if (off) off(); off = null; last = h; page = p || 'joaca'; view.innerHTML = ''; let a; try { a = decodeURIComponent(arg || ''); } catch { a = ''; }
    const P = { joaca: () => Play.mount(view), invata: () => Learn.home(view), lectie: () => Learn.lesson(view, a), deschideri: () => Learn.openings(view), progres: () => Progress.mount(view), intra: () => Play.invite(view, a), partida: () => Review.mount(view, a) };
    if (!Object.hasOwn(P, page)) page = 'joaca'; try { off = P[page]() || null; } catch { view.innerHTML = '<div class="page"><h1>Pagina nu se poate deschide</h1><p>Datele salvate pentru ea sunt stricate.</p><a class="btn pri" href="#/invata">Înapoi</a></div>'; } nav(); const n = NAV.find(x => x[0] === page); document.title = (n ? n[2] + ' · ' : '') + 'Table'; if (!same) scrollTo(0, 0);
  };
  addEventListener('hashchange', () => { route(); view.focus({ preventScroll: true }); }); addEventListener('popstate', () => sheetPopped());
  addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,dialog,button,a')) return; if (page === 'joaca') Play.key(e); if (page === 'partida') Review.key(e); });
  $('#gear').onclick = () => {
    const s = Store.settings, d = sheet('Setări', `<form class="stack">${seg('theme', 'Aspect', [['auto', 'Ca telefonul'], ['light', 'Luminos'], ['dark', 'Întunecat']], s.theme)}${seg('board', 'Tabla', [['albastru', 'Albastră'], ['lemn', 'Lemn'], ['relief', '3D']], s.board)}<div>${sw('auto', 'Confirmă singur mutarea, fără „Gata”', s.auto)}${sw('fast', 'Joc rapid', s.fast)}${sw('nums', 'Numerele punctelor', s.nums)}${sw('sound', 'Sunete', s.sound)}</div></form><p class="dim sm">Table v8 · <a href="https://github.com/tomitaro25/table" rel="noopener">Cod sursă și licențe</a></p>`);
    let ch = false; $('form', d).onchange = e => { const t = e.target; ch = true; Store.set({ [t.name]: t.type === 'checkbox' ? t.checked : t.value }); applyTheme(); nums(); };
    d.addEventListener('close', () => { if (ch && page === 'joaca') route(); }, { once: true });
  };
  const nums = () => { document.documentElement.dataset.nums = Store.settings.nums ? 1 : 0; }; nums();
  if (!location.hash) history.replaceState(null, '', '#/joaca'); route();
  // ── Actualizări: pagina nu se reîncarcă singură în mijlocul partidei ──
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const had = !!navigator.serviceWorker.controller; let asked = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && asked) location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      const offer = w => toast('E gata o versiune nouă.', 'Actualizează', () => { asked = true; w.postMessage({ type: 'SKIP_WAITING' }); }); if (reg.waiting && had) offer(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    }).catch(() => {});
  }
})();
