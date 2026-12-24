// Работа без интернета: хранит копию страницы и значков.
// Обычный запуск — сразу из копии (и тихо обновляем её из сети);
// проверка обновления (?upd=…) всегда идёт в сеть; переход на новую сборку (?v=метка) — из копии, если она уже там
// (приложение скачивает её заранее, src/js/95-boot.js), иначе из сети с запасным вариантом из копии.
const CACHE = 'btk-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('btk-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function fromNet(cache) {
  const r = await fetch('./', { cache: 'no-store' });
  if (r && r.ok) await cache.put('./', r.clone());
  return r;
}
// Копию на устройстве могут стереть (кончилось место, очистка данных). Страница возвращается в неё сама (fromNet), а значки и описание
// приложения — нет: их браузер берёт только при установке. При открытии докачиваем то, чего не хватает; открытие этого не ждёт.
let repairing = null;
async function repair() {
  const cache = await caches.open(CACHE), have = await Promise.all(FILES.map((f) => cache.match(f)));
  await Promise.all(FILES.filter((f, i) => !have[i]).map(async (f) => { const r = await fetch(f, { cache: 'no-store' }); if (r.status === 200) await cache.put(f, r); }));
}
const mend = () => (repairing = repairing || repair().catch(() => { /* нет связи — при следующем открытии */ }).then(() => { repairing = null; }));
async function page(e, v) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match('./');
  if (hit && v && (await hit.clone().text()).slice(0, 4096).includes('content="' + v + '"')) return hit;
  if (hit && !v) {
    e.waitUntil(fromNet(cache).catch(() => {}));
    return hit;
  }
  try {
    const r = await fromNet(cache);
    if (r && r.ok) return r;
    throw new Error('bad response');
  } catch (err) {
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.searchParams.has('upd')) return;
  const scope = new URL('./', self.location.href).pathname;
  if (!url.pathname.startsWith(scope)) return;
  const isPage = req.mode === 'navigate' || url.pathname === scope || url.pathname === scope + 'index.html';
  if (isPage) {
    const answer = page(e, url.searchParams.get('v')); e.respondWith(answer);
    e.waitUntil(answer.catch(() => {}).then(mend));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => {
    if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return r;
  })));
});
