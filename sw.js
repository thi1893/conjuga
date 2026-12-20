// Troque o número ao publicar mudanças em ícones/manifest (o index.html já atualiza sozinho).
const CACHE = 'conjuga-v2';
const FILES = [
  '/conjuga/',
  '/conjuga/index.html',
  '/conjuga/icon.png',
  '/conjuga/apple-touch-icon.png',
  '/conjuga/favicon.png',
  '/conjuga/manifest.json'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');

  if (isPage) {
    // Página: busca sempre a versão nova na internet; usa a cópia salva só se estiver offline.
    e.respondWith(
      fetch(req, {cache: 'no-store'})
        .then(res => {
          if (res.ok && url.origin === location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then(r => r || caches.match('/conjuga/index.html')))
    );
    return;
  }

  // Ícones e demais arquivos: cópia salva primeiro (rápido), internet se não tiver.
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
