// Океан (шестой мир): рисунок. Толща воды с лучами, рыбами и пузырями, дно с кораллами, течения, водоросли, мины, раковины, завалы, торпеды.
// Состояние заезда — S (время — S.t), в мастерской — по трассе и t = 0.
COLX[6] = {
  light: Object.assign({}, COL.light, { bg: '#7CC3D6', ground: '#D9C595', groundTop: '#B99F62', groundDeep: '#C6B07C', cave: '#2E5566', far: '#5FA9C0', far2: '#74B9CC', w0: '#A6DDE6', w1: '#4E9DB8', ray: 'rgba(255,255,255,.16)', fish: 'rgba(28,84,108,.34)', puff: '205,186,140', rock: '#8D8F8A', rockEdge: '#62655F', reef: '#7C95A0', reefEdge: '#5A7480', reef2: '#8BA4AE', reef3: '#6C8692', polyp: ['#D98A7A', '#C9A0C8', '#E0B56A'], weed: '#3E8F5E', weed2: '#5BAA6B', board: 'rgba(255,255,255,.62)', boardLine: '#BFDCE4', grid: '#C3DCE2', node: '#7FA9B5' }),
  dark: Object.assign({}, COL.dark, { bg: '#0A2230', ground: '#39372D', groundTop: '#6B6243', groundDeep: '#2F2D25', cave: '#050F16', far: '#0D3042', far2: '#0F384C', w0: '#12455A', w1: '#081C28', ray: 'rgba(160,220,235,.05)', fish: 'rgba(120,190,210,.2)', puff: '130,122,98', rock: '#4A4F50', rockEdge: '#2E3233', reef: '#2B414B', reefEdge: '#1C2E37', reef2: '#344D58', reef3: '#243841', polyp: ['#7E5148', '#74597A', '#7D6740'], weed: '#2C6B48', weed2: '#357C52', board: 'rgba(255,255,255,.04)', boardLine: '#1F4252', grid: '#1A3947', node: '#3B6472' })
};
const seaT = () => (G && G.phase === 'run' && G.S ? G.S.t : 0);

function drawSeaBack(c, cam, base) {
  vGrad(c, 0, 0, VW, VH, [[0, THEME_COL.w0], [1, THEME_COL.w1]]);
  // лучи с поверхности
  const t = performance.now() / 1000, still = reduceMotion() ? 0 : t;
  c.fillStyle = THEME_COL.ray;
  for (let k = 0; k < 6; k++) {
    const x = ((k * 0.19 * VW * 1.2 + cam.ox * 0.05) % (VW * 1.25) + VW * 1.25) % (VW * 1.25) - VW * 0.1, w = VW * (0.04 + 0.03 * hash1(k)) * (1 + 0.25 * Math.sin(still * 0.5 + k * 2));
    c.beginPath(); c.moveTo(x, -5); c.lineTo(x + w, -5); c.lineTo(x + w * 2.6 - VW * 0.12, VH * 0.85); c.lineTo(x - VW * 0.16, VH * 0.85); c.closePath(); c.fill();
  }
  fadeRays(c, VW, VH, [THEME_COL.w0, THEME_COL.w1], 0.38, 0.85);   // к глубине луч тает
  // дальние рифы
  for (const [k, col, amp, st, dy] of [[0.12, THEME_COL.far2, 5, 5.5, 2.2], [0.26, THEME_COL.far, 3.6, 4.2, 0.9]]) {
    const s = cam.s * 0.6, X = (n) => n * st * s + cam.ox * k, n0 = Math.floor((-cam.ox * k) / (st * s)) - 1;
    c.beginPath(); c.moveTo(-10, VH);
    for (let n = n0; X(n) < VW + st * s * 2; n++) {
      const x = X(n), h = (amp * (0.35 + 0.65 * hash1(n + k * 50)) + dy) * s, w = st * s;
      c.lineTo(x - w * 0.45, base - dy * s * 0.7); c.quadraticCurveTo(x - w * 0.3, base - h, x - w * 0.08, base - h); c.quadraticCurveTo(x + w * 0.24, base - h * 0.96, x + w * 0.3, base - h * 0.62); c.quadraticCurveTo(x + w * 0.42, base - h * 0.5, x + w * 0.55, base - dy * s * 0.7);
    }
    c.lineTo(VW + 40, VH); c.closePath(); c.fillStyle = col; c.fill();
  }
  // стайки рыб
  c.fillStyle = THEME_COL.fish;
  for (let q = 0; q < 5; q++) {
    const sp = 0.25 + hash1(q + 3) * 0.3, dir = q % 2 ? 1 : -1, W = VW + 200, s = cam.s * (0.35 + hash1(q + 8) * 0.25);
    const x0 = ((hash1(q) * W + dir * still * sp * 40 + cam.ox * 0.2) % W + W) % W - 100, y0 = base - (3 + hash1(q + 20) * 9) * cam.s * 0.6;
    for (let j = 0; j < 3 + (q % 3); j++) {
      const x = x0 + (hash1(q * 7 + j) - 0.5) * 3.2 * s, y = y0 + (hash1(q * 5 + j + 2) - 0.5) * 2.4 * s + Math.sin(still * 1.3 + j) * 2, L = s * 0.42;
      c.beginPath(); c.ellipse(x, y, L, L * 0.42, 0, 0, Math.PI * 2); c.moveTo(x - dir * L * 0.8, y); c.lineTo(x - dir * L * 1.5, y - L * 0.4); c.lineTo(x - dir * L * 1.5, y + L * 0.4); c.closePath(); c.fill();
    }
  }
}

