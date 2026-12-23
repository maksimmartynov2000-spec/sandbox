// Джунгли (девятый мир): рисунок. Туман и пирамида вдали, стволы с лианами, папоротники и камни с узором; шипы, болото, мох, каменные идолы, обезьяны, кольца на лианах, подвесной мост, валун.
COLX[9] = {
  light: Object.assign({}, COL.light, { bg: '#CFE8CF', ground: '#A77C4F', groundTop: '#4E8B3A', groundDeep: '#8E6640', cave: '#2F3A28', far: '#7FB089', far2: '#A8CDAA', w0: '#BFE6DA', w1: '#F4F3CC', rock: '#8F9A82', rockEdge: '#4C5744', smoke: 'rgba(110,100,70,.32)' }),
  dark: Object.assign({}, COL.dark, { bg: '#0F1F1C', ground: '#4A3A2A', groundTop: '#3E7038', groundDeep: '#3A2D20', cave: '#0C1410', far: '#1F4038', far2: '#17322D', w0: '#0A1720', w1: '#1D3F38', rock: '#57624F', rockEdge: '#1F271C', smoke: 'rgba(150,170,140,.14)' })
};
const JUN_L = ['#3F8F47', '#57A64D', '#2F7A45', '#6FB84F'], JUN_D = ['#22563A', '#2C6640', '#1A4632', '#35733F'];
// лист папоротника: из точки, длина l, угол a
function fern(c, x, y, l, a, col) {
  const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, mx = x + Math.cos(a) * l * 0.55, my = y + Math.sin(a) * l * 0.55 + l * 0.22, nx = -Math.sin(a) * l * 0.13, ny = Math.cos(a) * l * 0.13;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx + nx, my + ny, ex, ey); c.quadraticCurveTo(mx - nx, my - ny, x, y); c.closePath(); c.fillStyle = col; c.fill();
}
function drawJunBack(c, cam, base) {
  const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, THEME_COL.w0); g.addColorStop(1, THEME_COL.w1); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  const t = reduceMotion() ? 0 : performance.now() / 1000, s = cam.s * 0.6, D = THEME_DARK, P = D ? JUN_D : JUN_L;
  // лучи солнца (луна ночью)
  if (D) { const mx = VW * 0.76, my = VH * 0.16; const q = c.createRadialGradient(mx, my, 0, mx, my, 5 * s); q.addColorStop(0, 'rgba(230,240,210,.28)'); q.addColorStop(1, 'rgba(230,240,210,0)'); c.fillStyle = q; c.fillRect(mx - 5 * s, my - 5 * s, 10 * s, 10 * s); c.beginPath(); c.arc(mx, my, 1.1 * s, 0, 7); c.fillStyle = '#E9F0D2'; c.fill(); }
  else for (let k = 0; k < 5; k++) { const x = VW * (0.1 + k * 0.22) + Math.sin(t * 0.15 + k) * 12 + (cam.ox * 0.03) % 40, w = (1.2 + hash1(k + 5) * 1.6) * s; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.lineTo(x + w * 2 - VH * 0.35, VH); c.lineTo(x - w - VH * 0.35, VH); c.closePath(); const q = c.createLinearGradient(0, 0, 0, VH); q.addColorStop(0, 'rgba(255,255,235,.5)'); q.addColorStop(1, 'rgba(255,255,235,0)'); c.fillStyle = q; c.fill(); }
  // ступенчатая пирамида и холмы вдали
  { const k = 0.06, st = 34, off = cam.ox * k;
    c.fillStyle = THEME_COL.far2; c.beginPath(); c.moveTo(0, VH); for (let x = 0; x <= VW + 12; x += 12) { const u = (x - off) / s; c.lineTo(x, base - (2.6 + 1.1 * Math.sin(u * 0.23) + 0.6 * Math.sin(u * 0.61 + 1)) * s); } c.lineTo(VW, VH); c.fill();
    for (let n = Math.floor(-off / (st * s)) - 1; n * st * s + off < VW + 20 * s; n++) {
      const x = n * st * s + off + hash1(n + 7) * 9 * s, w = (6.5 + 2 * hash1(n + 3)) * s, h = 1.15 * s, y = base - 1.2 * s; c.fillStyle = D ? '#28493F' : '#93BC95';
      for (let i = 0; i < 5; i++) c.fillRect(x - w * (1 - i * 0.18), y - h * (i + 1), w * 2 * (1 - i * 0.18), h + 1);
      c.fillRect(x - w * 0.17, y - h * 6, w * 0.34, h + 1); c.fillRect(x - w * 0.22, y - h * 6.25, w * 0.44, h * 0.3); c.fillStyle = THEME_COL.far2; c.fillRect(x - w * 0.055, y - h * 5.7, w * 0.11, h * 0.75);
      c.fillStyle = D ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(x - w * 0.13, y); c.lineTo(x - w * 0.08, y - h * 5); c.lineTo(x + w * 0.08, y - h * 5); c.lineTo(x + w * 0.13, y); c.closePath(); c.fill();
    }
  }
  // дальние деревья: стволы и кроны
  for (const [k, st, y0, hh, al] of [[0.12, 5.5, 0.4, 9, 0.55], [0.24, 8.5, 0.6, 12, 0.8]]) {
    const off = cam.ox * k; c.globalAlpha = al;
    for (let n = Math.floor(-off / (st * s)) - 2; n * st * s + off < VW + 9 * s; n++) {
      const q = hash1(n * 3 + st), q2 = hash1(n * 7 + 2), x = n * st * s + off + q * 3 * s, y = base + y0 * s, h = (hh * (0.7 + 0.5 * q)) * s, w = (0.22 + 0.16 * q2) * s * (st / 5.5), lean = (q2 - 0.5) * 1.6 * s;
      c.strokeStyle = D ? '#2A4034' : (st > 6 ? '#6E7F55' : THEME_COL.far); c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + s); c.quadraticCurveTo(x + lean, y - h * 0.5, x + lean * 0.6, y - h); c.stroke();
      c.fillStyle = P[(Math.abs(n) + (st > 6 ? 1 : 0)) % 4]; const cx = x + lean * 0.6, cy = y - h;
      if (q2 > 0.45) for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.02 + i * 0.16), l = (2.3 + 0.7 * hash1(n + i)) * s * (st / 7), ex = cx + Math.cos(a) * l, ey = cy + Math.sin(a) * l * 0.55 + l * 0.38; c.beginPath(); c.moveTo(cx, cy); c.quadraticCurveTo(cx + Math.cos(a) * l * 0.6, cy + Math.sin(a) * l * 0.75 - l * 0.05, ex, ey); c.quadraticCurveTo(cx + Math.cos(a) * l * 0.45, cy + Math.sin(a) * l * 0.3, cx, cy + 0.12 * s); c.closePath(); c.fill(); }
      else { const r = (1.3 + 0.5 * q) * s * (st / 7); for (const [dx, dy, k2] of [[0, 0, 1], [-0.95, 0.35, 0.72], [0.95, 0.3, 0.78]]) { c.beginPath(); c.arc(cx + r * dx, cy + r * dy, r * k2, 0, 7); c.fill(); } }
    }
    c.globalAlpha = 1;
    if (st < 6) { c.fillStyle = D ? 'rgba(60,110,95,.22)' : 'rgba(235,248,225,.38)'; c.fillRect(0, base - 3.4 * s, VW, VH); }   // туман
  }
  // кусты у самой дороги
  { const k = 0.36, st = 2.6, off = cam.ox * k; for (let n = Math.floor(-off / (st * s)) - 1; n * st * s + off < VW + 3 * s; n++) { const q = hash1(n + 77), x = n * st * s + off, r = (1.1 + q * 0.7) * s; c.fillStyle = P[(Math.abs(n * 3)) % 4]; c.globalAlpha = 0.9; c.beginPath(); c.arc(x, base + 0.9 * s, r, 0, 7); c.fill(); } c.globalAlpha = 1; const q = c.createLinearGradient(0, base + 0.9 * s, 0, base + 9 * s); q.addColorStop(0, P[2]); q.addColorStop(1, D ? '#0B1A17' : '#1E4A36'); c.fillStyle = q; c.fillRect(0, base + 0.9 * s, VW, VH); }
  // лианы сверху, светлячки ночью, бабочки днём
  for (let k = 0; k < 9; k++) { const w = VW + 120, x = ((hash1(k + 21) * w + cam.ox * 0.3) % w + w) % w - 60, l = VH * (0.08 + 0.2 * hash1(k + 31)), sw = Math.sin(t * 0.7 + k * 1.7) * 7; c.strokeStyle = P[k % 4]; c.lineWidth = Math.max(2, 0.12 * s); c.beginPath(); c.moveTo(x, -4); c.quadraticCurveTo(x + sw * 0.3, l * 0.6, x + sw, l); c.stroke(); c.fillStyle = P[(k + 1) % 4]; for (let i = 1; i < 5; i++) { const u = i / 5, px = x + sw * u * u, py = l * u; c.beginPath(); c.ellipse(px + (i % 2 ? 5 : -5), py, 6, 3, i % 2 ? 0.5 : -0.5, 0, 7); c.fill(); } }
  for (let k = 0; k < 8; k++) { const x = ((hash1(k + 61) * (VW + 60) + cam.ox * 0.45 + Math.sin(t * 0.6 + k * 2) * 30) % (VW + 60) + VW + 60) % (VW + 60) - 30, y = base - (1 + 6 * hash1(k + 71)) * s + Math.sin(t * 0.9 + k) * 14;
    if (D) { const q = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + k * 1.1)); c.fillStyle = `rgba(210,255,120,${(0.18 * q).toFixed(2)})`; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.fillStyle = `rgba(235,255,170,${q.toFixed(2)})`; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
    else if (k < 4) { const f = Math.abs(Math.sin(t * 7 + k)) * 0.8 + 0.2, cc = ['#F2A33A', '#4F8FE0', '#E46AA0', '#F5D24A'][k]; c.fillStyle = cc; for (const m of [-1, 1]) { c.beginPath(); c.ellipse(x + m * 4 * f, y, 4.5 * f, 5.5, m * 0.4, 0, 7); c.fill(); } c.fillStyle = '#4A3A28'; c.fillRect(x - 0.8, y - 4, 1.6, 8); } }
}
function drawJunDecor(c, tr, x0, x1) {
  const D = THEME_DARK, P = D ? JUN_D : JUN_L, busy = tr.busy9 || (tr.busy9 = [].concat(...['spiks', 'swamps', 'mosses'].map((k) => (tr[k] || []).map((q) => [q[0] - 0.8, q[1] + 0.8])), (tr.totems || []).map((q) => [q[0] - 1.5, q[0] + 2.2]), (tr.monks || []).map((q) => [q[0] - 2, q[0] + 2])));
  const free = (a, b) => !busy.some((q) => q[0] < b && q[1] > a);
  // корни и камни в земле
  c.strokeStyle = THEME_COL.groundDeep; c.lineCap = 'round'; c.lineWidth = 0.1; c.beginPath();
  for (let k = Math.floor(x0 / 2.3); k <= x1 / 2.3; k++) { const x = (k + hash1(k + 11) * 0.7) * 2.3, g = groundAt(tr, x), a = groundAt(tr, x + 0.6); if (g === null || a === null) continue; const y = Math.min(g, a) - 0.25, l = 0.7 + hash1(k + 12) * 1.8; c.moveTo(x, y); c.bezierCurveTo(x + 0.3, y - l * 0.3, x - 0.35, y - l * 0.6, x + 0.1 + hash1(k) * 0.4, y - l); c.moveTo(x + 0.03, y - l * 0.45); c.lineTo(x + 0.4, y - l * 0.75); } c.stroke();
  for (let k = Math.floor(x0 / 3.1); k <= x1 / 3.1; k++) { const x = (k + hash1(k + 31) * 0.8) * 3.1, g = groundAt(tr, x), a = groundAt(tr, x + 0.6), b = groundAt(tr, x - 0.6); if (g === null || a === null || b === null) continue; const y = Math.min(g, a, b) - 1.6 - hash1(k + 41) * 4, r = 0.2 + hash1(k + 51) * 0.22; rrect(c, x - r, y - r * 0.8, r * 2, r * 1.6, r * 0.3); c.fillStyle = THEME_COL.groundDeep; c.fill(); if (hash1(k + 57) > 0.5) { c.strokeStyle = THEME_COL.ground; c.lineWidth = 0.05; c.beginPath(); c.arc(x, y, r * 0.45, 0.5, 5.6); c.stroke(); } }
  // трава, папоротники, цветы, камни с узором
  c.lineCap = 'round';
  for (let k = Math.floor(x0 / 0.8); k <= x1 / 0.8; k++) { const q = hash1(k + 101), x = (k + q * 0.7) * 0.8, g = groundAt(tr, x); if (q < 0.35 || g === null || !free(x, x)) continue; c.strokeStyle = P[k & 3]; c.lineWidth = 0.055; c.beginPath(); for (const d of [-0.12, 0, 0.13]) { c.moveTo(x + d * 0.4, g - 0.03); c.lineTo(x + d, g + 0.16 + 0.14 * q); } c.stroke(); }
  for (let k = Math.floor(x0 / 5.3); k <= x1 / 5.3; k++) {
    const q = hash1(k + 23), x = (k + 0.2 + q * 0.6) * 5.3, g = groundAt(tr, x), a = groundAt(tr, x + 0.5), b = groundAt(tr, x - 0.5); if (g === null || a === null || b === null || Math.abs(a - b) > 0.3 || !free(x - 0.8, x + 0.8)) continue;
    if (q < 0.45) { for (let i = 0; i < 6; i++) fern(c, x, g - 0.04, 0.75 + 0.3 * hash1(k + i), Math.PI * (0.1 + i * 0.16), P[(i + k * 5 & 3)]); }
    else if (q < 0.62) { c.strokeStyle = P[2]; c.lineWidth = 0.06; c.beginPath(); c.moveTo(x, g); c.quadraticCurveTo(x + 0.1, g + 0.4, x, g + 0.75); c.stroke(); const cc = ['#E85D7A', '#F2A33A', '#B06AE0'][(k % 3 + 3) % 3]; for (let i = 0; i < 5; i++) { const an = i * 1.2566 + 0.3; c.beginPath(); c.ellipse(x + Math.cos(an) * 0.17, g + 0.8 + Math.sin(an) * 0.17, 0.15, 0.09, an, 0, 7); c.fillStyle = cc; c.fill(); } disc(c, x, g + 0.8, 0.09, '#FFE08A'); }
    else if (q > 0.86) { rrect(c, x - 0.45, g - 0.08, 0.9, 0.85, 0.16); solid(c, D ? '#5E6A56' : '#A3AD94', 0.42, THEME_COL.rockEdge, 0.04); c.strokeStyle = THEME_COL.rockEdge; c.lineWidth = 0.055; c.beginPath(); for (let i = 0; i <= 26; i++) { const an = i * 0.5, r = 0.025 + i * 0.0088; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * r, g + 0.36 + Math.sin(an) * r); } c.stroke(); c.beginPath(); c.moveTo(x - 0.44, g + 0.62); c.quadraticCurveTo(x, g + 0.98, x + 0.44, g + 0.62); c.lineWidth = 0.1; c.strokeStyle = P[1]; c.stroke(); }
  }
}
// ---------- участки ----------
function drawSpik(c, [x0, x1, y]) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.32)), w = (x1 - x0) / n; c.save(); c.fillStyle = THEME_COL.cave; c.fillRect(x0, y - 0.28, x1 - x0, 0.3);
  for (let k = 0; k < n; k++) { const x = x0 + (k + 0.5) * w, h = 0.52 + 0.16 * hash1(k + x0), d = (hash1(k * 3 + x0) - 0.5) * 0.12; c.beginPath(); c.moveTo(x - w * 0.36, y - 0.22); c.lineTo(x - w * 0.3 + d * 0.6, y + h * 0.62); c.lineTo(x + d, y + h); c.lineTo(x + w * 0.3 + d * 0.6, y + h * 0.62); c.lineTo(x + w * 0.36, y - 0.22); c.closePath(); solid(c, '#D9B061', w * 0.4, '#6B4A18', 0.028); c.beginPath(); c.moveTo(x - w * 0.3 + d * 0.6, y + h * 0.62); c.lineTo(x + d, y + h); c.lineTo(x + w * 0.3 + d * 0.6, y + h * 0.62); c.closePath(); c.fillStyle = '#FBF0CE'; c.fill(); c.strokeStyle = 'rgba(90,60,20,.6)'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(x - w * 0.33, y + 0.12); c.lineTo(x + w * 0.33, y + 0.12); c.stroke(); }
  c.strokeStyle = '#8A6A3A'; c.lineWidth = 0.08; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0 + 0.05, y + 0.06); c.lineTo(x1 - 0.05, y + 0.02); c.stroke(); c.restore();
}
function drawSwamp(c, [x0, x1, y], t) {
  const D = THEME_DARK; c.save(); c.beginPath(); c.moveTo(x0, y + 0.02); for (let x = x0; x <= x1 + 0.01; x += 0.5) c.lineTo(Math.min(x, x1), y + 0.1 + 0.035 * Math.sin(x * 2.1 + t * 1.1)); c.lineTo(x1, y - 0.75); c.quadraticCurveTo((x0 + x1) / 2, y - 1.25, x0, y - 0.75); c.closePath(); c.fillStyle = D ? '#2C4A2A' : '#6B7F3A'; c.fill();
  c.strokeStyle = D ? '#5C8A48' : '#9DB04E'; c.lineWidth = 0.08; c.beginPath(); for (let x = x0; x <= x1 + 0.01; x += 0.5) c[x === x0 ? 'moveTo' : 'lineTo'](Math.min(x, x1), y + 0.1 + 0.035 * Math.sin(x * 2.1 + t * 1.1)); c.stroke();
  for (let k = 0; k < (x1 - x0) / 1.3; k++) { const u = (t * 0.35 + hash1(k + x0)) % 1, x = x0 + 0.5 + hash1(k * 5 + x0) * (x1 - x0 - 1), r = 0.05 + 0.1 * u; c.beginPath(); c.arc(x, y - 0.35 + u * 0.46, r, 0, 7); c.strokeStyle = `rgba(220,240,170,${(0.6 * (1 - u * 0.6)).toFixed(2)})`; c.lineWidth = 0.025; c.stroke(); }
  for (let k = 0; k < (x1 - x0) / 2.6; k++) { const x = x0 + 0.8 + (k + hash1(k + 7) * 0.6) * 2.6; if (x > x1 - 0.6) break; const yy = y + 0.12 + 0.03 * Math.sin(x * 2.1 + t * 1.1); c.beginPath(); c.ellipse(x, yy, 0.36, 0.075, 0, 0, 7); c.fillStyle = D ? '#3E7F4A' : '#4FA052'; c.fill(); c.strokeStyle = 'rgba(20,60,30,.5)'; c.lineWidth = 0.025; c.stroke(); if (k % 2) { for (const d of [-0.1, 0, 0.1]) { c.beginPath(); c.ellipse(x + d, yy + 0.11, 0.05, 0.12, -d * 4, 0, 7); c.fillStyle = '#F6C6DC'; c.fill(); } } }
  // камыш по краям
  for (const [bx, d] of [[x0 + 0.15, -1], [x1 - 0.15, 1]]) for (let i = 0; i < 3; i++) { const x = bx - d * i * 0.22, h = 0.9 + 0.25 * i, sw = Math.sin(t * 1.2 + i) * 0.05; c.strokeStyle = D ? '#4F7A3C' : '#6E9A3E'; c.lineWidth = 0.05; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - 0.1); c.lineTo(x + sw, y + h); c.stroke(); c.lineWidth = 0.12; c.strokeStyle = '#7A4A26'; c.beginPath(); c.moveTo(x + sw * 0.7, y + h - 0.28); c.lineTo(x + sw, y + h - 0.05); c.stroke(); }
  c.restore();
}
function drawMoss(c, tr, [x0, x1]) {
  const D = THEME_DARK, n = Math.ceil((x1 - x0) / 0.25), gy = (x) => groundAt(tr, clamp(x, x0 + 0.01, x1 - 0.01)) ?? 0; c.save(); c.beginPath();
  for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; c[k ? 'lineTo' : 'moveTo'](x, gy(x) + 0.03); } for (let k = n; k >= 0; k--) { const x = x0 + (x1 - x0) * k / n; c.lineTo(x, gy(x) - 0.22 - 0.2 * Math.abs(Math.sin(x * 2.3)) - 0.12 * hash1(k + 3)); } c.closePath(); c.fillStyle = D ? '#3FA060' : '#54C46A'; c.fill();
  c.strokeStyle = D ? '#8FE0A0' : '#C6F5B8'; c.lineWidth = 0.05; c.beginPath(); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; c[k ? 'lineTo' : 'moveTo'](x, gy(x) + 0.01); } c.stroke();
  for (let k = 0; k < (x1 - x0) / 0.7; k++) { const x = x0 + 0.3 + k * 0.7, y = gy(x) - 0.14; c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x, y, 0.09, 0.035, 0.5, 0, 7); c.fill(); }
  c.restore();
}
function drawRollStone(c, x, y, a) {
  const R = PHYS.rollR, D = THEME_DARK; c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); for (let k = 0; k < 16; k++) { const q = k * Math.PI / 8, r = R * (k % 3 ? 1 : 0.95); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); c.fillStyle = D ? '#8B937E' : '#A8AF9A'; c.fill(); c.strokeStyle = '#4C5744'; c.lineWidth = 0.05; c.stroke();
  // лицо идола
  c.strokeStyle = '#4C5744'; c.lineWidth = 0.055; c.lineCap = 'round'; for (const s of [-1, 1]) { rrect(c, s * 0.2 - 0.09, 0.05, 0.18, 0.13, 0.03); c.fillStyle = '#3A4334'; c.fill(); c.beginPath(); c.moveTo(s * 0.33, 0.27); c.lineTo(s * 0.08, 0.22); c.stroke(); } rrect(c, -0.2, -0.3, 0.4, 0.13, 0.03); c.fillStyle = '#3A4334'; c.fill(); c.strokeStyle = '#A8AF9A'; c.lineWidth = 0.03; c.beginPath(); for (const d of [-0.1, 0, 0.1]) { c.moveTo(d, -0.3); c.lineTo(d, -0.17); } c.stroke(); c.beginPath(); c.moveTo(0, 0.06); c.lineTo(-0.05, -0.08); c.lineTo(0.05, -0.08); c.strokeStyle = '#4C5744'; c.stroke();
  c.restore(); disc(c, x - R * 0.35, y + R * 0.42, R * 0.2, 'rgba(255,255,255,.25)');
}
function drawTotem(c, x, y, h, glow) {
  const D = THEME_DARK, col = D ? '#66715C' : '#A9B296', e = THEME_COL.rockEdge; c.save();
  rrect(c, x - 0.75, y - 0.1, 1.9, 0.4, 0.08); solid(c, col, 0.2, e, 0.045); rrect(c, x - 0.5, y + 0.28, 1.4, 2.5, 0.2); solid(c, col, 0.7, e, 0.05);
  // головной убор
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.2 + i * 0.15), px = x + 0.2 + Math.cos(a) * 0.55, py = y + 2.7 + Math.sin(a) * 0.2; c.save(); c.translate(px, py); c.rotate(a - Math.PI / 2); c.beginPath(); c.ellipse(0, 0.35, 0.14, 0.42, 0, 0, 7); c.fillStyle = ['#D9443A', '#F2A33A', '#4FA052', '#F2A33A', '#D9443A'][i]; c.fill(); c.strokeStyle = 'rgba(40,30,20,.6)'; c.lineWidth = 0.03; c.stroke(); c.restore(); }
  rrect(c, x - 0.56, y + 2.5, 1.52, 0.32, 0.08); solid(c, '#F2B630', 0.16, '#7A4F10', 0.04);
  // глаза и рот-жёрло на высоте стрелы
  for (const s of [-0.08, 0.42]) { rrect(c, x + s - 0.14, y + 2.02, 0.28, 0.22, 0.05); c.fillStyle = '#2C3327'; c.fill(); disc(c, x + s - 0.02, y + 2.13, 0.06, glow ? '#FF7A4A' : '#FFD65C'); }
  c.beginPath(); c.moveTo(x + 0.15, y + 2.0); c.lineTo(x + 0.02, y + 1.72); c.lineTo(x + 0.28, y + 1.72); c.closePath(); c.fillStyle = 'rgba(50,60,44,.45)'; c.fill();
  rrect(c, x - 0.52, y + h - 0.2, 0.75, 0.4, 0.12); c.fillStyle = '#2C3327'; c.fill(); c.strokeStyle = e; c.lineWidth = 0.05; c.stroke(); c.fillStyle = '#F4EED8'; for (const d of [-0.36, -0.12, 0.1]) { c.beginPath(); c.moveTo(x + d - 0.07, y + h + 0.19); c.lineTo(x + d, y + h + 0.05); c.lineTo(x + d + 0.07, y + h + 0.19); c.fill(); }
  if (glow) disc(c, x - 0.45, y + h, 0.3, 'rgba(255,140,60,.35)');
  c.strokeStyle = D ? '#3E7F4A' : '#4FA052'; c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 0.9, y + 2.4); c.quadraticCurveTo(x + 0.55, y + 1.5, x + 0.86, y + 0.5); c.stroke(); c.restore();
}
function drawDart(c, x, y) {
  c.save(); c.lineCap = 'round'; c.strokeStyle = '#7A4A26'; c.lineWidth = 0.075; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.75, y); c.stroke();
  c.beginPath(); c.moveTo(x - 0.22, y); c.lineTo(x + 0.03, y + 0.1); c.lineTo(x + 0.03, y - 0.1); c.closePath(); c.fillStyle = '#C3C9D0'; c.fill(); c.strokeStyle = '#4A525C'; c.lineWidth = 0.025; c.stroke();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + 0.55, y); c.lineTo(x + 0.72, y + s * 0.15); c.lineTo(x + 0.88, y + s * 0.15); c.lineTo(x + 0.76, y); c.closePath(); c.fillStyle = s > 0 ? '#D9443A' : '#F2A33A'; c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(x + 1, y + 0.06); c.lineTo(x + 1.7, y + 0.06); c.moveTo(x + 1.05, y - 0.07); c.lineTo(x + 1.5, y - 0.07); c.stroke(); c.restore();
}
function drawVine(c, x, y, l, t) {
  const D = THEME_DARK, sw = 0.12 * Math.sin(t * 0.8 + x); c.lineCap = 'round'; c.strokeStyle = D ? '#2C6640' : '#4C8A3C'; c.lineWidth = 0.12; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + sw, y + l * 0.35, x - sw * 2, y + l * 0.7, x, y + l); c.stroke();
  for (let k = 1; k < l / 0.8; k++) { const yy = y + k * 0.8, d = k % 2 ? 1 : -1; c.beginPath(); c.ellipse(x + d * 0.16, yy, 0.17, 0.08, d * 0.6, 0, 7); c.fillStyle = k % 3 ? (D ? '#35733F' : '#6FB84F') : (D ? '#2C6640' : '#57A64D'); c.fill(); }
}
function drawRing(c, x, y, t, on) {
  c.save(); drawVine(c, x, y + 0.42, 16, t); if (on) disc(c, x, y, 0.75, 'rgba(255,214,92,.28)');
  c.beginPath(); c.arc(x, y, 0.38, 0, 7); c.strokeStyle = '#7A4F10'; c.lineWidth = 0.2; c.stroke(); c.strokeStyle = on ? '#FFE680' : '#F2B630'; c.lineWidth = 0.13; c.stroke(); c.beginPath(); c.arc(x, y, 0.4, 1.9, 2.9); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.05; c.lineCap = 'round'; c.stroke(); c.restore();
}
function drawMonkey(c, x, y, t, u) {   // u — секунд после броска
  const sw = Math.sin(t * 1.4 + x) * 0.16, th = u < 0.5 ? 1 - u * 2 : 0, B = '#8A5A34', E = '#4A2C14', F = '#E8C39A'; c.save(); drawVine(c, x, y + 0.2, 16, t); c.translate(x, y + 0.5); c.rotate(sw); c.translate(0, -0.55); c.lineCap = 'round';
  c.strokeStyle = B; c.lineWidth = 0.13; c.beginPath(); c.moveTo(0.1, 0.15); c.quadraticCurveTo(0.32, 0.5, 0.02, 0.85); c.stroke();   // рука держит лиану
  c.beginPath(); c.moveTo(-0.1, -0.45); c.bezierCurveTo(-0.7, -0.75, -0.85, -0.05, -0.5, 0.02); c.lineWidth = 0.08; c.stroke();
  c.lineWidth = 0.13; c.beginPath(); c.moveTo(0.18, 0.05); c.quadraticCurveTo(0.55, 0.1 + th * 0.2, 0.62 + th * 0.12, -0.2 + th * 0.5); c.moveTo(-0.08, -0.4); c.lineTo(-0.2, -0.75); c.moveTo(0.14, -0.4); c.lineTo(0.24, -0.76); c.stroke();
  c.beginPath(); c.ellipse(0.03, -0.17, 0.27, 0.36, 0, 0, 7); c.fillStyle = B; c.fill(); c.strokeStyle = E; c.lineWidth = 0.03; c.stroke(); c.beginPath(); c.ellipse(0.08, -0.2, 0.16, 0.23, 0, 0, 7); c.fillStyle = F; c.fill();
  for (const s of [-1, 1]) { disc(c, 0.06 + s * 0.31, 0.38, 0.12, B, E, 0.025); disc(c, 0.06 + s * 0.31, 0.38, 0.06, F); } disc(c, 0.06, 0.38, 0.3, B, E, 0.03); c.beginPath(); c.ellipse(0.1, 0.32, 0.21, 0.2, 0, 0, 7); c.fillStyle = F; c.fill();
  disc(c, 0.02, 0.4, 0.045, '#2B2D31'); disc(c, 0.19, 0.4, 0.045, '#2B2D31'); c.strokeStyle = E; c.lineWidth = 0.03; c.beginPath(); c.arc(0.11, 0.3, 0.1, Math.PI * 1.1, Math.PI * 1.95); c.stroke();
  if (u > 5) drawNut(c, 0.66, -0.24, 0); c.restore();
}
function drawNut(c, x, y, a) { c.save(); c.translate(x, y); c.rotate(a); disc(c, 0, 0, PHYS.nutR, '#8A5A34', '#3E2410', 0.04); c.strokeStyle = '#6A4224'; c.lineWidth = 0.03; for (const d of [-0.1, 0, 0.1]) { c.beginPath(); c.moveTo(d, -0.18); c.quadraticCurveTo(d * 1.6, 0, d, 0.18); c.stroke(); } for (const q of [[0.05, 0.1], [-0.06, 0.1], [0, 0.02]]) disc(c, q[0], q[1], 0.03, '#2B1808'); c.restore(); }
// подвесной мост: доски и верёвки. pts — точки стыков, cut — верёвка порвана, u — доля времени до обрыва
function drawVbr(c, x0, x1, y, planks, cut, u) {
  c.save(); c.lineCap = 'round'; const R = '#B08A4E';
  for (const x of [x0 - 0.12, x1 + 0.12]) { c.strokeStyle = '#6B4424'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(x, y - 0.4); c.lineTo(x, y + 1.35); c.stroke(); c.strokeStyle = R; c.lineWidth = 0.09; c.beginPath(); c.moveTo(x - 0.1, y + 1.1); c.lineTo(x + 0.1, y + 1.02); c.moveTo(x - 0.1, y + 1.2); c.lineTo(x + 0.1, y + 1.12); c.stroke(); }
  const top = planks.map(([x, yy, a]) => [x - Math.sin(a) * 0.95, yy + Math.cos(a) * 0.95]);
  c.strokeStyle = u > 0.55 ? '#D9443A' : R; c.lineWidth = 0.055; c.beginPath(); if (!cut) c.moveTo(x0 - 0.12, y + 1.15); top.forEach((p, k) => (cut && !k ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]))); c.lineTo(x1 + 0.12, y + 1.15); c.stroke();
  c.lineWidth = 0.035; c.strokeStyle = R; c.beginPath(); planks.forEach(([x, yy], k) => { if (k % 2) return; c.moveTo(x, yy); c.lineTo(top[k][0], top[k][1]); }); c.stroke();
  for (const [x, yy, a, w] of planks) { c.save(); c.translate(x, yy); c.rotate(a); rrect(c, -w / 2 + 0.02, -0.18, w - 0.04, 0.18, 0.04); solid(c, '#B98448', 0.09, '#5E3A18', 0.03); c.strokeStyle = 'rgba(94,58,24,.5)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(-w / 2 + 0.1, -0.07); c.lineTo(w / 2 - 0.14, -0.08); c.stroke(); c.restore(); }
  c.restore();
}
const vbrStill = ([x0, x1, y]) => { const L = x1 - x0, n = Math.max(3, Math.round(L / VBR_W)), at = (u) => y - 0.16 * L * u * (1 - u); return Array.from({ length: n }, (_, k) => { const a = k / n, b = (k + 1) / n, dy = at(b) - at(a); return [x0 + L * (a + b) / 2, (at(a) + at(b)) / 2, Math.atan2(dy, L / n), L / n]; }); };
// огромный валун (вместо лавины): передний край — front
function drawBoulder(c, tr, x0, front) {
  const R = 2.3, x = front - R * 0.72, gy = groundAt(tr, x) ?? groundAt(tr, x - 3) ?? 0, y = gy + R, D = THEME_DARK; c.save(); c.translate(x, y); c.rotate(-x / R);
  c.beginPath(); for (let k = 0; k < 22; k++) { const a = k * Math.PI / 11, r = R * (0.955 + 0.045 * hash1(k + 4)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = D ? '#77806B' : '#9BA38B'; c.fill(); c.strokeStyle = '#444D3B'; c.lineWidth = 0.09; c.stroke();
  c.strokeStyle = 'rgba(60,70,50,.55)'; c.lineWidth = 0.09; c.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; c.beginPath(); c.moveTo(Math.cos(a) * R * 0.35, Math.sin(a) * R * 0.35); c.lineTo(Math.cos(a + 0.25) * R * 0.62, Math.sin(a + 0.25) * R * 0.62); c.lineTo(Math.cos(a + 0.08) * R * 0.88, Math.sin(a + 0.08) * R * 0.88); c.stroke(); }
  c.fillStyle = D ? '#3E7F4A' : '#5FA653'; for (let k = 0; k < 4; k++) { const a = k * 1.7 + 0.8; c.beginPath(); c.ellipse(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78, 0.5, 0.25, a + 1.57, 0, 7); c.fill(); }
  c.restore(); c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, R * 0.97, 0, 7); c.fillStyle = rgr(c, 'boulder', -R * 0.4, R * 0.5, 0.2, 0, 0, R, [[0, 'rgba(255,255,255,.35)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.34)']]); c.fill(); c.restore();
}
function drawBoulderSign(c, tr, x0) {
  const x = x0 - 1.2, g = groundAt(tr, x) ?? 0; c.save(); c.strokeStyle = '#6B4424'; c.lineWidth = 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, g); c.lineTo(x, g + 1.5); c.stroke(); rrect(c, x - 0.5, g + 0.95, 1, 0.8, 0.08); solid(c, '#C08A4C', 0.4, '#5E3A18', 0.045); disc(c, x - 0.14, g + 1.36, 0.22, '#8F9A82', '#444D3B', 0.035); c.strokeStyle = '#5E3A18'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(x + 0.16, g + 1.36); c.lineTo(x + 0.38, g + 1.36); c.moveTo(x + 0.28, g + 1.46); c.lineTo(x + 0.39, g + 1.36); c.lineTo(x + 0.28, g + 1.26); c.stroke(); c.restore();
}
// плот: брёвна, связанные верёвкой, на воде
function drawRaft(c, x, y) {
  const w = FERRY_W / 2, n = 10, r = w / n; c.save(); for (let k = 0; k < n; k++) disc(c, x - w + r * (2 * k + 1), y - r, r, k % 2 ? '#C08A4C' : '#B07A3E', '#5E3A18', 0.035); for (let k = 0; k < n; k++) { c.beginPath(); c.arc(x - w + r * (2 * k + 1), y - r, r * 0.5, 0.4, 4.6); c.strokeStyle = '#7E5326'; c.lineWidth = 0.025; c.stroke(); }
  c.strokeStyle = '#E3C88A'; c.lineWidth = 0.075; c.lineCap = 'round'; for (const d of [-w + 0.55, w - 0.55]) { c.beginPath(); c.moveTo(x + d, y + 0.02); c.lineTo(x + d, y - 2 * r - 0.03); c.stroke(); } c.beginPath(); c.moveTo(x - w, y - 0.03); c.lineTo(x + w, y - 0.03); c.stroke(); c.restore();
}
function drawRaftGate(c, x, y, top) { const h = y + 0.35 - top; if (h < 0.05) return; c.save(); c.lineCap = 'round'; c.strokeStyle = '#5E3A18'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(x, top); c.lineTo(x, top + h); c.stroke(); c.strokeStyle = '#C08A4C'; c.lineWidth = 0.13; c.stroke(); c.restore(); }
function drawRiver(c, x0, x1, y, t) {   // вода под плотом
  c.save(); const yy = y - 0.55; c.beginPath(); c.moveTo(x0, y - 30); for (let x = x0; x <= x1 + 0.01; x += 0.4) c.lineTo(Math.min(x, x1), yy + 0.06 * Math.sin(x * 1.7 + t * 2)); c.lineTo(x1, y - 30); c.closePath(); c.fillStyle = THEME_DARK ? 'rgba(30,96,104,.85)' : 'rgba(76,164,168,.85)'; c.fill(); c.strokeStyle = THEME_DARK ? '#6FC4C4' : '#D8F5EE'; c.lineWidth = 0.07; c.beginPath(); for (let x = x0; x <= x1 + 0.01; x += 0.4) c[x === x0 ? 'moveTo' : 'lineTo'](Math.min(x, x1), yy + 0.06 * Math.sin(x * 1.7 + t * 2)); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.05; for (let k = 0; k < (x1 - x0) / 1.5; k++) { const x = x0 + 0.3 + ((k * 1.5 + t * 0.8) % (x1 - x0 - 0.9)), v = yy - 0.35 - (k % 3) * 0.4; c.beginPath(); c.moveTo(x, v); c.lineTo(x + 0.55, v); c.stroke(); } c.restore();
}
function drawIdol(c, x, y, t) {
  c.save(); c.translate(x, y + Math.sin(t * 2 + x * 1.3) * 0.07); disc(c, 0, 0, 0.5, 'rgba(255,214,92,.25)'); rrect(c, -0.2, -0.34, 0.4, 0.3, 0.05); solid(c, '#E0A11E', 0.15, '#6E4708', 0.032); rrect(c, -0.27, -0.12, 0.54, 0.44, 0.11); solid(c, '#F6C132', 0.22, '#6E4708', 0.035);
  for (const s of [-1, 1]) { rrect(c, s * 0.12 - 0.06, 0.07, 0.12, 0.09, 0.02); c.fillStyle = '#5A3806'; c.fill(); disc(c, s * 0.31, 0.08, 0.06, '#F6C132', '#6E4708', 0.025); } rrect(c, -0.13, -0.06, 0.26, 0.06, 0.02); c.fillStyle = '#5A3806'; c.fill();
  c.beginPath(); c.moveTo(-0.2, 0.31); c.lineTo(-0.13, 0.46); c.lineTo(-0.05, 0.33); c.lineTo(0, 0.49); c.lineTo(0.05, 0.33); c.lineTo(0.13, 0.46); c.lineTo(0.2, 0.31); c.closePath(); c.fillStyle = '#FFE08A'; c.fill(); c.strokeStyle = '#6E4708'; c.lineWidth = 0.025; c.stroke(); disc(c, 0, 0.36, 0.04, '#D9443A'); c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + x); disc(c, -0.15, 0.24, 0.045, '#fff'); c.globalAlpha = 1; c.restore();
}
// ---------- детали ----------
PARTS.jumper.x.draw = (c, x, y, q, o) => {
  const S = o && o.S, u = S && S.jumpAt !== undefined ? S.t - S.jumpAt : 9, k = u < 0.35 ? Math.sin(Math.min(1, u / 0.08) * Math.PI / 2) * (1 - Math.max(0, u - 0.12) / 0.23) : 0, ready = clamp(u / PHYS.jumpR, 0, 1), G1 = '#4FA83E', E = '#1F5418';
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of [-1, 1]) { const kx = s * (0.42 - 0.24 * k), ky = -0.02 - 0.2 * k, fx = s * (0.26 + 0.04 * k), fy = -0.3 - 0.55 * k; for (const [w, col] of [[0.17, E], [0.115, G1]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(s * 0.14, 0.03); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke(); c.lineWidth = w * 0.72; c.beginPath(); c.moveTo(fx - 0.05, fy); c.lineTo(fx + s * 0.17 + 0.04, fy - 0.015); c.stroke(); } disc(c, kx, ky, 0.04, '#8FDB78'); }
  rrect(c, -0.24, -0.13, 0.48, 0.34, 0.14); solid(c, G1, 0.17, E, 0.032); for (const s of [-1, 1]) { disc(c, s * 0.13, 0.21, 0.085, '#8FDB78', E, 0.025); disc(c, s * 0.13 + 0.015, 0.22, 0.04, '#1B2A16'); }
  rrect(c, -0.16, -0.07, 0.32, 0.08, 0.035); c.fillStyle = 'rgba(10,40,10,.6)'; c.fill(); rrect(c, -0.15, -0.06, Math.max(0.06, 0.3 * ready), 0.06, 0.028); c.fillStyle = ready >= 1 ? '#D6FF8A' : '#FFD65C'; c.fill(); c.restore();
};
PARTS.paw.x.wheel = (c, x, y, r, ang, motor, rev) => {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  for (let k = 0; k < 11; k++) { const a = k * 2 * Math.PI / 11; c.save(); c.rotate(a); c.beginPath(); c.moveTo(r * 0.8, -0.115); c.quadraticCurveTo(r * 1.0, -0.12, r * 1.07, 0.06); c.quadraticCurveTo(r * 0.93, 0.05, r * 0.8, 0.1); c.closePath(); c.fillStyle = '#F4EED8'; c.fill(); c.strokeStyle = '#6B5A34'; c.lineWidth = 0.028; c.stroke(); c.restore(); }
  disc(c, 0, 0, r * 0.88, '#8A5A34', '#3E2410', 0.05); c.strokeStyle = 'rgba(62,36,16,.45)'; c.lineWidth = 0.035; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + 0.1; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66); c.lineTo(Math.cos(a + 0.13) * r * 0.8, Math.sin(a + 0.13) * r * 0.8); c.stroke(); }
  if (motor) { gearPath(c, 16, r * 0.4, r * 0.53); c.fillStyle = '#B4BBC4'; c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.022; c.stroke(); }
  else { c.fillStyle = '#E8C39A'; for (let k = 0; k < 4; k++) { const a = k * 0.62 + 0.64; c.beginPath(); c.ellipse(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.12, r * 0.1, a, 0, 7); c.fill(); } c.beginPath(); c.ellipse(0, -r * 0.2, r * 0.27, r * 0.2, 0, 0, 7); c.fill(); }
  c.restore(); c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, r * 0.88, 0, 7); c.fillStyle = rgr(c, 'paw' + r, -r * 0.35, r * 0.45, r * 0.12, 0, 0, r * 0.88, [[0, 'rgba(255,255,255,.35)'], [0.55, 'rgba(255,255,255,.03)'], [1, 'rgba(0,0,0,.3)']]); c.fill();
  if (motor) { disc(c, 0, 0, r * 0.24, rev ? '#3D70B8' : '#D9443A', '#3B3030', 0.03); disc(c, -r * 0.07, r * 0.08, r * 0.065, 'rgba(255,255,255,.55)'); } c.restore();
};
function hookIron(c, x, y, a) {   // железная кошка: три зубца
  c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round'; for (const [w, col] of [[0.12, '#4A525C'], [0.07, '#D5DAE0']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-0.22, 0); c.lineTo(0.12, 0); for (const s of [-1, 1]) { c.moveTo(0.1, 0); c.quadraticCurveTo(0.34, s * 0.04, 0.24, s * 0.24); c.lineTo(0.12, s * 0.2); } c.stroke(); } disc(c, -0.24, 0, 0.055, '#D5DAE0', '#4A525C', 0.025); c.restore();
}
PARTS.grap.x.draw = (c, x, y, q, o) => {
  const e = xState(o, q), on = !!(e && e.on); c.save(); c.translate(x, y);
  rrect(c, -0.27, -0.24, 0.42, 0.42, 0.09); solid(c, '#D9843B', 0.2, '#6E3A10', 0.032); disc(c, -0.06, -0.03, 0.15, '#E3C88A', '#7A5A24', 0.03); for (const r of [0.05, 0.1]) { c.beginPath(); c.arc(-0.06, -0.03, r, 0, 7); c.strokeStyle = '#7A5A24'; c.lineWidth = 0.02; c.stroke(); }
  if (!on) hookIron(c, 0.14, 0.13, 0.75); c.restore();
};
Object.assign(PARTS.jumper.x, { ico: 1.75, icx: 0 }); Object.assign(PARTS.grap.x, { ico: 1.7, icx: 0.02 });

