// ===================== Заставка =====================
// Показывается при каждом запуске (она есть в разметке, ещё до скрипта). Держится 10 секунд от начала загрузки страницы
// и пока не загрузилось всё, потом плавно исчезает. После загрузки и не раньше 5-й секунды внизу появляется
// «Коснитесь, чтобы начать»: касание сразу открывает игру (раньше касание ничего не делает).
// Сцена (SPLASH, 47-scenes.js): на сетке мастерской деталь за деталью собирается машинка, потом едет по своей трассе
// на настоящей физике игры. Сцена случайная, но не та же, что в прошлый раз (номер — в btk:splash).
// При «уменьшении движения» — сразу последний кадр. После самообновления (?v=) заставки нет.
// Для проверок: ?scene=1…6 — нужная сцена, ?splash=0 (или window.__noSplash до запуска) — без заставки.
const SP_Q = new URLSearchParams(location.search);
const SP_T = 10;                       // секунд на экране
const SP_BUILD = [0.5, 3.6];           // когда ставятся детали
const SP_GO = 4.2;                     // когда машинка трогается
let splashGone = false, SP = null;
const splashWaiters = [];
const afterSplash = (fn) => { if (splashGone) fn(); else splashWaiters.push(fn); };

function splashPick() {
  const forced = +(SP_Q.get('scene') || 0);
  if (forced >= 1 && forced <= SPLASH.length) return forced - 1;
  const last = store.get('splash', -1);
  let i = Math.floor(Math.random() * (SPLASH.length - 1));
  if (i >= last && last >= 0) i++;
  store.set('splash', i);
  return i;
}