// дно: камешки в песке, кораллы, звёзды, ракушки
function drawSeaDecor(c, tr, x0, x1) {
  c.fillStyle = THEME_COL.groundDeep; c.beginPath();
  for (let k = Math.floor(x0 / 1.3); k <= x1 / 1.3; k++) {
    const x = (k + hash1(k + 31) * 0.8) * 1.3, g = groundAt(tr, x), a = groundAt(tr, x + 0.5), b = groundAt(tr, x - 0.5); if (g === null || a === null || b === null) continue;
    const y = Math.min(g, a, b) - 1 - hash1(k + 41) * 4.5, r = 0.07 + hash1(k + 51) * 0.1; c.moveTo(x + r * 1.5, y); c.ellipse(x, y, r * 1.5, r, 0, 0, Math.PI * 2);
  }
  c.fill();
  const flat = (x) => { const g = groundAt(tr, x), a = groundAt(tr, x - 0.4), b = groundAt(tr, x + 0.4); return g === null || a === null || b === null || Math.abs(a - b) > 0.35 ? null : g; };
  for (let k = Math.floor(x0 / 3.1); k <= x1 / 3.1; k++) {
    const q = hash1(k + 0.5), x = (k + hash1(k + 9) * 0.7) * 3.1, y = flat(x); if (y === null || q < 0.3) continue;
    if (q < 0.55) {   // коралл
      c.save(); c.translate(x, y); c.strokeStyle = THEME_DARK ? '#7A4350' : ['#D9788A', '#E39A62', '#B57CC2'][k % 3 < 0 ? 0 : k % 3]; c.lineWidth = 0.09; c.lineCap = 'round';
      const h = 0.35 + q * 0.6; c.beginPath(); c.moveTo(0, -0.05); c.lineTo(0, h * 0.7); c.moveTo(0, h * 0.25); c.quadraticCurveTo(-0.2, h * 0.35, -0.22, h * 0.8); c.moveTo(0, h * 0.35); c.quadraticCurveTo(0.2, h * 0.45, 0.2, h); c.moveTo(0, h * 0.6); c.lineTo(-0.06, h * 1.05); c.stroke(); c.restore();
    } else if (q < 0.7) {   // морская звезда
      c.save(); c.translate(x, y + 0.07); c.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.06 : 0.16; c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.7); } c.closePath(); c.fillStyle = THEME_DARK ? '#8A5A38' : '#E8894A'; c.fill(); c.restore();
    } else {   // травинки
      c.strokeStyle = THEME_COL.weed2; c.lineWidth = 0.05; c.lineCap = 'round'; c.beginPath(); for (const d of [-0.1, 0, 0.12]) { c.moveTo(x + d, y - 0.02); c.quadraticCurveTo(x + d * 1.4, y + 0.2, x + d * 2.4, y + 0.32 + q * 0.2); } c.stroke();
    }
  }
}

