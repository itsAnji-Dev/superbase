const cacheName =
  'lifehub-shell-' + encodeURIComponent(self.registration.scope) + '-modules1'
const files = [
  './',
  'index.html',
  'manifest.json',
  'icon.svg',
  'overview.js',
  'overview.css',
  'orbit.js',
  'cinema.css',
  'valley.js',
  'ronin.js',
  'story.js',
  'session.js',
  'model.js',
  'backup.js',
  'rows.js',
  'modules.js',
  'workspaces.js',
  'firebase-sync.js',
  'style.css','modules.css',
  'liquid-glass.js',
  'hub-shell.js',
  'automaton-3d.js',
  'signal-map.js',
  'money-3d.js',
  ...[
    'tasks',
    'money',
    'invest',
    'assets',
    'collections',
    'portfolio',
    'immersive',
  ].flatMap((name) => [name + '.html', name + '.js']),
]
const urls = new Set(
  files.map((path) => new URL(path, self.registration.scope).href),
)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          [...urls].map((url) => new Request(url, { cache: 'reload' })),
        ),
      )
      .then(() => self.skipWaiting()),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (
          name !== cacheName &&
          name.startsWith(
            'lifehub-shell-' +
              encodeURIComponent(self.registration.scope) +
              '-',
          )
        )
          await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !urls.has(req.url)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(req)) || fetch(req)
    })(),
  )
})
