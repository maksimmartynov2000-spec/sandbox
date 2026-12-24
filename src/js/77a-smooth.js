// ===================== Плавность (версия 26): рисунок между шагами расчёта, переходы камеры, встряска =====================
// Всё здесь — только вид. Расчёт (35-sim) идёт ровно 60 шагов в секунду, а экран показывает 60, 120 или 144 кадра, и кадры с шагами не совпадают:
// раньше машинка то стояла два кадра подряд, то прыгала сразу на два шага. Теперь перед каждым шагом запоминаем, где были тела (tweenMark),
// на время рисунка ставим их между прошлым и нынешним шагом (tweenDraw) и сразу возвращаем число в число. Расчёт об этом не знает: заезд тот же.
const TWEEN_MAX = 1.2;   // м за шаг: больше — это скачок (телепорт, портал, чекпойнт), его не сглаживаем
function tweenMark(S) {
  const T = S.tween || (S.tween = { n: 0, t: 0, wt: 0 });
  T.n++; T.t = S.t; T.wt = S.wt;
  for (let b = S.world.getBodyList(); b; b = b.getNext()) {
    if (b.isStatic()) continue;
    const p = b.m_xf.p, r = b.m_xf.q, q = b.tween || (b.tween = {});
    q.n = T.n; q.x = p.x; q.y = p.y; q.s = r.s; q.c = r.c; q.a = b.m_sweep.a;
  }
}
// u — какая доля шага уже прошла, 0…1. Едет и крутится центр масс, а не угол детали: иначе быстрое колесо рисовалось бы не на своей оси
function tweenDraw(S, u, draw) {
  const T = S.tween; if (!T || !(u >= 0 && u < 1)) { draw(); return; }
  const L = [], t = S.t, wt = S.wt;
  for (let b = S.world.getBodyList(); b; b = b.getNext()) {
    const q = b.tween; if (!q || q.n !== T.n || b.isStatic()) continue;
    const p = b.m_xf.p, r = b.m_xf.q, w = b.m_sweep, l = w.localCenter, dx = p.x - q.x, dy = p.y - q.y;
    if ((!dx && !dy && w.a === q.a) || Math.abs(dx) + Math.abs(dy) > TWEEN_MAX) continue;
    L.push([b, p.x, p.y, r.s, r.c, w.a, w.c.x, w.c.y]);
    const x0 = q.x + q.c * l.x - q.s * l.y, y0 = q.y + q.s * l.x + q.c * l.y, x1 = p.x + r.c * l.x - r.s * l.y, y1 = p.y + r.s * l.x + r.c * l.y;
    const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, a = q.a + (w.a - q.a) * u, s = Math.sin(a), c = Math.cos(a);
    r.s = s; r.c = c; w.a = a; w.c.x = x; w.c.y = y; p.x = x - c * l.x + s * l.y; p.y = y - s * l.x - c * l.y;
  }
  S.t = T.t + (t - T.t) * u; if (wt !== undefined) S.wt = T.wt + (wt - T.wt) * u;
  try { draw(); } finally {
    for (const [b, x, y, s, c, a, cx, cy] of L) { const X = b.m_xf, w = b.m_sweep; X.p.x = x; X.p.y = y; X.q.s = s; X.q.c = c; w.a = a; w.c.x = cx; w.c.y = cy; }
    S.t = t; if (wt !== undefined) S.wt = wt;
  }
}
// сколько прошло с события; рисунок отстаёт от расчёта на долю шага, поэтому не меньше нуля
const ago = (S, t) => Math.max(0, S.t - t);

// ---------- переходы ----------
// При «уменьшении движения» переходов нет; проверкам они тоже мешают (window.__noTrans)
const moves = () => !window.__noTrans && !reduceMotion();
// Камера едет со старого места на новое: точка трассы at() (кабина или середина сетки) плавно идёт по экрану, масштаб меняется вместе с ней.
// board: 1 — доска мастерской проявляется, -1 — растворяется
function mixStart(from, at, ms, board) { if (G) { G.mix = from && moves() && !document.hidden ? { from, at, ms, board: board || 0, t0: 0 } : null; G.dirty = true; } }
function camMix(cam, now) {
  const M = G.mix; if (!M) return cam;
  if (!M.t0) M.t0 = now;
  M.k = easeIO(clamp((now - M.t0) / M.ms, 0, 1));
  if (M.k >= 1) { G.mix = null; return cam; }
  const [x, y] = M.at(), a = toScreen(M.from, x, y), b = toScreen(cam, x, y), s = M.from.s * Math.pow(cam.s / M.from.s, M.k);
  return { s, ox: a[0] + (b[0] - a[0]) * M.k - x * s, oy: a[1] + (b[1] - a[1]) * M.k + y * s };
}
const boardAt = () => [G.grid.W / 2, BUILD_Y + G.grid.H / 2];
// из заезда в мастерскую: рядом — камера возвращается, далеко — сразу мастерская, только масштаб доезжает
function mixBack(cam) {
  if (!cam) return;
  const r = viewRect(), [x, y] = boardAt(), [sx, sy] = toScreen(cam, x, y), near = sx > -VW * 0.5 && sx < VW * 1.5 && sy > -VH * 0.5 && sy < VH * 1.5;
  mixStart(near ? cam : { s: cam.s, ox: r.x + r.w / 2 - x * cam.s, oy: r.y + r.h / 2 + y * cam.s }, boardAt, 260, 1);
}

