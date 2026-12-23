// ===================== Рисунки деталей (версия 21) =====================
// Свет — сверху слева. Объём даёт накладка-градиент поверх ровного цвета (gloss): светлая кромка сверху, тень снизу.
// Градиенты заданы в координатах самой детали и делаются один раз (GRAD): в заезде это 60 раз в секунду.
// Прозрачность — только в цвете (rgba), не через globalAlpha: призрак и подсветка рисуют те же детали полупрозрачными.
const GRAD = new Map();
function lgr(c, key, x0, y0, x1, y1, stops) {
  let g = GRAD.get(key);
  if (!g) { g = c.createLinearGradient(x0, y0, x1, y1); for (const [k, col] of stops) g.addColorStop(k, col); GRAD.set(key, g); }
  return g;
}
function rgr(c, key, x0, y0, r0, x1, y1, r1, stops) {
  let g = GRAD.get(key);
  if (!g) { g = c.createRadialGradient(x0, y0, r0, x1, y1, r1); for (const [k, col] of stops) g.addColorStop(k, col); GRAD.set(key, g); }
  return g;
}
const GLOSS = [[0, 'rgba(255,255,255,.34)'], [0.42, 'rgba(255,255,255,.04)'], [0.6, 'rgba(0,0,0,.02)'], [1, 'rgba(0,0,0,.24)']];
const METAL = [[0, '#F4F6F8'], [0.35, '#CDD2D8'], [0.62, '#A4ABB5'], [1, '#7E8691']];
// залить текущий контур цветом, положить объём (h — полувысота фигуры) и обвести
function solid(c, col, h, edge, lw) {
  c.fillStyle = col; c.fill();
  c.fillStyle = lgr(c, 'gl' + h, 0, h, 0, -h, GLOSS); c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = lw || 0.03; c.stroke(); }
}
// то же для металла
function metal(c, h, lw) {
  c.fillStyle = lgr(c, 'me' + h, 0, h, 0, -h, METAL); c.fill();
  c.strokeStyle = '#6A717C'; c.lineWidth = lw || 0.025; c.stroke();
}
// заклёпка или головка болта
function rivet(c, x, y, r) {
  disc(c, x, y, r, '#8A919C'); disc(c, x - r * 0.12, y + r * 0.14, r * 0.74, '#D5DAE0'); disc(c, x - r * 0.3, y + r * 0.34, r * 0.26, '#FFFFFF');
}
// дырочка узла: тёмная кромка, внутри — фон
function hole(c, x, y, r) {
  disc(c, x, y, r + 0.018, 'rgba(0,0,0,.38)'); disc(c, x, y - 0.006, r, THEME_COL.hole);
}
// ось детали: стальная втулка (за неё деталь держится в узле)
function hubcap(c, x, y, r) {
  disc(c, x, y, r, '#A7AEB8', '#646B76', r * 0.24); disc(c, x - r * 0.12, y + r * 0.16, r * 0.6, '#E4E8EC'); disc(c, x, y, r * 0.3, '#646B76');
}
const DARK = '#2B2D31';
// Раскраска машинки и вид водителя (72-rewards.js): только цвета и мелочи поверх, размеры деталей те же
const SKIN = { beam: '#D9443A', beamE: '#8E2822', cab: '#F2B630', cabE: '#A87410', plate: '#3D70B8', plateE: '#234877', hub: '#F2B630', hubE: '#9A6D10', hubH: '#5E4310', pat: '', pc: '', hat: '' };
const RAINBOW = ['#E0524A', '#F08A3E', '#F2C230', '#4FAE5B', '#3E8FD0', '#8C6BD1'];

