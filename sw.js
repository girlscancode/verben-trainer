/* Service worker pentru Verben-Trainer: aplicația funcționează offline.
   Când modifici verben-trainer.html, versiunea nouă se descarcă în fundal
   și apare la următoarea deschidere. Dacă schimbi lista de fișiere de mai jos,
   mărește numărul din CACHE. */
const CACHE = "verben-trainer-v3";
const ASSETS = [
  "./verben-trainer.html",
  "./lesetests.html",
  "./lesetests-daten.js",
  "./wortarten.html",
  "./manifest.webmanifest",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate: răspunde imediat din cache, actualizează în fundal.
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Nur die Startseite/Verben-Seite fällt offline auf verben-trainer.html zurück, nicht der Lese-Trainer.
  const isPage = req.mode === "navigate" && !/(lesetests|wortarten)\.html$/.test(url.pathname);
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: true }) ||
                   (isPage ? await cache.match("./verben-trainer.html") : undefined);
    const network = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    if (cached) { event.waitUntil(network.catch(() => {})); return cached; }
    return network;
  }));
});