// порядок сборки: каркас, колёса, моторы, штучки
const SP_ORD = { plate: 0, beam: 0, spring: 1, hinge: 1, wheel: 2, big: 2, motor: 3, weight: 4, rocket: 4, balloon: 4, wing: 4 };
function splashInit(sc) {
  const cv = document.getElementById('spCv');
  const S = simCreate(splashLevel(sc), sc.m, 'drive');
  const parts = sc.m.parts.slice().sort((a, b) => SP_ORD[a.t] - SP_ORD[b.t]);
  const n = parts.length, at = parts.map((q, k) => SP_BUILD[0] + (SP_BUILD[1] - SP_BUILD[0]) * (n > 1 ? k / (n - 1) : 0));
  const box = machineBox(sc.m);
  for (const q of sc.m.parts) if (q.t === 'balloon') box.y1 = Math.max(box.y1, q.p[1] + 2);  // шар висит над узлом на нитке
  const dy = S.Y0 + (box.y0 + box.y1) / 2 - S.cabPos().y;
  SP = { sc, cv, S, tr: S.tr, parts, at, box, dy, ctl: splashCtl(sc), simT: 0, cam: null, raf: 0, t0: 0,
    reduce: !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) };
  cv.dataset.scene = sc.name;
}
function splashFrame(t) {
  const P = SP, cv = P.cv, S = P.S;
  const dpr = Math.min(window.devicePixelRatio || 1, 3), w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  // физика: с SP_GO — в реальном времени
  const want = Math.min(Math.max(0, t - SP_GO), SPLASH_RUN);
  let k = 0;
  while (P.simT + DT <= want && (k < 40 || P.reduce)) { tweenMark(S); simStep(S, P.ctl(S)); P.simT += DT; k++; }
  if (k >= 40 && !P.reduce) P.simT = want;
  tweenDraw(S, P.reduce ? 1 : (want - P.simT) / DT, () => splashPaint(t, w, h, dpr));   // тела — между шагами расчёта
}
function splashPaint(t, w, h, dpr) {
  const P = SP, S = P.S, dt = clamp(t - (P.last || 0), 0, 0.1) * 60; P.last = t;
  // камера: сначала на мастерской, потом за машинкой
  const s = Math.min(w / (w > h ? 14 : 6.4), h / 5.2);
  const c0 = { x: S.X0 + (P.box.x0 + P.box.x1) / 2 + (w > h ? 1.2 : 0.2), y: S.Y0 + (P.box.y0 + P.box.y1) / 2 };
  let tx = c0.x, ty = c0.y;
  if (t > SP_GO) { const p = S.cabPos(); tx = Math.max(c0.x, p.x + (w > h ? 2.2 : 1.2)); ty = p.y + P.dy; }  // P.dy — середина машинки относительно кабины
  if (!P.cam || P.reduce) P.cam = { x: tx, y: ty };
  P.cam.x += (tx - P.cam.x) * (1 - Math.pow(0.92, dt)); P.cam.y += (ty - P.cam.y) * (1 - Math.pow(0.94, dt));
  const cam = { s, ox: w / 2 - P.cam.x * s, oy: h * 0.5 + P.cam.y * s };  // машинка — посередине полотна
  const c = P.cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const base = cam.oy - 0.5 * s;
  skyFill(c, w, h, true); drawHills(c, cam, w, h, base);
  c.setTransform(s * dpr, 0, 0, -s * dpr, cam.ox * dpr, cam.oy * dpr);
  c.lineCap = 'round'; c.lineJoin = 'round';
  drawTrack(c, P.tr, { x0: -cam.ox / s - 1, x1: (w - cam.ox) / s + 1 });
  if (t < SP_GO) {
    // мастерская: сетка проступает, детали встают по одной с «щелчком»
    c.save(); c.translate(S.X0, S.Y0);
    const b = P.box, gx0 = Math.floor(b.x0) - 1, gx1 = Math.ceil(b.x1) + 1, gy0 = Math.floor(b.y0), gy1 = Math.ceil(b.y1) + 1;
    const ga = Math.min(1, t / 0.5) * Math.min(1, (SP_GO - t) / 0.5);
    c.globalAlpha = 0.85 * ga;
    rrect(c, gx0 - 0.4, gy0 - 0.4, gx1 - gx0 + 0.8, gy1 - gy0 + 0.8, 0.25); c.fillStyle = THEME_COL.board; c.fill();
    c.strokeStyle = THEME_COL.grid; c.lineWidth = 0.03;
    for (let i = gx0; i <= gx1; i++) { c.beginPath(); c.moveTo(i, gy0); c.lineTo(i, gy1); c.stroke(); }
    for (let j = gy0; j <= gy1; j++) { c.beginPath(); c.moveTo(gx0, j); c.lineTo(gx1, j); c.stroke(); }
    for (let i = gx0; i <= gx1; i++) for (let j = gy0; j <= gy1; j++) disc(c, i, j, 0.06, THEME_COL.node);
    c.globalAlpha = 1;
    const m = { cab: P.sc.m.cab, parts: P.parts.filter((q, k) => t >= P.at[k]) };
    drawMachine(c, m);
    P.parts.forEach((q, k) => {
      const d = t - P.at[k];
      if (d < 0 || d > 0.45) return;
      const [x, y] = partPt(q), e = d / 0.45;
      c.globalAlpha = 1 - e;
      disc(c, x, y, 0.25 + e * 0.7, null, PAINT.star, 0.09 * (1 - e) + 0.02);
      c.globalAlpha = 1;
    });
    if (P.sc.cargo && t > SP_BUILD[1]) for (const col of P.sc.cargo) { c.globalAlpha = Math.min(1, (t - SP_BUILD[1]) / 0.4); drawCrate(c, col + 0.5, topAt(P.sc.m, col) + 0.4, 0, true); c.globalAlpha = 1; }
    c.restore();
  } else {
    drawShadow(c, S);
    if (!P.reduce) { P.fx = P.fx || { ps: [], t: S.t, w: [] }; fxStep(P.fx, S); drawFx(c, P.fx); }
    drawSim(c, S);
    for (const cb of S.crates) { const p = cb.getPosition(); drawCrate(c, p.x, p.y, cb.getAngle()); }
  }
}
function splashLoop() {
  SP.raf = requestAnimationFrame(() => {
    if (splashGone && !document.getElementById('splash')) return;
    splashFrame(performance.now() / 1000);
    splashLoop();
  });
}
function splashStart() {
  const el = document.getElementById('splash');
  if (!el) { splashGone = true; return; }
  if (SP_Q.get('splash') === '0' || window.__noSplash || /[?&]v=/.test(location.search)) { el.remove(); splashGone = true; return; }
  try {
    splashInit(SPLASH[splashPick()]);
    if (SP.reduce) { el.classList.add('still'); splashFrame(SP_GO + SPLASH_RUN); window.addEventListener('resize', () => { SP.cam = null; splashFrame(SP_GO + SPLASH_RUN); }); }
    else splashLoop();
  } catch (e) { /* без картинки заставка всё равно работает */ }
  const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })));
  const icon = new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = 'icon-192.png'; }); // значок — в кэш браузера
  const minTime = new Promise((r) => setTimeout(r, Math.max(0, SP_T * 1000 - performance.now())));
  const finish = (tap) => {
    if (splashGone) return;
    splashGone = true;
    el.classList.add('loaded');
    const reduce = SP ? SP.reduce : false;
    setTimeout(() => {
      el.classList.add('done');
      setTimeout(() => { el.remove(); if (SP) cancelAnimationFrame(SP.raf); }, reduce ? 0 : 500);
    }, reduce || tap === true ? 0 : 200);
    splashWaiters.splice(0).forEach((fn) => fn());
  };
  Promise.all([loaded, icon, minTime]).then(finish, finish);
  // пропуск: после загрузки и не раньше 5-й секунды; до этого касание ничего не делает
  const t5 = new Promise((r) => setTimeout(r, Math.max(0, 5000 - performance.now())));
  Promise.all([loaded, t5]).then(() => {
    if (splashGone) return;
    el.classList.add('cantap');
    el.addEventListener('click', () => finish(true));
  });
  setTimeout(finish, SP_T * 1000 + 5000); // что бы ни случилось, заставка не останется навсегда
}