// ---------- каркас ----------
function drawBeam(c, a, b, color, edge) {
  if (b[0] < a[0] - 1e-6 || (Math.abs(b[0] - a[0]) < 1e-6 && b[1] < a[1])) { const q = a; a = b; b = q; }   // свет — всегда сверху или слева
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), w = PHYS.beamW;
  c.save(); c.translate(a[0], a[1]); c.rotate(ang);
  rrect(c, -w / 2, -w / 2, L + w, w, w / 2);
  const own = !color, col = color || (SKIN.pat === 'rain' ? RAINBOW[Math.abs(Math.round(a[0] * 2 + a[1] * 3 + b[0] + b[1])) % 6] : SKIN.beam);
  solid(c, col, w / 2, edge || (SKIN.pat === 'rain' ? 'rgba(40,30,30,.55)' : SKIN.beamE), 0.028);
  if (own && SKIN.pat && SKIN.pat !== 'rain') {   // узор: полоски, точки или светлая линия вдоль балки
    c.fillStyle = SKIN.pc;
    if (SKIN.pat === 'line') c.fillRect(-0.02, -0.02, L + 0.04, 0.04);
    else for (let x = 0.25; x < L; x += 0.5) if (SKIN.pat === 'dots') disc(c, x, 0, 0.055, SKIN.pc); else { c.beginPath(); c.moveTo(x - 0.11, -w * 0.44); c.lineTo(x + 0.01, -w * 0.44); c.lineTo(x + 0.11, w * 0.44); c.lineTo(x - 0.01, w * 0.44); c.closePath(); c.fill(); }
  }
  c.beginPath(); c.moveTo(-0.03, w * 0.3); c.lineTo(L + 0.03, w * 0.3); c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = 0.022; c.lineCap = 'round'; c.stroke();
  // дырочки: крупные — в узлах сетки, мелкие — между ними, как у металлического конструктора
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Number.isInteger(dx) && Number.isInteger(dy) ? gcd(dx, dy) || 1 : Math.max(1, Math.round(L));   // не по узлам (значки, прицеп) — примерно через метр
  for (let k = 0; k <= n; k++) hole(c, L * k / n, 0, 0.046);
  for (let k = 0; k < n; k++) for (const f of L / n > 1.8 ? [0.25, 0.5, 0.75] : [1 / 3, 2 / 3]) disc(c, L * (k + f) / n, 0, 0.026, 'rgba(0,0,0,.34)');
  c.restore();
}
function drawPlate(c, x, y) {
  c.save(); c.translate(x + 0.5, y + 0.5);
  rrect(c, -0.48, -0.48, 0.96, 0.96, 0.1); solid(c, SKIN.plate, 0.48, SKIN.plateE, 0.032);
  // штампованная рамка и рёбра жёсткости
  rrect(c, -0.33, -0.33, 0.66, 0.66, 0.08); c.fillStyle = 'rgba(0,0,0,.10)'; c.fill();
  c.strokeStyle = 'rgba(0,0,0,.24)'; c.lineWidth = 0.026; c.stroke();
  c.beginPath(); c.moveTo(-0.33, -0.27); c.lineTo(-0.33, -0.25); c.moveTo(-0.27, -0.345); c.lineTo(0.27, -0.345); c.moveTo(0.345, -0.27); c.lineTo(0.345, 0.27);
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 0.02; c.stroke();
  for (const yy of [-0.15, 0, 0.15]) {
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(-0.19, yy - 0.012); c.lineTo(0.19, yy - 0.012); c.strokeStyle = 'rgba(0,0,0,.26)'; c.lineWidth = 0.055; c.stroke();
    c.beginPath(); c.moveTo(-0.19, yy + 0.008); c.lineTo(0.19, yy + 0.008); c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 0.024; c.stroke();
  }
  for (const dx of [-0.405, 0.405]) for (const dy of [-0.405, 0.405]) rivet(c, dx, dy, 0.036);
  c.restore();
}
// болт в узле: шестигранная головка; шарнир — латунная втулка с пальцем
function drawBolt(c, x, y, hinge) {
  if (hinge) {
    disc(c, x, y, 0.15, '#D9A441', '#8A6218', 0.028); disc(c, x - 0.018, y + 0.022, 0.105, '#F0C974');
    disc(c, x, y, 0.075, '#B9C0C9', '#646B76', 0.022); disc(c, x - 0.018, y + 0.022, 0.028, '#FFFFFF');
    return;
  }
  c.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; c.lineTo(x + 0.082 * Math.cos(a), y + 0.082 * Math.sin(a)); }
  c.closePath(); c.fillStyle = '#A7AEB8'; c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.02; c.stroke();
  disc(c, x - 0.008, y + 0.01, 0.048, '#DDE1E6'); disc(c, x - 0.018, y + 0.022, 0.016, '#FFFFFF');
}
// Что надето на водителя: back — за головой, over — поверх лица (координаты кабины: голова — круг 0,3 вокруг (0; 0,07)); low — голова чуть меньше
const hatFill = (c, col, edge, lw) => { c.fillStyle = col; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = lw || 0.02; c.lineJoin = 'round'; c.stroke(); } };
const HATS = {
  cap: { low: 1, over: (c) => { c.beginPath(); c.moveTo(-0.27, 0.2); c.quadraticCurveTo(-0.26, 0.43, 0, 0.43); c.quadraticCurveTo(0.26, 0.43, 0.27, 0.2); c.closePath(); hatFill(c, '#3E7CC9', '#234877'); rrect(c, 0.02, 0.17, 0.4, 0.06, 0.03); hatFill(c, '#2F62A3', '#234877'); disc(c, 0, 0.43, 0.025, '#F7F3EA'); } },
  specs: { over: (c) => { for (const s of [-1, 1]) disc(c, s * 0.115, 0.12, 0.095, 'rgba(255,255,255,.18)', '#2B2D31', 0.024); c.beginPath(); c.moveTo(-0.02, 0.13); c.lineTo(0.02, 0.13); c.strokeStyle = '#2B2D31'; c.lineWidth = 0.024; c.stroke(); } },
  mous: { over: (c) => { c.beginPath(); c.moveTo(0, 0.045); c.bezierCurveTo(0.05, 0.07, 0.12, 0.05, 0.17, 0.075); c.bezierCurveTo(0.15, -0.015, 0.05, -0.02, 0, 0.012); c.bezierCurveTo(-0.05, -0.02, -0.15, -0.015, -0.17, 0.075); c.bezierCurveTo(-0.12, 0.05, -0.05, 0.07, 0, 0.045); hatFill(c, '#5A3A22', '#3B2414', 0.012); } },
  helm: { low: 1, over: (c) => { c.beginPath(); c.moveTo(-0.31, 0.12); c.quadraticCurveTo(-0.32, 0.45, 0, 0.45); c.quadraticCurveTo(0.32, 0.45, 0.31, 0.12); c.lineTo(0.24, 0.12); c.quadraticCurveTo(0.2, 0.25, 0, 0.25); c.quadraticCurveTo(-0.2, 0.25, -0.24, 0.12); c.closePath(); hatFill(c, '#E0524A', '#8E2822'); c.beginPath(); c.moveTo(-0.05, 0.445); c.lineTo(-0.05, 0.252); c.lineTo(0.05, 0.252); c.lineTo(0.05, 0.445); hatFill(c, '#F7F3EA'); } },
  bow: { low: 1, over: (c) => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0.35); c.quadraticCurveTo(s * 0.12, 0.5, s * 0.2, 0.42); c.quadraticCurveTo(s * 0.22, 0.32, s * 0.18, 0.27); c.quadraticCurveTo(s * 0.1, 0.24, 0, 0.35); hatFill(c, '#E46A9A', '#A33A66'); } disc(c, 0, 0.35, 0.045, '#F08BB2', '#A33A66', 0.016); } },
  shade: { over: (c) => { rrect(c, -0.225, 0.05, 0.2, 0.14, 0.05); hatFill(c, '#1E2024', '#0E0F11', 0.014); rrect(c, 0.025, 0.05, 0.2, 0.14, 0.05); hatFill(c, '#1E2024', '#0E0F11', 0.014); c.beginPath(); c.moveTo(-0.26, 0.165); c.lineTo(0.26, 0.165); c.strokeStyle = '#1E2024'; c.lineWidth = 0.03; c.stroke(); c.beginPath(); c.moveTo(-0.18, 0.16); c.lineTo(-0.12, 0.08); c.moveTo(0.07, 0.16); c.lineTo(0.13, 0.08); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.02; c.stroke(); } },
  phones: { low: 1, over: (c) => { c.beginPath(); c.arc(0, 0.09, 0.31, 0.12 * Math.PI, 0.88 * Math.PI); c.strokeStyle = '#2B2D31'; c.lineWidth = 0.05; c.stroke(); for (const s of [-1, 1]) { rrect(c, s * 0.29 - 0.055, -0.03, 0.11, 0.21, 0.05); hatFill(c, '#8C6BD1', '#4F3F8F'); } } },
  chef: { low: 1, over: (c) => { c.beginPath(); for (const [x, y, r] of [[-0.15, 0.36, 0.11], [0, 0.4, 0.13], [0.15, 0.36, 0.11]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); } hatFill(c, '#B9BEC6'); c.beginPath(); for (const [x, y, r] of [[-0.15, 0.36, 0.093], [0, 0.4, 0.113], [0.15, 0.36, 0.093]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); } c.rect(-0.2, 0.22, 0.4, 0.14); hatFill(c, '#FFFFFF'); rrect(c, -0.22, 0.2, 0.44, 0.09, 0.02); hatFill(c, '#F4F6F8', '#A9B0BA', 0.016); } },
  pirate: { low: 1, over: (c) => { c.beginPath(); c.moveTo(-0.36, 0.22); c.quadraticCurveTo(-0.2, 0.46, 0, 0.45); c.quadraticCurveTo(0.2, 0.46, 0.36, 0.22); c.quadraticCurveTo(0, 0.3, -0.36, 0.22); hatFill(c, '#26282D', '#0E0F11'); disc(c, 0, 0.35, 0.045, '#F4F6F8'); c.beginPath(); c.moveTo(-0.28, 0.23); c.lineTo(0.24, 0.05); c.strokeStyle = '#1E2024'; c.lineWidth = 0.02; c.stroke(); disc(c, 0.115, 0.11, 0.085, '#1E2024'); } },
  cat: { low: 1, back: (c) => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.29, 0.18); c.lineTo(s * 0.27, 0.46); c.lineTo(s * 0.06, 0.34); c.closePath(); hatFill(c, '#F08A3E', '#A9551C'); c.beginPath(); c.moveTo(s * 0.25, 0.25); c.lineTo(s * 0.24, 0.39); c.lineTo(s * 0.13, 0.33); c.closePath(); hatFill(c, '#FFD9C0'); } },
    over: (c) => { c.strokeStyle = 'rgba(43,45,49,.75)'; c.lineWidth = 0.014; c.beginPath(); for (const s of [-1, 1]) for (const d of [-0.035, 0.005, 0.045]) { c.moveTo(s * 0.13, 0.015 + d * 0.4); c.lineTo(s * 0.3, 0.015 + d * 1.4); } c.stroke(); c.beginPath(); c.moveTo(-0.03, 0.06); c.lineTo(0.03, 0.06); c.lineTo(0, 0.03); c.closePath(); hatFill(c, '#E86A6A'); } },
  astro: { low: 1, over: (c) => { c.beginPath(); c.arc(0, 0.08, 0.37, 0, Math.PI * 2); c.strokeStyle = '#E9EDF1'; c.lineWidth = 0.07; c.stroke(); c.beginPath(); c.arc(0, 0.08, 0.335, 0, Math.PI * 2); c.fillStyle = 'rgba(120,190,235,.16)'; c.fill(); c.strokeStyle = '#8E96A1'; c.lineWidth = 0.014; c.stroke(); c.beginPath(); c.arc(0, 0.08, 0.27, 0.62 * Math.PI, 0.85 * Math.PI); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.035; c.lineCap = 'round'; c.stroke(); } },
  viking: { low: 1, back: (c) => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.22, 0.26); c.quadraticCurveTo(s * 0.4, 0.26, s * 0.38, 0.47); c.quadraticCurveTo(s * 0.3, 0.38, s * 0.2, 0.37); c.closePath(); hatFill(c, '#F7EEDB', '#9A8A6A', 0.016); } }, over: (c) => { c.beginPath(); c.moveTo(-0.29, 0.2); c.quadraticCurveTo(-0.27, 0.44, 0, 0.44); c.quadraticCurveTo(0.27, 0.44, 0.29, 0.2); c.closePath(); hatFill(c, '#A7AEB8', '#59606B'); c.fillStyle = '#D9A441'; c.fillRect(-0.3, 0.19, 0.6, 0.05); c.fillRect(-0.025, 0.2, 0.05, 0.24); } },
  wizard: { low: 1, over: (c) => { c.beginPath(); c.moveTo(-0.2, 0.24); c.lineTo(0.06, 0.52); c.lineTo(0.2, 0.24); c.closePath(); hatFill(c, '#5B4BB0', '#33286E'); c.beginPath(); c.ellipse(0, 0.23, 0.35, 0.055, 0, 0, Math.PI * 2); hatFill(c, '#6D5BC8', '#33286E'); disc(c, -0.04, 0.31, 0.028, '#F2C230'); disc(c, 0.07, 0.37, 0.02, '#F2C230'); } },
  robot: { low: 1, back: (c) => { c.beginPath(); c.moveTo(0, 0.34); c.lineTo(0, 0.46); c.strokeStyle = '#646B76'; c.lineWidth = 0.03; c.stroke(); disc(c, 0, 0.46, 0.04, '#E0524A', '#8E2822', 0.012); for (const s of [-1, 1]) { rrect(c, s * 0.31 - 0.04, 0, 0.08, 0.16, 0.02); hatFill(c, '#8A919C', '#59606B'); } }, over: (c, f) => { rrect(c, -0.235, 0.04, 0.47, 0.17, 0.05); hatFill(c, '#1D2230', '#0E0F11', 0.014); for (const s of [-1, 1]) { if (f && f.blink) { c.fillStyle = '#38E0D0'; c.fillRect(s * 0.112 - 0.045, 0.12, 0.09, 0.016); } else disc(c, s * 0.112, 0.125, 0.045, '#38E0D0'); } } },
  crown: { low: 1, over: (c) => { c.beginPath(); c.moveTo(-0.24, 0.23); c.lineTo(-0.28, 0.45); c.lineTo(-0.13, 0.34); c.lineTo(0, 0.49); c.lineTo(0.13, 0.34); c.lineTo(0.28, 0.45); c.lineTo(0.24, 0.23); c.closePath(); hatFill(c, '#F2C230', '#A87410'); for (const [x, col] of [[-0.14, '#E0524A'], [0, '#3E8FD0'], [0.14, '#4FAE5B']]) disc(c, x, 0.28, 0.03, col, '#7A5208', 0.01); } }
};
// кабина: окно, в нём Болтик — водитель. face: sad, blink, wow (летит), joy (победа), lx и ly — куда смотрит
function drawCab(c, x, y, face) {
  face = face || {};
  c.save(); c.translate(x + 0.5, y + 0.5);
  // фара, корпус и крыша
  rrect(c, 0.38, -0.36, 0.115, 0.13, 0.04); c.fillStyle = '#FFF3C4'; c.fill(); c.strokeStyle = SKIN.cabE; c.lineWidth = 0.022; c.stroke();
  rrect(c, -0.45, -0.45, 0.88, 0.9, 0.15); solid(c, SKIN.cab, 0.45, SKIN.cabE, 0.034);
  c.beginPath(); c.moveTo(-0.3, 0.4); c.lineTo(0.28, 0.4); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.026; c.lineCap = 'round'; c.stroke();
  // окно
  rrect(c, -0.385, -0.26, 0.75, 0.64, 0.12);
  c.fillStyle = lgr(c, 'cabw', 0, 0.35, 0, -0.23, [[0, '#DDF0FA'], [1, '#93BFD9']]); c.fill();
  c.save(); c.clip();
  // Болтик: резьба (туловище) и шестигранная голова; в головном уборе он чуть меньше — чтобы поместился в окне
  const hat = SKIN.hat && HATS[SKIN.hat];
  c.save(); if (hat && hat.low) { c.translate(0, -0.055); c.scale(0.86, 0.86); }
  if (hat && hat.back) hat.back(c);
  c.fillStyle = '#8E96A1'; c.fillRect(-0.13, -0.3, 0.26, 0.16);
  c.strokeStyle = '#646B76'; c.lineWidth = 0.02; for (const yy of [-0.235]) { c.beginPath(); c.moveTo(-0.13, yy); c.lineTo(0.13, yy + 0.02); c.stroke(); }
  const cy = 0.07, r = 0.3;
  c.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; c.lineTo(r * Math.cos(a), cy + r * Math.sin(a)); }
  c.closePath(); c.fillStyle = lgr(c, 'cabh', -0.12, cy + r, 0.12, cy - r, [[0, '#F6F8FA'], [0.5, '#CFD4DA'], [1, '#9AA2AD']]); c.fill();
  c.strokeStyle = '#646B76'; c.lineWidth = 0.026; c.stroke();
  const lx = clamp(face.lx || 0, -1, 1) * 0.014 + 0.01, ly = clamp(face.ly || 0, -1, 1) * 0.016;
  for (const s of [-1, 1]) {
    disc(c, s * 0.18, cy - 0.06, 0.034, 'rgba(232,106,106,.45)');   // щёки
    const ex = s * 0.112, ey = cy + 0.05;
    c.strokeStyle = DARK; c.lineWidth = 0.026; c.lineCap = 'round';
    if (face.joy) { c.beginPath(); c.arc(ex, ey - 0.02, 0.042, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke(); }
    else if (face.blink) { c.beginPath(); c.moveTo(ex - 0.04, ey); c.lineTo(ex + 0.04, ey); c.stroke(); }
    else { const R = face.wow ? 0.078 : 0.066; disc(c, ex, ey, R, '#fff', '#8E96A1', 0.012); disc(c, ex + lx, ey + ly, 0.037, DARK); disc(c, ex + lx - 0.01, ey + ly + 0.012, 0.009, '#fff'); }
    if (face.sad) { c.beginPath(); c.moveTo(ex - s * 0.045, ey + 0.1); c.lineTo(ex + s * 0.045, ey + 0.075); c.stroke(); }
  }
  c.beginPath();
  if (face.sad) c.arc(0, cy - 0.165, 0.055, 0.2 * Math.PI, 0.8 * Math.PI);
  else if (face.joy) { c.arc(0, cy - 0.055, 0.07, Math.PI, 2 * Math.PI); c.closePath(); c.fillStyle = '#8E2822'; c.fill(); }
  else if (face.wow) { c.ellipse(0, cy - 0.095, 0.03, 0.038, 0, 0, Math.PI * 2); c.fillStyle = '#5A2320'; c.fill(); }
  else c.arc(0, cy - 0.05, 0.078, 1.15 * Math.PI, 1.85 * Math.PI);
  c.strokeStyle = DARK; c.lineWidth = 0.024; c.stroke();
  if (hat && hat.over) hat.over(c, face);
  c.restore();
  // блик на стекле
  c.beginPath(); c.moveTo(-0.3, 0.4); c.lineTo(-0.18, 0.4); c.lineTo(-0.36, -0.02); c.lineTo(-0.42, 0.02); c.closePath(); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill();
  c.restore();
  rrect(c, -0.385, -0.26, 0.75, 0.64, 0.12); c.strokeStyle = SKIN.cabE; c.lineWidth = 0.03; c.stroke();
  if (SKIN.pat && SKIN.pat !== 'rain') { c.fillStyle = SKIN.pc; c.fillRect(-0.43, -0.335, 0.84, 0.035); }
  // борт: линия двери и заклёпки
  c.beginPath(); c.moveTo(-0.22, -0.36); c.lineTo(0.18, -0.36); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 0.03; c.lineCap = 'round'; c.stroke();
  rivet(c, -0.34, -0.375, 0.026); rivet(c, 0.3, -0.375, 0.026);
  c.restore();
}

