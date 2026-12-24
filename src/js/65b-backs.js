// ===================== Дальний план миров 1–5 (версия 27) =====================
// Только вид. Всё бледное и медленнее дороги: с деталями и препятствиями не спутать. Рисуется ровными заливками — это дёшево.
// c — в пикселях экрана, s — точек в метре дальнего плана, base — экранный y земли вдали (как в drawBack).
// Движение (мельница, спутник, шестерни) идёт по часам заезда: в мастерской и при «уменьшении движения» всё стоит.
const backT = () => (!G || reduceMotion() ? 0 : G.home ? G.home.t : G.phase === 'run' && G.S ? G.S.t : 0);
// на главном экране (G.home) солнце, созвездие и спутник — под названием игры, а не за ним
const skyY = (y, gap) => (G && G.home ? Math.max(y, G.home.top + gap) : y);
const farMix = (a, b, k) => mixC(a, b, k);
// предметы дальнего плана через каждые step метров: fn(x на экране, номер, случайное 0…1)
function alongBack(cam, k, s, step, salt, fn) {
  const st = step * s, sh = cam.ox * k, n0 = Math.floor(-sh / st) - 1;
  for (let n = n0; n < n0 + VW / st + 3; n++) fn((n + 0.2 + hash1(n + salt) * 0.6) * st + sh, n, hash1(n * 1.7 + salt + 3));
}
// ниже дороги (видно только в ямах) передний ряд тает в дымке до цвета дали
function hazeDown(c, h, y, st, col) { for (let k = 1; k < 7; k++) { const a = y + (k - 1) * st; if (a > h) return; c.fillStyle = farMix(col, THEME_COL.far, k / 6); c.fillRect(0, a, VW, k < 6 ? st + 1 : h); } }
const rct = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const poly = (c, col, a) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < a.length; i += 2) (i ? c.lineTo(a[i], a[i + 1]) : c.moveTo(a[i], a[i + 1])); c.closePath(); c.fill(); };
const dots = (c, col, L) => { c.fillStyle = col; c.beginPath(); for (const [x, y, r] of L) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832); } c.fill(); };

// солнце днём, месяц и звёзды ночью
function drawSun(c, cam, h, warm) {
  const r = clamp(Math.min(VW, h) * 0.05, 17, 34), x = VW * (G && G.home ? 0.83 : 0.17) + cam.ox * 0.006, y = skyY(Math.max(h * 0.2, 96), r * 2.4);
  if (THEME_DARK) {
    const L = []; for (let k = 0; k < 34; k++) L.push([((hash1(k + 3) * (VW + 60) + cam.ox * 0.02) % (VW + 60) + VW + 60) % (VW + 60) - 30, hash1(k + 40) * h * 0.42, k % 6 ? 0.8 : 1.4]);
    dots(c, 'rgba(255,255,255,.42)', L);
    disc(c, x, y, r, '#DDE2EA'); disc(c, x + r * 0.42, y - r * 0.16, r * 0.86, farMix(THEME_COL.skyTop, THEME_COL.bg, 0.25));
    return;
  }
  disc(c, x, y, r * 1.75, 'rgba(255,246,214,.35)'); disc(c, x, y, r * 1.35, 'rgba(255,244,205,.5)'); disc(c, x, y, r, warm ? '#FFE9A8' : '#FFF6DA');
}
function drawBirds(c, cam, y, u, salt) {
  c.strokeStyle = THEME_DARK ? 'rgba(200,210,225,.16)' : 'rgba(70,90,110,.34)'; c.lineWidth = Math.max(1.2, u * 0.045); c.lineCap = 'round'; c.beginPath();
  alongBack(cam, 0.09, u, 13, salt, (x, n, q) => { for (let k = 0; k < 2 + (n & 1); k++) { const bx = x + k * u * 0.75, by = y + (q - 0.5) * u * 3 + (k % 2) * u * 0.4, w = u * 0.24; c.moveTo(bx - w, by - w * 0.5); c.quadraticCurveTo(bx - w * 0.4, by - w * 0.7, bx, by); c.quadraticCurveTo(bx + w * 0.4, by - w * 0.7, bx + w, by - w * 0.5); } });
  c.stroke();
}

