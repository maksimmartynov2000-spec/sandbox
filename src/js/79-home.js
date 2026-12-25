// ===================== Главный экран: живая сцена и картинки миров (версия 24) =====================
// Наверху по дороге едет машинка в выбранной раскраске, вокруг — мир, где игрок был последним. Физика настоящая, но обычная:
// в любом мире тяжесть земная, меняется только вид. 30 кадров в секунду; при «уменьшении движения» — неподвижная картинка.
// Сцена и картинки миров рисуются теми же функциями, что и игра: на время рисунка подставляются полотно, размеры и «игра» (onCanvas).
const HOME_CAR = mkM([1, 1], 'b 0 1 1 1; p 2 1; b 2 1 3 1; s 0 0 0 1; s 3 0 3 1; W 0 0; W 3 0; m 0 0; m 3 0');
const HOME_TR = [['f', 14]].concat(...Array.from({ length: 14 }, (_, k) => [['h', 14, 1.6], ['f', 5], ['h', 10, 1 + k % 3 * 0.4], ['f', 3], ['b', 12, 0.35, 3], ['f', 6], ['v', 12, 0.9], ['f', 4]]));
let HS = null;

function onCanvas(c, w, h, dpr, g, fn) {
  const was = [cx2, VW, VH, DPR, G, THEME_COL];
  cx2 = c; VW = w; VH = h; DPR = dpr; G = g; themeFor(g.lv.w);
  try { fn(); } finally { [cx2, VW, VH, DPR, G, THEME_COL] = was; }
}
const homeWorld = () => { const l = store.get('last', null); return l && LEVELS[l.k] && LEVELS[l.k][l.i - 1] ? LEVELS[l.k][l.i - 1].w : 1; };

function homeStop() { if (HS) { cancelAnimationFrame(HS.raf); HS = null; } }
function homeStart() {
  homeStop();
  const el = $('#homeCv'); if (!el) return;
  HS = { cv: el, w: homeWorld(), S: null, cam: null, acc: 0, last: 0, raf: 0, hop: 0, face: 0 };
  homeReset();
  if (reduceMotion()) { while (HS.S.t < 2.2) simStep(HS.S, { gas: 1 }); homeDraw(); return; }
  homeDraw(); homeLoop();
}
function homeReset() {
  HS.S = simCreate({ mode: 'drive', w: 1, task: 'flag', tr: HOME_TR, flag: 1e4, lim: 99 }, HOME_CAR, 'drive');
  HS.cam = null; HS.fx = { ps: [], t: 0, w: [] }; HS.born = performance.now();
}
function homeLoop() {
  HS.raf = requestAnimationFrame((now) => {
    if (!HS || !HS.cv.isConnected) { HS = null; return; }
    homeLoop();
    const dt = now - HS.last; if (dt < 30) return;   // 30 кадров хватает, батарея целее
    HS.last = now;
    if (!splashGone || UI.sheet || document.hidden) return;
    const S = HS.S, v = S.cab.getLinearVelocity().x;
    HS.acc += Math.min(0.1, dt / 1000);
    while (HS.acc >= DT) { simStep(S, { gas: v < 4.6 ? 1 : 0 }); HS.acc -= DT; }
    S.events.length = 0;
    if (S.cabPos().x > S.tr.endX - 40 || S.state !== 'run') homeReset();
    homeDraw();
  });
}
function homeDraw() {
  const P = HS, el = P.cv, S = P.S, w = el.clientWidth, h = el.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  if (!w || !h) return;
  if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
  const tb = $('.hero-t').getBoundingClientRect().bottom - el.getBoundingClientRect().top, gy = h * (h > 420 ? 0.88 : 0.91);   // низ названия и дорога под машинкой
  const c = el.getContext('2d'), s = clamp(Math.min(w / 7.5, (gy - tb) / 3.7), 20, 92), p = S.cabPos();
  const tx = p.x + (w / s) * 0.06, ty = p.y;
  if (!P.cam) P.cam = { x: tx, y: ty };
  P.cam.x += (tx - P.cam.x) * 0.14; P.cam.y += (ty - P.cam.y) * 0.07;
  const cam = { s, ox: w / 2 - P.cam.x * s, oy: gy - 2.3 * s + P.cam.y * s };
  const lv = { w: P.w, mode: 'drive', tr: HOME_TR, flag: 1e4 };
  onCanvas(c, w, h, dpr, { lv, tr: S.tr, mode: 'drive', phase: 'build', S: null, part: P.part, home: { t: S.t, top: tb } }, () => {
    drawScene(cam, S.t); P.part = G.part;
    drawShadow(c, S); if (!reduceMotion()) { fxStep(P.fx, S); drawFx(c, P.fx); }
    drawSim(c, S, {});
    if (WX[P.w] && WX[P.w].look.front) WX[P.w].look.front(c, S.tr, S.t, null);
  });
}
// коснулись сцены — машинка сигналит и подпрыгивает
function homeHop() {
  if (!HS) return; sndUnlock();
  tone(392, 0.1, 'square', 0.05); tone(494, 0.1, 'square', 0.04); tone(392, 0.16, 'square', 0.05, 0, 0.14); tone(494, 0.16, 'square', 0.04, 0, 0.14);
  if (reduceMotion() || performance.now() - HS.hop < 900) return;
  HS.hop = performance.now();
  for (const { body: b } of HS.S.bodies.concat(HS.S.wheels)) { const v = b.getLinearVelocity(); b.setLinearVelocity(planck.Vec2(v.x, v.y + 3.4)); }
}

