const CACHE = 'myhub-v41';
const FILES = [
  './',
  './index.html',
  './style.css',
  './firebase-sync.js',
  './liquid-glass.js',
  './hub-shell.js',
  './automaton-3d.js',
  './signal-map.js',
  './money-3d.js',
  './tasks.html',
  './money.html',
  './invest.html',
  './assets.html',
  './collections.html',
  './portfolio.html',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('myhub-') && k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const allowed = FILES.some(file => new URL(file, self.registration.scope).href === req.url);
  if (!allowed) return;
  e.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)));
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