// ---------- Мастерская: воздушный шар, мельница из деталей конструктора, домики, стога, кусты ----------
function drawMeadowSky(c, cam, w, h, base) {
  drawSun(c, cam, h, true); drawBirds(c, cam, h * 0.27, clamp(cam.s, 24, 44), 11);
  const u = clamp(cam.s, 26, 46), sky = farMix(THEME_COL.skyTop, THEME_COL.bg, 0.5), k = THEME_DARK ? 0.72 : 0.38;
  alongBack(cam, 0.08, u, 21, 5, (x, n, q) => {
    const r = u * (0.85 + q * 0.3), y = Math.min(h * 0.36, base - u * 8.2) + (q - 0.5) * u * 2 + Math.sin(backT() * 0.6 + n) * u * 0.12, cols = n & 1 ? ['#E2574B', '#F2C14E'] : ['#4F86C0', '#F4EDE0'];
    c.beginPath(); c.moveTo(x - r * 0.96, y + r * 0.2); c.quadraticCurveTo(x - r * 0.6, y + r * 0.95, x - r * 0.24, y + r * 1.35); c.lineTo(x + r * 0.24, y + r * 1.35); c.quadraticCurveTo(x + r * 0.6, y + r * 0.95, x + r * 0.96, y + r * 0.2); c.arc(x, y, r, 0.2, Math.PI - 0.2, true); c.closePath(); c.fillStyle = farMix(cols[0], sky, k); c.fill();
    c.fillStyle = farMix(cols[1], sky, k); for (const [a, b] of [[0.62, 0.3]]) { c.beginPath(); c.ellipse(x, y + r * 0.1, r * a, r * 1.08, 0, 0, 6.2832); c.ellipse(x, y + r * 0.1, r * b, r * 1.08, 0, 0, 6.2832, true); c.fill(); }
    c.strokeStyle = farMix('#8A7355', sky, k); c.lineWidth = 1; c.beginPath(); c.moveTo(x - r * 0.2, y + r * 1.35); c.lineTo(x - r * 0.15, y + r * 1.75); c.moveTo(x + r * 0.2, y + r * 1.35); c.lineTo(x + r * 0.15, y + r * 1.75); c.stroke();
    rrect(c, x - r * 0.2, y + r * 1.72, r * 0.4, r * 0.3, r * 0.06); c.fillStyle = farMix('#A9794A', sky, k); c.fill();
  });
}
function drawMeadow(c, cam, w, h, base) {
  const s = cam.s * 0.6, k = 0.3, far = THEME_COL.far, D = THEME_DARK, m = (col, q) => farMix(col, far, D ? 0.74 : q || 0.42), hy = (x) => base - (hillY((x - cam.ox * k) / s, 0.13, 0.29, 1) + 2.4) * s;
  alongBack(cam, k, s, 13, 21, (x, n, q) => {
    const y = hy(x) + 0.18 * s, t = ((n % 3) + 3) % 3;
    if (t === 0) {   // мельница: башня и крылья из балок с дырочками
      poly(c, m('#D9CDB6', 0.3), [x - 0.75 * s, y, x - 0.42 * s, y - 3.1 * s, x + 0.42 * s, y - 3.1 * s, x + 0.75 * s, y]); poly(c, m('#C4544A'), [x - 0.58 * s, y - 3.05 * s, x, y - 3.85 * s, x + 0.58 * s, y - 3.05 * s]);
      rct(c, m('#7A6A58'), x - 0.18 * s, y - 0.75 * s, 0.36 * s, 0.75 * s); disc(c, x, y - 1.9 * s, 0.16 * s, D ? '#6B6340' : m('#7A9BB5'));
      c.save(); c.translate(x, y - 3.05 * s); c.rotate(0.35 + q + backT() * 0.7); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); rrect(c, -0.12 * s, 0.1 * s, 0.24 * s, 1.95 * s, 0.12 * s); c.fillStyle = m('#D9443A', 0.36); c.fill(); dots(c, far, [0.6, 1.1, 1.6].map((v) => [0, v * s, 0.055 * s])); } disc(c, 0, 0, 0.17 * s, m('#F2B630', 0.25)); c.restore();
    } else if (t === 1) {   // домик с трубой и окном
      rct(c, m('#EFE3CC', 0.22), x - 0.95 * s, y - 1.15 * s, 1.9 * s, 1.2 * s); poly(c, m('#B8574A'), [x - 1.2 * s, y - 1.1 * s, x, y - 2.05 * s, x + 1.2 * s, y - 1.1 * s]); rct(c, m('#A0705A'), x + 0.45 * s, y - 2.1 * s, 0.24 * s, 0.6 * s);
      rct(c, D ? '#8A7A3E' : m('#7FA6C4'), x - 0.6 * s, y - 0.85 * s, 0.42 * s, 0.4 * s); rct(c, m('#8A6A4C'), x + 0.15 * s, y - 0.8 * s, 0.4 * s, 0.85 * s);
    } else for (const [dx, r] of [[-0.9, 0.62], [0.35, 0.78]]) { c.beginPath(); c.ellipse(x + dx * s, y + 0.05 * s, r * s, r * 1.05 * s, 0, Math.PI, 0); c.closePath(); c.fillStyle = m('#E3C36A', 0.3); c.fill(); c.strokeStyle = m('#B8964A', 0.4); c.lineWidth = Math.max(1, 0.05 * s); c.beginPath(); c.ellipse(x + dx * s, y + 0.05 * s, r * 0.72 * s, r * 0.5 * s, 0, Math.PI, 0); c.stroke(); }
  });
  // ближний ряд: кусты и забор у самой дороги
  const s2 = cam.s * 0.8, bush = farMix(far, THEME_COL.tree, 0.55), y2 = base + 0.55 * cam.s;
  c.fillStyle = bush; c.beginPath(); c.rect(0, y2 - 0.35 * s2, VW, h);
  alongBack(cam, 0.55, s2, 1.9, 61, (x, n, q) => { const r = (0.5 + q * 0.55) * s2; c.moveTo(x + r * 1.5, y2); c.ellipse(x, y2 - 0.2 * s2, r * 1.5, r * 0.85, 0, 0, 6.2832); }); c.fill();
  hazeDown(c, h, y2 + 1.2 * s2, 1.1 * s2, bush);
}

