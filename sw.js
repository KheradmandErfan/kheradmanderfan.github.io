// IR Currency service worker: the app opens without internet. Live rates are never cached here.
const SHELL = 'irc-shell-v4', ASSETS = 'irc-assets';
const FILES = ['./', 'style.css', 'app.js', 'extras.js', 'extras.css', 'manifest.webmanifest', 'icon.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&family=Vazirmatn:wght@400;500;700&display=swap';
const ASSET_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'flagcdn.com', 'assets.coincap.io'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const shell = await caches.open(SHELL), assets = await caches.open(ASSETS);
  await shell.addAll(FILES.map(u => new Request(u, { cache: 'reload' })));
  await shell.add('favicon.ico').catch(() => {});
  try {   // fonts, so the installed app looks the same offline
    const res = await fetch(FONT_CSS), css = await res.clone().text();
    await assets.put(FONT_CSS, res);
    await Promise.allSettled([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => assets.add(m[1])));
  } catch { /* system font until next visit */ }
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('irc-') && k !== SHELL && k !== ASSETS) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin === location.origin) e.respondWith(networkFirst(req));
  else if (ASSET_HOSTS.includes(url.hostname)) e.respondWith(cacheFirst(req));
  // everything else (rate APIs) goes straight to the network
});

async function networkFirst(req) {   // newest files when online, cached copy when offline or very slow
  const cache = await caches.open(SHELL);
  const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
  const saved = async () => (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? cache.match('./') : undefined);
  try {
    const first = await Promise.race([net, new Promise(r => setTimeout(r, 2500))]);
    return first || (await saved()) || await net;
  } catch (err) {
    const hit = await saved();
    if (hit) return hit;
    throw err;
  }
}
async function cacheFirst(req) {
  const cache = await caches.open(ASSETS), hit = await cache.match(req.url);
  if (hit) return hit;
  try {
    const res = await fetch(req.url, { mode: 'cors' });
    if (res.ok) cache.put(req.url, res.clone());
    return res;
  } catch { return fetch(req); }
}
