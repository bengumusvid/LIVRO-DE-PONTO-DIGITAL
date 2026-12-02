// Livro de Ponto Digital - service worker (funciona sem internet)
// Ao mudar qualquer arquivo do app, aumente o número da versão abaixo.
const VERSAO = 'ponto-v1';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSAO).then(c =>
      // guarda cada arquivo separadamente: se um faltar, os outros continuam
      Promise.all(ARQUIVOS.map(a => c.add(a).catch(() => {})))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // nuvem (Supabase) passa direto

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(emCache => {
      const rede = fetch(req).then(r => {
        if (r && r.ok) {
          const copia = r.clone();
          caches.open(VERSAO).then(c => c.put(req, copia));
        }
        return r;
      }).catch(() => null);

      if (emCache) { rede.catch(() => {}); return emCache; } // abre na hora, atualiza em segundo plano
      return rede.then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
