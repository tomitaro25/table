/** Table — service worker. La fiecare versiune publicată se schimbă VERSION; altfel telefoanele nu primesc noutățile. */
const VERSION = 'table-v9';
const ASSETS = ['./', 'index.html', 'manifest.json', 'css/app.css', 'js/theme.js', 'js/rules.js', 'js/match.js', 'js/net.js', 'js/engine.js', 'js/store.js', 'js/ui.js', 'js/sound.js', 'js/board.js', 'js/data-lessons.js', 'js/online.js', 'js/explain.js', 'js/play.js', 'js/review.js', 'js/learn.js', 'js/progress.js', 'js/app.js',
  'assets/gabarito-latin.woff2', 'assets/gabarito-latin-ext.woff2', 'assets/icon.svg', 'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable.png'];
self.addEventListener('install', e => {
  // cache: 'reload' ocolește cache-ul HTTP: altfel se pot amesteca fișiere vechi cu noi
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
});
// Pe același domeniu stau și alte aplicații: se șterg doar cache-urile acesteia
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('table-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
