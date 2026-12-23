// Парк (восьмой мир): рисунок. Небо с шарами, шатры и колесо обозрения вдали, фонари с флажками; петли, батуты, катапульты, качели, барабаны, маятники, тир.
COLX[8] = {
  light: Object.assign({}, COL.light, { bg: '#CDE9F7', ground: '#C9A98A', groundTop: '#8C6A50', groundDeep: '#B4937A', cave: '#5B4A44', far: '#9CC3DD', far2: '#BBD8EA', w0: '#A9D8F2', w1: '#FBEBD3', rock: '#B99E88', rockEdge: '#6E5646', lamp: '#FFE08A', smoke: 'rgba(120,98,92,.32)' }),
  dark: Object.assign({}, COL.dark, { bg: '#1A1833', ground: '#4A3D42', groundTop: '#8A7272', groundDeep: '#3E3339', cave: '#15121E', far: '#33305A', far2: '#28254A', w0: '#12112A', w1: '#3B2C52', rock: '#5E5154', rockEdge: '#2E2630', lamp: '#FFD873', smoke: 'rgba(170,160,190,.14)' })
};
const PARK_C = ['#E5484D', '#F5A524', '#3E8BD8', '#46A758', '#8E4EC6', '#E85D9B'];
// колесо обозрения на горизонте и шатры
function drawParkBack(c, cam, base) {
  const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, THEME_COL.w0); g.addColorStop(1, THEME_COL.w1); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  const t = reduceMotion() ? 0 : performance.now() / 1000, s = cam.s * 0.6, D = THEME_DARK;
  if (D) for (let k = 0; k < 50; k++) { c.beginPath(); c.arc((hash1(k) * (VW + 40) + cam.ox * 0.02 % (VW + 40) + VW + 40) % (VW + 40) - 20, hash1(k + 90) * base * 0.8, 0.6 + hash1(k + 50) * 0.9, 0, Math.PI * 2); c.fillStyle = `rgba(255,255,255,${(0.35 + 0.4 * Math.abs(Math.sin(t * 0.8 + k))).toFixed(2)})`; c.fill(); }
  else for (let n = Math.floor(-cam.ox * 0.04 / (13 * s)) - 1; n * 13 * s + cam.ox * 0.04 < VW + 6 * s; n++) {   // облака
    const q = hash1(n + 60), x = (n + q * 0.4) * 13 * s + cam.ox * 0.04, y = base - (9 + 5 * q) * s, r = (0.8 + 0.5 * q) * s; c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath(); c.arc(x, y, r, 0, 7); c.arc(x + r * 1.1, y + r * 0.15, r * 0.8, 0, 7); c.arc(x - r * 1.1, y + r * 0.2, r * 0.7, 0, 7); c.rect(x - r * 1.5, y + r * 0.25, r * 3.1, r * 0.62); c.fill();
  }
  // дальний план: колесо и горка
  { const k = 0.07, st = 30, off = cam.ox * k; c.lineCap = 'round';
    for (let n = Math.floor(-off / (st * s)) - 1; n * st * s + off < VW + 20 * s; n++) {
      const x = n * st * s + off + hash1(n + 2) * 5 * s, R = (5.2 + 1.4 * hash1(n + 8)) * s, y = base - R - 1.4 * s, a0 = t * 0.12 + n;
      c.strokeStyle = THEME_COL.far2; c.lineWidth = Math.max(2, 0.2 * s); c.beginPath(); c.arc(x, y, R, 0, 7); c.moveTo(x + R * 0.86, y); c.arc(x, y, R * 0.86, 0, 7); c.stroke();
      c.lineWidth = Math.max(1, 0.09 * s); c.beginPath(); for (let i = 0; i < 12; i++) { const a = a0 + i * Math.PI / 6; c.moveTo(x, y); c.lineTo(x + R * Math.cos(a), y + R * Math.sin(a)); } c.stroke();
      c.lineWidth = Math.max(2, 0.26 * s); c.beginPath(); c.moveTo(x - R * 0.55, base + s); c.lineTo(x, y); c.lineTo(x + R * 0.55, base + s); c.stroke();
      for (let i = 0; i < 12; i++) { const a = a0 + i * Math.PI / 6, px = x + R * Math.cos(a), py = y + R * Math.sin(a) + 0.35 * s; c.globalAlpha = D ? 0.75 : 0.55; c.fillStyle = PARK_C[i % 6]; c.beginPath(); c.arc(px, py, 0.42 * s, 0, 7); c.fill(); c.globalAlpha = 1; }
      // американская горка
      const hx = x + 11 * s, ry = (u) => base - (1.6 + 3.1 * Math.pow(Math.sin(u * 3.1 + n), 2)) * s; c.strokeStyle = THEME_COL.far2; c.lineWidth = Math.max(1, 0.1 * s);
      c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16, px = hx + u * 13 * s; c.moveTo(px, base + s); c.lineTo(px, ry(u)); } c.stroke();
      c.lineWidth = Math.max(2, 0.28 * s); c.beginPath(); for (let i = 0; i <= 48; i++) { const u = i / 48; c[i ? 'lineTo' : 'moveTo'](hx + u * 13 * s, ry(u)); } c.stroke();
      const u0 = (t * 0.09 + hash1(n)) % 1; c.fillStyle = PARK_C[(n % 6 + 6) % 6]; c.globalAlpha = 0.7; for (let i = 0; i < 3; i++) { const u = clamp(u0 - i * 0.035, 0, 1); c.beginPath(); c.arc(hx + u * 13 * s, ry(u) - 0.3 * s, 0.32 * s, 0, 7); c.fill(); } c.globalAlpha = 1;
    }
    c.fillStyle = THEME_COL.far2; c.fillRect(0, base - 0.5 * s, VW, VH);
  }
  // шатры
  { const k = 0.18, st = 9, off = cam.ox * k;
    for (let n = Math.floor(-off / (st * s)) - 1; n * st * s + off < VW + 8 * s; n++) {
      const q = hash1(n + 13), x = n * st * s + off + q * 2.5 * s, w = (2.1 + 0.9 * q) * s, h = (1.5 + 0.5 * q) * s, y = base + 0.2 * s, col = PARK_C[((n * 5) % 6 + 6) % 6];
      c.globalAlpha = D ? 0.8 : 0.72; c.fillStyle = D ? '#4A4470' : '#FFF6E8'; c.beginPath(); c.moveTo(x - w * 0.86, y + s); c.lineTo(x - w * 0.86, y - h); c.lineTo(x + w * 0.86, y - h); c.lineTo(x + w * 0.86, y + s); c.fill();
      c.fillStyle = col; for (let i = 0; i < 3; i++) c.fillRect(x - w * 0.86 + (i * 2 + 0.5) * w * 0.3, y - h, w * 0.29, h + s);
      c.beginPath(); c.moveTo(x - w, y - h); c.quadraticCurveTo(x - w * 0.35, y - h * 1.35, x, y - h * 2.15); c.quadraticCurveTo(x + w * 0.35, y - h * 1.35, x + w, y - h);
      for (let i = 0; i < 6; i++) { const a = x + w - (i + 0.5) * w / 3, b = x + w - (i + 1) * w / 3; c.quadraticCurveTo(a, y - h * 0.74, b, y - h); } c.closePath(); c.fill();
      c.strokeStyle = D ? '#6A63A0' : '#8AA6B8'; c.lineWidth = Math.max(1, 0.07 * s); c.beginPath(); c.moveTo(x, y - h * 2.15); c.lineTo(x, y - h * 2.7); c.stroke();
      const fl = Math.sin(t * 3 + n) * 0.08 * s; c.beginPath(); c.moveTo(x, y - h * 2.7); c.lineTo(x + 0.75 * s, y - h * 2.7 + 0.22 * s + fl); c.lineTo(x, y - h * 2.7 + 0.44 * s); c.closePath(); c.fillStyle = PARK_C[((n * 5 + 2) % 6 + 6) % 6]; c.fill(); c.globalAlpha = 1;
    }
    c.fillStyle = THEME_COL.far; c.fillRect(0, base + 0.15 * s, VW, VH);
  }
  // воздушные шарики
  for (let k = 0; k < 7; k++) {
    const u = (hash1(k + 4) + t * (0.008 + 0.006 * hash1(k))) % 1, x = ((hash1(k + 40) * (VW + 80) + cam.ox * 0.12 + Math.sin(t * 0.7 + k) * 6) % (VW + 80) + VW + 80) % (VW + 80) - 40, y = VH * (0.95 - u * 1.1), r = (0.3 + 0.14 * hash1(k + 9)) * s;
    c.globalAlpha = 0.85; c.strokeStyle = D ? 'rgba(255,255,255,.3)' : 'rgba(80,90,110,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + r); c.quadraticCurveTo(x + r * 0.4, y + r * 2, x, y + r * 3); c.stroke();
    c.beginPath(); c.ellipse(x, y, r * 0.86, r, 0, 0, 7); c.fillStyle = PARK_C[k % 6]; c.fill(); c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.38, r * 0.16, r * 0.26, 0.5, 0, 7); c.fillStyle = 'rgba(255,255,255,.65)'; c.fill(); c.globalAlpha = 1;
  }
}
// дорога: плитка, фонари с гирляндой, кусты в кадках
function drawParkDecor(c, tr, x0, x1) {
  c.strokeStyle = THEME_COL.groundDeep; c.lineWidth = 0.07; c.beginPath();
  for (let k = Math.floor(x0 / 0.9); k <= x1 / 0.9; k++) { const x = k * 0.9, g = groundAt(tr, x), a = groundAt(tr, x + 0.9); if (g === null || a === null) continue; c.moveTo(x, g - 0.05); c.lineTo(x, g - 0.42); c.moveTo(x, g - 0.42); c.lineTo(x + 0.9, a - 0.42); }
  c.stroke();
  c.fillStyle = THEME_COL.groundDeep; c.beginPath();
  for (let k = Math.floor(x0 / 1.7); k <= x1 / 1.7; k++) { const x = (k + hash1(k + 31) * 0.8) * 1.7, g = groundAt(tr, x), a = groundAt(tr, x + 0.5), b = groundAt(tr, x - 0.5); if (g === null || a === null || b === null) continue; const y = Math.min(g, a, b) - 1 - hash1(k + 41) * 4.5, r = 0.1 + hash1(k + 51) * 0.13; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }
  c.fill();
  const busy = tr.busy8 || (tr.busy8 = [].concat(tr.loops.map((q) => [q[0] - q[2] - 1, q[0] + q[2] + 1]), tr.tramps.map((q) => [q[0] - 1, q[0] + 4]), tr.kats.map((q) => [q[0] - 1, q[0] + 7]), tr.sees.map((q) => [q[0] - 1, q[1] + 1]), tr.pends.map((q) => [q[0] - 6, q[0] + 6]), tr.fws.map((q) => [q[0] - 2, q[0] + 20]), tr.tgts.map((q) => [q[0] - 2, q[0] + 2]), tr.gates8.map((q) => [q[0] - 2, q[0] + 2])));
  const free = (a, b) => !busy.some((q) => q[0] < b && q[1] > a), t = reduceMotion() ? 0 : performance.now() / 1000;
  c.lineCap = 'round';
  for (let k = Math.floor(x0 / 7.5) - 1; k <= x1 / 7.5 + 1; k++) {
    const x = k * 7.5 + 2, g = groundAt(tr, x), n = groundAt(tr, x + 7.5), ok = g !== null && free(x - 0.4, x + 0.4);
    if (ok && n !== null && Math.abs(n - g) < 2.4 && free(x - 0.4, x + 7.9)) {   // гирлянда флажков между фонарями
      const mid = Math.min(g, n) + 2.1; c.strokeStyle = THEME_DARK ? 'rgba(255,255,255,.3)' : 'rgba(80,60,50,.45)'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(x, g + 3.05); c.quadraticCurveTo(x + 3.75, mid, x + 7.5, n + 3.05); c.stroke();
      for (let i = 1; i < 9; i++) { const u = i / 9, px = x + 7.5 * u, py = (1 - u) * (1 - u) * (g + 3.05) + 2 * u * (1 - u) * mid + u * u * (n + 3.05); c.beginPath(); c.moveTo(px - 0.17, py); c.lineTo(px + 0.17, py); c.lineTo(px + 0.03 * Math.sin(t * 2.4 + i + k), py - 0.36); c.closePath(); c.fillStyle = PARK_C[(i + k * 8 + 600) % 6]; c.fill(); }
    }
    if (!ok) continue;
    c.strokeStyle = THEME_DARK ? '#7E7690' : '#5D6B78'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(x, g - 0.02); c.lineTo(x, g + 3.1); c.stroke(); c.lineWidth = 0.18; c.beginPath(); c.moveTo(x, g); c.lineTo(x, g + 0.3); c.stroke();
    if (THEME_DARK) { const q = c.createRadialGradient(x, g + 3.35, 0, x, g + 3.35, 1.5); q.addColorStop(0, 'rgba(255,220,120,.4)'); q.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = q; c.fillRect(x - 1.5, g + 1.85, 3, 3); }
    disc(c, x, g + 3.35, 0.27, THEME_COL.lamp, '#8A6A2C', 0.035); disc(c, x - 0.08, g + 3.44, 0.09, 'rgba(255,255,255,.8)');
  }
  for (let k = Math.floor(x0 / 6.1); k <= x1 / 6.1; k++) {   // кусты-шары в кадках
    const q = hash1(k + 23), x = (k + 0.2 + q * 0.5) * 6.1, g = groundAt(tr, x), a = groundAt(tr, x + 0.5), b = groundAt(tr, x - 0.5); if (q > 0.72 || g === null || a === null || b === null || Math.abs(a - b) > 0.15 || !free(x - 0.6, x + 0.6)) continue;
    c.beginPath(); c.moveTo(x - 0.24, g - 0.02); c.lineTo(x - 0.3, g + 0.3); c.lineTo(x + 0.3, g + 0.3); c.lineTo(x + 0.24, g - 0.02); c.closePath(); c.fillStyle = PARK_C[(k % 6 + 6) % 6]; c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.03; c.stroke();
    disc(c, x, g + 0.62, 0.38, THEME_DARK ? '#3F7A4C' : '#6DB56E', THEME_DARK ? '#24502F' : '#3F8248', 0.035); disc(c, x - 0.12, g + 0.74, 0.12, 'rgba(255,255,255,.25)');
  }
}
// ---------- аттракционы ----------
function drawLoop(c, [x, y, R, slick]) {
  const cy = y + R, col = slick ? '#3E8BD8' : '#E5484D', T = THEME_DARK;
  c.save(); c.lineCap = 'butt';
  c.strokeStyle = T ? '#6E6890' : '#8FA3B4'; c.lineWidth = 0.14; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x + s * R * 1.25, y - 0.05); c.lineTo(x + s * (R + 0.35) * 0.8, cy + (R + 0.35) * 0.6); c.moveTo(x + s * R * 1.25, y - 0.05); c.lineTo(x + s * (R + 0.35) * 0.98, cy - (R + 0.3) * 0.2); } c.stroke();
  c.strokeStyle = T ? '#B8B4D0' : '#6D7C8A'; c.lineWidth = 0.08; c.beginPath(); for (let k = 0, n = Math.round(R * 11); k < n; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / n, u = Math.cos(a), v = Math.sin(a); c.moveTo(x + R * u, cy + R * v); c.lineTo(x + (R + 0.4) * u, cy + (R + 0.4) * v); } c.stroke();
  c.beginPath(); c.arc(x, cy, R + 0.38, 0, Math.PI * 2); c.strokeStyle = col; c.lineWidth = 0.16; c.stroke();
  c.beginPath(); c.arc(x, cy, R + 0.09, 0, Math.PI * 2); c.strokeStyle = '#3A3F48'; c.lineWidth = 0.24; c.stroke(); c.beginPath(); c.arc(x, cy, R + 0.08, 0, Math.PI * 2); c.strokeStyle = slick ? '#8FC4F5' : '#F28A8D'; c.lineWidth = 0.13; c.stroke();
  // стрелки — куда ехать
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = T ? 'rgba(255,255,255,.4)' : 'rgba(60,80,110,.32)'; c.lineWidth = 0.12;
  for (const a of [-0.35, 0.7, 1.75, 2.8]) { const r = R - 0.75; c.save(); c.translate(x + r * Math.cos(a), cy + r * Math.sin(a)); c.rotate(a + Math.PI / 2); c.beginPath(); c.moveTo(-0.16, -0.2); c.lineTo(0.12, 0); c.lineTo(-0.16, 0.2); c.stroke(); c.restore(); }
  c.restore();
}
function drawTramp(c, [x, y, v], u) {   // u — секунд после прыжка
  const L = TRAMP_L, k = u < 0.5 ? Math.sin(u * 26) * 0.22 * (1 - u * 2) : 0; c.save(); c.lineCap = 'round';
  c.fillStyle = THEME_COL.cave; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.2, y - 0.6); c.lineTo(x + L - 0.2, y - 0.6); c.lineTo(x + L, y); c.closePath(); c.fill();
  c.strokeStyle = '#C3C9D0'; c.lineWidth = 0.055; for (let i = 0; i < 5; i++) { const px = x + 0.35 + i * (L - 0.7) / 4; c.beginPath(); for (let j = 0; j <= 8; j++) c.lineTo(px + (j % 2 ? 0.09 : -0.09), y - 0.55 + j * (0.5 + k * 0.6) / 8); c.stroke(); }
  c.beginPath(); c.moveTo(x + 0.06, y - 0.02); c.quadraticCurveTo(x + L / 2, y - 0.05 + k * 2, x + L - 0.06, y - 0.02); c.strokeStyle = '#1D4F86'; c.lineWidth = 0.2; c.stroke(); c.strokeStyle = '#3E8BD8'; c.lineWidth = 0.13; c.stroke();
  for (const px of [x + 0.02, x + L - 0.02]) disc(c, px, y - 0.05, 0.12, '#F5A524', '#8A5A12', 0.03);
  // сколько подбросит — стрелки вверх
  c.strokeStyle = THEME_DARK ? 'rgba(143,196,245,.8)' : 'rgba(40,100,170,.55)'; c.lineWidth = 0.09; for (let i = 0; i < 2 + (v >= 10); i++) { c.beginPath(); c.moveTo(x + L / 2 - 0.2, y + 0.55 + i * 0.32); c.lineTo(x + L / 2, y + 0.75 + i * 0.32); c.lineTo(x + L / 2 + 0.2, y + 0.55 + i * 0.32); c.stroke(); }
  c.restore();
}
function drawKat(c, [x, y, v, al], st, u) {   // st: 1 — взводится, 2 — бросок (u — секунд после)
  const a = al * Math.PI / 180, L = KAT_L, lift = st === 2 && u < 0.7 ? Math.sin(Math.min(1, u / 0.12) * Math.PI / 2) * (1 - Math.max(0, (u - 0.25) / 0.45)) : 0; c.save(); c.lineCap = 'round';
  c.fillStyle = THEME_COL.cave; c.fillRect(x, y - 0.55, L, 0.55);
  c.strokeStyle = '#C3C9D0'; c.lineWidth = 0.06; for (const px of [x + L * 0.55, x + L * 0.78]) { c.beginPath(); for (let j = 0; j <= 8; j++) c.lineTo(px + (j % 2 ? 0.13 : -0.13), y - 0.52 + j * (0.42 + lift * 1.4 * (px - x) / L) / 8); c.stroke(); }
  c.save(); c.translate(x + 0.15, y - 0.09); c.rotate(lift * 0.42); rrect(c, -0.1, -0.09, L - 0.1, 0.17, 0.08); solid(c, st === 1 ? '#F5A524' : '#E5484D', 0.09, '#7E1D22', 0.03); c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0.3 + i * 0.78, -0.05); c.lineTo(0.55 + i * 0.78, -0.05); c.lineTo(0.7 + i * 0.78, 0.06); c.lineTo(0.45 + i * 0.78, 0.06); c.closePath(); c.fill(); } c.restore();
  disc(c, x + 0.15, y - 0.09, 0.15, '#C3C9D0', '#59606B', 0.03);
  // стрелка — куда бросит
  const px = x + L - 0.4, py = y + 1.1, r = 0.55 + v * 0.05; c.strokeStyle = THEME_DARK ? 'rgba(255,210,120,.9)' : 'rgba(200,90,30,.75)'; c.lineWidth = 0.12; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(px - r * Math.cos(a) * 0.5, py - r * Math.sin(a) * 0.5); const ex = px + r * Math.cos(a) * 0.7, ey = py + r * Math.sin(a) * 0.7; c.lineTo(ex, ey); c.moveTo(ex - 0.3 * Math.cos(a - 0.6), ey - 0.3 * Math.sin(a - 0.6)); c.lineTo(ex, ey); c.lineTo(ex - 0.3 * Math.cos(a + 0.6), ey - 0.3 * Math.sin(a + 0.6)); c.stroke();
  c.restore();
}
function drawSee(c, x, y, L, h, ang) {
  c.save(); c.beginPath(); c.moveTo(x - 0.75, y - 0.03); c.lineTo(x, y + h); c.lineTo(x + 0.75, y - 0.03); c.closePath(); c.fillStyle = '#F5A524'; c.fill(); c.strokeStyle = '#8A5A12'; c.lineWidth = 0.05; c.stroke();
  c.translate(x, y + h); c.rotate(ang); rrect(c, -L / 2, -0.1, L, 0.2, 0.08); solid(c, '#46A758', 0.1, '#23602F', 0.035);
  c.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < Math.round(L); k += 2) { c.fillRect(-L / 2 + 0.3 + k, -0.05, 0.7, 0.09); }
  disc(c, 0, 0, 0.17, '#C3C9D0', '#59606B', 0.035); c.restore();
}
function drawDrum(c, x, y, a, v) {
  c.save(); c.translate(x, y); c.rotate(a); const R = DRUM_R;
  disc(c, 0, 0, R, '#FFF3DC'); for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, k * Math.PI / 2, k * Math.PI / 2 + Math.PI / 4); c.closePath(); c.fillStyle = v < 0 ? '#E5484D' : '#46A758'; c.fill(); }
  c.beginPath(); c.arc(0, 0, R - 0.04, 0, 7); c.strokeStyle = '#4A3B36'; c.lineWidth = 0.09; c.stroke(); c.restore();
  c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = rgr(c, 'drum', -0.4, 0.5, 0.1, 0, 0, R, [[0, 'rgba(255,255,255,.4)'], [0.6, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.28)']]); c.fill(); disc(c, 0, 0, 0.2, '#C3C9D0', '#59606B', 0.04);
  // куда крутится верх
  const s = v < 0 ? -1 : 1; c.strokeStyle = '#4A3B36'; c.lineWidth = 0.08; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, R * 0.55, Math.PI / 2 - 0.6, Math.PI / 2 + 0.6); c.stroke(); const e = Math.PI / 2 - s * 0.6, ex = Math.cos(e) * R * 0.55, ey = Math.sin(e) * R * 0.55; c.beginPath(); c.moveTo(ex - s * 0.24, ey + 0.13); c.lineTo(ex, ey); c.lineTo(ex - s * 0.12, ey - 0.02 + 0.24); c.stroke(); c.restore();
}
function drawPend(c, q, t) {
  const [x, y] = q, a = pendA(q, t), [bx, by] = pendAt(q, t), top = y + PEND_H; c.save(); c.lineCap = 'round';
  c.strokeStyle = THEME_DARK ? '#8C86B0' : '#8FA3B4'; c.lineWidth = 0.17; c.beginPath(); c.moveTo(x - 2.1, y - 0.05); c.lineTo(x, top); c.lineTo(x + 2.1, y - 0.05); c.moveTo(x - 1.3, y + PEND_H * 0.38); c.lineTo(x + 1.3, y + PEND_H * 0.38); c.stroke();
  // след качания
  c.strokeStyle = THEME_DARK ? 'rgba(255,255,255,.13)' : 'rgba(70,80,110,.14)'; c.setLineDash([0.25, 0.3]); c.lineWidth = 0.08; c.beginPath(); c.arc(x, top, PEND_L, -Math.PI / 2 - PEND_A, -Math.PI / 2 + PEND_A); c.stroke(); c.setLineDash([]);
  c.strokeStyle = '#59606B'; c.lineWidth = 0.17; c.beginPath(); c.moveTo(x, top); c.lineTo(bx, by); c.stroke(); c.strokeStyle = '#D5DAE0'; c.lineWidth = 0.08; c.stroke(); disc(c, x, top, 0.24, '#F5A524', '#8A5A12', 0.05);
  c.translate(bx, by); c.rotate(a); const R = PEND_R; disc(c, 0, 0, R, '#8E4EC6'); c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? R * 0.32 : R * 0.72, an = Math.PI / 2 + k * Math.PI / 5; c.lineTo(r * Math.cos(an), r * Math.sin(an)); } c.closePath(); c.fillStyle = '#FFD65C'; c.fill();
  c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = rgr(c, 'pend', -R * 0.4, R * 0.45, 0.05, 0, 0, R, [[0, 'rgba(255,255,255,.45)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.35)']]); c.fill(); c.strokeStyle = '#4B2470'; c.lineWidth = 0.06; c.stroke(); c.restore();
}
function drawFerris(c, F, cabs, n) {   // F: {x, y, R, cx}; cabs — где кабинки, n — сколько четвертей прошло
  const { cx, y, R } = F, T = THEME_DARK; c.save(); c.lineCap = 'round';
  c.strokeStyle = T ? '#6E6890' : '#8FA3B4'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(cx - R * 0.55, y - R - 4); c.lineTo(cx, y); c.lineTo(cx + R * 0.55, y - R - 4); c.stroke();
  const wy = y + 1.4;   // обод — чуть выше пола кабинок: они висят на нём
  c.strokeStyle = '#E85D9B'; c.lineWidth = 0.2; c.beginPath(); c.arc(cx, wy, R, 0, 7); c.stroke(); c.strokeStyle = T ? '#F7B3D0' : '#C23D78'; c.lineWidth = 0.07; c.beginPath(); c.arc(cx, wy, R * 0.9, 0, 7); c.stroke();
  c.lineWidth = 0.09; c.strokeStyle = T ? '#B8B4D0' : '#A8637F'; c.beginPath(); for (let k = 0; k < 16; k++) { const a = -n * Math.PI / 2 + k * Math.PI / 8; c.moveTo(cx, wy); c.lineTo(cx + R * Math.cos(a), wy + R * Math.sin(a)); } c.stroke();
  for (let k = 0; k < 24; k++) { const a = -n * Math.PI / 2 + k * Math.PI / 12; disc(c, cx + R * Math.cos(a), wy + R * Math.sin(a), 0.09, k % 2 ? '#FFE08A' : '#FFFFFF'); }
  disc(c, cx, wy, 0.45, '#F5A524', '#8A5A12', 0.06); disc(c, cx, wy, 0.17, '#FFF3DC');
  cabs.forEach(([x, y0, l, r], k) => {
    c.strokeStyle = '#6A4A5A'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(x - FW_C / 2 + 0.07, y0); c.lineTo(x - FW_C / 2 + 0.07, y0 + 2.6); c.lineTo(x + FW_C / 2 - 0.07, y0 + 2.6); c.lineTo(x + FW_C / 2 - 0.07, y0); c.stroke();
    c.beginPath(); c.moveTo(x - FW_C / 2 - 0.1, y0 + 2.55); c.quadraticCurveTo(x, y0 + 3.3, x + FW_C / 2 + 0.1, y0 + 2.55); c.closePath(); c.fillStyle = PARK_C[k]; c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.04; c.stroke();
    c.save(); c.translate(x, y0 - 0.12); rrect(c, -FW_C / 2, -0.12, FW_C, 0.24, 0.07); solid(c, PARK_C[k], 0.12, 'rgba(0,0,0,.45)', 0.035); c.restore();
    c.lineWidth = 0.13; for (const [on, s] of [[l, -1], [r, 1]]) if (on) { c.strokeStyle = PARK_C[k]; c.beginPath(); c.moveTo(x + s * (FW_C / 2 - 0.07), y0); c.lineTo(x + s * (FW_C / 2 - 0.07), y0 + 1.5); c.stroke(); }
  });
  c.restore();
}
function drawTgt(c, m, t, hit) {
  const [x, y, A] = m, yy = tgtY(m, t), g = m[1] - m[2]; c.save();
  c.strokeStyle = THEME_DARK ? '#8C86B0' : '#7C6A5C'; c.lineWidth = 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, m.g8 ?? g - 2); c.lineTo(x, y + A + 0.7); c.stroke(); if (A) { c.lineWidth = 0.2; c.strokeStyle = 'rgba(90,96,107,.5)'; c.beginPath(); c.moveTo(x, y - A); c.lineTo(x, y + A); c.stroke(); }
  c.translate(x, yy); if (hit) c.scale(0.28, 1);
  const R = TGT_R; disc(c, 0, 0, R, '#FFFFFF', '#7E1D22', 0.05); disc(c, 0, 0, R * 0.8, hit ? '#46A758' : '#E5484D'); disc(c, 0, 0, R * 0.55, '#FFFFFF'); disc(c, 0, 0, R * 0.3, hit ? '#46A758' : '#E5484D'); c.restore();
}
function drawClown(c, x, y, h, rise, open, t) {
  c.save(); c.strokeStyle = '#6A4A5A'; c.lineCap = 'round'; c.lineWidth = 0.16; c.beginPath(); c.moveTo(x - 0.1, y - 0.03); c.lineTo(x - 0.1, y + GATE8_H + 0.55); c.moveTo(x + 0.6, y - 0.03); c.lineTo(x + 0.6, y + GATE8_H + 0.55); c.stroke();
  const top = y + GATE8_H + 0.55; c.beginPath(); c.moveTo(x - 0.65, top); c.quadraticCurveTo(x + 0.25, top + 1.5, x + 1.15, top); for (let i = 0; i < 4; i++) c.quadraticCurveTo(x + 1.15 - (i + 0.5) * 0.45, top - 0.3, x + 1.15 - (i + 1) * 0.45, top); c.closePath(); c.fillStyle = '#E5484D'; c.fill(); c.strokeStyle = '#7E1D22'; c.lineWidth = 0.05; c.stroke();
  // щит с полосами уезжает вверх, под навес
  c.beginPath(); c.rect(x - 2, y - 0.1, 5, GATE8_H + 0.6); c.clip(); c.translate(0, Math.min(rise, GATE8_H + 1));
  for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#FFF3DC' : '#3E8BD8'; c.fillRect(x, y + i * GATE8_H / 7, 0.5, GATE8_H / 7 + 0.01); } c.strokeStyle = '#1D4F86'; c.lineWidth = 0.05; c.strokeRect(x, y, 0.5, GATE8_H);
  // клоун: нос — цель
  const cy = y + h, cx = x - 0.05; for (const s of [-1, 1]) disc(c, cx, cy + 0.12 + s * 0.0 + (s > 0 ? 0.62 : 0.1), 0.28, '#F5A524', '#8A5A12', 0.03);
  disc(c, cx, cy + 0.12, 0.62, '#FFE3C8', '#8A5A42', 0.045); c.beginPath(); c.moveTo(cx - 0.42, cy + 0.6); c.lineTo(cx + 0.05, cy + 1.45); c.lineTo(cx + 0.5, cy + 0.55); c.quadraticCurveTo(cx, cy + 0.85, cx - 0.42, cy + 0.6); c.closePath(); c.fillStyle = '#8E4EC6'; c.fill(); c.strokeStyle = '#4B2470'; c.lineWidth = 0.035; c.stroke(); disc(c, cx + 0.05, cy + 1.45, 0.13, '#FFD65C', '#8A5A12', 0.025);
  for (const s of [-0.26, 0.2]) { disc(c, cx + s, cy + 0.36, 0.11, '#FFFFFF', '#5A4A4A', 0.02); disc(c, cx + s - 0.03, cy + 0.36, 0.055, '#2B2D31'); }
  c.beginPath(); c.arc(cx - 0.03, cy - 0.12, 0.33, Math.PI * 1.15, Math.PI * 1.85); c.strokeStyle = '#C8323A'; c.lineWidth = 0.1; c.stroke();
  const p = open ? 0.19 : 0.21 + 0.03 * Math.sin(t * 5); disc(c, cx - 0.05, cy, p, open ? '#46A758' : '#E5253A', open ? '#23602F' : '#7E1D22', 0.035); disc(c, cx - 0.11, cy + 0.07, 0.06, 'rgba(255,255,255,.75)');
  c.restore();
}
function drawPrize(c, x, y, t) {   // приз — плюшевая звезда с бантом
  c.save(); c.translate(x, y + Math.sin(t * 2 + x * 1.3) * 0.07); c.rotate(Math.sin(t * 1.7 + x) * 0.12); disc(c, 0, 0, 0.46, 'rgba(255,214,92,.22)');
  rrect(c, -0.29, -0.3, 0.58, 0.5, 0.05); solid(c, '#E85D9B', 0.28, '#8A2456', 0.035); rrect(c, -0.34, 0.1, 0.68, 0.17, 0.04); c.fillStyle = '#F27FB2'; c.fill(); c.strokeStyle = '#8A2456'; c.lineWidth = 0.03; c.stroke();
  c.fillStyle = '#FFE08A'; c.fillRect(-0.055, -0.29, 0.11, 0.55); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0.27); c.quadraticCurveTo(s * 0.32, 0.56, s * 0.3, 0.33); c.quadraticCurveTo(s * 0.2, 0.22, 0, 0.27); c.closePath(); c.fillStyle = '#FFE08A'; c.fill(); c.strokeStyle = '#A87B1E'; c.lineWidth = 0.025; c.stroke(); }
  c.restore();
}
// ---------- детали ----------
PARTS.turbo.x.draw = (c, x, y, q, o) => {
  const e = xState(o, q), on = !!(e && e.on), t = o && o.t || 0, S = o && o.S, ready = !S || S.turboAt === undefined ? 1 : clamp((S.t - S.turboAt - PHYS.turboT) / PHYS.turboR, 0, 1);
  c.save(); c.translate(x, y);
  if (on) { for (const [k, col] of [[1, 'rgba(62,139,216,.55)'], [0.66, '#6FD0FF'], [0.36, '#FFFFFF']]) { const l = (1.15 + 0.25 * Math.sin(t * 47)) * k; c.beginPath(); c.moveTo(-0.4, 0.17 * Math.sqrt(k)); c.quadraticCurveTo(-0.4 - l * 0.6, 0.15 * k, -0.4 - l, 0); c.quadraticCurveTo(-0.4 - l * 0.6, -0.15 * k, -0.4, -0.17 * Math.sqrt(k)); c.closePath(); c.fillStyle = col; c.fill(); } }
  c.beginPath(); c.moveTo(-0.44, 0.2); c.lineTo(-0.26, 0.13); c.lineTo(-0.26, -0.13); c.lineTo(-0.44, -0.2); c.closePath(); metal(c, 0.2, 0.028);
  rrect(c, -0.28, -0.19, 0.58, 0.38, 0.12); solid(c, '#3E8BD8', 0.19, '#1D4F86', 0.032);
  c.beginPath(); c.moveTo(0.3, 0.15); c.quadraticCurveTo(0.45, 0.08, 0.45, 0); c.quadraticCurveTo(0.45, -0.08, 0.3, -0.15); c.closePath(); metal(c, 0.15, 0.025);
  rrect(c, -0.2, -0.14, 0.42, 0.075, 0.035); c.fillStyle = 'rgba(8,30,60,.6)'; c.fill(); if (ready > 0.02) { rrect(c, -0.19, -0.13, Math.max(0.055, 0.4 * ready), 0.055, 0.027); c.fillStyle = ready >= 1 ? '#8CF0A0' : '#FFD65C'; c.fill(); }
  c.beginPath(); c.moveTo(0.06, 0.16); c.lineTo(-0.08, 0.02); c.lineTo(0.0, 0.02); c.lineTo(-0.05, -0.05); c.lineTo(0.1, 0.07); c.lineTo(0.02, 0.07); c.closePath(); c.fillStyle = '#FFE680'; c.fill();
  c.restore();
};
PARTS.gyro.x.draw = (c, x, y, q, o) => {
  const e = xState(o, q), on = !!(e && e.on), t = o && o.t || 0, a = on ? t * 14 : 0.5;
  c.save(); c.translate(x, y);
  disc(c, 0, 0, 0.33, 'rgba(142,78,198,.18)'); c.beginPath(); c.arc(0, 0, 0.32, 0, 7); c.strokeStyle = '#5A2D86'; c.lineWidth = 0.1; c.stroke(); c.strokeStyle = on ? '#D9B3FF' : '#A56BDB'; c.lineWidth = 0.055; c.stroke();
  c.save(); c.scale(1, 0.42); disc(c, 0, 0, 0.27, '#D5DAE0', '#59606B', 0.05); c.rotate(a); c.strokeStyle = '#7E8691'; c.lineWidth = 0.05; c.beginPath(); for (let k = 0; k < 3; k++) { const b = k * Math.PI / 3; c.moveTo(-0.23 * Math.cos(b), -0.23 * Math.sin(b)); c.lineTo(0.23 * Math.cos(b), 0.23 * Math.sin(b)); } c.stroke(); c.restore();
  c.beginPath(); c.moveTo(0, -0.38); c.lineTo(0, 0.38); c.strokeStyle = '#59606B'; c.lineWidth = 0.055; c.lineCap = 'round'; c.stroke(); disc(c, 0, 0, 0.085, '#FFD65C', '#8A5A12', 0.025); disc(c, 0, 0.38, 0.05, '#E5484D'); disc(c, 0, -0.38, 0.05, '#E5484D');
  if (on) { c.strokeStyle = 'rgba(190,130,255,.7)'; c.lineWidth = 0.035; for (const s of [0, Math.PI]) { c.beginPath(); c.arc(0, 0, 0.44, s + t * 3, s + t * 3 + 1.4); c.stroke(); } }
  c.restore();
};
PARTS.gun.x.draw = (c, x, y, q, o) => {
  const e = xState(o, q), S = o && o.S, u = e && S ? S.t - e.t : 9, k = u < 0.22 ? (1 - u / 0.22) * 0.12 : 0, n = e ? e.n : PHYS.gunN;
  c.save(); c.translate(x, y); c.save(); c.rotate(GUN_A[q.d ? 1 : 0]); c.translate(-k, 0);
  if (u < 0.12) for (let j = 0; j < 5; j++) disc(c, 0.62 + j * 0.06, (hash1(j + 3) - 0.5) * 0.35, 0.1, 'rgba(255,240,200,.8)');
  c.beginPath(); c.moveTo(-0.2, 0.13); c.lineTo(0.34, 0.16); c.lineTo(0.5, 0.21); c.lineTo(0.5, -0.21); c.lineTo(0.34, -0.16); c.lineTo(-0.2, -0.13); c.closePath(); solid(c, '#E5484D', 0.2, '#7E1D22', 0.032);
  c.fillStyle = '#FFF3DC'; c.fillRect(0.12, -0.143, 0.1, 0.286); c.beginPath(); c.ellipse(0.5, 0, 0.055, 0.19, 0, 0, 7); c.fillStyle = '#4A1216'; c.fill(); if (n > 0) disc(c, 0.42, 0, 0.13, '#FFD65C', '#8A5A12', 0.025); c.restore();
  disc(c, -0.14, 0, 0.24, '#F5A524', '#8A5A12', 0.032); disc(c, -0.2, 0.08, 0.08, 'rgba(255,255,255,.5)');
  for (let i = 0; i < PHYS.gunN; i++) disc(c, -0.26 + i * 0.08, -0.05, 0.032, i < n ? '#FFFFFF' : 'rgba(90,50,10,.55)');
  c.restore();
};
Object.assign(PARTS.turbo.x, { ico: 1.8, icx: 0.05 }); Object.assign(PARTS.gyro.x, { ico: 1.9, icx: 0 }); Object.assign(PARTS.gun.x, { ico: 1.8, icx: -0.1 });

