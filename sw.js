// Tiene una copia dell'app sul dispositivo, così si apre anche senza rete.
// A ogni modifica dei file va aumentato il numero di versione.
const VERSIONE = 'inventario-2';
const FILE = ['./', 'index.html', 'stile.css', 'app.js', 'dati.js', 'config.js', 'manifest.webmanifest',
  'icone/icona-180.png', 'icone/icona-192.png', 'lib/firebase-app.js', 'lib/firebase-auth.js',
  'lib/firebase-firestore.js', 'lib/zxing.js', 'lib/zxing_reader.wasm', 'lib/excel.js'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSIONE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('inventario-') && n !== VERSIONE).map(n => caches.delete(n))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSIONE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