// ---------- встряска при жёстком приземлении: несколько точек, четверть секунды ----------
function shake(p) { if (moves()) G.shk = { t: 0, p: clamp(p, 0, 1) }; }
function camShake(cam, dt) {
  const Q = G.shk; if (!Q) return cam;
  Q.t += dt; const u = Q.t / 0.26; if (u >= 1) { G.shk = null; return cam; }
  return { s: cam.s, ox: cam.ox, oy: cam.oy + Math.sin(u * Math.PI * 3) * (1 - u) * (1 - u) * 7 * Q.p };
}

// ---------- звёздочка: вспышка, полёт в шапку, звезда в шапке загорается ----------
function starTake(S) {
  const el = $('#gStar'); if (!el) return;
  const lit = () => { el.innerHTML = starSvg(true); el.classList.add('on'); el.setAttribute('aria-label', 'Звёздочка взята'); };
  if (!moves() || !G.camR || !S.star || !el.animate) { lit(); return; }
  G.sparks = (G.sparks || []).concat({ x: S.star.x, y: S.star.y, t: 0, col: '#F2B630', n: 12, r: 1.5 });
  const [x, y] = toScreen(G.camR, S.star.x, S.star.y), q = el.getBoundingClientRect(), g = $('#game').getBoundingClientRect(), f = document.createElement('div');
  f.className = 'gfly'; f.innerHTML = starSvg(true); $('#game').append(f);
  const sx = clamp(x, 10, VW - 10), sy = clamp(y, 10, VH - 10), ex = q.left - g.left + q.width / 2, ey = q.top - g.top + q.height / 2, at = (a, b, z, r) => `translate(${a}px, ${b}px) translate(-50%, -50%) scale(${z}) rotate(${r}deg)`;
  const A = f.animate([{ transform: at(sx, sy, 1, 0) }, { transform: at(sx + (ex - sx) * 0.2, sy - 46, 1.35, 60), offset: 0.3 }, { transform: at(ex, ey, 0.6, 360) }], { duration: 620, easing: 'cubic-bezier(.45,.05,.45,1)' });
  A.onfinish = A.oncancel = () => { f.remove(); if (el.isConnected && G && G.S === S) lit(); };
}
// искры: лучики разлетаются из точки (звёздочка, сбитая мишень)
function drawSparks(c, dt) {
  if (!G.sparks) return;
  G.sparks = G.sparks.filter((q) => (q.t += dt) < 0.45); if (!G.sparks.length) { G.sparks = null; return; }
  c.lineCap = 'round';
  for (const q of G.sparks) {
    const u = q.t / 0.45, e = 1 - (1 - u) * (1 - u), r0 = q.r * (0.25 + 0.75 * e), r1 = r0 + 0.5 * (1 - u);
    c.beginPath(); for (let k = 0; k < q.n; k++) { const a = (k + 0.5) * Math.PI * 2 / q.n, z = k % 2 ? 0.75 : 1; c.moveTo(q.x + Math.cos(a) * r0 * z, q.y + Math.sin(a) * r0 * z); c.lineTo(q.x + Math.cos(a) * r1 * z, q.y + Math.sin(a) * r1 * z); }
    c.strokeStyle = q.col; c.lineWidth = 0.13 * (1 - u) + 0.02; c.stroke();
  }
}
// сбили мишень — искры и глухой стук
function hitMarks(S) {
  if (!S.targets.length) return;
  const n = S.targets.map((q) => targetDown(q));
  if (S.hitWas) n.forEach((d, i) => { if (d && !S.hitWas[i]) { const p = S.targets[i].body.getPosition(); if (moves()) G.sparks = (G.sparks || []).concat({ x: p.x, y: p.y + 0.4, t: 0, col: '#E2574B', n: 10, r: 1.3 }); if (S.state === 'run') sfx('land'); } });
  S.hitWas = n;
}
