// Counterstance: the installable app's service worker, network first (CS-055, HQ 2026-10-29). Online, every request goes to the network
// as it always has, so every push to main is live the next time the app opens (the user tests builds as they land); the answer is kept as
// it passes. Only when the network fails, or gives nothing within 3 s, is the last copy served, so the app opens with no connection after
// one visit. The cache is the build's (sw.js?b=<build>, main.js): a new build's worker deletes the old one. Never on localhost (main.js
// registers it on https only, FB-1159: no dev gate). Kill switch: any page with ?nosw unregisters it and empties the cache (main.js); sw.js?b=kill does the same
// from here, for a build that must take it back from every device.
const V = new URL(self.location).searchParams.get('b') || '0', CACHE = 'cs-' + V, WAIT = 3000;
const kept = (u) => u.origin === self.location.origin || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com'; // (the game's own files and its fonts; never the matchmaker or anything posted)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE || V === 'kill') await caches.delete(k);
  if (V === 'kill') { await self.registration.unregister(); return; }
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (V === 'kill' || r.method !== 'GET' || !kept(u) || u.searchParams.has('nosw')) return;
  const box = caches.open(CACHE);
  const net = fetch(r).then((res) => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); box.then((c) => c.put(r, copy)).catch(() => {}); } return res; });
  e.waitUntil(net.then(() => box).catch(() => {})); // (the copy is written even after the page has its answer)
  e.respondWith((async () => {
    try { const res = await Promise.race([net, new Promise((ok) => setTimeout(() => ok(null), WAIT))]); if (res) return res; } catch (err) { /* no network: the last copy */ }
    const hit = await (await box).match(r, { ignoreSearch: r.mode === 'navigate' }); // (a page with ?room= or a route opens from the plain page's copy)
    return hit || net; // (nothing kept yet: the network after all, however long it takes)
  })());
});
