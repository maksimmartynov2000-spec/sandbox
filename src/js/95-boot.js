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

// ---------- самообновление: в фоне, без плашек ----------
// В начале index.html лежит метка сборки <meta name="app-build">, её ставит tools/stamp.py.
// После заставки, при возврате в приложение и раз в 10 минут скачиваем начало свежего index.html и сравниваем метки (updCheck).
// Новая сборка — тихо скачиваем её целиком и кладём в копию для работы без интернета (updLoad). Включается она сама:
// приложение свернули — сразу, пока его не видно (updGo), и человек возвращается на тот же экран (updState → updBack);
// закрыли — при следующем открытии. Идёт заезд, открыто окно или пишут в поле (isBusy) — ждём следующего раза.
const BUILD = (document.querySelector('meta[name="app-build"]') || {}).content || '';
// номер версии для людей: «Версия 7»; каждый PR поднимает его на 1 (src/page.html, сразу за меткой сборки)
const VER = (document.querySelector('meta[name="app-version"]') || {}).content || '';
const UPD_ON = !!BUILD && BUILD !== 'dev' && /^https?:$/.test(location.protocol);
const UPD_KEY = KEY + 'upd', UPD_CACHE = 'btk-v1';   // та же копия, что в sw.js (CACHE)
let updNew = null, updReady = false, updAt = 0, updBusy = false, updGoing = false;

// «Занят»: идёт заезд или показан его итог, открыто окно, палец ведёт деталь
window.appBusy = () => !!UI.sheet || (UI.view === 'game' && !!G && (G.phase === 'run' || !!G.drag));
function isBusy() {
  const a = document.activeElement;
  if (a && (a.matches('input, textarea, select') || a.isContentEditable)) return true;
  try { return !!window.appBusy(); } catch (e) { return false; }
}
const updGet = () => { try { return JSON.parse(sessionStorage.getItem(UPD_KEY) || 'null'); } catch (e) { return null; } };
const updPut = (v) => { try { if (v) sessionStorage.setItem(UPD_KEY, JSON.stringify(v)); else sessionStorage.removeItem(UPD_KEY); return true; } catch (e) { return false; } };
const buildOf = (txt) => (/name="app-build" content="([^"]+)"/.exec(txt) || [])[1] || '';
const updUrl = () => location.pathname + '?upd=' + Date.now();   // мимо копии, всегда из сети

