// Будущее (десятый мир): рисунок. Башни с окнами и летающие машины вдали, светящаяся дорога; силовые стены, магистрали на потолке, плазма, лазеры, тиски, мосты из света, дроны и порталы.
COLX[10] = {
  light: Object.assign({}, COL.light, { bg: '#D9ECF6', ground: '#8E9DB4', groundTop: '#12B5C9', groundDeep: '#7C8BA3', cave: '#3B4560', far: '#A9BDD6', far2: '#C5D5E7', w0: '#BFE0F3', w1: '#F3EAF7', rock: '#93A2B8', rockEdge: '#56637C', lamp: '#5FE6F2', smoke: 'rgba(90,110,140,.3)' }),
  dark: Object.assign({}, COL.dark, { bg: '#0D1026', ground: '#2A3150', groundTop: '#23D9EC', groundDeep: '#212742', cave: '#0A0C1C', far: '#232A52', far2: '#1A2044', w0: '#080A1E', w1: '#2C1E50', rock: '#39426A', rockEdge: '#161A33', lamp: '#6BF0FF', smoke: 'rgba(150,180,230,.14)' })
};
const NEON = ['#19C8DC', '#E84BC4', '#8E6BF2', '#F5A524', '#3BD98B'];
// город: два ряда башен, летающие машины
function drawFutBack(c, cam, base) {
  const g = c.createLinearGradient(0, 0, 0, VH), D = THEME_DARK; g.addColorStop(0, THEME_COL.w0); g.addColorStop(1, THEME_COL.w1); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  const t = reduceMotion() ? 0 : performance.now() / 1000, s = cam.s * 0.6;
  if (D) for (let k = 0; k < 46; k++) { c.beginPath(); c.arc(((hash1(k) * (VW + 40) + cam.ox * 0.02) % (VW + 40) + VW + 40) % (VW + 40) - 20, hash1(k + 90) * base * 0.75, 0.6 + hash1(k + 50) * 0.8, 0, 7); c.fillStyle = `rgba(210,225,255,${(0.3 + 0.35 * Math.abs(Math.sin(t * 0.7 + k))).toFixed(2)})`; c.fill(); }
  // большая планета или солнце
  { const x = VW * 0.72 + cam.ox * 0.015, y = base * 0.34, r = 2.6 * s; c.globalAlpha = D ? 0.9 : 0.7; const q = c.createLinearGradient(0, y - r, 0, y + r); q.addColorStop(0, D ? '#F27BD0' : '#FFFFFF'); q.addColorStop(1, D ? '#5B3A9E' : '#F7D9EC'); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.strokeStyle = D ? 'rgba(107,240,255,.6)' : 'rgba(120,150,200,.55)'; c.lineWidth = Math.max(1, 0.14 * s); c.beginPath(); c.ellipse(x, y, r * 1.6, r * 0.34, -0.3, 0.42, Math.PI * 2 - 3.55); c.stroke(); c.globalAlpha = 1; }
  const tower = (x, w, h, kind, col, seed, win) => {
    c.fillStyle = col; c.beginPath();
    if (kind === 0) { c.moveTo(x, base + s); c.lineTo(x, base - h * 0.86); c.lineTo(x + w * 0.5, base - h); c.lineTo(x + w, base - h * 0.86); c.lineTo(x + w, base + s); }
    else if (kind === 1) { c.moveTo(x, base + s); c.lineTo(x, base - h + w * 0.5); c.arc(x + w * 0.5, base - h + w * 0.5, w * 0.5, Math.PI, 0); c.lineTo(x + w, base + s); }
    else if (kind === 2) { c.rect(x, base - h * 0.7, w, h * 0.7 + s); c.rect(x + w * 0.2, base - h, w * 0.6, h * 0.31); }
    else { c.moveTo(x - w * 0.1, base + s); c.quadraticCurveTo(x + w * 0.34, base - h * 0.5, x + w * 0.3, base - h); c.lineTo(x + w * 0.7, base - h); c.quadraticCurveTo(x + w * 0.66, base - h * 0.5, x + w * 1.1, base + s); }
    c.fill();
    c.fillRect(x + w * 0.47, base - h - 0.9 * s, Math.max(1, w * 0.06), s);
    if (!win) return; const st = 0.55 * s, n = Math.floor(h * 0.66 / st), m = kind === 3 ? 0 : Math.max(1, Math.floor(w / st) - 1); if (st < 3) return;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = hash1(seed * 31 + i * 7 + j * 3); if (q < 0.45) continue; c.fillStyle = q > 0.93 ? NEON[1] : q > 0.86 ? NEON[0] : D ? 'rgba(255,226,150,.6)' : 'rgba(255,255,255,.6)'; c.fillRect(x + w * 0.5 + (j - (m - 1) / 2) * st - st * 0.26, base - h * 0.68 + i * st, st * 0.5, st * 0.36); }
  };
  { const k = 0.07, st = 3.4, off = cam.ox * k; for (let n = Math.floor(-off / (st * s)) - 1; n * st * s + off < VW + 4 * s; n++) { const q = hash1(n + 3); tower(n * st * s + off, (2 + q) * s, (5 + 6.5 * hash1(n + 17)) * s, Math.floor(hash1(n + 29) * 4), THEME_COL.far2, n + 700, false); } }
  // летающие машины — между рядами башен
  for (let k = 0; k < 8; k++) {
    const dir = k % 2 ? 1 : -1, W = VW + 160, x = (((hash1(k + 5) * W + dir * t * (26 + 22 * hash1(k + 9)) + cam.ox * 0.1) % W) + W) % W - 80, y = base - (2.6 + (k % 4) * 1.7 + hash1(k) * 0.6) * s, l = 0.55 * s, col = NEON[k % 5];
    c.globalAlpha = D ? 0.35 : 0.3; c.fillStyle = col; c.beginPath(); c.moveTo(x - dir * l * 0.6, y - l * 0.1); c.lineTo(x - dir * l * 4, y + l * 0.05); c.lineTo(x - dir * l * 0.6, y + l * 0.2); c.fill(); c.globalAlpha = 1;
    c.fillStyle = D ? '#C9D2F0' : '#6C7C9C'; c.beginPath(); c.ellipse(x, y, l * 0.8, l * 0.26, 0, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(x + dir * l * 0.1, y - l * 0.18, l * 0.36, l * 0.22, 0, Math.PI, 0); c.fill();
  }
  { const k = 0.16, st = 4.6, off = cam.ox * k; for (let n = Math.floor(-off / (st * s)) - 1; n * st * s + off < VW + 5 * s; n++) {
    const q = hash1(n + 41), w = (2.3 + 1.1 * q) * s, h = (3.2 + 4.6 * hash1(n + 53)) * s, x = n * st * s + off + q * s; tower(x, w, h, Math.floor(hash1(n + 61) * 4), THEME_COL.far, n + 60, true);
    if (hash1(n + 71) > 0.66) { const col = NEON[((n % 5) + 5) % 5], yy = base - h * 0.84; c.globalAlpha = (D ? 0.85 : 0.6) * (0.8 + 0.2 * Math.sin(t * 2 + n)); c.strokeStyle = col; c.lineWidth = Math.max(1.5, 0.1 * s); rrect(c, x + w * 0.22, yy, w * 0.56, 0.9 * s, 0.14 * s); c.stroke(); c.beginPath(); c.arc(x + w * 0.5, yy + 0.45 * s, 0.2 * s, 0, 7); c.stroke(); c.globalAlpha = 1; }
  } }
  // нижние этажи города — в пропастях
  { const q = c.createLinearGradient(0, base + 0.2 * s, 0, base + 9 * s); q.addColorStop(0, THEME_COL.far); q.addColorStop(1, D ? '#0B0E24' : '#5E7196'); c.fillStyle = q; c.fillRect(0, base + 0.2 * s, VW, VH);
    for (let n = Math.floor(-cam.ox * 0.16 / (1.1 * s)) - 1; n * 1.1 * s + cam.ox * 0.16 < VW + s; n++) for (let j = 0; j < 9; j++) { const h = hash1(n * 13 + j * 5); if (h < 0.7) continue; c.fillStyle = h > 0.95 ? NEON[(j + n + 500) % 5] : D ? 'rgba(255,226,150,.4)' : 'rgba(255,255,255,.32)'; c.fillRect(n * 1.1 * s + cam.ox * 0.16, base + (1.1 + j * 0.9) * s, 0.42 * s, 0.24 * s); } }
}
const futBusy = (tr) => tr.busy10 || (tr.busy10 = [].concat(tr.fbars.map((q) => [q[0] - 2, q[0] + 2]), tr.lases.map((q) => [q[0] - 2, q[0] + 2]), tr.crushes.map((q) => [q[0] - 2, q[0] + 4]), tr.ports.map((q) => [q[0] - 3, q[2] + 3]), tr.scans.map((q) => [q[0] - 1, q[1] + 1]), tr.plas.map((q) => [q[0] - 1, q[1] + 1]), tr.holos.map((q) => [q[0] - 1, q[1] + 1]), tr.gcs.map((q) => [q[0] - 2, q[2] + 2])));
// дорога: плиты с швами и огоньками, столбы-светильники, голограммы
function drawFutDecor(c, tr, x0, x1) {
  const t = reduceMotion() ? 0 : performance.now() / 1000, D = THEME_DARK;
  c.strokeStyle = THEME_COL.groundDeep; c.lineWidth = 0.06; c.beginPath();
  for (let k = Math.floor(x0 / 1.6); k <= x1 / 1.6; k++) { const x = k * 1.6, g = groundAt(tr, x), a = groundAt(tr, x + 1.6); if (g === null || a === null || Math.abs(a - g) > 1.2) continue; c.moveTo(x, g - 0.09); c.lineTo(x + 0.35, g - 0.62); c.moveTo(x + 0.35, g - 0.62); c.lineTo(x + 1.95, a - 0.62); }
  c.stroke();
  for (let k = Math.floor(x0 / 3.2); k <= x1 / 3.2; k++) {   // дорожки, как на печатной плате, с бегущими огоньками
    const q = hash1(k + 33), x = (k + 0.2 + q * 0.4) * 3.2, g = groundAt(tr, x), a = groundAt(tr, x + 1.4); if (g === null || a === null || Math.abs(a - g) > 0.8) continue;
    const y = Math.min(g, a) - 1.1 - q * 2.6, col = NEON[((k % 5) + 5) % 5], w = 0.7 + q * 0.8; c.globalAlpha = D ? 0.55 : 0.4; c.strokeStyle = col; c.lineWidth = 0.045; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w + 0.3, y - 0.3); c.lineTo(x + w + 0.3, y - 0.9); c.stroke(); disc(c, x, y, 0.075, col); disc(c, x + w + 0.3, y - 0.95, 0.075, col);
    const u = (t * 0.5 + q) % 1; c.globalAlpha = 0.9; disc(c, x + w * u, y, 0.055, '#FFFFFF'); c.globalAlpha = 1;
  }
  const busy = futBusy(tr), free = (a, b) => !busy.some((q) => q[0] < b && q[1] > a);
  c.lineCap = 'round';
  for (let k = Math.floor(x0 / 8) - 1; k <= x1 / 8 + 1; k++) {   // светильники
    const x = k * 8 + 3, g = groundAt(tr, x), l = groundAt(tr, x + 0.6); if (g === null || l === null || Math.abs(l - g) > 0.4 || !free(x - 0.5, x + 1.6)) continue;
    c.strokeStyle = D ? '#7A86B8' : '#71809B'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(x, g - 0.02); c.lineTo(x, g + 2.5); c.quadraticCurveTo(x, g + 3.2, x + 0.8, g + 3.2); c.stroke();
    if (D) { const q = c.createRadialGradient(x + 0.95, g + 3.12, 0, x + 0.95, g + 3.12, 1.5); q.addColorStop(0, 'rgba(107,240,255,.38)'); q.addColorStop(1, 'rgba(107,240,255,0)'); c.fillStyle = q; c.fillRect(x - 0.55, g + 1.62, 3, 3); }
    c.strokeStyle = THEME_COL.lamp; c.lineWidth = 0.15; c.beginPath(); c.moveTo(x + 0.72, g + 3.14); c.lineTo(x + 1.25, g + 3.14); c.stroke();
  }
  for (let k = Math.floor(x0 / 11); k <= x1 / 11; k++) {   // голограммы на подставках
    const q = hash1(k + 83), x = (k + 0.3 + q * 0.4) * 11, g = groundAt(tr, x), a = groundAt(tr, x + 0.6), b = groundAt(tr, x - 0.6); if (q > 0.62 || g === null || a === null || b === null || Math.abs(a - b) > 0.12 || !free(x - 1, x + 1)) continue;
    const col = NEON[((k % 5) + 5) % 5]; c.save(); c.translate(x, g); c.fillStyle = D ? '#4A5485' : '#6C7A94'; c.beginPath(); c.moveTo(-0.36, -0.02); c.lineTo(-0.24, 0.16); c.lineTo(0.24, 0.16); c.lineTo(0.36, -0.02); c.fill();
    c.globalAlpha = 0.2; c.fillStyle = col; c.beginPath(); c.moveTo(-0.2, 0.16); c.lineTo(-0.6, 1.7); c.lineTo(0.6, 1.7); c.lineTo(0.2, 0.16); c.fill(); c.globalAlpha = 0.85; c.translate(0, 1.1); c.strokeStyle = col; c.lineWidth = 0.05; const e = Math.cos(t * 0.8 + k), kd = Math.floor(q * 10) % 3; c.scale(0.35 + 0.65 * Math.abs(e), 1); c.beginPath();
    if (kd === 0) { for (let i = 0; i < 6; i++) c.lineTo(0.4 * Math.cos(i * Math.PI / 3), 0.4 * Math.sin(i * Math.PI / 3)); c.closePath(); } else if (kd === 1) { c.arc(0, 0, 0.38, 0, 7); c.moveTo(0.38, 0); c.ellipse(0, 0, 0.38, 0.13, 0, 0, 7); } else { c.moveTo(0, 0.45); c.lineTo(0.38, -0.05); c.lineTo(0, -0.45); c.lineTo(-0.38, -0.05); c.closePath(); c.moveTo(-0.38, -0.05); c.lineTo(0.38, -0.05); }
    c.stroke(); c.restore();
  }
}
// ---------- участки ----------
const futGlow = (c, x, y, r, rgb, a) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = q; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
function drawBarF(c, [x, y, h], t) {   // силовая стена: два излучателя и мерцающее поле
  c.save(); const D = THEME_DARK, q = c.createLinearGradient(x - 0.55, 0, x + 0.55, 0); q.addColorStop(0, 'rgba(25,200,220,0)'); q.addColorStop(0.5, `rgba(25,200,220,${D ? 0.55 : 0.5})`); q.addColorStop(1, 'rgba(25,200,220,0)'); c.fillStyle = q; c.fillRect(x - 0.55, y, 1.1, h);
  c.fillStyle = D ? 'rgba(140,245,255,.85)' : 'rgba(15,150,175,.8)'; c.fillRect(x - 0.12, y, 0.24, h); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - 0.035, y, 0.07, h);
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.045; c.beginPath(); for (let k = 0; k * 0.55 < h; k++) { const u = ((k * 0.55 + t * 0.9) % h); c.moveTo(x - 0.3, y + u); c.lineTo(x, y + Math.min(h, u + 0.16)); c.lineTo(x + 0.3, y + u); } c.stroke();
  for (const s of [0, 1]) { c.save(); c.translate(x, s ? y + h : y); if (s) c.scale(1, -1); c.beginPath(); c.moveTo(-0.42, -0.04); c.lineTo(-0.28, 0.2); c.lineTo(0.28, 0.2); c.lineTo(0.42, -0.04); c.closePath(); solid(c, D ? '#6B78B0' : '#5F6F8E', 0.2, '#262D4A', 0.04); c.fillStyle = '#5FE6F2'; c.fillRect(-0.2, 0.1, 0.4, 0.06); c.restore(); }
  c.restore();
}
function drawGcF(c, [x0, y0, x1, y1], t) {   // магистраль на потолке: плита, огни снизу, стрелки
  const T = GC_T, D = THEME_DARK, at = (x) => y0 + (y1 - y0) * (x - x0) / (x1 - x0); c.save(); c.lineCap = 'butt';
  c.strokeStyle = D ? '#4A5485' : '#8A99B3'; c.lineWidth = 0.13; c.beginPath(); for (let x = x0 + 1.5; x < x1; x += 6) { c.moveTo(x, at(x) + T); c.lineTo(x + 0.5, at(x) + T + 9); c.moveTo(x + 1, at(x + 1) + T); c.lineTo(x + 0.5, at(x) + T + 9); } c.stroke();
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1 + 0.3, y1 + T); c.lineTo(x0 - 0.3, y0 + T); c.closePath(); c.fillStyle = D ? '#3A4372' : '#6E7E9C'; c.fill(); c.strokeStyle = D ? '#161A33' : '#46536D'; c.lineWidth = 0.06; c.stroke();
  c.strokeStyle = D ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.3)'; c.lineWidth = 0.05; c.beginPath(); for (let x = x0 + 1; x < x1; x += 1.6) { c.moveTo(x, at(x) + 0.12); c.lineTo(x + 0.2, at(x) + T - 0.05); } c.stroke();
  c.strokeStyle = '#E84BC4'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(x0, y0 + 0.05); c.lineTo(x1, y1 + 0.05); c.stroke(); c.strokeStyle = 'rgba(232,75,196,.25)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(x0, y0 - 0.12); c.lineTo(x1, y1 - 0.12); c.stroke();
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = D ? 'rgba(255,160,230,.75)' : 'rgba(180,40,140,.5)'; c.lineWidth = 0.09;   // стрелки вверх у начала и вниз у конца
  const u = (t * 0.6) % 1; for (const [x, s] of [[x0 + 1.4, 1], [x0 + 2.6, 1], [x1 - 2.6, -1], [x1 - 1.4, -1]]) for (let i = 0; i < 2; i++) { const y = at(x) - 1.7 + (s > 0 ? u : 1 - u) * 0.6 + i * 0.6; c.beginPath(); c.moveTo(x - 0.2, y - s * 0.1); c.lineTo(x, y + s * 0.1); c.lineTo(x + 0.2, y - s * 0.1); c.stroke(); }
  c.restore();
}
function drawPlasF(c, [x0, x1, y, d], t) {   // плазма: светящаяся полоса с пузырями
  c.save(); c.translate(0, y); c.scale(1, d); const L = x1 - x0, q = c.createLinearGradient(0, 0, 0, 1.5); q.addColorStop(0, 'rgba(240,70,170,.5)'); q.addColorStop(1, 'rgba(240,70,170,0)'); c.fillStyle = q; c.fillRect(x0, 0, L, 1.5);
  c.beginPath(); c.moveTo(x0, -0.22); const n = Math.ceil(L / 0.35); for (let k = 0; k <= n; k++) { const x = x0 + L * k / n, e = Math.min(1, (x - x0) * 2, (x1 - x) * 2); c.lineTo(x, (0.13 + 0.08 * Math.sin(x * 2.3 + t * 3.1) + 0.05 * Math.sin(x * 5.1 - t * 4.3)) * e); } c.lineTo(x1, -0.22); c.closePath();
  const p = c.createLinearGradient(0, -0.22, 0, 0.26); p.addColorStop(0, '#8A1F8E'); p.addColorStop(0.6, '#F0469E'); p.addColorStop(1, '#FFD0F0'); c.fillStyle = p; c.fill();
  for (let k = 0; k < L * 1.1; k++) { const h = hash1(k + 7), u = (t * (0.35 + 0.35 * h) + h * 5) % 1; c.globalAlpha = 0.85 * (1 - u); disc(c, x0 + 0.3 + (L - 0.6) * hash1(k + 19), 0.1 + u * (0.6 + h * 0.9), 0.05 + 0.06 * h, k % 3 ? '#FF9BDC' : '#FFE1F5'); } c.globalAlpha = 1;
  c.restore();
}
function drawLasF(c, q, t) {   // лазерная завеса: рамка, луч и кольцо-часы
  const [x, y, P, s, on, h] = q, lit = lasOn(q, t), u = phaseOf(t, P, s), D = THEME_DARK; c.save(); c.lineCap = 'round';
  if (lit) { c.strokeStyle = 'rgba(255,50,70,.22)'; c.lineWidth = 0.55; c.beginPath(); c.moveTo(x, y + 0.1); c.lineTo(x, y + h - 0.1); c.stroke(); c.strokeStyle = '#FF3448'; c.lineWidth = 0.16; c.stroke(); c.strokeStyle = '#FFE3E6'; c.lineWidth = 0.05; c.stroke(); futGlow(c, x, y + 0.05, 0.8, '255,60,80', 0.6); }
  else { c.strokeStyle = D ? 'rgba(255,120,135,.4)' : 'rgba(210,40,60,.35)'; c.lineWidth = 0.05; c.setLineDash([0.12, 0.28]); c.beginPath(); c.moveTo(x, y + 0.2); c.lineTo(x, y + h - 0.2); c.stroke(); c.setLineDash([]); }
  c.translate(x, y + h); c.strokeStyle = D ? '#7A86B8' : '#71809B'; c.lineWidth = 0.12; if (h < 5) { c.beginPath(); c.moveTo(1.1, -h); c.lineTo(1.1, 0.3); c.lineTo(0, 0.3); c.stroke(); }
  c.beginPath(); c.moveTo(-0.3, 0.42); c.lineTo(0.3, 0.42); c.lineTo(0.2, 0.02); c.lineTo(-0.2, 0.02); c.closePath(); solid(c, '#D93B4C', 0.25, '#5F1019', 0.035); disc(c, 0, 0.02, 0.1, lit ? '#FFE3E6' : '#7A2C36', '#5F1019', 0.025);
  if (h < 5) { const left = lit ? 1 - u / on : 1 - (u - on) / (P - on); disc(c, 1.1, 0.55, 0.27, D ? '#1B2140' : '#FFFFFF', '#46536D', 0.04); c.beginPath(); c.moveTo(1.1, 0.55); c.arc(1.1, 0.55, 0.21, Math.PI / 2, Math.PI / 2 - left * Math.PI * 2, true); c.closePath(); c.fillStyle = lit ? '#FF3448' : '#3BD98B'; c.fill(); }
  c.translate(0, -h); rrect(c, -0.26, -0.03, 0.52, 0.13, 0.05); metal(c, 0.12, 0.025);
  c.restore();
}
function drawCrushF(c, q, h, t) {   // тиски: станина, створка с полосами и часы
  const [x, y, P, s, o] = q, W = CRUSH_W, H = CRUSH_H, D = THEME_DARK, u = phaseOf(t, P, s), op = u < o; c.save();
  c.fillStyle = D ? '#4A5485' : '#7E8DA9'; c.strokeStyle = D ? '#161A33' : '#46536D'; c.lineWidth = 0.05;
  for (const px of [x - 0.24, x + W]) { rrect(c, px, y - 0.1, 0.24, 2 * H + 0.5, 0.05); c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1; c.stroke(); }
  rrect(c, x - 0.4, y + 2 * H + 0.1, W + 0.8, 0.5, 0.12); solid(c, D ? '#6B78B0' : '#5F6F8E', 0.3, '#262D4A', 0.045);
  c.save(); c.beginPath(); c.rect(x - 0.05, y - 0.02, W + 0.1, 2 * H + 0.3); c.clip(); c.translate(x, y + h); c.beginPath(); c.rect(0.04, 0, W - 0.08, H); c.fillStyle = D ? '#8D98C9' : '#A7B4CC'; c.fill(); c.strokeStyle = '#3B4560'; c.lineWidth = 0.05; c.stroke();
  c.strokeStyle = 'rgba(40,50,80,.35)'; c.beginPath(); for (let k = 1; k < 5; k++) { c.moveTo(0.1, k * 0.65 + 0.3); c.lineTo(W - 0.1, k * 0.65 + 0.3); } c.stroke();
  c.beginPath(); c.rect(0.04, 0, W - 0.08, 0.42); c.fillStyle = '#F5C022'; c.fill(); c.save(); c.clip(); c.fillStyle = '#2B2D31'; for (let k = -1; k < 5; k++) { c.beginPath(); c.moveTo(k * 0.44, 0); c.lineTo(k * 0.44 + 0.22, 0); c.lineTo(k * 0.44 + 0.58, 0.42); c.lineTo(k * 0.44 + 0.36, 0.42); c.fill(); } c.restore();
  c.fillStyle = '#C9D1E2'; c.beginPath(); for (let k = 0; k < 5; k++) { const a = 0.04 + k * (W - 0.08) / 5; c.moveTo(a, 0.02); c.lineTo(a + (W - 0.08) / 10, -0.12); c.lineTo(a + (W - 0.08) / 5, 0.02); } c.fill(); c.restore();
  const left = op ? 1 - u / o : 1 - (u - o) / (P - o), cx = x + W / 2, cy = y + 2 * H + 0.35; disc(c, cx, cy, 0.3, D ? '#1B2140' : '#FFFFFF', '#46536D', 0.04); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 0.23, Math.PI / 2, Math.PI / 2 - left * Math.PI * 2, true); c.closePath(); c.fillStyle = op ? '#3BD98B' : '#FF3448'; c.fill();
  c.restore();
}
function drawHoloF(c, q, t) {   // мост из света
  const [x0, x1, y, P, s, on] = q, lit = holoOn(q, t), u = phaseOf(t, P, s), L = x1 - x0, D = THEME_DARK, soon = lit && on - u < 0.35 && Math.floor(u * 16) % 2; c.save(); c.lineCap = 'butt';
  for (const [x, d] of [[x0, 1], [x1, -1]]) { c.save(); c.translate(x, y); c.scale(d, 1); rrect(c, -0.32, -0.42, 0.42, 0.4, 0.07); solid(c, D ? '#6B78B0' : '#5F6F8E', 0.2, '#262D4A', 0.035); disc(c, 0.06, -0.2, 0.08, lit ? '#8CF5FF' : '#3B4560'); c.restore(); }
  if (lit) {
    const g = c.createLinearGradient(0, y, 0, y - 1.1); g.addColorStop(0, `rgba(60,225,245,${soon ? 0.15 : 0.4})`); g.addColorStop(1, 'rgba(60,225,245,0)'); c.fillStyle = g; c.fillRect(x0, y - 1.1, L, 1.1);
    c.globalAlpha = soon ? 0.35 : 1; c.fillStyle = D ? 'rgba(107,240,255,.8)' : 'rgba(20,180,205,.8)'; c.fillRect(x0, y - 0.24, L, 0.24); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x0, y - 0.06, L, 0.06);
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 0.05; c.beginPath(); for (let x = x0 + ((t * 1.2) % 0.8); x < x1; x += 0.8) { c.moveTo(x, y - 0.05); c.lineTo(x - 0.16, y - 0.23); } c.stroke(); c.globalAlpha = 1;
  } else { c.strokeStyle = D ? 'rgba(107,240,255,.5)' : 'rgba(15,140,165,.5)'; c.lineWidth = 0.05; c.setLineDash([0.25, 0.25]); c.strokeRect(x0, y - 0.24, L, 0.22); c.setLineDash([]); }
  // шкала: сколько ещё горит или до включения
  const left = lit ? 1 - u / on : (u - on) / (P - on); c.fillStyle = D ? 'rgba(255,255,255,.16)' : 'rgba(50,70,110,.18)'; rrect(c, (x0 + x1) / 2 - 1.2, y - 1.55, 2.4, 0.2, 0.1); c.fill(); if (left > 0.05) { c.fillStyle = lit ? '#19C8DC' : '#F5A524'; rrect(c, (x0 + x1) / 2 - 1.2, y - 1.55, 2.4 * left, 0.2, 0.1); c.fill(); }
  c.restore();
}
function drawScanF(c, q, t) {   // дрон: туда — зелёный, обратно — с лучом
  const [x0, x1, y, P, s, h] = q, x = scanX(q, t), on = scanOn(q, t), D = THEME_DARK, yy = y + h + Math.sin(t * 3) * 0.05; c.save();
  c.strokeStyle = D ? 'rgba(255,255,255,.18)' : 'rgba(50,70,110,.22)'; c.lineWidth = 0.05; c.setLineDash([0.2, 0.3]); c.beginPath(); c.moveTo(x0, y + h); c.lineTo(x1, y + h); c.stroke(); c.setLineDash([]);
  for (const px of [x0, x1]) { c.strokeStyle = D ? '#7A86B8' : '#71809B'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(px, y); c.lineTo(px, y + 0.5); c.stroke(); disc(c, px, y + 0.56, 0.11, on ? '#FF3448' : '#3BD98B', '#46536D', 0.025); }
  if (on) { const g = c.createLinearGradient(0, yy, 0, y); g.addColorStop(0, 'rgba(255,52,72,.55)'); g.addColorStop(1, 'rgba(255,52,72,.12)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 0.1, yy - 0.3); c.lineTo(x - 0.42, y); c.lineTo(x + 0.42, y); c.lineTo(x + 0.1, yy - 0.3); c.fill(); c.strokeStyle = '#FF3448'; c.lineWidth = 0.13; c.beginPath(); c.moveTo(x, yy - 0.3); c.lineTo(x, y + 0.03); c.stroke(); c.strokeStyle = '#FFE3E6'; c.lineWidth = 0.045; c.stroke(); }
  c.translate(x, yy); c.rotate((on ? 1 : -1) * 0.1);
  c.strokeStyle = '#59606B'; c.lineWidth = 0.07; c.beginPath(); c.moveTo(-0.72, 0.22); c.lineTo(0.72, 0.22); c.stroke(); for (const px of [-0.72, 0.72]) { c.globalAlpha = 0.45; c.beginPath(); c.ellipse(px, 0.32, 0.36 * (0.6 + 0.4 * Math.abs(Math.sin(t * 31))), 0.05, 0, 0, 7); c.fillStyle = D ? '#C9D2F0' : '#46536D'; c.fill(); c.globalAlpha = 1; disc(c, px, 0.24, 0.07, '#59606B'); }
  c.beginPath(); c.ellipse(0, 0.06, 0.52, 0.27, 0, 0, 7); solid(c, '#EDF1F8', 0.27, '#46536D', 0.035); disc(c, 0, -0.05, 0.16, on ? '#FF3448' : '#3BD98B', '#262D4A', 0.035); disc(c, -0.05, 0.0, 0.05, 'rgba(255,255,255,.85)'); c.restore();
}
function drawRingF(c, x, y, rx, ry, rot, col, rgb, t, k) {   // круг портала: k — вспышка после прохода 0…1
  c.save(); c.translate(x, y); c.rotate(rot); futGlow(c, 0, 0, Math.max(rx, ry) * 1.35, rgb, 0.35 + 0.4 * k); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fillStyle = `rgba(${rgb},${0.28 + 0.4 * k})`; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.05; for (let j = 0; j < 3; j++) { const u = (t * 0.6 + j / 3) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.ellipse(0, 0, rx * (1 - u), ry * (1 - u), 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.strokeStyle = '#262D4A'; c.lineWidth = 0.24; c.stroke(); c.strokeStyle = col; c.lineWidth = 0.15; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.045; c.stroke();
  for (let j = 0; j < 4; j++) { const a = t * 1.6 + j * Math.PI / 2; disc(c, rx * Math.cos(a), ry * Math.sin(a), 0.075, '#FFFFFF'); } c.restore();
}
function drawPortF(c, q, t, k) {
  const [ax, ay, bx, by, Dp] = q, R = PORT_H / 2;
  if (Dp) { c.fillStyle = 'rgba(30,110,240,.16)'; c.fillRect(ax, ay, PIT_W, Dp); drawRingF(c, ax + PIT_W / 2, ay + 0.8, PIT_W / 2 - 0.1, 0.55, 0, '#2F8CFF', '60,140,255', t, k); drawRingF(c, bx - 0.2, by + R, 0.5, R, 0, '#FF9330', '255,150,50', t, k); return; }
  for (const x of [ax + 0.3, bx + 0.3]) { const y = x < bx ? ay : by; c.beginPath(); c.moveTo(x - 0.55, y - 0.04); c.lineTo(x - 0.34, y + 0.22); c.lineTo(x + 0.34, y + 0.22); c.lineTo(x + 0.55, y - 0.04); c.closePath(); solid(c, THEME_DARK ? '#6B78B0' : '#5F6F8E', 0.2, '#262D4A', 0.035); }
  drawRingF(c, ax + 0.3, ay + R + 0.05, 0.55, R, 0, '#2F8CFF', '60,140,255', t, k); drawRingF(c, bx + 0.3, by + R + 0.05, 0.55, R, 0, '#FF9330', '255,150,50', t, k);
}
function drawCrystal(c, x, y, t) {
  c.save(); c.translate(x, y + Math.sin(t * 2 + x) * 0.07); futGlow(c, 0, 0, 0.75, '142,107,242', 0.5); c.scale(0.55 + 0.45 * Math.abs(Math.cos(t * 1.3 + x)), 1);
  c.beginPath(); c.moveTo(0, 0.46); c.lineTo(0.28, 0.14); c.lineTo(0.2, -0.3); c.lineTo(0, -0.46); c.lineTo(-0.2, -0.3); c.lineTo(-0.28, 0.14); c.closePath(); solid(c, '#9B7BF7', 0.4, '#432A8C', 0.035);
  c.beginPath(); c.moveTo(0, 0.46); c.lineTo(0.08, 0.1); c.lineTo(0, -0.46); c.lineTo(-0.2, -0.3); c.lineTo(-0.28, 0.14); c.closePath(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); c.beginPath(); c.moveTo(-0.28, 0.14); c.lineTo(0.08, 0.1); c.lineTo(0.28, 0.14); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 0.025; c.stroke(); c.restore();
}
// ---------- детали ----------
PARTS.blink.x.draw = (c, x, y, q, o) => {   // телепорт: кольцо с синей линзой и шеврон
  const e = xState(o, q), S = o && o.S, on = !!(e && e.on), t = o && o.t || 0, k = !S || S.blinkAt === undefined ? 1 : clamp((S.t - S.blinkAt) / PHYS.blinkR, 0, 1);
  c.save(); c.translate(x, y); rrect(c, -0.32, -0.32, 0.64, 0.64, 0.15); solid(c, '#EDF1F8', 0.32, '#46536D', 0.034); disc(c, 0, 0, 0.245, '#262D4A');
  disc(c, 0, 0, 0.19, rgr(c, 'blk', -0.06, 0.08, 0.02, 0, 0, 0.2, [[0, '#B8F4FF'], [0.5, '#2F8CFF'], [1, '#1B3FA8']])); if (on) disc(c, 0, 0, 0.19, 'rgba(255,255,255,.85)');
  c.beginPath(); c.arc(0, 0, 0.22, Math.PI / 2, Math.PI / 2 - k * Math.PI * 2, true); c.strokeStyle = k >= 1 ? '#5FE6F2' : '#F5A524'; c.lineWidth = 0.05; c.stroke();
  c.strokeStyle = '#FFFFFF'; c.lineWidth = 0.045; c.lineCap = 'round'; c.lineJoin = 'round'; for (const d of [-0.07, 0.04]) { c.beginPath(); c.moveTo(d - 0.03, 0.08); c.lineTo(d + 0.05, 0); c.lineTo(d - 0.03, -0.08); c.stroke(); }
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) disc(c, a * 0.255, b * 0.255, 0.03, '#8E9BB5'); c.restore();
};
PARTS.grav.x.draw = (c, x, y, q, o) => {   // гравитатор: катушка со шаром
  const e = xState(o, q), on = !!(e && e.on), t = o && o.t || 0; c.save(); c.translate(x, y); if (on) futGlow(c, 0, 0, 0.75, '232,75,196', 0.55);
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-0.3, s * 0.35); c.lineTo(0.3, s * 0.35); c.lineTo(0.2, s * 0.19); c.lineTo(-0.2, s * 0.19); c.closePath(); solid(c, '#5B3A9E', 0.2, '#2A1756', 0.032); c.fillStyle = on ? '#FF9BE4' : '#B79BF0'; c.fillRect(-0.17, s * 0.27 - 0.022, 0.34, 0.044); }
  for (const s of [-1, 1]) { c.strokeStyle = '#8E9BB5'; c.lineWidth = 0.055; c.beginPath(); c.moveTo(s * 0.26, -0.3); c.lineTo(s * 0.26, 0.3); c.stroke(); }
  disc(c, 0, on ? 0.02 * Math.sin(t * 20) : 0, 0.175, rgr(c, on ? 'grv1' : 'grv', -0.06, 0.07, 0.01, 0, 0, 0.18, on ? [[0, '#FFFFFF'], [0.5, '#FF7AD6'], [1, '#C02A98']] : [[0, '#FFD9F4'], [0.5, '#E84BC4'], [1, '#7A1F6B']]), '#4A1040', 0.025);
  c.strokeStyle = '#FFFFFF'; c.lineWidth = 0.042; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -0.09); c.lineTo(0, 0.09); c.moveTo(-0.06, 0.03); c.lineTo(0, 0.09); c.lineTo(0.06, 0.03); c.stroke();
  if (on) { c.strokeStyle = 'rgba(255,155,228,.8)'; c.lineWidth = 0.035; for (let j = 0; j < 2; j++) { const u = (t * 1.4 + j / 2) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.ellipse(0, 0.38 - u * 0.76, 0.26, 0.07, 0, 0, 7); c.stroke(); } } c.restore();
};
PARTS.chron.x.draw = (c, x, y, q, o) => {   // замедлитель: часы с зарядом по кругу
  const e = xState(o, q), on = !!(e && e.on), S = o && o.S, t = o && o.t || 0, k = !S || S.chg === undefined ? 1 : S.chg / PHYS.chronT; c.save(); c.translate(x, y); if (on) futGlow(c, 0, 0, 0.8, '90,150,255', 0.55);
  rrect(c, -0.07, 0.28, 0.14, 0.12, 0.03); metal(c, 0.06, 0.022); disc(c, 0, 0, 0.335, '#F5A524'); c.beginPath(); c.arc(0, 0, 0.335, 0, 7); solid(c, '#F5A524', 0.33, '#8A5A12', 0.034); disc(c, 0, 0, 0.255, '#262D4A');
  c.beginPath(); c.arc(0, 0, 0.225, Math.PI / 2, Math.PI / 2 - Math.max(0.001, k) * Math.PI * 2, true); c.strokeStyle = k > 0.3 ? '#5FE6F2' : '#FF3448'; c.lineWidth = 0.055; c.stroke(); disc(c, 0, 0, 0.18, on ? '#DCEBFF' : '#FFFFFF');
  const a = -(S ? (S.wt || 0) * 3 : 0.9); c.strokeStyle = '#262D4A'; c.lineCap = 'round'; c.lineWidth = 0.045; c.beginPath(); c.moveTo(0, 0); c.lineTo(0.14 * Math.cos(a), 0.14 * Math.sin(a)); c.stroke(); c.lineWidth = 0.05; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 0.1); c.stroke(); disc(c, 0, 0, 0.035, '#E5484D'); c.restore();
};
Object.assign(PARTS.blink.x, { ico: 2, icx: 0 }); Object.assign(PARTS.grav.x, { ico: 1.9, icx: 0 }); Object.assign(PARTS.chron.x, { ico: 1.85, icx: 0 });

