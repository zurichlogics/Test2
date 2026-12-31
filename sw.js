// Keeps the readers on the device: after the first visit the scanner opens fast and works offline.
const CACHE = 'enable-id-4', BIG = /\.(wasm|onnx|bin)$/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('enable-id-') && x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || (u.origin !== location.origin && !/fonts\.g/.test(u.host))) return;
  const net = () => fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(q => q.put(e.request, c)); } return r; });
  e.respondWith(caches.match(e.request).then(hit => BIG.test(u.pathname) && hit ? hit : net().catch(() => hit || Response.error())));
});
