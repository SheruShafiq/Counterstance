// Counterstance: the installable app's service worker. It keeps no offline copy on purpose: every push to
// main is live the next time the app opens (the user tests builds as they land). It only passes pages
// through, which is what makes the app installable.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request)); });