WX[10].look = {
  dust: true,
  back: drawFutBack, decor: drawFutDecor, gem: drawCrystal,
  stat(c, tr) { /* всё живое — в build и run */ },
  build(c, tr, t) {
    if (!tr.gcs) return;
    for (const q of tr.gcs) drawGcF(c, q, t); for (const q of tr.ports) drawPortF(c, q, t, 0); for (const q of tr.plas) drawPlasF(c, q, t); for (const q of tr.holos) drawHoloF(c, q, t);
    for (const q of tr.crushes) drawCrushF(c, q, crushY(q, t), t); for (const q of tr.fbars) drawBarF(c, q, t); for (const q of tr.lases) drawLasF(c, q, t); for (const q of tr.scans) drawScanF(c, q, t);
  },
  run(c, S) {
    const x0 = S.cabPos().x, near = (a, b) => b > x0 - 45 && a < x0 + 45, t = S.t, w = S.wt, tr = S.tr;
    for (const q of tr.gcs) if (near(q[0], q[2])) drawGcF(c, q, t); for (const Q of S.ports) if (near(Q.q[0], Q.q[2])) drawPortF(c, Q.q, t, Math.max(0, 1 - (S.t - Q.t) / 0.7));
    for (const q of tr.plas) if (near(q[0], q[1])) drawPlasF(c, q, t); for (const q of tr.holos) if (near(q[0], q[1])) drawHoloF(c, q, w);
    for (const K of S.crushes) if (near(K.q[0], K.q[0])) drawCrushF(c, K.q, K.h, w); for (const q of tr.fbars) if (near(q[0], q[0])) drawBarF(c, q, t);
  },
  front(c, tr, t, S) {
    if (!S) return; const x0 = S.cabPos().x, y0 = S.cabPos().y, near = (a, b) => b > x0 - 45 && a < x0 + 45;
    for (const q of tr.lases) if (near(q[0], q[0])) drawLasF(c, q, S.wt); for (const q of tr.scans) if (near(q[0], q[1])) drawScanF(c, q, S.wt);
    for (const b of S.blinks) {   // след скачка: полоса света и два кольца
      const u = (S.t - b.t) / 0.55; if (u > 1 || u < 0) continue; c.save(); c.globalAlpha = 1 - u; const g = c.createLinearGradient(b.x, 0, b.x1, 0); g.addColorStop(0, 'rgba(47,140,255,0)'); g.addColorStop(1, 'rgba(140,245,255,.75)'); c.strokeStyle = g; c.lineCap = 'round';
      for (let k = -2; k <= 2; k++) { c.lineWidth = 0.1 + 0.05 * (k & 1); c.beginPath(); c.moveTo(b.x - 1 + 0.4 * hash1(k + 9), b.y + k * 0.32); c.lineTo(b.x1 + 0.6, b.y1 + k * 0.32); c.stroke(); }
      c.strokeStyle = '#8CF5FF'; c.lineWidth = 0.13 * (1 - u) + 0.02; for (const [x, y] of [[b.x, b.y], [b.x1, b.y1]]) { c.beginPath(); c.ellipse(x, y, 0.8 + u * 1.6, 1.3 + u * 1.7, 0, 0, 7); c.stroke(); } c.restore();
    }
    if (S.slow) {   // время замедлено: холодный свет и круги от машинки
      c.save(); c.fillStyle = THEME_DARK ? 'rgba(70,120,255,.13)' : 'rgba(70,120,255,.11)'; c.fillRect(x0 - 60, y0 - 40, 120, 90); c.strokeStyle = THEME_DARK ? 'rgba(160,200,255,.5)' : 'rgba(50,100,220,.4)'; c.lineWidth = 0.05; for (let k = 0; k < 3; k++) { const u = (S.t * 0.45 + k / 3) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.arc(x0, y0, 1.5 + u * 5, 0, 7); c.stroke(); } c.restore();
    }
    if (S.gup) { c.save(); c.strokeStyle = THEME_DARK ? 'rgba(255,155,228,.55)' : 'rgba(200,40,160,.4)'; c.lineWidth = 0.07; c.lineCap = 'round'; for (let k = 0; k < 6; k++) { const u = (S.t * 0.9 + hash1(k)) % 1, x = x0 - 2.4 + k * 0.95; c.globalAlpha = Math.sin(u * Math.PI); c.beginPath(); c.moveTo(x, y0 - 2.2 + u * 3.4); c.lineTo(x, y0 - 1.7 + u * 3.4); c.stroke(); } c.restore(); }
  },
  fx(S, add, rnd, dt) {
    for (const Q of S.ports) if (S.t - Q.t < 0.4 && Math.random() < 60 * dt) add(Q.q[2] + 0.4, Q.q[3] + rnd(0.2, 3), rnd(1, 4), rnd(-1, 1.5), rnd(0.06, 0.12), 0.04, 0.6, '255,160,70', 0.9);
    if (S.t - S.blinkAt < 0.25 && Math.random() < 90 * dt) { const p = S.cabPos(); add(p.x + rnd(-1.4, 1.4), p.y + rnd(-0.9, 1), rnd(-1.5, 1.5), rnd(-1, 1.6), rnd(0.05, 0.1), 0.03, 0.55, THEME_DARK ? '140,245,255' : '30,150,220', 0.9); }
  }
};
Object.assign(WX_SND, {
  blink: () => { tone(420, 0.09, 'sine', 0.08, 1700); tone(1700, 0.2, 'triangle', 0.045, 700, 0.07); },
  nope: () => { tone(200, 0.1, 'square', 0.035, 150); tone(160, 0.12, 'square', 0.035, 120, 0.1); },
  gup: () => { tone(150, 0.45, 'sine', 0.08, 520); tone(300, 0.4, 'triangle', 0.03, 1040, 0.03); },
  gdown: () => { tone(520, 0.4, 'sine', 0.07, 150); },
  slow: () => { tone(620, 0.5, 'sine', 0.06, 190); tone(1240, 0.4, 'triangle', 0.025, 380); },
  unslow: () => { tone(190, 0.3, 'sine', 0.05, 620); },
  portal: () => { tone(260, 0.32, 'sine', 0.09, 1040); tone(390, 0.3, 'triangle', 0.045, 1560, 0.05); tone(1040, 0.25, 'sine', 0.04, 520, 0.22); },
  holo: () => { tone(880, 0.12, 'triangle', 0.03, 1320); },
  holoff: () => { tone(1100, 0.12, 'triangle', 0.025, 440); }
});
