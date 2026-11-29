// Carte disponible sans réseau : on essaie toujours Internet d'abord, et on garde une copie
// de la dernière version reçue pour la montrer si le réseau ne répond pas.
const CACHE = 'perroquet-v10';
const SUPABASE = 'https://ypmdfyuqafjjtzobfvgo.supabase.co';
const BASE = ['./', 'index.html', 'boissons.html', 'mentions-legales.html', 'css/style.css?v=10', 'css/carte.css?v=10',
  'js/config.js?v=3', 'js/demo-data.js?v=10', 'js/api.js?v=10', 'js/i18n.js?v=10', 'js/home.js?v=10', 'js/carte.js?v=10',
  'img/logo.png', 'img/favicon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Ce qui peut être gardé hors ligne : les pages du site (sauf l'espace gérant) et la lecture de la carte.
function keep(req) {
  if (req.method !== 'GET') return false;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) return !/admin|chevalet/.test(u.pathname);
  if (u.origin === SUPABASE) return /^\/rest\/v1\/(produits|cocktails|infos|evenements)/.test(u.pathname) || u.pathname.startsWith('/storage/v1/object/public/');
  return false;
}

self.addEventListener('fetch', (e) => {
  if (!keep(e.request)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(e.request, { ignoreVary: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