WX[8].look = {
  dust: true,
  back: drawParkBack, decor: drawParkDecor, gem: drawPrize,
  stat(c, tr) { if (!tr.loops) return; for (const L of tr.loops) drawLoop(c, L); },
  build(c, tr, t) {
    if (!tr.loops) return;
    for (const q of tr.tramps) drawTramp(c, q, 9); for (const q of tr.kats) drawKat(c, q, 0, 9);
    for (const [x0, x1, y, h] of tr.sees) { const L = x1 - x0; drawSee(c, (x0 + x1) / 2, y, L, h, Math.asin(Math.min(0.9, 2 * (h - 0.12) / L))); }
    for (const [x0, x1, y, n, v] of tr.drums) { const s = (x1 - x0) / n; for (let k = 0; k < n; k++) drawDrum(c, x0 + (k + 0.5) * s, y - DRUM_R, -t * v / DRUM_R, v); }
    for (const [x, y, R] of tr.fws) { const cx = x + 0.15 + FW_C / 2 + R; drawFerris(c, { x, y, R, cx }, [0, 1, 2, 3].map((k) => { const a = Math.PI + Math.PI / 2 * k; return [cx + R * Math.cos(a), y + R * Math.sin(a), k !== 0, k !== 2]; }), 0); }
    for (const q of tr.pends) drawPend(c, q, t); for (const m of tr.tgts) drawTgt(c, m, t, false); for (const [x, y, h] of tr.gates8) drawClown(c, x, y, h, 0, false, t);
  },
  run(c, S) {
    const x0 = S.cabPos().x, near = (a, b) => b > x0 - 45 && a < x0 + 45;
    S.tramps.forEach((q, i) => { if (near(q.x, q.x + 3)) drawTramp(c, S.tr.tramps[i], S.t - q.t); });
    S.kats.forEach((q, i) => { if (near(q.x, q.x + 5)) drawKat(c, S.tr.kats[i], q.on >= 0 ? 1 : 2, S.t - q.t); });
    for (const q of S.sees) if (near(q.x - 8, q.x + 8)) drawSee(c, q.x, q.y, q.L, q.h, q.body.getAngle());
    for (const q of S.drums) { const p = q.body.getPosition(); if (near(p.x, p.x)) drawDrum(c, p.x, p.y, q.body.getAngle(), q.v); }
    for (const F of S.fws) if (near(F.x, F.x + 16)) { drawFerris(c, F, F.cabs.map((Q) => { const p = Q.b.getPosition(); return [p.x, p.y, Q.lo, Q.ro]; }), fwTurn(F.T, F.t)); if (F.barOn) { c.strokeStyle = '#F5A524'; c.lineWidth = 0.15; c.lineCap = 'round'; c.beginPath(); c.moveTo(F.x - 0.1, F.y); c.lineTo(F.x - 0.1, F.y + 1.5); c.stroke(); } }
    for (const q of S.tr.pends) if (near(q[0], q[0])) drawPend(c, q, S.t);
    for (const m of S.tgts) if (near(m.x, m.x)) drawTgt(c, m.m, S.t, m.hit);
    for (const g of S.gates8) if (near(g.x, g.x)) drawClown(c, g.x, g.y, g.h, g.rise, g.open, S.t);
  },
  front(c, tr, t, S) {
    if (!S) return;
    for (const q of S.shots) { const p = q.body.getPosition(); disc(c, p.x, p.y, PHYS.gunR, '#FFD65C', '#8A5A12', 0.035); disc(c, p.x - 0.05, p.y + 0.06, 0.05, 'rgba(255,255,255,.8)'); }
    for (const q of S.pops8) { const u = (S.t - q.t) / 0.9; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + q.x, r = 0.3 + u * (1.1 + 0.8 * hash1(k)); c.save(); c.translate(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r - u * u * 0.9); c.rotate(a + u * 6); c.globalAlpha = 1 - u; c.fillStyle = PARK_C[k % 6]; c.fillRect(-0.09, -0.05, 0.18, 0.1); c.restore(); } }
  },
  fx(S, add, rnd, dt) {
    for (const q of S.xp.turbo) if (q.on && Math.random() < 40 * dt) { const p = q.body.getWorldPoint(planck.Vec2(q.lp.x - 0.7, q.lp.y)); add(p.x, p.y, rnd(-3, -1), rnd(-0.4, 0.6), rnd(0.1, 0.18), rnd(0.3, 0.45), 0.5, THEME_DARK ? '150,190,240' : '120,170,225', 0.5); }
  }
};
Object.assign(WX_SND, {
  turbo: () => { tone(180, 0.75, 'sawtooth', 0.045, 620); tone(90, 0.6, 'square', 0.03, 260); },
  shot: () => { tone(240, 0.1, 'square', 0.07, 90); tone(700, 0.05, 'sine', 0.05, 300, 0.01); },
  loop: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.05, f, i * 0.07)),
  tramp: () => { tone(170, 0.28, 'sine', 0.12, 520); tone(340, 0.2, 'triangle', 0.04, 900, 0.03); },
  katin: () => { for (let i = 0; i < 4; i++) tone(260 + i * 40, 0.04, 'square', 0.035, 200, i * 0.13); },
  kat: () => { tone(120, 0.22, 'sawtooth', 0.07, 520); tone(60, 0.18, 'sine', 0.12, 40); },
  ding: () => { tone(1568, 0.35, 'sine', 0.09); tone(2093, 0.3, 'sine', 0.05, 2093, 0.06); },
  gate: () => { tone(300, 0.35, 'triangle', 0.05, 700, 0.05); },
  whoosh: () => { tone(320, 0.22, 'sine', 0.025, 140); }
});
