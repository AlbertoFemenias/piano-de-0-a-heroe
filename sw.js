/* Piano de 0 a héroe: funciona sin conexión.
   La página se pide primero a la red (para tener siempre la última versión) y, si no hay red, sale de la caché.
   Fuentes, iconos y muestras de piano salen de la caché. Al cambiar estos archivos, sube VERSION. */
const VERSION = 'p0h-3';
const CORE = [
  './', 'index.html', 'manifest.webmanifest',
  'img/icon.svg', 'img/icon-192.png', 'img/icon-512.png', 'img/icon-180.png',
  'fonts/fraunces-700.woff2', 'fonts/inter-400.woff2', 'fonts/inter-600.woff2', 'fonts/inter-700.woff2'
];
const NOTES = ['C', 'Ds', 'Fs', 'A'];
const AUDIO = [];
for (let o = 2; o <= 6; o++) for (const n of NOTES) AUDIO.push(`audio/${n}${o}.mp3`);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(async c => {
    await c.addAll(CORE);
    await Promise.allSettled(AUDIO.map(u => c.add(u)));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  const page = r.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('index.html');
  if (page) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put('index.html', cp)); }
      return res;
    }).catch(() => caches.match('index.html').then(x => x || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); }
    return res;
  })));
});
