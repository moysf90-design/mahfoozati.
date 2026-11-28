const C = 'mahfoozati-v4';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// الشيرات تجي بـ ?text=... فنتجاهل الـ query عند المطابقة
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r => {
      const net = fetch(e.request.url, { cache: 'no-cache' })
        .then(res => {
          if (res.ok) {
            const cp = res.clone();
            caches.open(C).then(c => c.put(u.origin + u.pathname, cp));
          }
          return res;
        })
        .catch(() => r);
      return r || net;
    })
  );
});