// ---------- Горы: ельник у подножия, хижины, лента облаков ----------
function drawAlpSky(c, cam, w, h) { drawSun(c, cam, h, false); drawBirds(c, cam, h * 0.3, clamp(cam.s, 24, 44), 31); }
function drawAlps(c, cam, w, h, base) {
  const s = cam.s * 0.6, D = THEME_DARK, far = THEME_COL.far;
  c.fillStyle = D ? 'rgba(150,165,190,.07)' : 'rgba(255,255,255,.42)'; c.beginPath();   // облака ниже вершин
  alongBack(cam, 0.24, s, 17, 71, (x, n, q) => { const y = base - (5.6 + q * 2.2) * s, l = (2.2 + q * 1.6) * s; c.moveTo(x + l, y); c.ellipse(x, y, l, 0.3 * s, 0, 0, 6.2832); c.moveTo(x + l * 1.2, y + 0.32 * s); c.ellipse(x + l * 0.5, y + 0.32 * s, l * 0.7, 0.22 * s, 0, 0, 6.2832); }); c.fill();
  for (const [k, z, up, col, st, H] of [[0.38, 1, 1.5, farMix(far, D ? '#1E3A34' : '#6F9388', 0.42), 1.55, 2], [0.5, 1.15, 0.35, farMix(far, D ? '#1C3B33' : '#5E8576', 0.68), 1.55, 2.35]]) {
    const u = s * z, y0 = (x) => base - (up + 0.5 * Math.sin((x - cam.ox * k) / u * 0.21) + 0.25 * Math.sin((x - cam.ox * k) / u * 0.53 + 1)) * u, L = [];
    alongBack(cam, k, u, st, k * 100, (x, n, q) => L.push([x, n, q]));
    // хижина в просвете леса — до ёлок, чтобы они её чуть закрывали
    if (k < 0.4) alongBack(cam, k, u, 17, 81, (x) => { const y = y0(x) - 0.15 * u, m = (c1) => farMix(c1, far, D ? 0.66 : 0.34); rct(c, m('#A9794F'), x - 1.05 * u, y - 1.25 * u, 2.1 * u, 1.5 * u); poly(c, m('#F4F7FA'), [x - 1.4 * u, y - 1.15 * u, x, y - 2.3 * u, x + 1.4 * u, y - 1.15 * u]); poly(c, m('#8A5E3C'), [x - 0.98 * u, y - 1.15 * u, x, y - 1.95 * u, x + 0.98 * u, y - 1.15 * u]); rct(c, D ? '#B8964A' : m('#FFE3A0'), x - 0.62 * u, y - 0.85 * u, 0.44 * u, 0.42 * u); rct(c, D ? '#B8964A' : m('#FFE3A0'), x + 0.18 * u, y - 0.85 * u, 0.44 * u, 0.42 * u); });
    const h1 = k < 0.4 ? base + 0.5 * s + 2 : h; c.fillStyle = col; c.beginPath(); c.moveTo(-2, h1); for (let x = -2; x < w + 26; x += 24) c.lineTo(x, y0(x)); c.lineTo(w + 26, h1); c.closePath(); c.fill(); c.beginPath();
    for (const [x, n, q] of L) { if (q < 0.16) continue; const t = (0.6 + q * 0.55) * H * u, y = y0(x) + 0.12 * u, b = t * 0.29; for (const [a, d] of k < 0.4 ? [[0, 1], [0.44, 0.66]] : [[0, 1], [0.32, 0.78], [0.6, 0.52]]) { c.moveTo(x - b * d, y - t * a); c.lineTo(x, y - t * (a + 0.46)); c.lineTo(x + b * d, y - t * a); c.closePath(); } c.fill(); c.beginPath(); }   // каждая ёлка — своей заливкой: одним большим контуром выходит вдвое дороже
    if (k > 0.4) hazeDown(c, h, base + 1.6 * u, 1.3 * u, col);
  }
}

