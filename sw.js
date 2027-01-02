// Offline support. Online: always the newest file. Offline: the copy saved by the Download button.
const CACHE = "anis-offline";
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const req = e.request, url = req.url;
  // "reload" is the Download button itself: it must reach the network
  if (req.method !== "GET" || req.cache === "reload") return;
  if (FONTS.test(url)) e.respondWith(caches.match(url, { ignoreVary: true }).then(hit => hit || fetch(req)));
  else if (url.startsWith(self.registration.scope)) e.respondWith(fresh(e));
});

async function fresh(e) {
  const req = e.request, cache = await caches.open(CACHE);
  const saved = await cache.match(req, { ignoreVary: true })
    || await cache.match(req, { ignoreSearch: true, ignoreVary: true })
    || (req.mode === "navigate" ? await cache.match(self.registration.scope) : undefined);
  const net = fetch(req, { cache: "no-cache" }).then(res => {
    // keep the downloaded copy up to date when the site changes
    if (saved && res.status === 200) {
      const copy = res.clone();
      e.waitUntil(cache.delete(req, { ignoreSearch: true }).then(() => cache.put(req, copy)).catch(() => {}));
    }
    return res;
  });
  if (!saved) return net;
  // weak signal: do not keep the person waiting
  const slow = new Promise(done => setTimeout(done, 4000, saved));
  return Promise.race([net.then(res => res.ok || res.type === "opaqueredirect" ? res : saved), slow]).catch(() => saved);
}
