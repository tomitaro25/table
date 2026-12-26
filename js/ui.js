/** Table — bucăți de interfață folosite peste tot. */
(function () {
  'use strict';
  const I = {
    play: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500h.01M12 12h.01M15.500 15.500h.01" stroke-width="3"/>', book: '<path d="M4 5c3-1 6-.5 8 1 2-1.500 5-2 8-1v14c-3-1-6-.5-8 1-2-1.500-5-2-8-1zM12 6v14"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>', undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0 0 12 3z"/>',
    flag: '<path d="M6 21V4M6 4c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M14 6l-6 6 6 6"/>', fwd: '<path d="M10 6l6 6-6 6"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', redo: '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4"/>', next: '<path d="M6 6l6 6-6 6M13 6l6 6-6 6"/>',
  };
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
  /** „1 punct”, „3 puncte”, „24 de puncte” */
  const nr = (n, one, many) => (n === 1 ? `1 ${one}` : `${n} ${n === 0 || (n % 100 > 0 && n % 100 < 20) ? '' : 'de '}${many}`);
  const dec = (x, d) => x.toFixed(d === undefined ? 1 : d).replace('.', ',').replace('-', '−');

  // ── Ferestre: butonul Înapoi le închide ──
  const dlg = $('#sheet'); let after = null, open = false, closing = false;
  function sheet(title, html) {
    dlg.innerHTML = `<div class="in"><header><h2 id="sheet-t">${title}</h2><button class="ibtn" data-x aria-label="Închide">${icon('x')}</button></header>${html}</div>`;
    if (!open) { open = true; history.pushState({ sheet: 1 }, ''); dlg.showModal(); } $('[data-x]', dlg).onclick = () => closeSheet(); return dlg;
  }
  function closeSheet(then) { if (!open) { if (then) then(); return; } if (closing) return; closing = true; after = then || null; history.back(); }
  function sheetPopped() { if (!open) return; open = closing = false; dlg.close(); const f = after; after = null; if (f) f(); }
  dlg.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); }); dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });
  function ask(title, text, yes, fn, cls) {
    const d = sheet(title, `<p>${text}</p><div class="row-b"><button class="btn" data-n>Renunță</button><button class="btn ${cls || 'pri'}" data-y>${yes}</button></div>`);
    $('[data-n]', d).onclick = () => closeSheet(); $('[data-y]', d).onclick = () => closeSheet(fn);
  }
  let tt; const tEl = $('#toast');
  function toast(msg, act, fn) {
    clearTimeout(tt); tEl.textContent = ''; const s = document.createElement('span'); s.textContent = msg; tEl.append(s);
    if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { tEl.hidden = true; fn(); }; tEl.append(b); }
    tEl.hidden = false; tt = setTimeout(() => { tEl.hidden = true; }, act ? 15000 : 4500);
  }
  const say = t => { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = t; }, 60); };
  const seg = (n, l, o, v, hide) => `<div class="fld">${hide ? '' : `<span class="lbl" aria-hidden="true">${l}</span>`}<fieldset class="seg" aria-label="${l}">${o.map(([x, t]) => `<label><input type="radio" name="${n}" value="${x}" ${String(v) === String(x) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset></div>`;
  const sw = (n, l, on) => `<label class="sw"><span>${l}</span><input type="checkbox" role="switch" name="${n}" ${on ? 'checked' : ''}></label>`;
  /** O piesă de joc desenată: s = 0 albă, 1 colorată. */
  const chip = s => `<svg class="chip c${s}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.500"/><circle class="g" cx="20" cy="20" r="12.500"/><circle class="g" cx="20" cy="20" r="6"/></svg>`;
  /** Numele culorii a doua depinde de tablă. */
  const color = (s, f) => (s ? (Store.settings.board === 'lemn' ? ['negru', 'negre'] : ['roșu', 'roșii'])[f ? 1 : 0] : ['alb', 'albe'][f ? 1 : 0]);
  Object.assign(window, { $, $$, icon, nr, dec, sheet, closeSheet, sheetPopped, ask, toast, say, seg, sw, chip, color });
})();