// ---------- Луна: Млечный Путь, Большая Медведица, спутник, лунная база ----------
// Земля — готовая картинка: обрезка по кругу в каждом кадре стоила дороже всего неба
const EARTH = { key: '', cv: null };
function drawEarth(c, x, y, r) {
  const d = c.getTransform().a, key = r + '|' + d, R = Math.ceil((r + 2) * d);
  if (EARTH.key !== key) {
    const cv = document.createElement('canvas'), e = cv.getContext('2d'); cv.width = cv.height = R * 2; e.setTransform(d, 0, 0, d, R, R);
    e.beginPath(); e.arc(0, 0, r, 0, 6.2832); e.fillStyle = '#3E7CC9'; e.fill(); e.clip();
    e.fillStyle = '#6FAE5A'; for (const [a, b, q] of [[-0.3, -0.2, 0.45], [0.35, 0.25, 0.35], [0.1, -0.55, 0.25]]) { e.beginPath(); e.ellipse(a * r, b * r, q * r, q * r * 0.7, 0.4, 0, 6.2832); e.fill(); }
    e.fillStyle = 'rgba(255,255,255,.55)'; e.beginPath(); e.ellipse(-0.1 * r, 0.75 * r, 0.8 * r, 0.18 * r, 0, 0, 6.2832); e.fill();
    e.fillStyle = 'rgba(0,0,0,.45)'; e.beginPath(); e.arc(r * 0.55, -r * 0.1, r * 1.05, 0, 6.2832); e.fill();
    EARTH.key = key; EARTH.cv = cv;
  }
  c.drawImage(EARTH.cv, Math.round(x * d - R) / d, Math.round(y * d - R) / d, R * 2 / d, R * 2 / d);
}
const DIPPER = [[0, 0], [0.9, 0.35], [1.65, 0.3], [2.5, 0.62], [2.62, 1.35], [3.75, 1.5], [3.95, 0.72]];
function drawMoonSky(c, cam) {
  const sh = cam.ox * 0.03, W = VW + 200, wrap = (x) => ((x + sh) % W + W) % W - 100, H = VH, L = [], S = [], B = [];
  for (let k = 0; k < 70; k++) { const u = hash1(k + 500), v = (hash1(k + 600) + hash1(k + 700)) / 2 - 0.5; L.push([wrap(u * W), H * (0.44 - u * 0.3 + v * 0.17), 0.6 + (k % 5 === 0 ? 0.5 : 0)]); }
  dots(c, 'rgba(190,205,255,.34)', L);   // полоса Млечного Пути
  for (let k = 0; k < 90; k++) { const u = Math.sin(k * 12.9898) * 43758.5453, v = Math.sin(k * 78.233) * 12345.678; (k % 7 === 0 ? B : S).push([wrap((u - Math.floor(u)) * W), (v - Math.floor(v)) * H * 0.75, k % 7 === 0 ? 1.6 : 0.9]); }
  dots(c, THEME_COL.star, S.concat(B));
  const q = clamp(Math.min(VW, H) * 0.045, 15, 30), x0 = VW * 0.1 + cam.ox * 0.012, y0 = skyY(Math.max(H * 0.15, 92), 16), P = DIPPER.map(([x, y]) => [x0 + x * q, y0 + y * q]);
  c.strokeStyle = 'rgba(170,195,255,.2)'; c.lineWidth = 1; c.beginPath(); P.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.lineTo(P[3][0], P[3][1]); c.stroke(); dots(c, 'rgba(255,255,255,.9)', P.map(([x, y]) => [x, y, 1.7]));
  // спутник с солнечными батареями
  const t = backT(), sx = ((VW * 0.62 + t * 7 + cam.ox * 0.02) % (VW + 120) + VW + 120) % (VW + 120) - 60, sy = skyY(Math.max(H * 0.3, 150), 90) - Math.sin(sx / VW * 3) * H * 0.03, u = clamp(q * 0.5, 8, 14);
  c.save(); c.translate(sx, sy); c.rotate(-0.35); rct(c, '#4B6FA8', -2.1 * u, -0.36 * u, 1.35 * u, 0.72 * u); rct(c, '#4B6FA8', 0.75 * u, -0.36 * u, 1.35 * u, 0.72 * u); rct(c, '#8E98A8', -0.8 * u, -0.06 * u, 1.6 * u, 0.12 * u); rct(c, '#C9CED6', -0.42 * u, -0.45 * u, 0.84 * u, 0.9 * u); disc(c, 0, 0, 0.18 * u, '#E3B23C'); c.restore();
}
function drawMoonBase(c, cam, base, far) {
  const s = cam.s * 0.6, k = 0.32, D = THEME_DARK, m = (col, q) => farMix(col, far, D ? 0.5 : q || 0.3), win = D ? '#C9A24A' : '#FFD98A';
  const hy = (x) => { const u = (x - cam.ox * k) / s * 0.09, f = u - Math.floor(u), sd = Math.sin(Math.floor(u) * 7.31) * 0.5 + 0.5; return base - (2 * (0.6 + 0.4 * Math.cos(u * 1.7)) + (f > 0.25 && f < 0.75 ? -Math.sin((f - 0.25) * 2 * Math.PI) * 1.2 * sd : 0) + 1.2) * s; };
  alongBack(cam, k, s, 15, 91, (x, n, q) => {
    const y = Math.max(hy(x - 0.8 * s), hy(x), hy(x + 0.8 * s)) + 0.12 * s, t = ((n % 4) + 4) % 4;
    if (t === 0 || t === 2) {   // купола с переходом
      rct(c, m('#8E98A8'), x - 1.2 * s, y - 0.5 * s, 3.2 * s, 0.42 * s);
      for (const [dx, r] of [[-1.1, 1.25], [1.7, 0.85]]) { c.beginPath(); c.arc(x + dx * s, y, r * s, Math.PI, 0); c.closePath(); c.fillStyle = m('#C3CBD6'); c.fill(); c.strokeStyle = m('#7E8A9B'); c.lineWidth = Math.max(1, 0.06 * s); c.beginPath(); c.arc(x + dx * s, y, r * s, Math.PI, 0); c.moveTo(x + dx * s, y - r * s); c.lineTo(x + dx * s, y); c.stroke(); for (const w of [-0.5, 0.5]) rct(c, win, x + (dx + w * r) * s - 0.13 * s, y - 0.5 * r * s, 0.26 * s, 0.2 * s); }
    } else if (t === 1) {   // ракета на опорах
      const u = s * 1.15; poly(c, m('#D9443A'), [x - 0.42 * u, y - 0.95 * u, x - 0.85 * u, y - 0.05 * u, x - 0.3 * u, y - 0.45 * u]); poly(c, m('#D9443A'), [x + 0.42 * u, y - 0.95 * u, x + 0.85 * u, y - 0.05 * u, x + 0.3 * u, y - 0.45 * u]);
      c.beginPath(); c.moveTo(x - 0.42 * u, y - 0.4 * u); c.lineTo(x - 0.42 * u, y - 2.1 * u); c.quadraticCurveTo(x - 0.36 * u, y - 2.9 * u, x, y - 3.35 * u); c.quadraticCurveTo(x + 0.36 * u, y - 2.9 * u, x + 0.42 * u, y - 2.1 * u); c.lineTo(x + 0.42 * u, y - 0.4 * u); c.closePath(); c.fillStyle = m('#E8EBF0', 0.2); c.fill();
      disc(c, x, y - 2.1 * u, 0.2 * u, m('#4F86C0')); rct(c, m('#D9443A'), x - 0.42 * u, y - 1.25 * u, 0.84 * u, 0.2 * u);
    } else {   // антенна-тарелка
      c.strokeStyle = m('#A9B3C0'); c.lineWidth = Math.max(1.5, 0.14 * s); c.beginPath(); c.moveTo(x - 0.5 * s, y); c.lineTo(x, y - 1.3 * s); c.lineTo(x + 0.5 * s, y); c.stroke();
      c.save(); c.translate(x, y - 1.5 * s); c.rotate(-0.7); c.beginPath(); c.arc(0, -0.9 * s, 1.15 * s, 0.25, Math.PI - 0.25); c.closePath(); c.fillStyle = m('#D5DAE2'); c.fill(); c.lineWidth = Math.max(1, 0.07 * s); c.beginPath(); c.moveTo(0, 0.1 * s); c.lineTo(0, -1.3 * s); c.stroke(); disc(c, 0, -1.35 * s, 0.13 * s, m('#D9443A')); c.restore();
    }
  });
}