// ---------- колёса ----------
function gearPath(c, n, r0, r1, k0) {   // шестерня: n зубьев от r0 до r1
  c.beginPath();
  const st = Math.PI * 2 / n;
  for (let k = 0; k < n; k++) { const a = k * st + (k0 || 0); for (const [f, R] of [[-0.3, r0], [-0.17, r1], [0.17, r1], [0.3, r0]]) c.lineTo(Math.cos(a + f * st) * R, Math.sin(a + f * st) * R); }
  c.closePath();
}
function drawWheel(c, x, y, r, ang, motor, t, rev) {
  const big = r > 0.7, h = r * 0.57;
  c.save(); c.translate(x, y);
  // покрышка: шашки протектора крутятся, свет — на месте
  c.save(); c.rotate(ang || 0);
  gearPath(c, big ? 26 : 16, r - (big ? 0.06 : 0.045), r + 0.012); c.fillStyle = THEME_DARK ? '#4A505A' : '#23262B'; c.fill();
  c.restore();
  disc(c, 0, 0, r - 0.045, THEME_DARK ? '#3F444C' : '#33373D');
  c.beginPath(); c.arc(0, 0, r - 0.045, 0, Math.PI * 2);
  c.fillStyle = rgr(c, 'ty' + r, -r * 0.35, r * 0.45, r * 0.2, 0, 0, r, [[0, 'rgba(255,255,255,.26)'], [0.55, 'rgba(255,255,255,.05)'], [1, 'rgba(0,0,0,.3)']]); c.fill();
  c.beginPath(); c.arc(0, 0, (r + h) / 2 + 0.01, 0, Math.PI * 2); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = r * 0.045; c.stroke();
  // мотор: стальная шестерня вокруг диска
  c.save(); c.rotate(ang || 0);
  if (motor) {
    gearPath(c, big ? 22 : 14, h + r * 0.07, h + r * 0.2); c.fillStyle = '#B4BBC4'; c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.022; c.stroke();
    disc(c, 0, 0, h + r * 0.045, '#8A919C');
  } else disc(c, 0, 0, h + r * 0.05, '#1C1F23');
  // диск
  disc(c, 0, 0, h, SKIN.hub, SKIN.hubE, 0.026);
  c.restore();
  c.beginPath(); c.arc(0, 0, h, 0, Math.PI * 2);
  c.fillStyle = lgr(c, 'hb' + r, -h * 0.5, h, h * 0.5, -h, [[0, 'rgba(255,255,255,.5)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(120,70,0,.35)']]); c.fill();
  disc(c, 0, 0, h * 0.84, null, 'rgba(120,75,0,.35)', h * 0.06);
  c.save(); c.rotate(ang || 0);
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5, q = h * 0.56; disc(c, Math.cos(a) * q, Math.sin(a) * q, h * 0.175, SKIN.hubH); disc(c, Math.cos(a) * q, Math.sin(a) * q, h * 0.125, '#2B2A28'); }
  c.restore();
  if (motor) {   // электромотор на оси: красный колпак
    const m = h * 0.4; disc(c, 0, 0, m, PAINT.beam, '#8E2822', 0.022); disc(c, -m * 0.2, m * 0.24, m * 0.5, 'rgba(255,255,255,.35)');
  }
  hubcap(c, 0, 0, Math.max(0.07, h * 0.2));
  c.restore();
  if (motor && rev) {   // обратный мотор: синяя стрелка по часовой (колесо крутится назад)
    const R = r + 0.12;
    c.beginPath(); c.arc(x, y, R, 2.2, 0.9, true); c.strokeStyle = '#3E7CC9'; c.lineWidth = 0.07; c.lineCap = 'round'; c.stroke();
    const ex = x + Math.cos(0.9) * R, ey = y + Math.sin(0.9) * R, tx = Math.sin(0.9), ty = -Math.cos(0.9);
    c.beginPath(); c.moveTo(ex + tx * 0.16, ey + ty * 0.16); c.lineTo(ex - ty * 0.11, ey + tx * 0.11); c.lineTo(ex + ty * 0.11, ey - tx * 0.11); c.closePath(); c.fillStyle = '#3E7CC9'; c.fill();
  }
}
// пружина: витки в объёме (дальние — тёмные, ближние — светлые), внутри — шток
function drawSpring(c, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) return;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  c.save(); c.translate(a[0], a[1]); c.rotate(ang);
  const e = Math.min(0.16, L * 0.18), n = Math.max(4, Math.min(9, Math.round(edgeTurns(a, b, L)))), p = (L - 2 * e) / n, H = 0.135;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.strokeStyle = '#59606B'; c.lineWidth = 0.075; c.stroke(); c.strokeStyle = '#B9C0C9'; c.lineWidth = 0.032; c.stroke();
  c.beginPath(); for (let k = 0; k < n; k++) { const x0 = e + k * p; c.moveTo(x0 + p * 0.5, H); c.lineTo(x0 + p, -H); } c.strokeStyle = '#59606B'; c.lineWidth = 0.055; c.stroke();
  c.beginPath(); for (let k = 0; k < n; k++) { const x0 = e + k * p; c.moveTo(x0, -H); c.lineTo(x0 + p * 0.5, H); }
  c.strokeStyle = '#59606B'; c.lineWidth = 0.095; c.stroke(); c.strokeStyle = '#DDE2E7'; c.lineWidth = 0.055; c.stroke();
  for (const x of [e * 0.75, L - e * 0.75]) { rrect(c, x - 0.03, -0.15, 0.06, 0.3, 0.02); c.fillStyle = '#7E8691'; c.fill(); c.strokeStyle = '#4A505A'; c.lineWidth = 0.02; c.stroke(); }
  hubcap(c, 0, 0, 0.075); hubcap(c, L, 0, 0.075);
  c.restore();
}
const edgeTurns = (a, b, L) => 3 + L * 2.4;