async function updCheck(force) {
  if (!splashGone) { afterSplash(() => updCheck(true)); return null; }   // пока заставка — ждём
  if (!UPD_ON || updBusy || updGoing || (!force && Date.now() - updAt < 60000) || navigator.onLine === false) return null;
  updBusy = true; updAt = Date.now();
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  let tm = setTimeout(() => ctl && ctl.abort(), 9000), found = null;
  try {
    const r = await fetch(updUrl(), { cache: 'no-store', headers: { Range: 'bytes=0-4095' }, signal: ctl ? ctl.signal : undefined });
    let txt = '';
    if (r.body && r.body.getReader && typeof TextDecoder === 'function') {
      const rd = r.body.getReader(), dec = new TextDecoder();
      while (txt.length < 16384) {
        const x = await rd.read();
        if (x.done) break;
        txt += dec.decode(x.value, { stream: true });
        if (buildOf(txt)) break;
      }
      try { rd.cancel(); } catch (e) { /* уже закрыт */ }
    } else txt = (await r.text()).slice(0, 16384);
    const b = r.ok || r.status === 206 ? buildOf(txt) : '';
    if (b && b !== BUILD && b !== 'dev') {
      found = b;
      if (b !== updNew || !updReady) { clearTimeout(tm); tm = setTimeout(() => ctl && ctl.abort(), 120000); await updLoad(ctl); }
    }
  } catch (e) { /* нет связи — проверим в следующий раз */ }
  clearTimeout(tm); updBusy = false;
  if (updReady && document.hidden) updGo();   // докачалось, когда приложение уже свернули
  return found;
}
// скачать новую сборку целиком; обрезанная или старая не годится
async function updLoad(ctl) {
  const r = await fetch(updUrl(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined }), txt = r.ok ? await r.text() : '', b = buildOf(txt.slice(0, 16384));
  if (!b || b === BUILD || b === 'dev' || !/<\/html>\s*$/.test(txt)) return;
  if (window.caches) try { await (await caches.open(UPD_CACHE)).put('./', new Response(txt, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); } catch (e) { /* нет места — возьмём из сети */ }
  updNew = b; updReady = true;
}
function updGo() {
  if (!updReady || updGoing || isBusy()) return;
  if (navigator.onLine === false && !(navigator.serviceWorker && navigator.serviceWorker.controller)) return;   // без сети и без копии открывать нечего
  const was = updGet(), n = was && was.to === updNew && Date.now() - was.at < 600000 ? was.n || 0 : 0;
  if (n >= 2) return;   // дважды открылась прежняя сборка — не крутимся по кругу
  let st = null; try { st = updState(); } catch (e) { /* откроется главный экран */ }
  const rec = { to: updNew, at: Date.now(), n: n + 1, st };
  if (!updPut(rec)) { delete rec.st; if (!updPut(rec)) return; }   // не запомнили, где человек был, — новая сборка включится при следующем открытии
  updGoing = true;
  location.replace(location.pathname + '?v=' + encodeURIComponent(updNew) + location.hash);
}

// ---------- тот же экран после обновления ----------
// nav — куда вернуться (UI.nav: ['worlds', режим] и т. п.), y — прокрутка; в мастерской — уровень, машинка, «Отменить» и «Вернуть», деталь в руке, обзор трассы
function updState() {
  if (UI.view !== 'game' || !G) return { nav: UI.nav, y: Math.round(window.scrollY) };
  return { nav: G.lv.endless ? ['endless', G.lv.w] : ['level', G.wk, G.lv.i], m: G.m, undo: G.undo.slice(-30), redo: G.redo.slice(-30), tool: G.tool, pv: G.preview ? 1 : 0, pvx: G.pvx, pal: [$('#pal').scrollLeft, $('#pal').scrollTop], note: !$('#gNote').hidden || G.noteAfter ? 1 : 0, tut: G.tut ? 1 : 0 };
}
const NAV = {
  home: () => renderHome(), worlds: (m) => renderWorlds(m), levels: (k) => renderLevels(k), trials: (w) => renderTrials(w), rewards: (t, f) => renderRewards(t, f),
  level: (k, i) => openLevel(k, i), endless: (w) => openEndless(w)
};
function updBack(st) {
  const [to, ...arg] = st.nav;
  UI.still = true; try { NAV[to](...arg); } finally { UI.still = false; }   // без облёта трассы: человек её уже видел
  clearTimeout(toastTm); $('#toast').hidden = true;
  if (UI.view !== 'game') { window.scrollTo(0, st.y || 0); return; }
  if (st.m) G.m = fitMachine(st.m, G.grid, G.parts);
  const list = (l) => (Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []);
  G.undo = list(st.undo); G.redo = list(st.redo);
  if (st.tool === 'erase' || st.tool === 'cab' || G.parts.includes(st.tool)) G.tool = st.tool;
  buildPalette(); $('#pal').scrollLeft = st.pal[0]; $('#pal').scrollTop = st.pal[1];
  if (st.pv) { G.preview = true; G.pvx = st.pvx; const b = $('[data-g="preview"]'); if (b) b.classList.add('on'); }
  updCount(); updUndo();
  if (st.tut && !G.tut) G.tut = { gas: 0 };
  if (G.tut) tutShow(); else if (!st.note) hideNote();
  G.dirty = true;
}

// ---------- запуск ----------
function boot() {
  SND.on = store.get('sound', true) !== false;
  MUS.on = store.get('music', true) !== false; MUS.w = 1;   // заиграет после первого касания: раньше браузер не даёт
  rwBoot(); skinApply();
  applyTheme(store.get('theme', 'auto'));
  splashStart();
  $('#veil').addEventListener('click', closeSheet);
  const was = UPD_ON ? updGet() : null, back = was && /[?&]v=/.test(location.search) && was.st && NAV[(was.st.nav || [])[0]] ? was.st : null;
  if (back) try { updBack(back); } catch (e) { renderHome(); } else renderHome();
  if (UPD_ON) {
    if (was && was.to === BUILD) { updPut(null); const say = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', say); setTimeout(() => toast(VER ? 'Обновлено до версии\u00a0' + VER : 'Приложение обновлено'), 400); } }; document.addEventListener('visibilitychange', say); say(); }
    if (/[?&]v=/.test(location.search) && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* не страшно */ } }
    setTimeout(() => updCheck(true), 1500);
    setInterval(() => { if (document.visibilityState === 'visible') updCheck(); }, 600000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) updGo(); else updCheck(true); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) updCheck(true); });
    window.addEventListener('online', () => updCheck(true));
  }
  if ('serviceWorker' in navigator && /^https:$/.test(location.protocol)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* без офлайна */ }); });
  }
}
// для проверок (tools/check.js)
window.__app = {
  get build() { return BUILD; }, get ver() { return VER; }, get on() { return UPD_ON; }, get found() { return updNew; }, get ready() { return updReady; }, check: () => updCheck(true), busy: isBusy,
  ui: UI, game: () => G, splashGone: () => splashGone, splashScene: () => (SP ? SP.sc.name : null), SPLASH, LEVELS, mkM, openLevel, renderHome, renderLevels, simStars, store, mCount, SND, MUS, ACHS, PAINTS, OUTFITS,
  // экранная точка узла сетки мастерской (i, j)
  nodeXY: (i, j) => { const r = cv.getBoundingClientRect(), [x, y] = toScreen(G.camB, i, j + BUILD_Y); return [r.left + x, r.top + y]; }
};
window.__upd = window.__app;
boot();
