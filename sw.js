/* Offline support: app files are cached so the app opens without network.
   Audio files themselves are stored by the app in IndexedDB. */
const CACHE = 'audio-lib-v134';
const SHELL = ['./', 'index.html', 'cloud.js', 'config.js', 'manifest.webmanifest', 'spotify.html', 'vendor/lame.min.js',
  'vendor/firebase-app-compat.js', 'vendor/firebase-auth-compat.js', 'vendor/firebase-firestore-compat.js',
  'vendor/firebase-storage-compat.js', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const CDN = ['https://cdn.jsdelivr.net/', 'https://fonts.googleapis.com/', 'https://fonts.gstatic.com/'];
/* weak gym Wi-Fi: if the network has not answered within this time, open from the saved copy (the fresh copy is still saved
   for the next opening when it arrives) */
const WAIT_MS = 2500;
/* after the page itself came from the saved copy, its other files also come from the saved copy for a short while,
   so one opening never mixes an old page with newer files */
let fromCacheUntil = 0;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function fresh(req) {
  // cache:'no-cache' asks the server every time (a cheap check when nothing changed), so an update is never held back
  return fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then((r) => {
    if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
    return r;
  });
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const local = url.origin === self.location.origin;
  if (!local && !CDN.some((p) => req.url.startsWith(p))) return; // Firebase etc. go straight to network
  if (req.headers.has('range')) return;
  if (local) {
    const page = req.mode === 'navigate';
    const saved = () => caches.match(req, { ignoreSearch: page }).then((r) => r || caches.match('index.html'));
    if (!page && Date.now() < fromCacheUntil) {
      e.respondWith(saved().then((r) => r || fresh(req)));
      e.waitUntil(fresh(req).catch(() => {}));
      return;
    }
    const net = fresh(req);
    e.waitUntil(net.catch(() => {}));
    e.respondWith(new Promise((resolve) => {
      let done = false;
      const useSaved = () => saved().then((r) => {
        if (done) return;
        if (r) { done = true; if (page) fromCacheUntil = Date.now() + 15000; resolve(r); }
      });
      const t = setTimeout(useSaved, WAIT_MS);
      net.then((r) => { if (!done) { done = true; clearTimeout(t); resolve(r); } })
        .catch(() => { clearTimeout(t); saved().then((r) => { if (!done) { done = true; resolve(r || Response.error()); } }); });
    }));
  } else {
    // versioned CDN files: cache first
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
      return res;
    })));
  }
});
