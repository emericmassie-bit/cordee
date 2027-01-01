// Changer VERSION à chaque mise en ligne : c'est ce qui livre la nouvelle version.
const VERSION = 'cordee-11';
const FILES = ['./', 'style.css', 'app.js', 'logic.js', 'ciel.js', 'scene.js', 'boulets.js', 'jeux.js', 'messages.js', 'defis.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Le domaine github.io est partagé : on n'efface que nos propres caches.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cordee-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request)).then(r => r || fetch(e.request)));
});