// ---------- штучки ----------
// гиря: чугун, кольцо сверху
function drawWeight(c, x, y) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.arc(0, 0.24, 0.1, 0, Math.PI); c.strokeStyle = '#1F2226'; c.lineWidth = 0.095; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#6B727C'; c.lineWidth = 0.045; c.stroke();
  c.beginPath(); c.moveTo(-0.27, -0.31); c.lineTo(0.27, -0.31); c.quadraticCurveTo(0.33, -0.31, 0.32, -0.25); c.lineTo(0.235, 0.16); c.quadraticCurveTo(0.225, 0.22, 0.17, 0.22);
  c.lineTo(-0.17, 0.22); c.quadraticCurveTo(-0.225, 0.22, -0.235, 0.16); c.lineTo(-0.32, -0.25); c.quadraticCurveTo(-0.33, -0.31, -0.27, -0.31); c.closePath();
  solid(c, '#535963', 0.31, '#1F2226', 0.03);
  c.beginPath(); c.moveTo(-0.28, -0.2); c.lineTo(0.28, -0.2); c.strokeStyle = PAINT.cab; c.lineWidth = 0.055; c.lineCap = 'butt'; c.stroke();
  c.beginPath(); c.moveTo(-0.19, 0.12); c.lineTo(-0.235, -0.12); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.03; c.lineCap = 'round'; c.stroke();
  hubcap(c, 0, 0.01, 0.085);
  c.restore();
}
function flame(c, x, h, fl, a, b, inner) {   // язык пламени назад от сопла
  for (const [k, l, col] of [[1, 1, a], [0.68, 0.72, b], [0.36, 0.42, inner]]) {
    c.beginPath(); c.moveTo(x, h * k); c.quadraticCurveTo(x - fl * l * 0.55, h * k * 1.15, x - fl * l, 0); c.quadraticCurveTo(x - fl * l * 0.55, -h * k * 1.15, x, -h * k); c.closePath(); c.fillStyle = col; c.fill();
  }
}
// ракета: белый поясок, иллюминатор, красный нос, стабилизаторы
function drawRocket(c, x, y, d, on, t) {
  const dv = ROCKET_DIRS[d || 0];
  c.save(); c.translate(x, y); c.rotate(Math.atan2(dv[1], dv[0]));
  if (on) flame(c, -0.4, 0.13, 0.62 + 0.16 * Math.sin(t * 60) + 0.08 * Math.sin(t * 37), 'rgba(232,96,40,.85)', '#F7B733', '#FFF6DC');
  c.beginPath(); c.moveTo(-0.3, 0.07); c.lineTo(-0.42, 0.11); c.lineTo(-0.42, -0.11); c.lineTo(-0.3, -0.07); c.closePath(); metal(c, 0.11, 0.022);   // сопло
  for (const s of [1, -1]) {
    c.beginPath(); c.moveTo(-0.06, s * 0.12); c.quadraticCurveTo(-0.24, s * 0.17, -0.4, s * 0.3); c.lineTo(-0.36, s * 0.1); c.closePath();
    c.fillStyle = s > 0 ? '#E4574C' : '#B5352C'; c.fill(); c.strokeStyle = '#7E211B'; c.lineWidth = 0.024; c.lineJoin = 'round'; c.stroke();
  }
  c.beginPath(); c.moveTo(-0.33, 0.11); c.quadraticCurveTo(-0.05, 0.19, 0.2, 0.135); c.quadraticCurveTo(0.42, 0.08, 0.49, 0); c.quadraticCurveTo(0.42, -0.08, 0.2, -0.135); c.quadraticCurveTo(-0.05, -0.19, -0.33, -0.11); c.closePath();
  c.save(); c.clip();
  c.fillStyle = PAINT.rocket; c.fillRect(-0.4, -0.2, 0.62, 0.4); c.fillStyle = '#F7F3EA'; c.fillRect(-0.24, -0.2, 0.08, 0.4); c.fillStyle = PAINT.beam; c.fillRect(0.22, -0.2, 0.3, 0.4);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0.205, -0.2, 0.02, 0.4);
  c.fillStyle = lgr(c, 'rk', 0, 0.17, 0, -0.17, GLOSS); c.fillRect(-0.4, -0.2, 0.9, 0.4);
  c.restore();
  c.strokeStyle = '#8A3B12'; c.lineWidth = 0.028; c.stroke();
  disc(c, 0, 0, 0.082, '#E4E8EC', '#6A717C', 0.022); disc(c, 0, 0, 0.055, '#4E93BE'); disc(c, -0.018, 0.02, 0.018, '#E9F6FD');
  c.restore();
}
// двигатель: белая капсула, турбина спереди, сопло сзади; d — куда толкает (как у ракеты)
function drawJet(c, x, y, d, on, t) {
  const dv = ROCKET_DIRS[d || 0]; t = t || 0;
  c.save(); c.translate(x, y); c.rotate(Math.atan2(dv[1], dv[0]));
  if (on) flame(c, -0.45, 0.15, 0.66 + 0.12 * Math.sin(t * 55) + 0.07 * Math.sin(t * 31), 'rgba(70,140,235,.7)', 'rgba(130,200,255,.95)', '#FFFFFF');
  c.beginPath(); c.moveTo(-0.22, 0.1); c.quadraticCurveTo(-0.34, 0.12, -0.46, 0.2); c.lineTo(-0.46, -0.2); c.quadraticCurveTo(-0.34, -0.12, -0.22, -0.1); c.closePath();   // сопло
  c.fillStyle = lgr(c, 'jn', 0, 0.2, 0, -0.2, [[0, '#9CA4AF'], [0.4, '#5E6570'], [1, '#30343B']]); c.fill(); c.strokeStyle = '#2B2F36'; c.lineWidth = 0.024; c.stroke();
  c.beginPath(); c.moveTo(-0.33, 0.115); c.lineTo(-0.33, -0.115); c.moveTo(-0.4, 0.155); c.lineTo(-0.4, -0.155); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.02; c.stroke();
  c.beginPath(); c.ellipse(0.31, 0, 0.09, 0.15, 0, 0, Math.PI * 2); c.fillStyle = '#3A4049'; c.fill(); c.strokeStyle = '#2B2F36'; c.stroke();   // воздухозаборник
  c.beginPath(); c.moveTo(0.34, 0.06); c.quadraticCurveTo(0.44, 0.03, 0.44, 0); c.quadraticCurveTo(0.44, -0.03, 0.34, -0.06); c.closePath(); c.fillStyle = '#C5CAD1'; c.fill();
  c.beginPath(); c.moveTo(-0.25, 0.13); c.quadraticCurveTo(0.02, 0.25, 0.3, 0.165); c.lineTo(0.3, -0.165); c.quadraticCurveTo(0.02, -0.25, -0.25, -0.13); c.closePath();
  c.save(); c.clip(); c.fillStyle = '#F4F6F8'; c.fillRect(-0.3, -0.25, 0.62, 0.5); c.fillStyle = PAINT.plate; c.fillRect(0.13, -0.25, 0.07, 0.5); c.fillStyle = PAINT.rocket; c.fillRect(-0.2, -0.25, 0.04, 0.5);
  c.fillStyle = lgr(c, 'jt', 0, 0.2, 0, -0.2, [[0, 'rgba(255,255,255,.6)'], [0.5, 'rgba(120,130,145,.08)'], [1, 'rgba(60,70,85,.45)']]); c.fillRect(-0.3, -0.25, 0.62, 0.5); c.restore();
  c.strokeStyle = '#59606B'; c.lineWidth = 0.028; c.stroke();
  hubcap(c, 0, 0, 0.075);
  c.restore();
}
// бак: белый баллон, оранжевый пояс со стрелкой уровня, вентиль сверху
function drawTank(c, x, y) {
  c.save(); c.translate(x, y);
  rrect(c, -0.05, 0.28, 0.1, 0.09, 0.02); metal(c, 0.4, 0.02);
  c.beginPath(); c.moveTo(-0.09, 0.375); c.lineTo(0.09, 0.375); c.strokeStyle = '#8E2822'; c.lineWidth = 0.055; c.lineCap = 'round'; c.stroke(); c.strokeStyle = PAINT.beam; c.lineWidth = 0.03; c.stroke();
  rrect(c, -0.25, -0.31, 0.5, 0.61, 0.17);
  c.save(); c.clip(); c.fillStyle = '#F4F6F8'; c.fillRect(-0.3, -0.35, 0.6, 0.7); c.fillStyle = PAINT.rocket; c.fillRect(-0.3, 0.06, 0.6, 0.11); c.fillRect(-0.3, -0.21, 0.6, 0.035);
  c.fillStyle = lgr(c, 'tk', -0.25, 0, 0.25, 0, [[0, 'rgba(70,80,95,.28)'], [0.25, 'rgba(255,255,255,.65)'], [0.55, 'rgba(255,255,255,0)'], [1, 'rgba(50,60,75,.42)']]); c.fillRect(-0.3, -0.35, 0.6, 0.7); c.restore();
  c.strokeStyle = '#59606B'; c.lineWidth = 0.03; c.stroke();
  hubcap(c, 0, -0.06, 0.08);
  c.restore();
}
// посадочная нога: телескопическая стойка и подошва; dy — на сколько подошва поджата
function drawLeg(c, x, y, ang, dy) {
  const L = PHYS.legL - (dy || 0);
  c.save(); c.translate(x, y); c.rotate(ang || 0); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, -L * 0.45); c.lineTo(0, -L); c.strokeStyle = '#59606B'; c.lineWidth = 0.1; c.stroke(); c.strokeStyle = '#E4E8EC'; c.lineWidth = 0.05; c.stroke();   // шток
  c.beginPath(); c.moveTo(-0.2, -L + 0.05); c.lineTo(0, -L + 0.26); c.lineTo(0.2, -L + 0.05); c.strokeStyle = '#59606B'; c.lineWidth = 0.05; c.stroke();   // раскосы
  rrect(c, -0.1, -L * 0.62, 0.2, L * 0.62 + 0.04, 0.06); c.fillStyle = lgr(c, 'lg', -0.1, 0, 0.1, 0, METAL); c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.026; c.stroke();
  c.fillStyle = PAINT.cab; c.fillRect(-0.09, -L * 0.36, 0.18, 0.06);
  c.save(); c.translate(0, -L); rrect(c, -0.35, -0.07, 0.7, 0.14, 0.06); solid(c, PAINT.cab, 0.07, '#A87410', 0.026); rrect(c, -0.32, -0.085, 0.64, 0.05, 0.02); c.fillStyle = DARK; c.fill(); c.restore();
  hubcap(c, 0, 0, 0.09);
  c.restore();
}
// вентилятор: кожух с решёткой, внутри лопасти; стрелка — куда толкает
function drawFan(c, x, y, d, on, t) {
  const dv = ROCKET_DIRS[d || 0]; t = t || 0;
  c.save(); c.translate(x, y); c.rotate(Math.atan2(dv[1], dv[0]));
  if (on) {   // поток воздуха
    c.lineCap = 'round'; c.lineWidth = 0.045;
    for (let k = 0; k < 4; k++) { const u = (t * 3 + k / 4) % 1, yy = (k - 1.5) * 0.13; c.strokeStyle = `rgba(95,168,211,${(0.7 * (1 - u)).toFixed(2)})`; c.beginPath(); c.moveTo(-0.38 - u * 0.9, yy); c.lineTo(-0.66 - u * 0.9, yy); c.stroke(); }
  }
  c.beginPath(); c.moveTo(0.29, 0.13); c.lineTo(0.42, 0); c.lineTo(0.29, -0.13); c.closePath(); c.fillStyle = PAINT.cab; c.fill(); c.strokeStyle = '#A87410'; c.lineWidth = 0.024; c.lineJoin = 'round'; c.stroke();   // куда толкает
  rrect(c, -0.31, -0.31, 0.62, 0.62, 0.11); solid(c, PAINT.fan, 0.31, '#2C6286', 0.032);
  disc(c, 0, 0, 0.255, '#24435A', '#2C6286', 0.022);
  if (on) disc(c, 0, 0, 0.225, 'rgba(235,245,250,.35)');
  const a0 = on ? t * 25 : 0.3;
  for (let k = 0; k < 4; k++) {
    c.save(); c.rotate(a0 + k * Math.PI / 2);
    c.beginPath(); c.moveTo(0.02, 0.03); c.quadraticCurveTo(0.14, 0.1, 0.09, 0.215); c.quadraticCurveTo(-0.04, 0.24, -0.05, 0.16); c.quadraticCurveTo(-0.05, 0.08, -0.02, 0.03); c.closePath();
    c.fillStyle = '#F1F4F6'; c.fill(); c.strokeStyle = 'rgba(36,67,90,.55)'; c.lineWidth = 0.016; c.stroke(); c.restore();
  }
  for (const sx of [-0.255, 0.255]) for (const sy of [-0.255, 0.255]) rivet(c, sx, sy, 0.024);
  hubcap(c, 0, 0, 0.07);
  c.restore();
}
// винт: стойка с мотором и пропеллер сверху
function drawProp(c, x, y, on, t) {
  c.save(); c.translate(x, y);
  rrect(c, -0.09, -0.07, 0.18, 0.2, 0.05); solid(c, PAINT.beam, 0.13, '#8E2822', 0.024);
  c.fillStyle = '#7E8691'; c.fillRect(-0.025, 0.1, 0.05, 0.09);
  const Y = 0.19, w = on ? 0.6 * Math.abs(Math.cos((t || 0) * 30)) + 0.05 : 0.6;
  if (on) { c.beginPath(); c.ellipse(0, Y, 0.62, 0.075, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(150,190,215,.35)'; c.fill(); c.strokeStyle = 'rgba(95,168,211,.55)'; c.lineWidth = 0.022; c.stroke(); }
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(0, Y + 0.02); c.quadraticCurveTo(s * w * 0.55, Y + 0.085, s * w, Y + 0.012); c.quadraticCurveTo(s * w * 0.7, Y - 0.045, 0, Y - 0.02); c.closePath();
    c.fillStyle = s < 0 ? '#E2E6EA' : '#B9C0C9'; c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.022; c.stroke();
    if (w > 0.25) { c.beginPath(); c.ellipse(s * w * 0.9, Y + 0.013, 0.055, 0.026, 0, 0, Math.PI * 2); c.fillStyle = PAINT.beam; c.fill(); }
  }
  disc(c, 0, Y + 0.015, 0.06, '#D9A441', '#8A6218', 0.02); disc(c, -0.015, Y + 0.032, 0.02, '#FBE6B5');
  hubcap(c, 0, 0, 0.055);
  c.restore();
}
// крюк: блок с роликом и стальной крюк
function drawHook(c, x, y) {
  c.save(); c.translate(x, y); c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -0.12); c.lineTo(0, -0.2); c.arc(0.05, -0.265, 0.082, 0.7 * Math.PI, 0.12 * Math.PI, false);
  c.strokeStyle = '#4A505A'; c.lineWidth = 0.085; c.stroke(); c.strokeStyle = '#D5DAE0'; c.lineWidth = 0.04; c.stroke();
  rrect(c, -0.095, -0.15, 0.19, 0.25, 0.07); solid(c, PAINT.cab, 0.15, '#A87410', 0.026);
  hubcap(c, 0, 0, 0.075);
  c.restore();
}
// зонт: ручка из узла вверх и купол из клиньев
function drawUmbrella(c, x, y) {
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 1.6); c.strokeStyle = '#59606B'; c.lineWidth = 0.07; c.stroke(); c.strokeStyle = '#D5DAE0'; c.lineWidth = 0.032; c.stroke();
  // изнанка — за спицами
  c.beginPath(); c.ellipse(0, 0.88, 0.92, 0.1, 0, 0, Math.PI * 2); c.fillStyle = '#8E3A3A'; c.fill();
  const X = [-0.95, -0.52, -0.17, 0.17, 0.52, 0.95];
  for (let k = 0; k < 5; k++) {
    const a = X[k], b = X[k + 1], cv = (q) => q * 1.05;
    c.beginPath(); c.moveTo(0, 1.55); c.quadraticCurveTo(cv(a) * 0.86, 1.47, a, 0.85); c.quadraticCurveTo((a + b) / 2, 0.99, b, 0.85); c.quadraticCurveTo(cv(b) * 0.86, 1.47, 0, 1.55); c.closePath();
    c.fillStyle = k % 2 ? '#F7F3EA' : PAINT.umb; c.fill(); c.strokeStyle = PAINT.umbEdge; c.lineWidth = 0.022; c.stroke();
  }
  c.beginPath(); c.moveTo(-0.95, 0.85); c.quadraticCurveTo(-0.858, 1.47, 0, 1.55); c.quadraticCurveTo(0.858, 1.47, 0.95, 0.85); for (let k = 4; k >= 0; k--) c.quadraticCurveTo((X[k] + X[k + 1]) / 2, 0.99, X[k], 0.85);
  c.closePath(); c.fillStyle = lgr(c, 'um', -0.7, 1.5, 0.8, 0.9, [[0, 'rgba(255,255,255,.35)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(70,0,0,.3)']]); c.fill(); c.strokeStyle = '#9C3535'; c.lineWidth = 0.032; c.stroke();
  disc(c, 0, 1.58, 0.045, '#D9A441', '#8A6218', 0.018);
  hubcap(c, 0, 0, 0.075);
  c.restore();
}
// лыжа: стойка с раскосами, планка с загнутым носом (узел — в 0, 0)
function drawSki(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang || 0); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-0.28, -0.38); c.lineTo(0, 0); c.lineTo(0.32, -0.38); c.strokeStyle = '#59606B'; c.lineWidth = 0.1; c.stroke(); c.strokeStyle = '#D5DAE0'; c.lineWidth = 0.05; c.stroke();
  const p = (o) => { c.beginPath(); c.moveTo(-0.74, -0.45 + o); c.lineTo(0.82, -0.45 + o); c.quadraticCurveTo(1.06 - o * 0.6, -0.45 + o, 1.12 - o * 1.1, -0.22); };
  p(0); c.strokeStyle = '#17466E'; c.lineWidth = 0.165; c.stroke(); c.strokeStyle = PAINT.ski; c.lineWidth = 0.11; c.stroke();
  p(0.022); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.022; c.stroke();
  c.beginPath(); c.moveTo(-0.6, -0.5); c.lineTo(0.8, -0.5); c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 0.022; c.stroke();
  c.beginPath(); c.moveTo(-0.62, -0.45); c.lineTo(-0.5, -0.45); c.moveTo(0.52, -0.45); c.lineTo(0.64, -0.45); c.strokeStyle = PAINT.cab; c.lineWidth = 0.11; c.lineCap = 'butt'; c.stroke();
  for (const q of [-0.28, 0.32]) { rrect(c, q - 0.09, -0.41, 0.18, 0.07, 0.03); c.fillStyle = '#8A919C'; c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.018; c.stroke(); }
  hubcap(c, 0, 0, 0.085);
  c.restore();
}
// поплавок: спасательный круг с верёвкой
function drawFloat(c, x, y) {
  const R = PHYS.floatR, r = R * 0.46;
  c.save(); c.translate(x, y);
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + 0.2, b = a + Math.PI / 4;
    c.beginPath(); c.arc(0, 0, R, a, b); c.arc(0, 0, r, b, a, true); c.closePath(); c.fillStyle = k % 2 ? '#FBFAF6' : PAINT.buoy; c.fill();
  }
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.arc(0, 0, r, 0, Math.PI * 2, true);
  c.fillStyle = rgr(c, 'fl', 0, 0, r, 0, 0, R, [[0, 'rgba(90,35,0,.38)'], [0.42, 'rgba(255,255,255,.35)'], [0.6, 'rgba(255,255,255,.12)'], [1, 'rgba(90,35,0,.36)']]); c.fill();
  disc(c, 0, 0, R, null, '#9A4517', 0.03); disc(c, 0, 0, r, null, '#9A4517', 0.026);
  c.beginPath(); c.arc(-0.02, 0.03, (R + r) / 2 + 0.05, 1.9, 2.9); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.034; c.lineCap = 'round'; c.stroke();
  c.restore();
}
// лебёдка: щёки, барабан с витками троса, рукоять
function drawWinch(c, x, y, on, t) {
  c.save(); c.translate(x, y);
  rrect(c, -0.28, -0.26, 0.56, 0.52, 0.09); solid(c, PAINT.cab, 0.26, '#A87410', 0.032);
  disc(c, 0, 0, 0.2, '#6A717C', '#3E444D', 0.024);
  const a0 = on ? -(t || 0) * 7 : 0.4;
  c.lineWidth = 0.028;
  for (const [R, col] of [[0.168, '#8A6A3C'], [0.135, '#C9A468'], [0.102, '#8A6A3C']]) { c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.strokeStyle = col; c.stroke(); }
  c.beginPath(); for (let k = 0; k < 3; k++) { const a = a0 + k * Math.PI * 2 / 3; c.moveTo(Math.cos(a) * 0.08, Math.sin(a) * 0.08); c.lineTo(Math.cos(a) * 0.185, Math.sin(a) * 0.185); } c.strokeStyle = '#D5DAE0'; c.lineWidth = 0.032; c.lineCap = 'round'; c.stroke();
  for (const sx of [-0.225, 0.225]) for (const sy of [-0.205, 0.205]) rivet(c, sx, sy, 0.024);
  hubcap(c, 0, 0, 0.075);
  c.restore();
}
// серво: корпус-шестерня в узле и стрелка — в какую сторону поворачивает (d: 0 против часовой, 1 по часовой)
function drawServo(c, x, y, d, on) {
  c.save(); c.translate(x, y);
  gearPath(c, 10, 0.205, 0.265); c.fillStyle = '#55677E'; c.fill(); c.fillStyle = lgr(c, 'sv', 0, 0.26, 0, -0.26, GLOSS); c.fill(); c.strokeStyle = '#26303C'; c.lineWidth = 0.028; c.lineJoin = 'round'; c.stroke();
  disc(c, 0, 0, 0.145, on ? '#F2B630' : '#C5CAD1', on ? '#A87410' : '#59606B', 0.024); disc(c, -0.02, 0.028, 0.085, on ? '#FFE08A' : '#EEF1F4');
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; disc(c, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.018, '#59606B'); }
  disc(c, 0, 0, 0.04, '#3E444D');
  // стрелка по дуге
  const s = d ? -1 : 1, a0 = s > 0 ? -0.5 : 0.5 + Math.PI, a1 = a0 + s * 1.2, R = 0.36, ex = Math.cos(a1) * R, ey = Math.sin(a1) * R, tx = -Math.sin(a1) * s, ty = Math.cos(a1) * s;
  const head = () => { c.beginPath(); c.moveTo(ex + tx * 0.14, ey + ty * 0.14); c.lineTo(ex - ty * 0.095 - tx * 0.02, ey + tx * 0.095 - ty * 0.02); c.lineTo(ex + ty * 0.095 - tx * 0.02, ey - tx * 0.095 - ty * 0.02); c.closePath(); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.arc(0, 0, R, a0, a1, s < 0); c.strokeStyle = '#8A6218'; c.lineWidth = 0.095; c.stroke(); head(); c.lineWidth = 0.035; c.stroke();
  c.beginPath(); c.arc(0, 0, R, a0, a1, s < 0); c.strokeStyle = on ? '#FFD75A' : PAINT.cab; c.lineWidth = 0.058; c.stroke(); head(); c.fillStyle = on ? '#FFD75A' : PAINT.cab; c.fill();
  c.restore();
}
// датчик: камера с линзой; значок вида (стена, обрыв, полёт, метка); сработал — линза зелёная и виден луч
function drawSensor(c, x, y, d, on, guide) {
  c.save(); c.translate(x, y);
  const ray = () => {
    c.strokeStyle = on ? 'rgba(90,208,106,.25)' : 'rgba(90,208,106,.12)'; c.lineWidth = 0.14; c.stroke();
    c.strokeStyle = on ? 'rgba(90,208,106,.95)' : 'rgba(90,208,106,.5)'; c.lineWidth = 0.045; c.setLineDash(on ? [] : [0.12, 0.1]); c.stroke(); c.setLineDash([]);
  };
  if (d === 0 && (on || guide)) { c.beginPath(); c.moveTo(0.2, 0); c.lineTo(PHYS.sensorL, 0); ray(); }   // луч вперёд
  if (d === 1 && (on || guide)) { c.beginPath(); c.moveTo(0.2, 0); c.lineTo(0.8, -0.2); c.lineTo(0.8, -PHYS.cliffL); ray(); }   // луч вниз впереди
  rrect(c, -0.23, -0.19, 0.44, 0.38, 0.08); solid(c, '#3A3F47', 0.19, '#14161A', 0.028);
  rrect(c, -0.17, 0.17, 0.12, 0.06, 0.02); c.fillStyle = PAINT.beam; c.fill(); c.strokeStyle = '#7E211B'; c.lineWidth = 0.018; c.stroke();
  disc(c, 0.02, 0, 0.15, '#A7AEB8', '#59606B', 0.02); disc(c, 0.02, 0, 0.122, on ? '#3DB554' : '#2F68B0');
  disc(c, -0.02, 0.05, 0.05, 'rgba(255,255,255,.28)');
  disc(c, -0.175, 0.115, 0.022, on ? '#7CF08E' : '#7A2A26');
  c.strokeStyle = '#FFFFFF'; c.lineWidth = 0.034; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  if (d === 0) { c.moveTo(0.085, -0.07); c.lineTo(0.085, 0.07); c.moveTo(-0.055, 0); c.lineTo(0.04, 0); c.moveTo(0.01, 0.03); c.lineTo(0.04, 0); c.lineTo(0.01, -0.03); }
  else if (d === 1) { c.moveTo(-0.06, 0.05); c.lineTo(0.02, 0.05); c.lineTo(0.02, -0.07); c.moveTo(-0.015, -0.035); c.lineTo(0.02, -0.07); c.lineTo(0.055, -0.035); }
  else if (d === 2) { c.moveTo(0.02, -0.07); c.lineTo(0.02, 0.06); c.moveTo(-0.02, 0.02); c.lineTo(0.02, 0.065); c.lineTo(0.06, 0.02); }
  c.stroke();
  if (d === 3) { rrect(c, -0.06, -0.032, 0.16, 0.064, 0.015); c.fillStyle = PAINT.cab; c.fill(); }
  c.restore();
}
// магнит: стальной сердечник в медной обмотке; включён и тянет — синее свечение и дуги
function drawMagnet(c, x, y, on) {
  c.save(); c.translate(x, y);
  if (on) {
    disc(c, 0, 0, 0.48, rgr(c, 'mgl', 0, 0, 0.12, 0, 0, 0.48, [[0, 'rgba(95,150,255,.6)'], [1, 'rgba(95,150,255,0)']]));
    c.strokeStyle = 'rgba(95,150,255,.75)'; c.lineWidth = 0.028; c.lineCap = 'round';
    for (const s of [0, Math.PI]) { c.beginPath(); c.arc(0, 0, 0.38, s - 0.55, s + 0.55); c.stroke(); }
  }
  for (const s of [1, -1]) { rrect(c, -0.27, s > 0 ? 0.17 : -0.26, 0.54, 0.09, 0.025); c.fillStyle = s > 0 ? '#C3D0E0' : '#7F93AD'; c.fill(); c.strokeStyle = '#3F5470'; c.lineWidth = 0.024; c.stroke(); }
  rrect(c, -0.22, -0.18, 0.44, 0.36, 0.05); c.fillStyle = lgr(c, 'mgc', -0.22, 0, 0.22, 0, [[0, '#8A4E1C'], [0.3, '#E09A5A'], [0.6, '#C27A38'], [1, '#74400F']]); c.fill(); c.strokeStyle = '#5E3410'; c.lineWidth = 0.024; c.stroke();
  c.beginPath(); for (let k = -0.13; k <= 0.14; k += 0.052) { c.moveTo(-0.21, k - 0.008); c.lineTo(0.21, k + 0.008); } c.strokeStyle = 'rgba(80,42,10,.55)'; c.lineWidth = 0.016; c.stroke();
  disc(c, 0, 0, 0.105, on ? '#6E9CF5' : '#9DB2CC', '#3F5470', 0.026); disc(c, -0.025, 0.03, 0.045, on ? '#E3EDFF' : '#E6EDF5');
  c.restore();
}
// батарея: корпус с плюсом, окошко — сколько заряда (k — доля, null — полная)
function drawBattery(c, x, y, k) {
  c.save(); c.translate(x, y);
  rrect(c, -0.07, 0.22, 0.14, 0.09, 0.025); metal(c, 0.31, 0.02);
  rrect(c, -0.19, -0.28, 0.38, 0.52, 0.07); solid(c, '#33383F', 0.28, '#111316', 0.028);
  rrect(c, -0.19, 0.12, 0.38, 0.12, 0.06); c.fillStyle = '#D9A441'; c.fill(); c.strokeStyle = '#111316'; c.lineWidth = 0.022; c.stroke();
  const f = k == null ? 1 : clamp(k, 0, 1), n = Math.ceil(f * 4 - 0.02);
  for (let i = 0; i < 4; i++) { rrect(c, -0.115, -0.225 + i * 0.08, 0.23, 0.058, 0.014); c.fillStyle = i < n ? (f > 0.25 ? '#5AD06A' : '#F0703A') : '#15181B'; c.fill(); }
  c.beginPath(); c.moveTo(-0.035, 0.18); c.lineTo(0.035, 0.18); c.moveTo(0, 0.145); c.lineTo(0, 0.215); c.strokeStyle = '#3A2A08'; c.lineWidth = 0.026; c.lineCap = 'round'; c.stroke();
  c.beginPath(); c.moveTo(-0.15, 0.06); c.lineTo(-0.15, -0.21); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.02; c.stroke();
  c.restore();
}
// клешня: две губки с зубцами; closed — сжаты
function drawClaw(c, x, y, closed) {
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
  const o = closed ? 0.13 : 0.26;
  for (const s of [1, -1]) {
    const jaw = () => { c.beginPath(); c.moveTo(0, s * 0.06); c.quadraticCurveTo(o + 0.14, s * 0.05, o + 0.02, s * 0.36); };
    jaw(); c.strokeStyle = '#7A3711'; c.lineWidth = 0.135; c.stroke(); c.strokeStyle = PAINT.rocket; c.lineWidth = 0.088; c.stroke();
    c.beginPath(); c.moveTo(0.04, s * 0.06 + 0.015); c.quadraticCurveTo(o + 0.13, s * 0.05 + 0.015, o + 0.02, s * 0.33); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.02; c.stroke();
    c.beginPath(); c.moveTo(o + 0.075, s * 0.33); c.lineTo(o - 0.035, s * 0.3); c.lineTo(o - 0.005, s * 0.45); c.closePath(); c.fillStyle = '#D5DAE0'; c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.024; c.stroke();   // коготь
    hubcap(c, o * 0.62 + 0.02, s * 0.105, 0.034);
  }
  disc(c, 0, 0, 0.13, '#A7AEB8', '#59606B', 0.028); hubcap(c, 0, 0, 0.082);
  c.restore();
}
// поршень: цилиндр от основания a на половину длины, полированный шток, резиновая подушка в b
function drawPiston(c, a, b, L) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 0.05) return;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), cl = (L || d) / 2;
  c.save(); c.translate(a[0], a[1]); c.rotate(ang);
  c.beginPath(); c.rect(cl - 0.1, -0.062, d - cl + 0.1, 0.124); c.fillStyle = lgr(c, 'pr', 0, 0.062, 0, -0.062, [[0, '#FFFFFF'], [0.4, '#D5DAE0'], [1, '#8A919C']]); c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.024; c.stroke();
  rrect(c, -0.07, -0.155, cl + 0.07, 0.31, 0.07); solid(c, '#3E7CC9', 0.155, '#204A80', 0.03);
  for (const q of [0.1, cl - 0.1]) { rrect(c, q - 0.04, -0.175, 0.08, 0.35, 0.025); c.fillStyle = lgr(c, 'pk', 0, 0.175, 0, -0.175, METAL); c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.02; c.stroke(); }
  if (cl > 0.5) { c.beginPath(); c.moveTo(0.2, 0.085); c.lineTo(cl - 0.2, 0.085); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.028; c.lineCap = 'round'; c.stroke(); }
  rrect(c, d - 0.1, -0.22, 0.17, 0.44, 0.05); solid(c, '#33383F', 0.22, '#111316', 0.024);
  c.fillStyle = PAINT.cab; c.fillRect(d - 0.075, -0.15, 0.045, 0.3);
  hubcap(c, 0, 0, 0.08);
  c.restore();
}
// сцепка: кованый крюк в узле
function drawHitch(c, x, y) {
  c.save(); c.translate(x, y); c.lineCap = 'round';
  c.beginPath(); c.arc(-0.14, 0, 0.115, 0.25 * Math.PI, 1.75 * Math.PI);
  c.strokeStyle = '#3E444D'; c.lineWidth = 0.11; c.stroke(); c.strokeStyle = '#B9C0C9'; c.lineWidth = 0.062; c.stroke();
  c.beginPath(); c.arc(-0.14, 0.008, 0.125, 0.4 * Math.PI, 0.95 * Math.PI); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.02; c.stroke();
  hubcap(c, 0, 0, 0.105);
  c.restore();
}
// крыло: профиль с нервюрами и красной законцовкой
function drawWing(c, x, y) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-1, 0.01); c.quadraticCurveTo(-0.6, 0.19, 0.1, 0.14); c.quadraticCurveTo(0.84, 0.08, 1, -0.02); c.quadraticCurveTo(0, -0.1, -1, 0.01); c.closePath();
  c.save(); c.clip(); c.fillStyle = PAINT.wing; c.fillRect(-1, -0.12, 2, 0.3); c.fillStyle = PAINT.beam; c.fillRect(0.72, -0.12, 0.3, 0.3); c.fillStyle = '#F7F3EA'; c.fillRect(0.64, -0.12, 0.08, 0.3);
  c.fillStyle = lgr(c, 'wg', 0, 0.16, 0, -0.08, [[0, 'rgba(255,255,255,.55)'], [0.5, 'rgba(255,255,255,.05)'], [1, 'rgba(20,50,80,.35)']]); c.fillRect(-1, -0.12, 2, 0.3); c.restore();
  c.strokeStyle = '#3F6E90'; c.lineWidth = 0.028; c.lineJoin = 'round'; c.stroke();
  c.beginPath(); for (const q of [-0.62, -0.32, 0.32, 0.54]) { c.moveTo(q, 0.12 - Math.abs(q) * 0.02); c.lineTo(q, -0.045); } c.strokeStyle = 'rgba(63,110,144,.5)'; c.lineWidth = 0.02; c.stroke();
  hubcap(c, 0, 0.03, 0.065);
  c.restore();
}
function drawBalloon(c, ax, ay, bx, by, i) {
  c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2 + 0.1, (ay + by) / 2, bx, by - 0.45);
  c.strokeStyle = THEME_DARK ? 'rgba(220,225,232,.6)' : 'rgba(43,45,49,.55)'; c.lineWidth = 0.025; c.stroke();
  const col = PAINT.balloons[i % PAINT.balloons.length];
  c.save(); c.translate(bx, by);
  c.beginPath(); c.moveTo(-0.07, -0.52); c.lineTo(0.07, -0.52); c.lineTo(0.015, -0.43); c.lineTo(-0.015, -0.43); c.closePath(); c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; c.fill();
  c.beginPath(); c.moveTo(0, -0.46); c.bezierCurveTo(-0.24, -0.36, -0.4, -0.12, -0.37, 0.12); c.bezierCurveTo(-0.34, 0.34, -0.18, 0.45, 0, 0.45); c.bezierCurveTo(0.18, 0.45, 0.34, 0.34, 0.37, 0.12); c.bezierCurveTo(0.4, -0.12, 0.24, -0.36, 0, -0.46); c.closePath();
  c.fillStyle = col; c.fill();
  c.fillStyle = rgr(c, 'bl', -0.14, 0.2, 0.03, 0, 0, 0.5, [[0, 'rgba(255,255,255,.6)'], [0.3, 'rgba(255,255,255,.14)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.28)']]); c.fill();
  c.beginPath(); c.ellipse(-0.16, 0.22, 0.05, 0.1, -0.5, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill();
  c.restore();
}