WX[9].look = {
  dust: true,
  back: drawJunBack, decor: drawJunDecor, gem: drawIdol, ferry: drawRaft, ferryGate: drawRaftGate, av: drawBoulder, avSign: drawBoulderSign,
  stat(c, tr, t) { if (!tr.spiks) return; for (const q of tr.mosses) drawMoss(c, tr, q); for (const q of tr.spiks) drawSpik(c, q); for (const q of tr.ferries) drawRiver(c, q[0], q[1], q[2], t || 0); },
  build(c, tr, t) {
    if (!tr.spiks) return;
    for (const [x, y] of tr.rings) drawRing(c, x, y, t, false); for (const [x, y, h] of tr.monks) drawMonkey(c, x, y + h, t, 9); for (const [x, y, , , h] of tr.totems) drawTotem(c, x, y, h, false);
    for (const q of tr.vbrs) drawVbr(c, q[0], q[1], q[2], vbrStill(q), false, 0); for (const [, x1, y] of tr.rolls) drawRollStone(c, x1, y + PHYS.rollR, 0);
  },
  run(c, S) {
    const x0 = S.cabPos().x, near = (a, b) => b > x0 - 45 && a < x0 + 45;
    S.tr.rings.forEach(([x, y], k) => { if (near(x, x)) drawRing(c, x, y, S.t, !!S.rope && S.rope.k === k); });
    for (const Q of S.monks) if (near(Q.x, Q.x)) drawMonkey(c, Q.x, Q.y + Q.h, S.t, Q.n ? S.t - Q.t : 9);
    for (const T of S.totems) if (near(T.x, T.x)) drawTotem(c, T.x, T.y, T.h, phaseOf(S.t, T.P, T.s) > T.P - 0.35 || phaseOf(S.t, T.P, T.s) < 0.12);
    for (const B of S.vbrs) if (near(B.x0, B.x1)) drawVbr(c, B.x0, B.x1, B.y, B.list.map(({ b, w }) => { const p = b.getPosition(); return [p.x, p.y, b.getAngle(), w]; }), B.cut, B.t0 !== null && B.T ? (S.t - B.t0) / B.T : 0);
    for (const R of S.rolls) if (!R.end && near(R.x, R.x)) drawRollStone(c, R.x, R.y + PHYS.rollR, R.a);
  },
  front(c, tr, t, S) {
    if (tr.swamps) for (const q of tr.swamps) drawSwamp(c, q, S ? S.t : t);
    if (!S) return;
    for (const d of S.darts) drawDart(c, d.x, d.y); for (const q of S.nuts) { const p = q.b.getPosition(); drawNut(c, p.x, p.y, q.b.getAngle()); }
    if (S.rope) { const p = S.rope.g.body.getWorldPoint(S.rope.g.lp), x = S.rope.x, y = S.rope.y; c.save(); c.lineCap = 'round'; c.strokeStyle = '#7A5A24'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(x, y - 0.3); c.stroke(); c.strokeStyle = '#E3C88A'; c.lineWidth = 0.055; c.stroke(); hookIron(c, x, y - 0.36, Math.atan2(y - p.y, x - p.x)); c.restore(); }
  },
  fx(S, add, rnd, dt) {
    if (S.t - S.jumpAt < 0.09) for (const q of S.xp.jumper) { const p = q.body.getWorldPoint(q.lp); for (let k = 0; k < 2; k++) add(p.x + rnd(-0.6, 0.6), p.y - 0.8, rnd(-2.2, 2.2), rnd(0.2, 1), rnd(0.12, 0.2), 0.3, 0.5, THEME_DARK ? '150,180,130' : '130,120,80', 0.5); }
    for (const w of S.wheels) { const p = w.body.getPosition(); if (Math.abs(w.body.getLinearVelocity().x) > 0.8 && S.tr.swamps.some((q) => p.x > q[0] && p.x < q[1] && p.y - w.r - q[2] < 0.2) && Math.random() < 22 * dt) add(p.x - w.r * 0.7, p.y - w.r + 0.15, rnd(-2.4, -0.4), rnd(1, 3), rnd(0.06, 0.12), 0.05, 0.6, '96,116,52', 0.85); }
    for (const a of S.avs) if (a.front !== null && a.front < a.x1 && Math.random() < 26 * dt) add(a.front - rnd(1, 3), (groundAt(S.tr, a.front - 2) ?? 0) + 0.2, rnd(-2, 0.5), rnd(0.5, 2), rnd(0.2, 0.4), 0.4, 0.8, THEME_DARK ? '120,130,100' : '150,135,100', 0.5);
  }
};
Object.assign(WX_SND, {
  jump: () => { tone(210, 0.2, 'square', 0.05, 560); tone(420, 0.16, 'sine', 0.06, 900, 0.02); },
  hook: () => { tone(900, 0.05, 'square', 0.05, 700); tone(240, 0.3, 'triangle', 0.05, 360, 0.04); },
  unhook: () => { tone(300, 0.2, 'sine', 0.04, 620); },
  dart: () => { tone(1100, 0.1, 'triangle', 0.045, 500); },
  clang: () => { tone(1250, 0.12, 'square', 0.04, 1180); tone(1900, 0.2, 'sine', 0.04, 1850, 0.01); },
  nut: () => { tone(820, 0.07, 'square', 0.04, 620); tone(980, 0.08, 'square', 0.04, 760, 0.1); tone(880, 0.07, 'square', 0.035, 660, 0.2); },
  creak: () => { tone(160, 0.35, 'sawtooth', 0.03, 230); tone(230, 0.3, 'sawtooth', 0.025, 170, 0.2); },
  snap: () => { tone(500, 0.06, 'square', 0.08, 120); tone(140, 0.4, 'sawtooth', 0.05, 60, 0.05); },
  rumble: () => { tone(70, 0.7, 'sawtooth', 0.06, 46); }
});
