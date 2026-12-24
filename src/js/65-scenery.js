// ===================== Небо, холмы, мелочи на трассе и частицы (версия 21) =====================
// Всё здесь — только вид: физику не трогает и её генератором случайных чисел не пользуется.
const hash1 = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------- небо, облака, холмы и горы ----------
// c — в пикселях экрана; w, h — размер полотна; cam — камера (ox растёт — трасса едет вправо, поэтому фон сдвигается на +ox·k)
// soft — верх неба растворяется в фоне страницы (заставка: полотно — полоса посреди экрана)
function skyFill(c, w, h, soft) {
  vGrad(c, 0, 0, w, h * 0.75, soft ? [[0, THEME_COL.bg], [0.45, THEME_COL.skyTop], [1, THEME_COL.bg]] : [[0, THEME_COL.skyTop], [1, THEME_COL.bg]], h);
}
// Градиент сверху вниз во весь экран — самая дорогая заливка кадра, ровный цвет — самая дешёвая. Поэтому фон рисуется полосами ровного
// цвета, соседние отличаются на один шаг яркости: глазу это тот же градиент, а стоит он в пять раз меньше. Полосы считаются один раз.
// stops — [[место 0…1, цвет]…]; to — до какой высоты залить последним цветом
const VGRAD = new Map();
const rgbOf = (s) => { if (s[0] === '#') { const q = s.length < 7 ? s.replace(/[^#]/g, '$&$&') : s; return [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16)).concat(1); } const v = s.match(/[\d.]+/g).map(Number); return v.length < 4 ? v.concat(1) : v; };
function vBands(stops) {
  const key = stops.join('|'); let B = VGRAD.get(key); if (B) return B;
  if (VGRAD.size > 60) VGRAD.clear();
  B = [];
  for (let k = 1; k < stops.length; k++) {
    const [u0, s0] = stops[k - 1], [u1, s1] = stops[k], a = rgbOf(s0), b = rgbOf(s1), n = clamp(Math.ceil(Math.max(...[0, 1, 2].map((i) => Math.abs(a[i] - b[i])), Math.abs(a[3] - b[3]) * 64)), 1, 128);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, q = a.map((v, z) => v + (b[z] - v) * t), rgb = q.slice(0, 3).map(Math.round).join(','); B.push([u0 + (u1 - u0) * (i + 1) / n, q[3] < 1 ? `rgba(${rgb},${q[3].toFixed(3)})` : `rgb(${rgb})`]); }
  }
  VGRAD.set(key, B); return B;
}
function vGrad(c, x, y, w, h, stops, to) {
  const d = c.getTransform().a, at = (v) => Math.round(v * d) / d;   // края полос — ровно по точкам экрана: ни щелей, ни нахлёста
  let y0 = at(y);
  for (const [u, col] of vBands(stops)) { const y1 = at(y + h * u); if (y1 > y0) { c.fillStyle = col; c.fillRect(x, y0, w, y1 - y0); y0 = y1; } }
  if (to && to > y0) { c.fillStyle = stops[stops.length - 1][1]; c.fillRect(x, y0, w, to - y0); }
}
// лучи света: их края чёткие, а к низу они тают. Лучи рисуются ровной заливкой, а сверху — тот же фон, который к низу становится плотнее:
// получается та же картинка. from…end — где тают (доли высоты), sky — цвета фона
function fadeRays(c, w, h, sky, from, end) {
  const a = rgbOf(sky[0]), b = rgbOf(sky[1]), col = (u, q) => `rgba(${[0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * u)).join(',')},${q})`;
  vGrad(c, 0, h * from, w, h * (end - from), [[0, col(from, 0)], [1, col(end, 1)]]);
}
function drawClouds(c, cam, w, h, base) {
  c.fillStyle = THEME_COL.cloud;
  const u = clamp(cam.s, 26, 60), step = u * 7.5, sh = cam.ox * 0.06, n0 = Math.floor(-sh / step) - 1;
  for (let n = n0; n < n0 + w / step + 3; n++) {
    const x = (n + 0.25 + hash1(n) * 0.5) * step + sh, z = (0.55 + hash1(n + 50) * 0.6) * u;
    const y = Math.min(h * 0.62, base - u * 5.2) * (0.3 + hash1(n + 90) * 0.6);
    rrect(c, x - z * 1.3, y - z * 0.3, z * 2.6, z * 0.46, z * 0.23);
    for (const [dx, dy, r] of [[-0.6, -0.38, 0.4], [0.05, -0.55, 0.58], [0.7, -0.32, 0.36]]) { c.moveTo(x + (dx + r) * z, y + dy * z); c.arc(x + dx * z, y + dy * z, r * z, 0, Math.PI * 2); }
    c.fill();
  }
}
const hillY = (wx, a, b, q) => Math.sin(wx * a) * 1.6 + Math.sin(wx * b + q) * 0.8;
// первый мир: два ряда холмов и редкие деревья. foot — докуда заливать ближний ряд (ниже его закрывают кусты); дальний — до ближнего
function drawHills(c, cam, w, h, base, foot) {
  for (const [k, z, col, up, a, b, q, trees] of [[0.16, 0.5, THEME_COL.far2, 4.6, 0.11, 0.23, 2.5, 0], [0.3, 0.6, THEME_COL.far, 2.4, 0.13, 0.29, 1, 1]]) {
    const h1 = foot ? (trees ? foot : base + 2) : h;
    const s = cam.s * z, y = (x) => base - (hillY((x - cam.ox * k) / s, a, b, q) + up) * s;
    c.beginPath(); c.moveTo(-2, h1);
    for (let x = -2; x < w + 16; x += 12) c.lineTo(x, y(x));
    c.lineTo(w + 16, h1); c.closePath(); c.fillStyle = col; c.fill();
    if (!trees) continue;
    const step = 3.1 * s, n0 = Math.floor(-cam.ox * k / step) - 1;
    for (let n = n0; n < n0 + w / step + 3; n++) {
      if (hash1(n) < 0.45) continue;
      const x = (n + hash1(n + 7) * 0.8) * step + cam.ox * k, r = (0.32 + hash1(n + 13) * 0.3) * s, yy = y(x) + 2;
      c.fillStyle = THEME_COL.trunk; c.fillRect(x - r * 0.12, yy - r * 1.1, r * 0.24, r * 1.1);
      c.fillStyle = THEME_COL.tree; c.beginPath();
      if (hash1(n + 21) > 0.5) { c.moveTo(x, yy - r * 3.6); c.lineTo(x + r * 0.95, yy - r * 0.6); c.lineTo(x - r * 0.95, yy - r * 0.6); c.closePath(); } else c.ellipse(x, yy - r * 1.8, r * 0.95, r * 1.15, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
}
// второй мир: два ряда вершин — дальние светлее, у каждой тень справа и снежная шапка
function drawPeaks(c, cam, w, h, base) {   // ниже подножия дальний ряд закрыт ближним, ближний — ельником
  for (const [k, col, shade, amp, sp, snow] of [[0.18, THEME_COL.far2, THEME_COL.far2sh, 7, 0.07, 0.5], [0.32, THEME_COL.far, THEME_COL.farsh, 4.5, 0.11, 0.3]]) {
    const s = cam.s * 0.6, X = (u) => u / sp * s + cam.ox * k, foot = base - 1.5 * s, h1 = amp > 5 ? foot + 2 : base - 0.7 * s + 2, n0 = Math.floor(-cam.ox * k * sp / s) - 1, n1 = n0 + Math.ceil(w * sp / s) + 2;
    c.fillStyle = col; c.beginPath(); c.moveTo(X(n0), h1);
    for (let n = n0; n <= n1; n++) { c.lineTo(X(n), foot); c.lineTo(X(n + 0.5), foot - amp * (0.55 + 0.45 * hash1(n)) * s); }
    c.lineTo(X(n1 + 1), foot); c.lineTo(X(n1 + 1), h1); c.closePath(); c.fill();
    for (let n = n0; n <= n1; n++) {
      const x = X(n + 0.5), H = amp * (0.55 + 0.45 * hash1(n)) * s, top = foot - H, W = X(n + 1) - x, q = snow, j = 0.1 * (hash1(n + 3) - 0.5);
      c.fillStyle = shade; c.beginPath(); c.moveTo(x, top); c.lineTo(x + W, foot); c.lineTo(x + W * 0.42, top + H * 0.78); c.lineTo(x + W * (0.14 + j), top + H * 0.6); c.lineTo(x - W * 0.04, top + H * 0.3); c.closePath(); c.fill();
      c.fillStyle = THEME_COL.cap; c.beginPath(); c.moveTo(x, top); c.lineTo(x + W * q, top + H * q);
      c.lineTo(x + W * q * 0.55, top + H * q * 0.72); c.lineTo(x + W * q * 0.2, top + H * q * 1.12); c.lineTo(x - W * q * 0.15, top + H * q * 0.75); c.lineTo(x - W * q * 0.5, top + H * q * 1.05); c.lineTo(x - W * q * 0.7, top + H * q * 0.7); c.closePath(); c.fill();
    }
  }
}

// ---------- мелочи на земле: трава, цветы, камешки ----------
// x0…x1 — что видно; координаты трассы; deep — насколько камни темнее земли (на слоях нужны темнее)
function drawDecor(c, tr, w, x0, x1, deep) {
  if (w > 3) { const X = WX[w]; if (X && X.look.decor) X.look.decor(c, tr, x0, x1); return; }
  const soil = [], big = [];
  for (let k = Math.floor(x0 / 1.3); k <= x1 / 1.3; k++) {   // камни в толще земли
    const x = (k + hash1(k + 31) * 0.8) * 1.3, g = groundAt(tr, x); if (g === null || groundAt(tr, x + 0.5) === null || groundAt(tr, x - 0.5) === null) continue;
    (k % 2 ? soil : big).push([x, Math.min(g, groundAt(tr, x + 0.5), groundAt(tr, x - 0.5)) - 1.1 - hash1(k + 41) * 4.5, 0.1 + hash1(k + 51) * 0.13]);
  }
  c.fillStyle = mixC(THEME_COL.ground, THEME_COL.groundDeep, deep); c.beginPath();
  for (const [x, y, r] of soil.concat(big)) { c.moveTo(x + r * 1.5, y); c.ellipse(x, y, r * 1.5, r, 0, 0, Math.PI * 2); }
  c.fill();
  const step = w === 1 ? 0.55 : 1.7, blades = [], fl = [], st = [];
  for (let k = Math.floor(x0 / step); k <= x1 / step; k++) {
    const q = hash1(k + 0.5); if (q < (w === 1 ? 0.35 : 0.45)) continue;
    const x = (k + hash1(k + 9) * 0.8) * step, y = groundAt(tr, x);
    if (y === null || onIce(tr, x) || onSnow(tr, x) || groundAt(tr, x + 0.2) === null || groundAt(tr, x - 0.2) === null) continue;
    if (w === 1) { blades.push([x, y, 0.13 + q * 0.12]); if (k % 11 === 0) fl.push([x + 0.12, y, k]); } else st.push([x, y, 0.06 + (q - 0.45) * 0.13]);
  }
  if (blades.length) {
    c.beginPath();
    for (const [x, y, h] of blades) { c.moveTo(x, y); c.lineTo(x - 0.07, y + h * 0.8); c.moveTo(x + 0.03, y); c.lineTo(x + 0.04, y + h + 0.05); c.moveTo(x + 0.06, y); c.lineTo(x + 0.15, y + h * 0.75); }
    c.strokeStyle = THEME_COL.groundTop; c.lineWidth = 0.045; c.lineCap = 'round'; c.stroke();
    for (const [x, y, k] of fl) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 0.3); c.lineWidth = 0.03; c.stroke(); disc(c, x, y + 0.33, 0.065, (k / 11) % 2 ? '#E8B530' : '#E48A8A'); disc(c, x, y + 0.33, 0.025, '#FFF6DC'); }
  }
  for (const [x, y, r] of st) { c.beginPath(); c.ellipse(x, y + 0.08, r * 1.4, r, 0, 0, Math.PI * 2); c.fillStyle = THEME_COL.rock; c.fill(); c.strokeStyle = THEME_COL.rockEdge; c.lineWidth = 0.025; c.stroke(); }
}

// ---------- заезд: опора под колёсами, тень, пыль, дым ----------
const FX_MAX = 80;
function touching(body) {   // касается ли тело чего-нибудь твёрдого
  for (let e = body.getContactList(); e; e = e.next) if (e.contact.isTouching() && !e.contact.getFixtureA().isSensor() && !e.contact.getFixtureB().isSensor()) return true;
  return false;
}
// настроение водителя: рад на финише, грустит при проигрыше, удивлён, когда машинка летит
const AIR = new WeakMap();
function faceOf(S) {
  const won = S.state === 'win' || S.state === 'won', lost = S.state === 'fail' || S.state === 'failed', v = S.cab.getLinearVelocity();
  const legs = S.wheels.concat(S.legs, S.skis);
  if (!AIR.has(S) || !legs.length || legs.some((w) => touching(w.body)) || touching(S.cab)) AIR.set(S, S.t);
  const wow = S.state === 'run' && S.t - AIR.get(S) > 0.35 && Math.hypot(v.x, v.y) > 2.5;
  return { sad: lost, joy: won, wow, blink: Math.floor(S.t * 10) % 37 === 0, lx: clamp(v.x / 4, -1, 1), ly: clamp(v.y / 4, -1, 1) };
}
// мягкая тень на дороге: чем выше машинка, тем бледнее
function drawShadow(c, S) {
  let x0 = Infinity, x1 = -Infinity, lo = Infinity;
  const eat = (p, r) => { x0 = Math.min(x0, p.x - r); x1 = Math.max(x1, p.x + r); lo = Math.min(lo, p.y - r); };
  eat(S.cabPos(), 0.5); for (const w of S.wheels) eat(w.body.getPosition(), w.r * 0.7); for (const w of S.skis) eat(w.body.getPosition(), 0.7); for (const w of S.legs) eat(w.body.getPosition(), 0.3);
  const mid = groundAt(S.tr, (x0 + x1) / 2); if (mid === null || (S.tr.lakes || []).some(([a, b]) => x1 > a && x0 < b)) return;   // на воде тени нет
  const a = 0.2 * clamp(1 - (lo - mid) / 5, 0, 1); if (a < 0.02) return;
  c.beginPath(); let pen = false, py = 0;
  for (let k = 0; k <= 24; k++) { const st = (x1 - x0) / 24, x = x0 + st * k, y = groundAt(S.tr, x); if (y === null) { pen = false; continue; } if (Math.abs(y - py) > st * 2) pen = false; py = y; if (pen) c.lineTo(x, y + 0.02); else c.moveTo(x, y + 0.02); pen = true; }
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [w, k] of [[0.17, 0.6], [0.09, 1]]) { c.strokeStyle = `rgba(0,0,0,${(a * k).toFixed(3)})`; c.lineWidth = w; c.stroke(); }
}
// частицы: G.fx = { ps, t, w: состояние каждого колеса }
function fxStep(F, S) {
  const dt = clamp(S.t - F.t, 0, 0.1); F.t = S.t; if (!dt) return;
  const w = S.lv.w || 1, moon = w === 3, ps = F.ps;
  const add = (x, y, vx, vy, r, gr, max, col, a) => { if (ps.length < FX_MAX) ps.push({ x, y, vx, vy, r, gr, t: 0, max, col, a }); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  S.wheels.forEach((q, i) => {
    const p = q.body.getPosition(), v = q.body.getLinearVelocity(), st = F.w[i] || (F.w[i] = { air: 0, vy: 0 }), on = touching(q.body), g = groundAt(S.tr, p.x);
    const road = on && g !== null && Math.abs(p.y - q.r - g) < 0.3 && !onIce(S.tr, p.x);
    const col = onSnow(S.tr, p.x) ? '255,255,255' : THEME_COL.puff;
    if (road && (w <= 3 || (WX[w] && WX[w].look.dust))) {
      const slip = Math.abs(q.body.getAngularVelocity() * q.r + v.x), sp = Math.abs(v.x), rate = (sp > 2.5 ? sp * 1.1 : 0) + (q.motor && slip > 1.5 ? 14 : 0);
      if (Math.random() < rate * dt) add(p.x - Math.sign(v.x || 1) * q.r * 0.5, g + 0.1, -v.x * 0.08 + rnd(-0.4, 0.4), rnd(0.3, 1.1), rnd(0.07, 0.14) * (0.6 + q.r * 0.5), rnd(0.25, 0.5), moon ? 1.1 : 0.7, col, 0.5);
    }
    if (on) {
      if (road && st.air > 0.25 && st.vy < -2.5) for (let k = 0; k < 7; k++) { const s = k % 2 ? 1 : -1; add(p.x + s * q.r * 0.4, g + 0.08, s * rnd(0.6, 2.4), rnd(0.3, 1.4), rnd(0.09, 0.17), rnd(0.35, 0.7), rnd(0.45, 0.8), col, 0.6); }
      st.air = 0;
    } else st.air += dt;
    st.vy = v.y;
  });
  for (const r of S.rockets) if (r.on && Math.random() < 34 * dt) {
    const p = r.body.getWorldPoint(r.lp), d = r.body.getWorldVector(r.dir), v = r.body.getLinearVelocity();
    add(p.x - d.x * 0.95, p.y - d.y * 0.95, v.x * 0.3 - d.x * 2 + rnd(-0.3, 0.3), v.y * 0.3 - d.y * 2 + rnd(-0.3, 0.3), rnd(0.09, 0.15), 0.6, rnd(0.6, 1), THEME_DARK || moon ? '190,195,204' : '125,130,140', 0.38);
  }
  if (S.X && S.X.look.fx) S.X.look.fx(S, add, rnd, dt);
  for (let k = ps.length - 1; k >= 0; k--) {
    const q = ps[k]; q.t += dt; if (q.t >= q.max) { ps.splice(k, 1); continue; }
    q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.gr * dt; const f = 1 - 2.2 * dt; q.vx *= f; q.vy = q.vy * f - (moon ? 0.6 : 0.3) * dt;
  }
}
function drawFx(c, F) { for (const q of F.ps) { const u = q.t / q.max; disc(c, q.x, q.y, q.r, `rgba(${q.col},${(q.a * (1 - u) * (1 - u)).toFixed(3)})`); } }

// ---------- мастерская: деталь встаёт со «щелчком» ----------
const POP_T = 380;   // мс
const partPt = (q) => q.p || (q.c ? [q.c[0] + 0.5, q.c[1] + 0.5] : q.a ? [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2] : null);
function popStart(q) { const p = q && partPt(q); if (p && G && !reduceMotion()) G.pop = { p, at: performance.now(), r: q.a ? 0.3 : q.t === 'big' ? 0.95 : 0.5 }; }
function drawPop(c, now) {
  const P = G.pop; if (!P) return;
  const e = (now - P.at) / POP_T; if (e >= 1) { G.pop = null; return; }
  const u = 1 - (1 - Math.max(0, e)) ** 2, r0 = P.r + u * 0.35, r1 = r0 + 0.22 * (1 - u) + 0.03;
  c.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; c.moveTo(P.p[0] + Math.cos(a) * r0, P.p[1] + Math.sin(a) * r0); c.lineTo(P.p[0] + Math.cos(a) * r1, P.p[1] + Math.sin(a) * r1); }
  c.lineCap = 'round'; c.strokeStyle = '#F2B630'; c.lineWidth = 0.09 * (1 - u) + 0.02; c.stroke();
}
