/* Tema se aplică înainte de desenarea paginii, ca să nu clipească. */
window.applyTheme = function () {
  let s = {}; try { s = JSON.parse(localStorage.getItem('table_settings')) || {}; } catch { /* implicite */ }
  const d = s.theme === 'dark' || (s.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches), r = document.documentElement;
  r.dataset.theme = d ? 'dark' : 'light'; r.dataset.board = s.board === 'lemn' ? 'lemn' : 'albastru';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = d ? '#0b1a20' : '#e2ebed';
};
applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