// ---------- прицеп и грузы ----------
// прицеп (без колёс) по геометрии trailerGeom: дышло, платформа, стойки
function drawTrailer(c, g) {
  drawBeam(c, g.bar[0], g.bar[1], '#AEB5BF', '#59606B');
  for (const px of [g.x0 + TRL.postW, g.x1 - TRL.postW]) drawBeam(c, [px, g.by], [px, g.by + TRL.bedT + TRL.post]);
  c.save(); c.translate(0, g.by);
  rrect(c, g.x0, -TRL.bedT, g.len, TRL.bedT * 2, 0.05); solid(c, PAINT.plate, TRL.bedT, '#234877', 0.03);
  c.beginPath(); c.moveTo(g.x0 + 0.06, 0.055); c.lineTo(g.x1 - 0.06, 0.055); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.02; c.stroke();
  for (let x = g.x0 + 0.3; x < g.x1 - 0.1; x += 0.6) rivet(c, x, -0.01, 0.034);
  rrect(c, g.x0 - 0.03, -0.07, 0.07, 0.12, 0.02); c.fillStyle = PAINT.beam; c.fill(); c.strokeStyle = '#7E211B'; c.lineWidth = 0.018; c.stroke();   // стоп-сигнал
  c.restore();
  hubcap(c, g.hx, g.hy, 0.09);
}
// груз: ящик, стекло (kind 'glass'; broke — с трещинами) или мяч ('ball')
function drawCrate(c, x, y, ang, ghost, kind, broke) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  if (ghost) c.globalAlpha *= 0.5;
  if (kind === 'ball') {
    const R = BALL_R;
    disc(c, 0, 0, R, PAINT.ball);
    c.beginPath(); c.moveTo(-R, 0); c.lineTo(R, 0); c.moveTo(0, -R); c.lineTo(0, R);
    c.moveTo(-R * 0.7, -R * 0.7); c.quadraticCurveTo(0, 0, -R * 0.7, R * 0.7); c.moveTo(R * 0.7, -R * 0.7); c.quadraticCurveTo(0, 0, R * 0.7, R * 0.7);
    c.strokeStyle = '#6E3510'; c.lineWidth = 0.028; c.stroke();
    c.rotate(-(ang || 0));   // свет не крутится вместе с мячом
    disc(c, 0, 0, R, rgr(c, 'ba', -R * 0.35, R * 0.4, 0.02, 0, 0, R, [[0, 'rgba(255,255,255,.5)'], [0.45, 'rgba(255,255,255,.03)'], [1, 'rgba(70,25,0,.42)']]), '#8A4212', 0.034);
    c.restore(); return;
  }
  if (kind === 'glass') {
    rrect(c, -0.38, -0.38, 0.76, 0.76, 0.1);
    c.fillStyle = lgr(c, 'gls', -0.38, 0.38, 0.38, -0.38, [[0, 'rgba(225,244,253,.8)'], [0.5, 'rgba(150,205,235,.5)'], [1, 'rgba(95,165,210,.62)']]); c.fill(); c.strokeStyle = '#3F82AC'; c.lineWidth = 0.04; c.stroke();
    rrect(c, -0.3, -0.3, 0.6, 0.6, 0.06); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.022; c.stroke();
    c.beginPath(); c.moveTo(-0.24, 0.06); c.lineTo(0.02, 0.32); c.lineTo(0.12, 0.32); c.lineTo(-0.24, -0.04); c.closePath(); c.moveTo(-0.24, -0.1); c.lineTo(0.18, 0.32); c.lineTo(0.21, 0.32); c.lineTo(-0.24, -0.13); c.closePath(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
    if (broke) {
      c.beginPath(); c.moveTo(0.05, 0.38); c.lineTo(-0.05, 0.1); c.lineTo(0.12, -0.05); c.lineTo(0.02, -0.38);
      c.moveTo(-0.05, 0.1); c.lineTo(-0.38, 0.02); c.moveTo(0.12, -0.05); c.lineTo(0.38, -0.12); c.moveTo(0.12, -0.05); c.lineTo(0.3, 0.2);
      c.strokeStyle = '#2C6286'; c.lineWidth = 0.032; c.stroke();
    }
    c.restore(); return;
  }
  // ящик: доски, рама с раскосом, гвозди
  rrect(c, -0.38, -0.38, 0.76, 0.76, 0.045); solid(c, PAINT.crate, 0.38, '#6E4A20', 0.034);
  c.beginPath(); for (const q of [-0.13, 0.13]) { c.moveTo(-0.27, q); c.lineTo(0.27, q); } c.strokeStyle = 'rgba(90,55,20,.45)'; c.lineWidth = 0.022; c.stroke();
  c.lineCap = 'butt'; c.beginPath(); c.moveTo(-0.25, -0.25); c.lineTo(0.25, 0.25); c.strokeStyle = '#7A5426'; c.lineWidth = 0.15; c.stroke(); c.strokeStyle = '#DDB077'; c.lineWidth = 0.11; c.stroke();
  c.beginPath(); c.rect(-0.31, -0.31, 0.62, 0.62); c.strokeStyle = '#7A5426'; c.lineWidth = 0.13; c.stroke(); c.strokeStyle = '#DDB077'; c.lineWidth = 0.095; c.stroke();
  c.beginPath(); c.moveTo(-0.34, 0.345); c.lineTo(0.34, 0.345); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.02; c.stroke();
  for (const sx of [-0.31, 0.31]) for (const sy of [-0.31, 0.31]) disc(c, sx, sy, 0.022, '#5A3D18');
  c.restore();
}
function drawDrop(c, x, y, ang, ghost) { c.save(); c.translate(x, y); c.rotate(ang || 0); c.scale(0.84, 0.84); drawCrate(c, 0, 0, 0, ghost); c.restore(); }
// ящик из стопки на дороге (доски поперёк)
function drawBox(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  rrect(c, -0.38, -0.38, 0.76, 0.76, 0.045); solid(c, PAINT.wood, 0.38, '#5F3F1B', 0.034);
  c.beginPath(); for (const q of [-0.13, 0.13]) { c.moveTo(-0.38, q); c.lineTo(0.38, q); } c.strokeStyle = 'rgba(60,35,10,.55)'; c.lineWidth = 0.028; c.stroke();
  for (const sx of [-0.25, 0.25]) { c.beginPath(); c.moveTo(sx, -0.37); c.lineTo(sx, 0.37); c.lineCap = 'butt'; c.strokeStyle = '#6E4A20'; c.lineWidth = 0.13; c.stroke(); c.strokeStyle = '#CF9C5E'; c.lineWidth = 0.095; c.stroke(); for (const q of [-0.25, 0, 0.25]) disc(c, sx, q, 0.02, '#4A3112'); }
  c.restore();
}
// колба с зелёным раствором (x, y — центр тела)
function drawFlask(c, x, y, ang) {
  const X = G && WX[curLv().w]; if (X && X.look.item) { X.look.item(c, x, y, ang); return; }   // в мирах с шестого груз свой
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  const body = () => { c.beginPath(); c.moveTo(-0.07, 0.33); c.lineTo(-0.07, 0.1); c.lineTo(-0.21, -0.26); c.quadraticCurveTo(-0.22, -0.35, -0.13, -0.35); c.lineTo(0.13, -0.35); c.quadraticCurveTo(0.22, -0.35, 0.21, -0.26); c.lineTo(0.07, 0.1); c.lineTo(0.07, 0.33); c.closePath(); };
  body();
  c.fillStyle = 'rgba(215,238,250,.6)'; c.fill();
  c.save(); c.clip(); c.fillStyle = lgr(c, 'fk', 0, -0.05, 0, -0.35, [[0, '#8CEB97'], [1, '#33A848']]); c.fillRect(-0.25, -0.4, 0.5, 0.33);
  c.beginPath(); c.ellipse(0, -0.07, 0.16, 0.025, 0, 0, Math.PI * 2); c.fillStyle = '#B9F5C0'; c.fill();
  disc(c, -0.05, -0.2, 0.028, 'rgba(255,255,255,.7)'); disc(c, 0.06, -0.14, 0.018, 'rgba(255,255,255,.7)'); disc(c, 0.03, -0.27, 0.02, 'rgba(255,255,255,.55)'); c.restore();
  body(); c.strokeStyle = '#3F82AC'; c.lineWidth = 0.03; c.lineJoin = 'round'; c.stroke();
  c.beginPath(); c.moveTo(-0.045, 0.22); c.lineTo(-0.045, 0.09); c.lineTo(-0.13, -0.14); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.024; c.lineCap = 'round'; c.stroke();
  rrect(c, -0.095, 0.29, 0.19, 0.09, 0.025); c.fillStyle = '#C08A4E'; c.fill(); c.strokeStyle = '#6E4A20'; c.lineWidth = 0.022; c.stroke();
  c.restore();
}

