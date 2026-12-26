/* Keeps the app working offline. Raise the number when any file changes. */
const V = 'wardrobe-4';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'logo.svg', 'logo-dark.png', 'icon-192.png', 'manifest.webmanifest',
  'lib/exceljs.min.js', 'lib/jspdf.umd.min.js', 'lib/jspdf.plugin.autotable.min.js',
  'lib/pdf.min.js', 'lib/pdf.worker.min.js', 'lib/fonts/LiberationSans-Regular.ttf', 'lib/fonts/LiberationSans-Bold.ttf',
  'lib/barlow-latin-500-normal.woff2', 'lib/barlow-latin-600-normal.woff2', 'lib/barlow-latin-700-normal.woff2', 'lib/barlow-condensed-latin-700-normal.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('wardrobe-') && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
/* Newest version first, saved copy when there is no internet. */
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