// ---------- Завод: лампы, трубы, кран-балка, часы, шестерни, щиты и бочки ----------
function drawHallMore(c, cam, base, ty) {
  const s = cam.s * 0.6, k = 0.25, D = THEME_DARK, wall = THEME_COL.wall, tr = THEME_COL.truss, m = (col, q) => farMix(col, wall, D ? 0.62 : q || 0.5), t = backT(), top = ty + 1.2 * s, H = base - 9.4 * s - top;
  const line = farMix(tr, wall, 0.35), lw = (q) => Math.max(1, q * s);
  if (H > 2.2 * s) {   // над окнами есть место
    const py = base - 10.6 * s;   // две трубы вдоль стены
    for (const [y, r, col] of [[py, 0.42, m('#7E93A8')], [py - 0.75 * s, 0.24, m('#B98A5C')]]) { rct(c, col, 0, y - r * s, VW, r * s); rct(c, farMix(col, D ? '#FFFFFF' : '#FFFFFF', D ? 0.07 : 0.35), 0, y - r * 0.8 * s, VW, r * 0.22 * s); }
    alongBack(cam, k, s, 4.5, 31, (x) => rct(c, m('#66788C'), x, py - 0.52 * s, 0.24 * s, 0.62 * s));
  }
  if (H > 5 * s) {
    const cy = top + Math.min(1.4 * s, H * 0.2);   // кран-балка с крюком
    rct(c, m('#E0A93A', 0.45), 0, cy, VW, 0.42 * s); rct(c, m('#A87B22', 0.45), 0, cy + 0.34 * s, VW, 0.08 * s);
    alongBack(cam, k, s, 26, 41, (x, n) => { const x1 = x + Math.sin(t * 0.25 + n) * 3 * s, l = 2.1 * s; rct(c, m('#66788C'), x1 - 0.7 * s, cy - 0.25 * s, 1.4 * s, 0.5 * s); c.strokeStyle = line; c.lineWidth = lw(0.07); c.beginPath(); c.moveTo(x1 - 0.2 * s, cy + 0.3 * s); c.lineTo(x1 - 0.2 * s, cy + l); c.moveTo(x1 + 0.2 * s, cy + 0.3 * s); c.lineTo(x1 + 0.2 * s, cy + l); c.stroke(); rct(c, m('#E0A93A'), x1 - 0.32 * s, cy + l, 0.64 * s, 0.42 * s); c.strokeStyle = m('#66788C'); c.lineWidth = lw(0.13); c.beginPath(); c.arc(x1, cy + l + 0.72 * s, 0.24 * s, -Math.PI / 2, Math.PI * 0.75); c.stroke(); });
    alongBack(cam, k, s, 18, 51, (x, n, q) => {   // на стене — часы или пара шестерён
      const y = cy + (H - (cy - top)) * 0.52;
      if (n & 1) { disc(c, x, y, 1.05 * s, m('#66788C')); disc(c, x, y, 0.88 * s, D ? '#39424E' : '#F6F3EC'); c.strokeStyle = m('#4A5560', 0.2); c.lineCap = 'round'; c.lineWidth = lw(0.1); c.beginPath(); for (const [a, l] of [[-2.2 + t * 0.02, 0.45], [-0.5 + t * 0.25, 0.7]]) { c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l * s, y + Math.sin(a) * l * s); } for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.moveTo(x + Math.cos(a) * 0.76 * s, y + Math.sin(a) * 0.76 * s); c.lineTo(x + Math.cos(a) * 0.8 * s, y + Math.sin(a) * 0.8 * s); } c.stroke(); } else for (const [dx, dy, r, nn, dir, col] of [[0, 0, 1.15, 12, 1, '#8A97A6'], [1.62, -1.02, 0.7, 8, -1.5, '#D9A53A']]) { c.save(); c.translate(x + dx * s, y + dy * s); c.rotate(t * 0.35 * dir + (dir < 0 ? 0.22 : 0)); c.scale(s, s); cogPath(c, r, nn, 0.2); c.fillStyle = m(col); c.fill(); c.restore(); disc(c, x + dx * s, y + dy * s, r * 0.5 * s, wall); disc(c, x + dx * s, y + dy * s, r * 0.2 * s, m(col)); }
    });
  }
  // лампы на тросах: колпак и мягкий конус света
  alongBack(cam, 0.25, s, 6, 0, (x0, n) => { const x = (n + 0.5) * 6 * s + cam.ox * 0.25, y = top + Math.min(1.6 * s, Math.max(0.3 * s, H * 0.25)); if (H < 1.5 * s) return; poly(c, D ? 'rgba(255,214,130,.05)' : 'rgba(255,248,220,.3)', [x - 0.4 * s, y + 0.5 * s, x + 0.4 * s, y + 0.5 * s, x + 1.9 * s, y + 5 * s, x - 1.9 * s, y + 5 * s]); c.strokeStyle = line; c.lineWidth = lw(0.06); c.beginPath(); c.moveTo(x, top - 0.1 * s); c.lineTo(x, y); c.stroke(); poly(c, m('#4E7C70', 0.35), [x - 0.18 * s, y, x + 0.18 * s, y, x + 0.62 * s, y + 0.5 * s, x - 0.62 * s, y + 0.5 * s]); c.beginPath(); c.arc(x, y + 0.5 * s, 0.24 * s, 0, Math.PI); c.fillStyle = D ? '#FFD982' : '#FFF3C4'; c.fill(); });
  // у пола: электрощиты, бочки, огнетушитель
  const fl = base - 0.5 * s;
  alongBack(cam, k, s, 7.5, 71, (x, n, q) => {
    const v = ((n % 3) + 3) % 3;
    if (v === 0) { rct(c, m('#7E93A8'), x, fl - 2.1 * s, 1.5 * s, 2.1 * s); rct(c, m('#66788C'), x + 0.71 * s, fl - 2 * s, 0.07 * s, 1.9 * s); poly(c, m('#F2B630', 0.2), [x + 0.36 * s, fl - 1.75 * s, x + 0.6 * s, fl - 1.3 * s, x + 0.12 * s, fl - 1.3 * s]); dots(c, D ? '#5FBF6E' : '#6DBB78', [[x + 1.0 * s, fl - 1.6 * s, 0.08 * s]]); dots(c, D ? '#C9584E' : '#D9776E', [[x + 1.28 * s, fl - 1.6 * s, 0.08 * s]]); } else if (v === 1) for (const [dx, dy, col] of [[0, 0, '#5F8FC0'], [1.05, 0, '#7FA889'], [0.52, 1.22, '#8D9AA8']]) { rrect(c, x + dx * s, fl - (1.2 + dy) * s, 0.95 * s, 1.2 * s, 0.22 * s); c.fillStyle = m(col); c.fill(); for (const u of [0.35, 0.75]) rct(c, farMix(m(col), D ? '#000000' : '#FFFFFF', 0.25), x + dx * s, fl - (dy + u + 0.06) * s, 0.95 * s, 0.07 * s); } else { rct(c, m('#66788C'), x, fl - 3 * s, 0.1 * s, 3 * s); rct(c, m('#66788C'), x + 0.8 * s, fl - 3 * s, 0.1 * s, 3 * s); for (let i = 1; i < 7; i++) rct(c, m('#66788C'), x, fl - i * 0.45 * s, 0.9 * s, 0.08 * s); }
  });
}