const bar = (a, b) => `<i class="bar" style="--p:${b ? Math.round(a / b * 1000) / 10 : 0}%"></i>`;
function renderHome() {
  show('home'); UI.nav = ['home'];
  const tile = (act, ico, name, n, tot, extra) => `<button type="button" class="mcard tile" ${act}><span class="mc-ico">${ico}</span><span class="mc-s">${starSvg(true)}<b>${n}</b><small>из ${tot}</small></span>
      <span class="mc-t"><b>${name}</b></span>${extra || bar(n, tot)}</button>`;
  const card = (mode) => {
    const ks = WORLDS.map((W) => wkey(mode, W.w)), n = ks.reduce((a, k) => a + LEVELS[k].length, 0), st = ks.reduce((a, k) => a + starTotal(k), 0);   // все миры
    return tile(`data-act="mode" data-m="${mode}"`, mode === 'drive' ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 14v6.5M10 12.5l-6.5 2M14 12.5l6.5 2"/></svg>' : '<svg viewBox="0 0 24 24"><rect x="5" y="8" width="14" height="10" rx="3"/><path d="M12 8V4.5M9 4.5h6"/><circle cx="9.5" cy="13" r="1.3" class="f"/><circle cx="14.5" cy="13" r="1.3" class="f"/></svg>', MODES[mode].name, st, n * 3);
  };
  const N = allStars(), nw = rwNew(), nn = nw.p + nw.h + nw.a, all = PAINTS.length + OUTFITS.length, on = all - PAINTS.concat(OUTFITS).filter((x) => x.need > N).length;
  $('#app').innerHTML = `<div class="home">
    <div class="hero"><canvas id="homeCv" aria-hidden="true"></canvas><div class="hero-t"><h1>Sandbox</h1><p>Собери машинку — и вперёд</p></div></div>
    <header class="hbar"><div class="svbs${saveEmpty() && !cloud.on() ? ' two' : ''}"><button type="button" class="svb" data-act="save">${cloud.on() ? ICO.cloud : ICO.save}<span>${cloud.on() ? 'Прогресс в облаке' : saveEmpty() ? 'Загрузить<s> прогресс</s>' : 'Сохранить прогресс'}</span>${saveBadge()}</button>${saveEmpty() && !cloud.on() ? '<button type="button" class="svb" data-act="code"><span>Войти по коду</span></button>' : ''}</div><button type="button" class="ib" data-act="settings" aria-label="Настройки">${ICO.gear}</button></header>
    <div class="hmenu">${contBtn()}
    <div class="tiles">${card('drive')}${card('auto')}
      ${tile('data-act="trials"', ICO.flag, 'Испытания', starTotal('trial'), LEVELS.trial.length * 3)}
      <button type="button" class="mcard tile rwt-c" data-act="rewards"><span class="mc-ico"><canvas width="132" height="132" data-rw="h:${skinGet().h.id}"></canvas></span>${nn ? `<em class="nw">новое</em>` : `<span class="mc-s"><b>${on}</b><small>из ${all}</small></span>`}
        <span class="mc-t"><b>Награды</b></span>${bar(on, all)}</button>
    </div></div></div>`;
  drawRws($('#app')); homeStart();
  $('#homeCv').addEventListener('pointerdown', homeHop);
}

// ---------- картинки миров ----------
// WPIC[мир] = [номер уровня «Водителя», x — что посередине, где стоит машинка (x левого узла), сколько метров видно, выше ли смотреть]
const WPIC = { 1: [6, 17, 13, 10.5, 0], 2: [62, 47.5, 43, 11, 0], 3: [19, 35.5, 31, 11, 0], 4: [16, 51, 46, 11, 0], 5: [6, 45.5, 41, 11, 0], 6: [52, 44, 39.5, 11, 0], 7: [3, 50, 46, 11, 0], 8: [3, 37, 30, 17, 0], 9: [41, 42, 37, 11, 0], 10: [46, 63, 59, 11, 0] };
const wpicC = new Map();   // готовые картинки: ключ — мир, тема, размер
function drawWpic(el) {
  const w = +el.dataset.wp, dpr = Math.min(window.devicePixelRatio || 1, 2.5), W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
  const pw = el.width = Math.round(W * dpr), ph = el.height = Math.round(H * dpr), c = el.getContext('2d'), sk = skinGet(), key = [w, THEME_DARK, pw, ph, sk.p.id, sk.h.id].join();
  const got = wpicC.get(key); if (got) { c.drawImage(got, 0, 0); return; }
  const [n, x, cx, span, up] = WPIC[w], lv = LEVELS[wkey('drive', w)][n - 1], tr = buildTrack(lv.tr), m = lv.ref.m, b = machineBox(m);
  const s = Math.max(W / span, H / 7.5), gy = groundAt(tr, cx + (b.x1 - b.x0) / 2) || 0, cam = { s, ox: W / 2 - x * s, oy: H * 0.74 + (gy + up) * s };
  onCanvas(c, W, H, dpr, { lv, tr, m, mode: 'drive', phase: 'build', S: null }, () => {
    const t = drawScene(cam, 1.2).tr;
    drawStill(c, t, Object.assign({}, lv, { star: null }), 1.2);
    c.save(); c.translate(cx - b.x0, gy - b.y0); drawMachine(c, m); c.restore();
  });
  const keep = document.createElement('canvas'); keep.width = pw; keep.height = ph; keep.getContext('2d').drawImage(el, 0, 0);
  if (wpicC.size > 30) wpicC.clear();
  wpicC.set(key, keep);
}
// по одной картинке за кадр, чтобы список открывался сразу
function drawWpics() { const q = [...document.querySelectorAll('canvas[data-wp]')], next = () => { const el = q.shift(); if (!el || !el.isConnected) return; drawWpic(el); requestAnimationFrame(next); }; next(); }
