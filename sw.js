// Carte disponible sans réseau : on essaie toujours Internet d'abord, et on garde une copie
// de la dernière version reçue pour la montrer si le réseau ne répond pas.
const CACHE = 'perroquet-v87';
const SUPABASE = 'https://ypmdfyuqafjjtzobfvgo.supabase.co';
const BASE = ['./', 'index.html', 'boissons.html', 'privatisation.html', 'soirees.html', 'mentions-legales.html', 'css/style.css?v=87', 'css/carte.css?v=87', 'css/desktop.css?v=87', 'js/desktop.js?v=87',
  'js/config.js?v=4', 'js/demo-data.js?v=87', 'js/api.js?v=87', 'js/i18n.js?v=87', 'js/home.js?v=87', 'js/tableaux.js?v=87', 'js/carte.js?v=87',
  'js/privatisation.js?v=87', 'js/agenda.js?v=87', 'js/agenda-futur.js?v=87', 'js/soirees.js?v=87', 'js/galerie.js?v=87', 'js/avis.js?v=87', 'js/paquet.js?v=87', 'js/installer.js?v=87', 'manifest.webmanifest', 'img/icon-192.png', 'img/logo.webp', 'img/favicon.png'];

// Une même page peut s'appeler /boissons.html ou /boissons (adresses « propres » de l'hébergeur) :
// on range les deux sous la même clé.
function cle(url) {
  const u = new URL(url, self.location.href);
  if (u.origin === self.location.origin) u.pathname = u.pathname.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '');
  return u.href;
}
// Une réponse obtenue après redirection ne peut pas être resservie telle quelle pour afficher une page.
async function propre(res) {
  if (!res.redirected) return res;
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(BASE.map(async (b) => {
      try {
        const res = await fetch(b);
        if (res.ok) await cache.put(cle(b), await propre(res));
      } catch (err) { /* sera mis en cache à la prochaine visite */ }
    }));
    await self.skipWaiting();
  })());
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
      if (res.ok && res.type !== 'opaqueredirect') cache.put(cle(e.request.url), await propre(res.clone()));
      return res;
    } catch (err) {
      const hit = await cache.match(cle(e.request.url), { ignoreVary: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