// ---------- мишень, звезда, флаг ----------
function drawTarget(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  rrect(c, -0.12, -1.2, 0.24, 1.9, 0.05); c.fillStyle = lgr(c, 'tgp', -0.12, 0, 0.12, 0, [[0, '#D2AC78'], [0.5, '#B58A55'], [1, '#8A6334']]); c.fill(); c.strokeStyle = '#6E4A20'; c.lineWidth = 0.028; c.stroke();
  c.save(); c.translate(0, 0.75);
  disc(c, 0, 0, 0.47, '#F7F3EA', '#8E2822', 0.045); disc(c, 0, 0, 0.36, '#D9443A'); disc(c, 0, 0, 0.255, '#F7F3EA'); disc(c, 0, 0, 0.15, '#D9443A'); disc(c, 0, 0, 0.05, '#F2B630');
  disc(c, 0, 0, 0.47, rgr(c, 'tg', -0.15, 0.2, 0.05, 0, 0, 0.47, [[0, 'rgba(255,255,255,.35)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(60,0,0,.2)']]));
  c.restore(); c.restore();
}
function starPath(c, x, y, R, rot) {
  c.beginPath();
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + rot + k * Math.PI / 5, r = k % 2 ? R * 0.48 : R; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.closePath();
}
function drawStar(c, x, y, t) {
  c.save(); c.translate(x, y + Math.sin(t * 2.4) * 0.08);
  disc(c, 0, 0, 0.85, rgr(c, 'stg', 0, 0, 0.2, 0, 0, 0.85, [[0, 'rgba(255,205,70,.45)'], [1, 'rgba(255,205,70,0)']]));
  const rot = Math.sin(t * 1.3) * 0.15;
  starPath(c, 0, 0, 0.44, rot); c.lineJoin = 'round'; c.strokeStyle = '#A87410'; c.lineWidth = 0.1; c.stroke();
  c.fillStyle = lgr(c, 'st', -0.2, 0.42, 0.2, -0.4, [[0, '#FFE48A'], [0.5, '#F7BE36'], [1, '#E09A17']]); c.fill();
  c.save(); c.rotate(rot); c.beginPath(); c.moveTo(-0.06, 0.24); c.lineTo(-0.13, 0.09); c.lineTo(-0.26, 0.07); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.05; c.lineCap = 'round'; c.stroke(); c.restore();
  c.restore();
}
// флаг: полотнище колышется, если передано время t
// флажок-чекпойнт: треугольный, синий; пройденный — зелёный
function drawCheck(c, x, y, t, on) {
  c.save(); c.translate(x, y);
  rrect(c, -0.16, -0.03, 0.32, 0.1, 0.03); c.fillStyle = '#7E8691'; c.fill(); c.strokeStyle = '#4A505A'; c.lineWidth = 0.022; c.stroke();
  const wv = (u) => (t == null ? 0.03 * Math.sin(u * 5) : 0.07 * u * Math.sin(u * 5 - t * 5));
  c.beginPath();
  for (let k = 0; k <= 8; k++) { const u = k / 8; c.lineTo(0.04 + u * 1.05, 2.55 - u * 0.36 + wv(u)); }
  for (let k = 8; k >= 0; k--) { const u = k / 8; c.lineTo(0.04 + u * 1.05, 1.83 + u * 0.36 + wv(u)); }
  c.closePath(); c.fillStyle = on ? '#2F9E5A' : '#3F87C4'; c.fill(); c.strokeStyle = on ? '#1D6B3B' : '#285E8E'; c.lineWidth = 0.03; c.lineJoin = 'round'; c.stroke();
  rrect(c, -0.04, 0, 0.08, 2.62, 0.03); c.fillStyle = '#C5CAD1'; c.fill(); c.strokeStyle = '#4A505A'; c.lineWidth = 0.02; c.stroke();
  disc(c, 0, 2.67, 0.07, '#F2B630', '#A87410', 0.02);
  c.restore();
}
function drawFlag(c, x, y, t) {
  c.save(); c.translate(x, y);
  rrect(c, -0.2, -0.03, 0.4, 0.12, 0.04); c.fillStyle = '#7E8691'; c.fill(); c.strokeStyle = '#4A505A'; c.lineWidth = 0.025; c.stroke();
  const w = 1.4, h = 0.86, n = 5, m = 3, wv = (u) => (t == null ? 0.05 * Math.sin(u * 5) : 0.09 * u * Math.sin(u * 5 - t * 5)), S = 3;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    c.beginPath();
    for (let k = 0; k <= S; k++) { const u = (i + k / S) / n; c.lineTo(0.05 + u * w, 3.2 - (j / m) * h + wv(u)); }
    for (let k = S; k >= 0; k--) { const u = (i + k / S) / n; c.lineTo(0.05 + u * w, 3.2 - ((j + 1) / m) * h + wv(u)); }
    c.closePath(); c.fillStyle = (i + j) % 2 ? '#2B2D31' : '#F7F3EA'; c.fill();
  }
  c.beginPath(); for (let k = 0; k <= 12; k++) c.lineTo(0.05 + k / 12 * w, 3.2 + wv(k / 12)); for (let k = 12; k >= 0; k--) c.lineTo(0.05 + k / 12 * w, 3.2 - h + wv(k / 12));
  c.closePath(); c.fillStyle = lgr(c, 'fg', 0, 0, 1.45, 0, [[0, 'rgba(0,0,0,.22)'], [0.25, 'rgba(255,255,255,.12)'], [0.55, 'rgba(0,0,0,.12)'], [0.8, 'rgba(255,255,255,.1)'], [1, 'rgba(0,0,0,.1)']]); c.fill(); c.strokeStyle = '#2B2D31'; c.lineWidth = 0.028; c.lineJoin = 'round'; c.stroke();
  rrect(c, -0.05, 0, 0.1, 3.32, 0.04); c.fillStyle = lgr(c, 'fp', -0.05, 0, 0.05, 0, METAL); c.fill(); c.strokeStyle = '#4A505A'; c.lineWidth = 0.022; c.stroke();
  disc(c, 0, 3.38, 0.09, '#F2B630', '#A87410', 0.024); disc(c, -0.025, 3.41, 0.028, '#FFF3C4');
  c.restore();
}
