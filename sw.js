/*
 * Service worker of Mare Stellarum : Filius Viatoris.
 * Local shell cached at install, the page asked from the network first (new version as soon as it exists), the rest served from the cache.
 * To force an update, change VERSION.
 */
const VERSION = "v1.0.0";
const SHELL = [
  "./",
  "index.html",
  "css/style.css",
  "js/intro.js",
  "js/socle.js",
  "js/tactile.js",
  "js/donnees.js",
  "js/monstres.js",
  "js/cartes.js",
  "js/moteur.js",
  "js/rendu.js",
  "js/sauvegarde.js",
  "js/audio.js",
  "js/carte.js",
  "js/combat.js",
  "js/combat_scene.js",
  "js/menus.js",
  "js/recit.js",
  "js/aide.js",
  "js/extras.js",
  "manifest.webmanifest",
  "icons/icon.svg"
];
const CACHE = `mare-stellarum-filius-viatoris-${VERSION}`;
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mare-stellarum-filius-viatoris-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('index.html', copy)); }
          return res;
        })
        .catch(() => caches.match('index.html'))
    );
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
