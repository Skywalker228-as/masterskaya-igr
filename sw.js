// Хранит копию приложения на планшете. С интернетом берёт свежую версию, без него — сохранённую.
const CACHE = 'masterskaya-2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/fonts.css', 'fonts/rubik-cyrillic.woff2', 'fonts/rubik-latin.woff2', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['three.min', 'data', 'audio', 'models', 'stage', 'play', 'store', 'editor', 'lessons', 'ui', 'offline'].map(n => `js/${n}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('masterskaya-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