// ---------- участки ----------
// течения: бегущие штрихи со стрелкой; прилив — то туда, то обратно, между ними — тихо
function drawCurrents(c, tr, t) {
  if (!tr.curs) return;
  const T = seaT();
  for (const [a, b, u, P, s] of tr.curs) {
    const v = P ? u * clamp(3 * Math.sin(2 * Math.PI * (T - s) / P), -1, 1) : u, y0 = groundAt(tr, (a + b) / 2) ?? groundAt(tr, a) ?? 0, H = 4.2;
    const good = v > 0, col = good ? '60,190,170' : '235,120,80', al = Math.min(1, Math.abs(v) / 1.5);
    const g = c.createLinearGradient(0, y0, 0, y0 + H); g.addColorStop(0, `rgba(${col},${0.2 * al + 0.03})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(a, y0 + H);
    for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(4, Math.ceil((b - a) / 1.5))) { const q = groundAt(tr, x); c.lineTo(x, q === null ? y0 - 2 : q); }
    c.lineTo(b, y0 + H); c.closePath(); c.fill();
    if (al < 0.12) continue;
    c.strokeStyle = `rgba(${THEME_DARK ? '190,235,240' : '255,255,255'},${0.65 * al})`; c.lineWidth = 0.07; c.lineCap = 'round';
    const st = 3.1, W = b - a, off = P ? (u * T * 0.6) % st : (v * t * 0.9) % st;
    for (let r = 0; r < 4; r++) for (let x = ((off + r * 1.3) % st + st) % st; x < W; x += st) {
      const e = Math.min(x, W - x); if (e < 0.4) continue;
      const X = a + x, Y = (groundAt(tr, X) ?? y0) + 0.75 + r * 0.95, d = Math.sign(v) * 0.42;
      c.beginPath(); c.moveTo(X - d, Y); c.lineTo(X + d, Y); c.moveTo(X + d - Math.sign(v) * 0.2, Y + 0.15); c.lineTo(X + d, Y); c.lineTo(X + d - Math.sign(v) * 0.2, Y - 0.15); c.stroke();
    }
  }
  for (const [a, b, u, top] of tr.vcs) {
    const good = u > 0, col = good ? '60,190,170' : '235,120,80', g0 = Math.min(groundAt(tr, a) ?? 99, groundAt(tr, b) ?? 99), y0 = g0 === 99 ? top - 10 : g0;
    const g = c.createLinearGradient(0, y0, 0, top); g.addColorStop(0, `rgba(${col},.26)`); g.addColorStop(1, `rgba(${col},.03)`); c.fillStyle = g; c.fillRect(a, y0 - 1, b - a, top - y0 + 1);
    c.strokeStyle = THEME_DARK ? 'rgba(190,235,240,.5)' : 'rgba(255,255,255,.7)'; c.lineWidth = 0.08; c.lineCap = 'round';
    const st = 1.7, off = ((u * t * 0.6) % st + st) % st, k = Math.sign(u) * 0.16;
    for (let x = a + 0.8; x < b - 0.3; x += 1.7) for (let y = y0 + off; y < top - 0.4; y += st) { c.beginPath(); c.moveTo(x - 0.24, y - k); c.lineTo(x, y + k); c.lineTo(x + 0.24, y - k); c.stroke(); }
  }
}
// водоросли: ленты качаются; front — передний ряд, поверх машинки
// скала с гротом до самой поверхности: слои, трещины, по краям — водоросли и кораллы. Стены — ровно там, где в них упирается машинка (рисунок гуляет на ±0,12 м)
const REEF_H = 70;   // выше этого экран не заглядывает — там ровная заливка
function drawReef(c, a, b, ceil) {
  const K = THEME_COL, n = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233 + a * 3.17) * 43758.5453; return v - Math.floor(v); }, y0 = Math.min(ceil(a), ceil(b)), top = y0 + REEF_H, H = 1.3, R = Math.ceil(REEF_H / H);
  const side = (x, k, sg) => (i) => x + sg * (i ? 0.12 - 0.24 * n(i, k) : 0), L = side(a, 1, -1), Rr = side(b, 2, 1);
  const body = () => { c.beginPath(); c.moveTo(a, ceil(a)); c.lineTo(b, ceil(b)); for (let i = 1; i <= R; i++) c.lineTo(Rr(i), ceil(b) + i * H); c.lineTo(b, top + 500); c.lineTo(a, top + 500); for (let i = R; i > 0; i--) c.lineTo(L(i), ceil(a) + i * H); c.closePath(); };
  body(); c.fillStyle = K.reef; c.fill();
  c.save(); body(); c.clip();
  // слои: пологие ленты посветлее и потемнее
  for (let i = 0, y = y0 + 0.9; y < top; i++) {
    const h = 0.5 + n(i, 3) * 0.9, w = (x) => 0.35 * Math.sin(x * 0.45 + i * 1.7) + 0.12 * Math.sin(x * 1.3 + i);
    c.beginPath(); for (let x = a - 0.5; x <= b + 0.5; x += 0.6) x === a - 0.5 ? c.moveTo(x, y + w(x)) : c.lineTo(x, y + w(x));
    for (let x = b + 0.5; x >= a - 0.5; x -= 0.6) c.lineTo(x, y + h + w(x) * 0.8); c.closePath(); c.fillStyle = i % 2 ? K.reef3 : K.reef2; c.fill();
    y += h + 1.1 + n(i, 4) * 1.6;
  }
  // трещины
  c.strokeStyle = K.reefEdge; c.lineWidth = 0.07; c.beginPath();
  for (let i = 0, y = y0 + 1.6; y < top; i++, y += 2.6) { const x = a + 0.6 + n(i, 5) * (b - a - 1.2); c.moveTo(x, y); c.lineTo(x + 0.35 - n(i, 6) * 0.7, y + 0.6); c.lineTo(x + 0.5 - n(i, 7), y + 1.3); }
  c.stroke();
  // тень у кромки грота
  c.beginPath(); c.moveTo(a, ceil(a)); c.lineTo(b, ceil(b)); c.strokeStyle = K.reef3; c.lineWidth = 0.7; c.stroke();
  c.restore();
  body(); c.strokeStyle = K.reefEdge; c.lineWidth = 0.1; c.lineJoin = 'round'; c.stroke();
  // кораллы и пучки водорослей на стенах — наружу не дальше 0,45 м
  for (const [x, sg, k, yy] of [[a, -1, 8, ceil(a)], [b, 1, 9, ceil(b)]]) for (let i = 0; i * 3.1 < REEF_H; i++) {
    const y = yy + 0.9 + i * 3.1 + n(i, k) * 1.8;
    if (n(i, k + 20) < 0.5) { c.fillStyle = K.polyp[i % 3]; for (const [dx, dy, r] of [[0.02, 0, 0.17], [0.16, 0.14, 0.12], [0.13, -0.15, 0.1]]) { c.beginPath(); c.arc(x + sg * dx, y + dy, r, 0, 7); c.fill(); } }
    else { c.strokeStyle = i % 2 ? K.weed : K.weed2; c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); for (const q of [0.15, 0.3, 0.42]) { c.moveTo(x, y); c.quadraticCurveTo(x + sg * q, y + 0.1, x + sg * q, y + 0.35 + q * 0.7); } c.stroke(); }
  }
}
function drawKelp(c, tr, t, front) {
  for (const [a, b] of tr.kelps || []) {
    c.lineCap = 'round';
    for (let x = a + (front ? 0.75 : 0.25); x < b; x += front ? 1.15 : 0.6) {
      const y = groundAt(tr, x); if (y === null) continue;
      const q = hash1(x * 3.7), H = PHYS.kelpH * (0.78 + 0.36 * q), w = Math.sin(t * 1.1 + x * 0.9) * 0.22;
      c.strokeStyle = front ? THEME_COL.weed2 : THEME_COL.weed; c.lineWidth = front ? 0.13 : 0.17;
      c.beginPath(); c.moveTo(x, y - 0.05); c.bezierCurveTo(x + 0.18, y + H * 0.35, x - 0.2 + w * 0.5, y + H * 0.65, x + w, y + H); c.stroke();
      c.lineWidth = 0.1; c.beginPath();
      for (const f of [0.3, 0.55, 0.8]) { const lx = x + w * f + (f === 0.55 ? -0.04 : 0.05), s = f === 0.55 ? -1 : 1; c.moveTo(lx, y + H * f); c.quadraticCurveTo(lx + s * 0.14, y + H * f + 0.04, lx + s * 0.24, y + H * f + 0.16); }
      c.stroke();
    }
  }
}
function drawMine(c, x, y, g, t) {
  if (g !== null) {   // цепь до дна
    c.strokeStyle = '#4A525A'; c.lineWidth = 0.05; c.setLineDash([0.12, 0.08]); c.beginPath(); c.moveTo(x, y - 0.4); c.lineTo(x, g); c.stroke(); c.setLineDash([]);
    rrect(c, x - 0.22, g - 0.04, 0.44, 0.16, 0.05); c.fillStyle = '#4A525A'; c.fill();
  }
  c.save(); c.translate(x, y);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * 0.34, Math.sin(a) * 0.34); c.lineTo(Math.cos(a) * 0.52, Math.sin(a) * 0.52); c.strokeStyle = '#7D3A34'; c.lineWidth = 0.1; c.stroke(); disc(c, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.055, '#E06A5C'); }
  disc(c, 0, 0, 0.4, '#50565F', '#2D3138', 0.04);
  c.beginPath(); c.arc(0, 0, 0.4, 0, Math.PI * 2); c.fillStyle = rgr(c, 'mine', -0.14, 0.18, 0.04, 0, 0, 0.42, [[0, 'rgba(255,255,255,.45)'], [0.5, 'rgba(255,255,255,.05)'], [1, 'rgba(0,0,0,.3)']]); c.fill();
  disc(c, 0, 0, 0.1, Math.sin(t * 5) > 0 ? '#FF5A46' : '#8E2822', '#2D3138', 0.025);
  c.restore();
}
function drawRubble(c, x, y, h) {
  const n = Math.max(2, Math.round(h / 0.6)), dh = h / n;
  for (let k = 0; k < n; k++) for (let i = 0; i < 2; i++) {
    const cx = x + 0.3 + i * 0.6 + (k % 2 ? 0.08 : -0.05), cy = y + (k + 0.5) * dh, s = hash1(k * 5 + i + Math.round(x));
    c.save(); c.translate(clamp(cx, x + 0.3, x + 0.9), cy); c.rotate((s - 0.5) * 0.25);
    c.beginPath(); for (let j = 0; j < 7; j++) { const a = j * Math.PI * 2 / 7 + s, r = 0.86 + 0.24 * hash1(k * 9 + i * 3 + j); c.lineTo(Math.cos(a) * 0.36 * r, Math.sin(a) * dh * 0.56 * r); } c.closePath();
    solid(c, THEME_COL.rock, 0.34, THEME_COL.rockEdge, 0.04); c.restore();
  }
}
// раковина: нижняя створка в дне, верхняя открыта или захлопнута; warn — вот-вот закроется
function drawClam(c, x, y, shut, warn) {
  const w = CLAM_W / 2;
  c.save(); c.translate(x + w, y);
  const lid = (a) => {
    c.save(); c.translate(-w + 0.05, 0.04); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); for (let k = 0; k <= 7; k++) { const u = k / 7, q = u * Math.PI, X = (1 - Math.cos(q)) * (w - 0.05), Y = Math.sin(q) * 1.02; if (k) c.quadraticCurveTo(X - 0.18, Y + 0.12, X, Y); } c.closePath();
    solid(c, warn && !shut ? '#E39AA6' : '#C98BB0', 1.02, '#7E4A6B', 0.05);
    c.strokeStyle = 'rgba(90,40,75,.35)'; c.lineWidth = 0.05; for (const u of [0.3, 0.5, 0.7]) { const q = u * Math.PI; c.beginPath(); c.moveTo(w * 0.35 + u * w * 0.8, 0.12); c.lineTo((1 - Math.cos(q)) * w, Math.sin(q) * 0.94); c.stroke(); }
    c.restore();
  };
  if (!shut) lid(warn ? 1.15 : 1.5);
  c.beginPath(); c.moveTo(-w, 0.05); c.quadraticCurveTo(-w * 0.7, -0.4, 0, -0.42); c.quadraticCurveTo(w * 0.7, -0.4, w, 0.05); c.closePath(); solid(c, '#B4789C', 0.42, '#7E4A6B', 0.05);
  c.beginPath(); for (let k = 0; k < 9; k++) { c.lineTo(-w + (k + 0.25) * w * 2 / 9, 0.16); c.lineTo(-w + (k + 0.75) * w * 2 / 9, 0.03); } c.strokeStyle = '#F2DCE8'; c.lineWidth = 0.05; c.stroke();
  if (shut) lid(0);
  c.restore();
}
function drawBell(c, x, y, t) {
  const b = Math.sin(t * 1.8 + x) * 0.05;
  c.save(); c.translate(x, y + b);
  c.strokeStyle = 'rgba(80,90,100,.7)'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(0, 0.6); c.lineTo(0, 30); c.stroke();
  c.beginPath(); c.moveTo(-0.5, -0.3); c.quadraticCurveTo(-0.46, 0.55, 0, 0.6); c.quadraticCurveTo(0.46, 0.55, 0.5, -0.3); c.closePath(); solid(c, '#D8A93C', 0.6, '#8F6A18', 0.045);
  disc(c, 0, 0.12, 0.17, '#BFEAF5', '#8F6A18', 0.04); rrect(c, -0.56, -0.38, 1.12, 0.13, 0.05); c.fillStyle = '#A97F22'; c.fill();
  for (const [dx, s, k] of [[-0.25, 0.09, 0], [0.05, 0.06, 0.4], [0.28, 0.08, 0.75]]) { const u = (t * 0.5 + k) % 1; disc(c, dx + Math.sin(t * 3 + k * 9) * 0.05, -0.45 - 0.35 * (1 - u), s, 'rgba(255,255,255,.35)', 'rgba(255,255,255,.8)', 0.02); }
  c.restore();
}
function drawBoom(c, x, y, u) {   // взрыв под водой: шар и кольцо пузырей
  disc(c, x, y, 0.3 + u * 1.1, `rgba(255,214,120,${(0.7 * (1 - u) ** 2).toFixed(3)})`); disc(c, x, y, 0.4 + u * 1.7, null, `rgba(255,255,255,${(0.8 * (1 - u)).toFixed(3)})`, 0.12 * (1 - u) + 0.02);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + 0.2, r = 0.5 + u * (1.3 + 0.5 * hash1(k)); disc(c, x + Math.cos(a) * r, y + Math.sin(a) * r + u * u * 0.8, 0.1 * (1 - u * 0.5), `rgba(255,255,255,${(0.7 * (1 - u)).toFixed(3)})`); }
}

// ---------- детали ----------
const xState = (o, q) => (o && o.S && o.S.xp && o.S.xp[q.t] ? o.S.xp[q.t].find((e) => e.q === q) : null);   // состояние детали в заезде
PARTS.ballast.x.draw = (c, x, y, q, o) => {
  const e = xState(o, q), on = !!(e && e.on);
  c.save(); c.translate(x, y);
  rrect(c, -0.32, -0.24, 0.64, 0.48, 0.16); solid(c, '#E8B530', 0.24, '#8F6A18', 0.032);
  c.save(); rrect(c, -0.32, -0.24, 0.64, 0.48, 0.16); c.clip(); c.fillStyle = 'rgba(43,45,49,.85)'; for (const dx of [-0.3, 0.12]) { c.beginPath(); c.moveTo(dx, -0.26); c.lineTo(dx + 0.1, -0.26); c.lineTo(dx + 0.24, 0.26); c.lineTo(dx + 0.14, 0.26); c.closePath(); c.fill(); } c.restore();
  disc(c, 0, 0, 0.13, on ? '#CFF4FB' : '#7FB7C8', '#4B5560', 0.035); disc(c, -0.035, 0.045, 0.035, 'rgba(255,255,255,.9)');
  rrect(c, -0.09, 0.22, 0.18, 0.09, 0.03); metal(c, 0.05); rrect(c, -0.2, -0.32, 0.1, 0.09, 0.02); metal(c, 0.045); rrect(c, 0.1, -0.32, 0.1, 0.09, 0.02); metal(c, 0.045);
  c.restore();
};
PARTS.screw.x.draw = (c, x, y, q, o) => {
  const e = xState(o, q), on = !!(e && e.on), t = o && o.t || 0, s = q.d ? -1 : 1;
  c.save(); c.translate(x, y); c.scale(s, 1);
  const k = on ? Math.cos(t * 34) : 0.85;   // винт сзади, крутится
  c.beginPath(); c.moveTo(-0.2, -0.34); c.lineTo(-0.44, -0.3); c.lineTo(-0.44, 0.3); c.lineTo(-0.2, 0.34); c.strokeStyle = '#59606B'; c.lineWidth = 0.05; c.lineJoin = 'round'; c.stroke();
  for (const j of [1, -1]) { c.beginPath(); c.ellipse(-0.33, j * 0.14 * k, 0.055, Math.abs(0.15 * k) + 0.02, j * 0.25, 0, Math.PI * 2); c.fillStyle = '#C08A3E'; c.fill(); c.strokeStyle = '#7A5418'; c.lineWidth = 0.02; c.stroke(); }
  c.beginPath(); c.moveTo(-0.3, -0.12); c.lineTo(0.12, -0.19); c.quadraticCurveTo(0.42, -0.17, 0.42, 0); c.quadraticCurveTo(0.42, 0.17, 0.12, 0.19); c.lineTo(-0.3, 0.12); c.closePath(); solid(c, '#3F8F8A', 0.19, '#1F5552', 0.03);
  disc(c, -0.33, 0, 0.055, '#D5DAE0', '#646B76', 0.02);
  c.beginPath(); c.moveTo(0.04, 0.07); c.lineTo(0.2, 0); c.lineTo(0.04, -0.07); c.strokeStyle = '#EAF7F6'; c.lineWidth = 0.05; c.lineCap = 'round'; c.stroke();
  c.restore();
};
function drawTorp(c, x, y, ang, on, t) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  c.beginPath(); c.moveTo(-0.36, 0); c.lineTo(-0.46, 0.17); c.lineTo(-0.28, 0.1); c.lineTo(-0.28, -0.1); c.lineTo(-0.46, -0.17); c.closePath(); c.fillStyle = '#59606B'; c.fill();
  c.beginPath(); c.moveTo(-0.34, -0.1); c.lineTo(0.22, -0.11); c.quadraticCurveTo(0.44, -0.09, 0.44, 0); c.quadraticCurveTo(0.44, 0.09, 0.22, 0.11); c.lineTo(-0.34, 0.1); c.closePath(); metal(c, 0.11, 0.025);
  c.beginPath(); c.moveTo(0.2, -0.11); c.quadraticCurveTo(0.44, -0.09, 0.44, 0); c.quadraticCurveTo(0.44, 0.09, 0.2, 0.11); c.closePath(); solid(c, '#D9443A', 0.11, '#8E2822', 0.02);
  c.fillStyle = '#F2B630'; c.fillRect(-0.12, -0.105, 0.07, 0.21);
  if (on) for (let k = 0; k < 4; k++) disc(c, -0.6 - k * 0.22, Math.sin(t * 20 + k * 2) * 0.07, 0.07 - k * 0.012, `rgba(255,255,255,${0.7 - k * 0.15})`);
  c.restore();
}
PARTS.torpedo.x.draw = (c, x, y, q, o) => {
  const e = xState(o, q);
  c.save(); c.translate(x, y); rrect(c, -0.24, -0.03, 0.48, 0.2, 0.05); metal(c, 0.1, 0.025); c.restore();
  if (!e || !e.gone) drawTorp(c, x, y - 0.03, 0);
  else { c.save(); c.translate(x, y); c.strokeStyle = '#6A717C'; c.lineWidth = 0.05; c.lineCap = 'round'; c.beginPath(); c.arc(-0.13, -0.02, 0.1, Math.PI, 2 * Math.PI); c.moveTo(0.23, -0.02); c.arc(0.13, -0.02, 0.1, 0, -Math.PI, true); c.stroke(); c.restore(); }
};
Object.assign(PARTS.screw.x, { ico: 2, icx: 0.02 }); Object.assign(PARTS.ballast.x, { ico: 2.2 }); Object.assign(PARTS.torpedo.x, { ico: 1.95 });

// сундук с кладом и жемчужина
function drawChest(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  rrect(c, -0.36, -0.3, 0.72, 0.36, 0.05); solid(c, '#A9713A', 0.3, '#5E3B18', 0.035);
  c.beginPath(); c.moveTo(-0.38, 0.05); c.quadraticCurveTo(-0.36, 0.33, -0.12, 0.33); c.lineTo(0.12, 0.33); c.quadraticCurveTo(0.36, 0.33, 0.38, 0.05); c.closePath(); solid(c, '#BE8245', 0.33, '#5E3B18', 0.035);
  c.fillStyle = '#E8B530'; for (const dx of [-0.26, 0.19]) c.fillRect(dx, -0.29, 0.07, 0.6); c.fillRect(-0.37, 0.01, 0.74, 0.06); disc(c, 0, 0, 0.085, '#F2CC5A', '#8F6A18', 0.025); disc(c, 0, -0.01, 0.028, '#5E3B18');
  c.restore();
}
function drawPearl(c, x, y, t) {
  c.save(); c.translate(x, y + Math.sin(t * 2 + x * 1.3) * 0.07);
  disc(c, 0, 0, 0.4, 'rgba(255,255,255,.22)');
  c.beginPath(); c.moveTo(-0.36, -0.06); c.quadraticCurveTo(-0.3, -0.38, 0, -0.38); c.quadraticCurveTo(0.3, -0.38, 0.36, -0.06); c.closePath(); solid(c, '#D79AB4', 0.36, '#8A5272', 0.035);
  disc(c, 0, 0.02, 0.23, '#F7F1F6', '#B9A3B8', 0.025); c.beginPath(); c.arc(0, 0.02, 0.23, 0, Math.PI * 2); c.fillStyle = rgr(c, 'pearl', -0.08, 0.1, 0.02, 0, 0.02, 0.24, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,240,250,.3)'], [1, 'rgba(150,120,170,.35)']]); c.fill();
  c.restore();
}

WX[6].look = {
  dust: true,
  back: drawSeaBack, decor: drawSeaDecor, item: drawChest, gem: drawPearl,
  stat(c, tr, t) { drawCurrents(c, tr, t); drawKelp(c, tr, t, false); for (const [x, y] of tr.bells || []) drawBell(c, x, y, t); },
  build(c, tr, t) {
    if (!tr.mines) return;
    for (const m of tr.mines) drawMine(c, m[0], mineY(m, 0), groundAt(tr, m[0]), 0);
    for (const [x, y, h] of tr.rubs) drawRubble(c, x, y, h);
    for (const [x, y, P, s] of tr.clams) drawClam(c, x, y, phaseOf(0, P, s) < CLAM_T, false);
  },
  run(c, S) {
    const x0 = S.cabPos().x, near = (x) => Math.abs(x - x0) < 45;
    for (const m of S.mines) if (!m.gone && near(m.x)) drawMine(c, m.x, mineY(m.m, S.t), groundAt(S.tr, m.x), S.t);
    for (const r of S.rubs) if (r.body && near(r.x)) drawRubble(c, r.x, r.y, r.h);
    for (const { c: [x, y, P, s] } of S.clams) if (near(x)) drawClam(c, x, y, phaseOf(S.t, P, s) < CLAM_T, phaseOf(S.t, P, s) > P - 0.6);
    for (const T of S.torps) { const p = T.body.getPosition(); drawTorp(c, p.x, p.y, T.body.getAngle(), true, S.t); }
  },
  front(c, tr, t, S) { drawKelp(c, tr, t, true); if (S) for (const b of S.booms) drawBoom(c, b.x, b.y, clamp(ago(S, b.t) / 0.9, 0, 1)); },
  fx(S, add, rnd, dt) {
    const bub = (p, vx, vy, n) => { if (Math.random() < n * dt) add(p.x + rnd(-0.1, 0.1), p.y + rnd(-0.1, 0.1), vx + rnd(-0.3, 0.3), vy + rnd(0.6, 1.6), rnd(0.04, 0.09), 0.05, rnd(0.6, 1.3), '255,255,255', 0.75); };
    for (const b of S.xp.ballast) if (b.on) bub(b.body.getWorldPoint(planck.Vec2(b.lp.x, b.lp.y - 0.3)), 0, -1.4, 26);
    for (const s of S.xp.screw) if (s.on) { const d = s.body.getWorldVector(s.dir), v = s.body.getLinearVelocity(), p = s.body.getWorldPoint(s.lp); bub({ x: p.x - d.x * 0.5, y: p.y - d.y * 0.5 }, v.x * 0.4 - d.x * 2.4, -d.y * 2.4 - 0.6, 24); }
    const c = S.cab.getWorldCenter(); bub({ x: c.x + 0.3, y: c.y + 0.4 }, 0, 0.2, 1.6);
  }
};
Object.assign(WX_SND, {
  torp: () => { tone(180, 0.35, 'sawtooth', 0.05, 420); tone(700, 0.2, 'sine', 0.04, 250, 0.05); },
  boom: () => { tone(90, 0.5, 'square', 0.09, 32); tone(55, 0.7, 'triangle', 0.12, 28, 0.03); tone(300, 0.2, 'sawtooth', 0.05, 70); },
  bubble: () => [420, 620, 880].forEach((f, i) => tone(f, 0.09, 'sine', 0.07, f * 1.5, i * 0.06)),
  clam: () => { tone(260, 0.1, 'square', 0.05, 110); tone(120, 0.16, 'triangle', 0.08, 60, 0.05); }
});
