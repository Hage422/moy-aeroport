// sw.js — makes the game open fast and without internet, and never leaves the screen blank.
// The page (index.html): network first, but only for NAV_WAIT ms; then the copy saved by the last install, at once; with no copy at all and no
// network, a small "no connection" page instead of a white screen.
// The game files carry ?v=N and never change under the same address, so they come straight from the saved copy; a missing one is fetched and saved.
// Every build changes BUILD below, so the browser installs the new worker, which saves the new page together with all its files before it takes over.
const BUILD = 18;
const CACHE = 'moy-aeroport-cache';
const SCOPE = self.registration.scope;                                      // e.g. https://hage422.github.io/moy-aeroport/
const ROOT = new URL(SCOPE).pathname;
const NAV_WAIT = 2000, FILE_WAIT = 8000, SAVE_WAIT = 20000;
const EXTRA = ['manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'assets/map.webp?v=1',
  'fonts/Inter-500.woff', 'fonts/Inter-600.woff', 'fonts/Inter-700.woff', 'fonts/Inter-800.woff'];
const sleep = (ms, v) => new Promise(r => setTimeout(() => r(v), ms));
const verOf = u => { const m = /[?&]v=(\d+)/.exec(u || ''); return m ? +m[1] : 0; };
// Nothing is saved or shown unless it is what it should be: an empty page, a provider's stub or an error page that came with status 200 must not replace the game or stay in the cache for good.
const isPage = t => t.length > 500 && t.includes('name="game-page"');       // index.html carries <meta name="game-page">: keep it there
function looksRight(url, res) {                                              // a file (not the page) that is not an error page or a stub
  return !!res && res.ok && !(res.headers.get('Content-Type') || '').toLowerCase().startsWith('text/html');
}
async function bodyOk(url, res) { return !/\.js$/.test(new URL(url).pathname) || (await res.clone().text()).length > 100; }   // a script that came out empty

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let page = null, html = '';
    try {
      page = await Promise.race([fetch(SCOPE, { cache: 'reload' }), sleep(SAVE_WAIT, null)]);
      if (page && page.ok) html = await page.clone().text();
      if (!isPage(html)) { page = null; html = ''; }
    } catch (_) { page = null; html = ''; }
    const urls = new Set(EXTRA);
    for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) if (!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(m[1])) urls.add(m[1]);
    const save = async u => { const req = new Request(u, { cache: 'reload' }), res = await fetch(req); if (looksRight(req.url, res) && await bodyOk(req.url, res)) await cache.put(req, res); };
    await Promise.all([...urls].map(u => Promise.race([save(u).catch(() => {}), sleep(SAVE_WAIT)])));
    if (page) await cache.put(SCOPE, page).catch(() => {});                 // the page goes in last: everything it needs is already saved
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(ROOT) || url.pathname === ROOT + 'sw.js') return;
  if (req.mode === 'navigate') { if (url.pathname === ROOT || url.pathname === ROOT + 'index.html') e.respondWith(openPage(e)); return; }
  e.respondWith(openFile(e));
});

async function openPage(e) {                                                // what runs before the first await is still inside the event, so waitUntil is allowed there
  const fresh = fetch(e.request.url, { cache: 'reload' }).then(async r => (r.ok && isPage(await r.clone().text()) ? r : null)).catch(() => null);
  e.waitUntil(fresh);
  const first = await Promise.race([fresh, sleep(NAV_WAIT, 'slow')]);
  if (first && first !== 'slow') return plain(first);                       // the network answered in time: the newest page
  const cache = await caches.open(CACHE), saved = await cache.match(SCOPE);
  if (saved) return saved;                                                  // slow or no network: the saved page, at once
  const late = first === 'slow' ? await Promise.race([fresh, sleep(25000, null)]) : null;   // nothing saved yet: wait for the network a little longer
  return late ? plain(late) : offlinePage();
}
async function plain(r) {                                                   // a page that came through a redirect may not be handed to a navigation as it is
  return r.redirected ? new Response(await r.blob(), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : r;
}
function offlinePage() {
  const html = '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Мой аэропорт</title></head>' +
    '<body style="margin:0;background:#000;color:#8ea5c0;font:700 16px/1.45 -apple-system,Helvetica,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px;box-sizing:border-box">' +
    '<div>Нет связи с сервером игры.<br>Проверьте интернет и попробуйте ещё раз.<br><br>' +
    '<button onclick="location.reload()" style="font:inherit;color:#e8f3ff;background:#123a63;border:0;border-radius:12px;padding:12px 24px;touch-action:manipulation">Повторить</button></div></body></html>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

async function openFile(e) {
  const req = e.request, cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;                                                      // saved copy: no waiting for the network
  const old = await newest(cache, req);                                     // an older saved version of the same file, if there is one
  const net = fetch(req).catch(() => null);
  const res = old ? await Promise.race([net, sleep(FILE_WAIT, null)]) : await net;   // only wait with a time limit when there is something to fall back to
  if (looksRight(req.url, res) && await bodyOk(req.url, res)) {
    try { e.waitUntil(cache.put(req, res.clone())); } catch (_) { cache.put(req, res.clone()).catch(() => {}); }
    return res;
  }
  if (old) return old;
  if (res) return res;                                                      // nothing saved: let the page see the real answer
  throw new Error('no network and no saved copy of ' + req.url);
}
async function newest(cache, req) {                                         // the saved copy of this file with the highest ?v=
  let best = null, bv = -1;
  for (const r of await cache.matchAll(req, { ignoreSearch: true })) { const v = verOf(r.url); if (v > bv) { best = r; bv = v; } }
  return best;
}