// ---------- Лаборатория: светильники, вентиляция, полки с колбами, плакаты, модели, бак с пузырьками ----------
function drawLabMore(c, cam, base) {
  const s = cam.s * 0.6, k = 0.25, D = THEME_DARK, wall = THEME_COL.wall, m = (col, q) => farMix(col, wall, D ? 0.6 : q || 0.42), t = backT(), top = Math.max(VH * 0.08, base - 21 * s), H = base - 8 * s - top, lw = (q) => Math.max(1, q * s);
  const ink = m(D ? '#9FB4CC' : '#5B7494', 0.35), glass = D ? '#2C3B4C' : '#F8FBFD';
  if (H > 1.5 * s) {   // светильники и вентиляционный короб под потолком
    rct(c, m('#A9B8C8'), 0, top, VW, 0.75 * s); rct(c, farMix(m('#A9B8C8'), '#FFFFFF', D ? 0.05 : 0.4), 0, top + 0.1 * s, VW, 0.16 * s);
    alongBack(cam, k, s, 4.2, 0, (x0, n) => { const x = n * 4.2 * s + cam.ox * k; rct(c, m('#8296AC'), x, top - 0.06 * s, 0.14 * s, 0.87 * s); if (n & 1) { rct(c, m('#8296AC'), x + 1.1 * s, top + 0.75 * s, 0.07 * s, 0.6 * s); rct(c, m('#8296AC'), x + 3.1 * s, top + 0.75 * s, 0.07 * s, 0.6 * s); poly(c, D ? 'rgba(190,225,255,.045)' : 'rgba(255,255,255,.55)', [x + 0.7 * s, top + 1.6 * s, x + 3.6 * s, top + 1.6 * s, x + 4.6 * s, top + 5 * s, x - 0.3 * s, top + 5 * s]); rct(c, D ? '#BFE0F5' : '#FFFFFF', x + 0.7 * s, top + 1.35 * s, 2.9 * s, 0.26 * s); rct(c, m('#8296AC'), x + 0.7 * s, top + 1.28 * s, 2.9 * s, 0.09 * s); } });
  }
  if (H > 6 * s) alongBack(cam, k, s, 8.4, 41, (x, n) => {   // стена над шкафами
    const v = ((n % 4) + 4) % 4, y = base - (9.6 + (n & 1) * 0.6) * s;
    if (v === 0) {   // полка с колбами
      rct(c, ink, x - 2 * s, y, 4 * s, 0.16 * s); for (const [dx, col, h, r] of [[-1.5, '#E0708A', 1.1, 0.42], [-0.4, '#5FA8D3', 0.9, 0.5], [0.7, '#7DBE7A', 1.2, 0.4], [1.6, '#E0A040', 0.8, 0.34]]) { const cx = x + dx * s; poly(c, glass, [cx - 0.12 * s, y - h * s, cx + 0.12 * s, y - h * s, cx + 0.12 * s, y - h * 0.62 * s, cx + r * s, y, cx - r * s, y, cx - 0.12 * s, y - h * 0.62 * s]); poly(c, m(col, 0.25), [cx - r * 0.62 * s, y - h * 0.26 * s, cx + r * 0.62 * s, y - h * 0.26 * s, cx + r * s, y, cx - r * s, y]); rct(c, ink, cx - 0.17 * s, y - h * s - 0.07 * s, 0.34 * s, 0.09 * s); }
    } else if (v === 1) {   // атом
      c.strokeStyle = m('#5F8FD0', 0.35); c.lineWidth = lw(0.09); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(x, y - 1.1 * s, 1.6 * s, 0.55 * s, i * Math.PI / 3, 0, 6.2832); c.stroke(); } disc(c, x, y - 1.1 * s, 0.26 * s, m('#E2574B', 0.25)); for (let i = 0; i < 3; i++) { const a = t * (1 + i * 0.2) + i * 2.1, f = i * Math.PI / 3, px = Math.cos(a) * 1.6, py = Math.sin(a) * 0.55; disc(c, x + (px * Math.cos(f) - py * Math.sin(f)) * s, y - 1.1 * s + (px * Math.sin(f) + py * Math.cos(f)) * s, 0.15 * s, m('#F2B630', 0.2)); }
    } else if (v === 2) {   // плакат: молекула
      rct(c, ink, x - 1.5 * s, y - 2.6 * s, 3 * s, 2.7 * s); rct(c, glass, x - 1.38 * s, y - 2.48 * s, 2.76 * s, 2.46 * s); const P = Array.from({ length: 6 }, (_, i) => [x - 0.2 * s + Math.cos(i * 1.0472 + 0.52) * 0.66 * s, y - 1.25 * s + Math.sin(i * 1.0472 + 0.52) * 0.66 * s]); c.strokeStyle = ink; c.lineWidth = lw(0.08); c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.moveTo(P[0][0], P[0][1]); c.lineTo(P[0][0] + 0.5 * s, P[0][1] + 0.3 * s); c.stroke(); P.concat([[P[0][0] + 0.5 * s, P[0][1] + 0.3 * s]]).forEach((p, i) => disc(c, p[0], p[1], 0.15 * s, m(['#E2574B', '#5FA8D3', '#F2B630'][i % 3], 0.25)));
    } else {   // круглый экран-радар
      disc(c, x, y - 1.1 * s, 1.35 * s, ink); disc(c, x, y - 1.1 * s, 1.18 * s, D ? '#0E1A24' : '#2E465C'); c.strokeStyle = 'rgba(90,208,106,.55)'; c.lineWidth = lw(0.05); c.beginPath(); for (const r of [0.4, 0.8]) { c.moveTo(x + r * s, y - 1.1 * s); c.arc(x, y - 1.1 * s, r * s, 0, 6.2832); } const a = t * 1.4 - 0.8; c.moveTo(x, y - 1.1 * s); c.lineTo(x + Math.cos(a) * 1.1 * s, y - 1.1 * s + Math.sin(a) * 1.1 * s); c.stroke(); disc(c, x + 0.45 * s, y - 1.5 * s, 0.09 * s, '#8FE89C');
    }
  });
  // у пола между шкафами — высокий бак с пузырьками
  const fl = base - 0.5 * s;
  alongBack(cam, k, s, 18, 61, (x, n) => { const col = n & 1 ? '#7DBE7A' : '#5FA8D3', h = 5.6; rrect(c, x - 0.95 * s, fl - h * s, 1.9 * s, h * s, 0.5 * s); c.fillStyle = m(col, D ? 0.5 : 0.62); c.fill(); dots(c, D ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.75)', Array.from({ length: 7 }, (_, i) => [x + (hash1(i + n) - 0.5) * 1.2 * s, fl - 0.7 * s - ((hash1(i + 9) * 4.2 + t * (0.5 + hash1(i) * 0.4)) % 4.2) * s, (0.08 + hash1(i + 3) * 0.09) * s])); rct(c, ink, x - 1.1 * s, fl - 0.5 * s, 2.2 * s, 0.5 * s); rct(c, ink, x - 1.1 * s, fl - (h + 0.05) * s, 2.2 * s, 0.4 * s); });
}
