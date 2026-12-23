// ===================== Запуск, тема, самообновление, офлайн =====================
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  const dark = t === 'dark' || (t !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  THEME_DARK = dark; THEME_COL = dark ? COL.dark : COL.light;
  if (G) G.dirty = true;
  if (UI.view === 'worlds') drawWpics(); else if (UI.view === 'home' && HS && reduceMotion()) homeDraw();
}
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(store.get('theme', 'auto')));

// ---------- самообновление ----------
// В начале index.html лежит метка сборки <meta name="app-build">, её ставит tools/stamp.py.
// При открытии, при возврате в приложение и раз в 10 минут скачиваем начало свежего index.html и сравниваем метки.
// Новая сборка: ничем не заняты — перезагружаемся сразу; заняты (см. isBusy) — плашка «Обновить».
const BUILD = (document.querySelector('meta[name="app-build"]') || {}).content || '';
// номер версии для людей: «Версия 7»; каждый PR поднимает его на 1 (src/page.html, сразу за меткой сборки)
const VER = (document.querySelector('meta[name="app-version"]') || {}).content || '';
let updVer = '';
const UPD_ON = !!BUILD && BUILD !== 'dev' && /^https?:$/.test(location.protocol);
const UPD_KEY = KEY + 'upd';
let updNew = null, updAt = 0, updBusy = false, updGoing = false;

// «Занят»: идёт заезд, открыто окно или в мастерской что-то делали последнюю минуту.
// Машинка сохраняется после каждого действия, поэтому обновление её не теряет — только прерывает заезд.
window.appBusy = () => !!UI.sheet || (UI.view === 'game' && !!G && ((G.phase === 'run' && G.S && G.S.state === 'run') || Date.now() - UI.touchAt < 60000));
function isBusy() {
  const a = document.activeElement;
  if (a && (a.matches('input, textarea, select') || a.isContentEditable)) return true;
  try { return !!window.appBusy(); } catch (e) { return false; }
}
const updGet = () => { try { return JSON.parse(sessionStorage.getItem(UPD_KEY) || 'null'); } catch (e) { return null; } };
const updPut = (v) => { try { if (v) sessionStorage.setItem(UPD_KEY, JSON.stringify(v)); else sessionStorage.removeItem(UPD_KEY); } catch (e) { /* нет хранилища */ } };

async function updCheck(force) {
  if (!splashGone) { afterSplash(() => updCheck(true)); return; }   // пока заставка — ждём
  if (!UPD_ON || updBusy || updGoing || (!force && Date.now() - updAt < 60000) || navigator.onLine === false) return null;
  updBusy = true; updAt = Date.now();
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const tm = setTimeout(() => ctl && ctl.abort(), 9000);
  let found = null;
  try {
    const r = await fetch(location.pathname + '?upd=' + Date.now(), { cache: 'no-store', headers: { Range: 'bytes=0-4095' }, signal: ctl ? ctl.signal : undefined });
    let txt = '';
    if (r.body && r.body.getReader && typeof TextDecoder === 'function') {
      const rd = r.body.getReader(), dec = new TextDecoder();
      while (txt.length < 16384) {
        const x = await rd.read();
        if (x.done) break;
        txt += dec.decode(x.value, { stream: true });
        if (/name="app-version" content="[^"]*"/.test(txt)) break;   // идёт сразу за app-build
      }
      try { rd.cancel(); } catch (e) { /* уже закрыт */ }
    } else txt = (await r.text()).slice(0, 16384);
    const m = (r.ok || r.status === 206) && txt.match(/name="app-build" content="([^"]+)"/);
    const v = txt.match(/name="app-version" content="([^"]+)"/);
    if (m && m[1] !== BUILD && m[1] !== 'dev') { found = updNew = m[1]; updVer = v ? v[1] : ''; updTick(); }
  } catch (e) { /* нет связи — проверим в следующий раз */ }
  clearTimeout(tm); updBusy = false;
  return found;
}
function updTick() {
  if (!updNew || updGoing) return;
  const tried = updGet();
  const looping = tried && tried.to === updNew && tried.n >= 2 && Date.now() - tried.at < 600000;
  if (isBusy() || looping) updBar(true); else updGo();
}
function updGo() {
  if (!updNew || updGoing) return;
  updGoing = true;
  const tried = updGet();
  updPut({ to: updNew, at: Date.now(), n: tried && tried.to === updNew ? (tried.n || 0) + 1 : 1 });
  toast('Обновляю приложение…', 2000);
  setTimeout(() => location.replace(location.pathname + '?v=' + encodeURIComponent(updNew) + location.hash), 600);
}
function updBar(on) {
  let el = document.getElementById('updbar');
  if (!on) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement('div');
  el.id = 'updbar';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span><b>' + (updVer ? 'Вышла версия\u00a0' + esc(updVer) : 'Вышла новая версия') + '</b><small>Машинка и звёзды сохранятся</small></span>'
    + '<button type="button" class="btn primary" data-upd="go">Обновить</button>'
    + '<button type="button" class="x" data-upd="x" aria-label="Позже">✕</button>';
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-upd]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.upd === 'go') updGo(); else { el.remove(); updNew = null; }
  });
  document.body.appendChild(el);
}

// ---------- запуск ----------
function boot() {
  SND.on = store.get('sound', true) !== false;
  MUS.on = store.get('music', true) !== false; MUS.w = 1;   // заиграет после первого касания: раньше браузер не даёт
  rwBoot(); skinApply();
  applyTheme(store.get('theme', 'auto'));
  splashStart();
  $('#veil').addEventListener('click', closeSheet);
  renderHome();
  if (UPD_ON) {
    const was = updGet();
    if (was && was.to === BUILD) { updPut(null); setTimeout(() => toast(VER ? 'Обновлено до версии\u00a0' + VER : 'Приложение обновлено'), 300); }
    if (/[?&]v=/.test(location.search) && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* не страшно */ } }
    setTimeout(() => updCheck(true), 1500);
    setInterval(() => { if (document.visibilityState === 'visible') updCheck(); }, 600000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') updCheck(true); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) updCheck(true); });
    window.addEventListener('online', () => updCheck(true));
  }
  if ('serviceWorker' in navigator && /^https:$/.test(location.protocol)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* без офлайна */ }); });
  }
}
// для проверок (tools/check.js)
window.__app = {
  get build() { return BUILD; }, get ver() { return VER; }, get on() { return UPD_ON; }, get found() { return updNew; }, check: () => updCheck(true), busy: isBusy,
  ui: UI, game: () => G, splashGone: () => splashGone, splashScene: () => (SP ? SP.sc.name : null), SPLASH, LEVELS, mkM, openLevel, renderHome, renderLevels, simStars, store, mCount, SND, MUS, ACHS, PAINTS, OUTFITS,
  // экранная точка узла сетки мастерской (i, j)
  nodeXY: (i, j) => { const r = cv.getBoundingClientRect(), [x, y] = toScreen(G.camB, i, j + BUILD_Y); return [r.left + x, r.top + y]; }
};
window.__upd = window.__app;
boot();
