// Starlit Living service worker: makes the app work offline.
// Change the number in CACHE every time any file changes, so phones pick up the new version.
const CACHE = 'sl-v6';
const FILES = [
  './', 'index.html', 'img/style-v3%202.css', 'img/style-v5-extra.css', 'teal-v1.css', 'img/app-v6.js', 'img/about-v1.js', 'img/folders-v1.js', 'img/extras-v1.js', 'img/reminders-v1.js', 'img/day-v1.js', 'img/colours-v1.js', 'path-v1.js', 'manifest.json', 'whatsnew-v1.js', 'site.json', 'quotes.json', 'reels.json', 'links.json', 'guides/guides.json',
  'img/logo.svg', 'img/icon-192%20(1).png', 'img/icon-512%20(1).png', 'img/icon-maskable.png', 'img/apple-touch-icon%20(1).png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('sl-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Only our own old caches are removed (other apps on the same website keep theirs).
// Network first, so new guides and reels show up; the saved copy is used when offline.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
