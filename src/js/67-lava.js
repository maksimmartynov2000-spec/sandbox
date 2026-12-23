// Вулкан (седьмой мир): рисунок. Пепельное небо, вулканы с потоками, лавовые озёра и потоки, корка, скалы под бур, фонтаны, источники.
COLX[7] = {
  light: Object.assign({}, COL.light, { bg: '#E9C3A0', ground: '#7A6660', groundTop: '#4E3F3C', groundDeep: '#695650', cave: '#3A2D2B', far: '#B98A78', far2: '#D3A58C', w0: '#F6E2C6', w1: '#E4A67E', rock: '#8A7B76', rockEdge: '#54464A', snow: '#A79B96', drift: '#B7ACA6', driftEdge: '#8C817C', av: '#E8621E', avEdge: '#8E2A10', thin: '#5A4844', thinEdge: '#E8762A', smoke: 'rgba(120,98,92,.32)', glow: '#F2752A' }),
  dark: Object.assign({}, COL.dark, { bg: '#1D1215', ground: '#352A2B', groundTop: '#6E5550', groundDeep: '#2B2122', cave: '#120B0D', far: '#33201F', far2: '#402722', w0: '#2A181B', w1: '#4A231C', rock: '#54494A', rockEdge: '#2C2425', snow: '#7B716E', drift: '#6A605E', driftEdge: '#4A4240', av: '#D6561A', avEdge: '#7A2410', thin: '#453736', thinEdge: '#D9682A', smoke: 'rgba(170,140,132,.14)', glow: '#E86A24' })
};
function drawVolcBack(c, cam, base) {
  const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, THEME_COL.w0); g.addColorStop(1, THEME_COL.w1);
  c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  const still = reduceMotion() ? 0 : performance.now() / 1000;
  for (const [k, col, amp, st, dy, z] of [[0.07, THEME_COL.far2, 11, 22, 1.4, 1], [0.18, THEME_COL.far, 6.5, 13, 0.6, 7]]) {
    const s = cam.s * 0.6, X = (n) => n * st * s + cam.ox * k, n0 = Math.floor((-cam.ox * k) / (st * s)) - 1;
    for (let n = n0; X(n) < VW + st * s * 1.5; n++) {
      const q = hash1(n + z), x = X(n) + q * st * s * 0.3, h = (amp * (0.55 + 0.45 * q) + dy) * s, w = h * (1.05 + 0.3 * hash1(n + z + 3)), cr = h * 0.14, y0 = base - dy * s * 0.5;
      // дым из кратера
      if (z === 1 || q > 0.5) for (let j = 0; j < 5; j++) { const u = ((still * 0.05 + j / 5 + q) % 1); c.beginPath(); c.arc(x + (Math.sin(u * 5 + n) * 0.5 + u * 1.6) * cr * 1.6, y0 - h - u * h * 0.55, cr * (0.55 + u * 1.5), 0, Math.PI * 2); c.globalAlpha = (1 - u) * Math.min(1, u * 6); c.fillStyle = THEME_COL.smoke; c.fill(); } c.globalAlpha = 1;
      c.beginPath(); c.moveTo(x - w, y0 + h); c.lineTo(x - w, y0); c.quadraticCurveTo(x - w * 0.35, y0 - h * 0.35, x - cr, y0 - h); c.quadraticCurveTo(x, y0 - h * 0.93, x + cr, y0 - h); c.quadraticCurveTo(x + w * 0.35, y0 - h * 0.35, x + w, y0); c.lineTo(x + w, y0 + h); c.closePath(); c.fillStyle = col; c.fill();
      // лава по склону
      c.strokeStyle = THEME_COL.glow; c.globalAlpha = z === 1 ? 0.45 : 0.75; c.lineCap = 'round'; c.lineWidth = Math.max(1.5, cr * 0.22);
      c.beginPath(); c.moveTo(x - cr * 0.8, y0 - h * 0.985); c.quadraticCurveTo(x, y0 - h * 0.92, x + cr * 0.8, y0 - h * 0.985); c.stroke();
      if (q > 0.3) { c.beginPath(); c.moveTo(x + cr * 0.2, y0 - h * 0.94); c.quadraticCurveTo(x + cr * (0.1 + q), y0 - h * 0.8, x + cr * 0.6, y0 - h * 0.66); c.quadraticCurveTo(x + cr * 1.5, y0 - h * 0.52, x + cr * 1.3, y0 - h * 0.4); c.stroke(); }
      c.globalAlpha = 1;
    }
    c.fillStyle = col; c.fillRect(0, base - dy * s * 0.5 - 1, VW, VH);
  }
  // искры и пепел в воздухе
  for (let k = 0; k < 26; k++) {
    const u = (hash1(k) + still * (0.03 + 0.04 * hash1(k + 5))) % 1, x = ((hash1(k + 40) * (VW + 60) + cam.ox * 0.3 + Math.sin(still + k) * 8) % (VW + 60) + VW + 60) % (VW + 60) - 30, y = VH * (0.95 - u * 0.9), r = 0.8 + hash1(k + 70) * 1.3;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = k % 3 ? THEME_COL.glow : THEME_COL.smoke; c.globalAlpha = Math.min(1, (1 - u) * 1.6) * 0.8; c.fill();
  }
  c.globalAlpha = 1;
}
// земля: камни, светящиеся трещины, сухие кусты
function drawVolcDecor(c, tr, x0, x1) {
  c.fillStyle = THEME_COL.groundDeep; c.beginPath();
  for (let k = Math.floor(x0 / 1.6); k <= x1 / 1.6; k++) {
    const x = (k + hash1(k + 31) * 0.8) * 1.6, g = groundAt(tr, x), a = groundAt(tr, x + 0.6), b = groundAt(tr, x - 0.6); if (g === null || a === null || b === null) continue;
    const y = Math.min(g, a, b) - 0.9 - hash1(k + 41) * 4.5, r = 0.1 + hash1(k + 51) * 0.16; c.moveTo(x + r * 1.4, y); c.lineTo(x + r * 0.4, y + r); c.lineTo(x - r, y + r * 0.7); c.lineTo(x - r * 1.3, y - r * 0.4); c.lineTo(x + r * 0.2, y - r * 0.8); c.closePath();
  }
  c.fill();
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let k = Math.floor(x0 / 5.3); k <= x1 / 5.3; k++) {
    const q = hash1(k + 3.5), x = (k + hash1(k + 9) * 0.6) * 5.3, g = groundAt(tr, x), a = groundAt(tr, x + 1), b = groundAt(tr, x - 1); if (g === null || a === null || b === null || Math.abs(a - b) > 0.8) continue;
    if (q < 0.5) {   // трещина с лавой в глубине
      const y = Math.min(g, a, b) - 0.7 - q * 3; c.beginPath(); c.moveTo(x - 0.9, y); c.lineTo(x - 0.35, y - 0.3); c.lineTo(x, y - 0.12); c.lineTo(x + 0.4, y - 0.5); c.lineTo(x + 0.95, y - 0.42); c.moveTo(x, y - 0.12); c.lineTo(x + 0.18, y + 0.3);
      c.strokeStyle = THEME_COL.glow; c.globalAlpha = 0.6; c.lineWidth = 0.11; c.stroke(); c.globalAlpha = 1; c.strokeStyle = '#FFD27A'; c.lineWidth = 0.035; c.stroke();
    } else if (q < 0.75 && Math.abs(a - b) < 0.3) {   // обгоревший кустик
      c.strokeStyle = THEME_COL.groundTop; c.lineWidth = 0.06; c.beginPath(); c.moveTo(x, g - 0.03); c.lineTo(x + 0.03, g + 0.45); c.moveTo(x, g + 0.2); c.lineTo(x - 0.2, g + 0.5); c.moveTo(x + 0.02, g + 0.28); c.lineTo(x + 0.22, g + 0.62); c.moveTo(x - 0.1, g + 0.35); c.lineTo(x - 0.12, g + 0.6); c.stroke();
    } else if (Math.abs(a - b) < 0.3) { c.beginPath(); c.moveTo(x - 0.3, g - 0.02); c.lineTo(x - 0.18, g + 0.2); c.lineTo(x + 0.08, g + 0.27); c.lineTo(x + 0.3, g - 0.02); c.closePath(); solid(c, THEME_COL.rock, 0.25, THEME_COL.rockEdge, 0.035); }
  }
}
// мягкое зарево над лавой: половина эллипса, к краям гаснет
function lavaGlow(c, x0, x1, y, h) {
  const m = (x0 + x1) / 2, k = (x1 - x0) / 2 + 0.6; c.save(); c.beginPath(); c.rect(x0 - 0.6, y, 2 * k, h); c.clip(); c.translate(m, y); c.scale(k / h, 1);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, h); g.addColorStop(0, 'rgba(255,140,50,.36)'); g.addColorStop(0.6, 'rgba(255,140,50,.14)'); g.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = g; c.fillRect(-h, 0, 2 * h, h); c.restore();
}
// лава от x0 до x1 с поверхностью y; lo — до какой глубины
function lavaBody(c, x0, x1, y, lo, t) {
  const n = Math.max(6, Math.ceil((x1 - x0) / 0.4)), top = (x) => y + 0.05 * Math.sin(x * 2.1 + t * 1.6) + 0.03 * Math.sin(x * 4.7 - t * 2.2);
  const path = () => { c.beginPath(); c.moveTo(x0, lo); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; c.lineTo(x, top(x)); } c.lineTo(x1, lo); c.closePath(); };
  path(); const g = c.createLinearGradient(0, y + 0.1, 0, Math.max(lo, y - 3)); g.addColorStop(0, '#FFC24A'); g.addColorStop(0.12, '#F98A2B'); g.addColorStop(0.55, '#DE4A17'); g.addColorStop(1, '#8E1F0E'); c.fillStyle = g; c.fill();
  // светлые прожилки
  c.save(); path(); c.clip(); c.strokeStyle = 'rgba(255,214,120,.55)'; c.lineWidth = 0.07; c.lineCap = 'round';
  for (let k = 0; k < (x1 - x0) / 1.2; k++) { const x = x0 + ((k * 1.2 + t * 0.22 + hash1(k) * 0.6) % (x1 - x0)), yy = y - 0.3 - hash1(k + 7) * 1.4; c.beginPath(); c.moveTo(x - 0.35, yy); c.quadraticCurveTo(x, yy + 0.12, x + 0.4, yy - 0.03); c.stroke(); }
  c.restore();
  // пузыри на поверхности
  for (let k = 0; k < (x1 - x0) / 1.7; k++) { const u = (t * 0.55 + hash1(k + 11)) % 1, x = x0 + 0.4 + (k + 0.5 * hash1(k + 21)) * 1.7; if (x > x1 - 0.3) break; const r = 0.15 * Math.sin(u * Math.PI); if (r > 0.02) { disc(c, x, top(x) + r * 0.3, r, '#FFB13D', '#D9531A', 0.03); disc(c, x - r * 0.3, top(x) + r * 0.6, r * 0.25, 'rgba(255,255,255,.7)'); } }
  // зарево над лавой
  lavaGlow(c, x0, x1, y, 2.6);
}
// корка: клетки, которые сейчас застыли; k — сколько ещё держится (0…1)
function drawCrustCell(c, x, w, y, h, k, i) {
  c.beginPath(); c.moveTo(x - w / 2, y - h); c.lineTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w / 2, y - h); c.lineTo(x + w * 0.2, y - h - 0.05); c.lineTo(x - w * 0.2, y - h + 0.04); c.closePath();
  c.fillStyle = THEME_DARK ? '#5B5051' : '#4C4244'; c.fill();
  c.beginPath(); c.moveTo(x - w / 2, y - 0.03); c.lineTo(x + w / 2, y - 0.03); c.strokeStyle = THEME_DARK ? '#8C7E7D' : '#8A7C7A'; c.lineWidth = 0.06; c.stroke();
  c.beginPath(); c.moveTo(x - w * 0.3 + (i % 2) * 0.12, y - 0.05); c.lineTo(x - w * 0.05, y - h * 0.5); c.lineTo(x + w * 0.12, y - h * 0.9); c.strokeStyle = `rgba(255,150,60,${(0.25 + 0.75 * (1 - k)).toFixed(2)})`; c.lineWidth = 0.04 + 0.05 * (1 - k); c.stroke();
}
const LGAPS = new WeakMap();   // пропасти этого мира: на дне — лава
function lavaGaps(tr) {
  let L = LGAPS.get(tr); if (L) return L; L = [];
  let a = null, y = 0; for (let x = 0; x <= tr.endX; x += 0.2) { const g = groundAt(tr, x); if (g === null) { if (a === null) a = x - 0.2; } else { if (a !== null) { const lake = (tr.lavas || []).some((q) => q[0] < x && q[1] > a); if (!lake) L.push([a, x, Math.min(y, g) - 3.4]); a = null; } y = g; } }
  LGAPS.set(tr, L); return L;
}
function drawVolcStat(c, tr, t) {
  if (!tr.lavas) return;
  for (const [a, b, y] of lavaGaps(tr)) lavaBody(c, a - 0.6, b + 0.6, y, y - 8, t);
  for (const [a, b, y] of tr.lavas) { c.fillStyle = THEME_COL.groundDeep; c.fillRect(a - 0.02, y - LAVA_D - 0.02, b - a + 0.04, 0.08); lavaBody(c, a, b, y - LAVA_Y, y - LAVA_D, t); }
  for (const [a, b, y] of tr.flows) {   // мелкий поток поперёк дороги
    c.beginPath(); c.moveTo(a - 0.15, y - 0.02); c.quadraticCurveTo(a + 0.3, y - 0.42, a + 0.8, y - 0.45); c.lineTo(b - 0.8, y - 0.45); c.quadraticCurveTo(b - 0.3, y - 0.42, b + 0.15, y - 0.02);
    for (let x = b; x >= a - 0.01; x -= 0.3) c.lineTo(x, y + 0.09 + 0.035 * Math.sin(x * 3 + t * 3)); c.closePath();
    const g = c.createLinearGradient(0, y + 0.1, 0, y - 0.45); g.addColorStop(0, '#FFC24A'); g.addColorStop(0.35, '#F98A2B'); g.addColorStop(1, '#C93F14'); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,225,150,.8)'; c.lineWidth = 0.05; c.beginPath(); for (let x = a + ((t * 0.9) % 1); x < b - 0.4; x += 1) { c.moveTo(x, y - 0.02); c.lineTo(x + 0.4, y - 0.04); } c.stroke();
    lavaGlow(c, a, b, y, 1.8);
  }
  for (const [x, y] of tr.springs) {   // источник: чаша с водой и капля над ней
    const g = groundAt(tr, x) ?? y - 0.5;
    c.beginPath(); c.moveTo(x - 0.75, g - 0.02); c.quadraticCurveTo(x - 0.62, g + 0.3, x - 0.4, g + 0.16); c.lineTo(x + 0.4, g + 0.16); c.quadraticCurveTo(x + 0.62, g + 0.3, x + 0.75, g - 0.02); c.closePath(); solid(c, THEME_COL.rock, 0.3, THEME_COL.rockEdge, 0.04);
    c.beginPath(); c.ellipse(x, g + 0.17, 0.42, 0.09, 0, 0, Math.PI * 2); c.fillStyle = '#6CC7EC'; c.fill();
    for (let k = 0; k < 3; k++) { const u = (t * 0.8 + k / 3) % 1, s = k - 1; disc(c, x + s * 0.28 * u, g + 0.2 + Math.sin(u * Math.PI) * (0.55 + 0.2 * (k % 2)), 0.06, '#8FD8F4', '#3E9AC4', 0.015); }
    drawDropIco(c, x, y + 0.75 + Math.sin(t * 2 + x) * 0.06, 0.42);
  }
}
function drawDropIco(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s); c.quadraticCurveTo(x + s * 0.75, y, x + s * 0.55, y - s * 0.35); c.arc(x, y - s * 0.3, s * 0.55, 0, Math.PI, true); c.quadraticCurveTo(x - s * 0.75, y, x, y + s); c.closePath(); c.fillStyle = '#4FB4E2'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.05; c.stroke(); disc(c, x - s * 0.18, y - s * 0.3, s * 0.14, 'rgba(255,255,255,.85)'); }
function drawMassCell(c, x, y, w, h, k, i, j) {   // k — насколько цел камень
  const s = hash1(i * 7 + j * 3 + Math.round(x)), e = 0.03;
  c.beginPath(); c.moveTo(x - w / 2 + e + s * 0.05, y - h / 2 + e); c.lineTo(x + w / 2 - e, y - h / 2 + e + s * 0.04); c.lineTo(x + w / 2 - e - s * 0.05, y + h / 2 - e); c.lineTo(x - w / 2 + e, y + h / 2 - e - s * 0.05); c.closePath();
  c.fillStyle = s > 0.66 ? (THEME_DARK ? '#6A5C59' : '#A08D84') : s > 0.33 ? (THEME_DARK ? '#5F5250' : '#94817A') : (THEME_DARK ? '#554948' : '#887670'); c.fill(); c.strokeStyle = THEME_COL.rockEdge; c.lineWidth = 0.05; c.stroke();
  c.beginPath(); c.moveTo(x - w * 0.36, y + h * 0.34); c.lineTo(x + w * 0.2, y + h * 0.36); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 0.05; c.stroke();
  if (k < 0.95) { c.beginPath(); c.moveTo(x - w * 0.4, y); c.lineTo(x, y + h * 0.1); c.lineTo(x + w * 0.2, y - h * 0.3); c.moveTo(x, y + h * 0.1); c.lineTo(x + w * 0.1, y + h * 0.4); c.strokeStyle = '#2F2527'; c.lineWidth = 0.05; c.stroke(); }
}
function drawMassBack(c, M) { c.fillStyle = THEME_COL.cave; c.globalAlpha = 0.55; c.fillRect(M[0], M[2], M[1] - M[0], M[3]); c.globalAlpha = 1; }
function drawMass(c, [x0, x1, y, h]) {   // целая скала (в мастерской)
  const nx = Math.max(1, Math.round((x1 - x0) / MASS_C)), ny = Math.max(1, Math.round(h / MASS_C)), w = (x1 - x0) / nx, u = h / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) drawMassCell(c, x0 + (i + 0.5) * w, y + (j + 0.5) * u, w, u, 1, i, j);
}
function drawFount(c, F, t) {
  const [x, y, P, s, H] = F, ph = phaseOf(t, P, s), on = ph < FOUNT_T, warn = P - ph < 0.7;
  c.beginPath(); c.moveTo(x - 0.7, y - 0.03); c.lineTo(x - 0.32, y + 0.2); c.lineTo(x + 0.32, y + 0.2); c.lineTo(x + 0.7, y - 0.03); c.closePath(); solid(c, THEME_COL.rock, 0.25, THEME_COL.rockEdge, 0.045);
  c.beginPath(); c.ellipse(x, y + 0.2, 0.3, 0.075, 0, 0, Math.PI * 2); c.fillStyle = on || warn ? '#FFC24A' : '#D9531A'; c.fill();
  if (on) {
    const k = Math.min(1, ph / 0.2) * (ph > FOUNT_T - 0.25 ? (FOUNT_T - ph) / 0.25 : 1), top = y + H * k;
    const g = c.createLinearGradient(0, y, 0, top + 0.01); g.addColorStop(0, '#FFD061'); g.addColorStop(0.4, '#F98A2B'); g.addColorStop(1, 'rgba(222,74,23,.85)');
    c.beginPath(); c.moveTo(x - 0.3, y + 0.2); c.quadraticCurveTo(x - 0.22, (y + top) / 2, x - 0.42, top); c.quadraticCurveTo(x, top + 0.5, x + 0.42, top); c.quadraticCurveTo(x + 0.22, (y + top) / 2, x + 0.3, y + 0.2); c.closePath(); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,236,170,.75)'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(x - 0.03, y + 0.3); c.quadraticCurveTo(x + 0.05, (y + top) / 2, x - 0.02, top - 0.2); c.stroke();
    for (let q = 0; q < 9; q++) { const a = (t * 1.6 + q / 9) % 1, sx = (hash1(q) - 0.5) * 2.6; disc(c, x + sx * a, top + 0.4 * Math.sin(a * Math.PI) - a * a * 1.8, 0.12 * (1 - a * 0.6), q % 2 ? '#F98A2B' : '#FFC24A'); }
  } else if (warn) for (let k = 0; k < 4; k++) { const u = (t * 2.4 + k / 4) % 1; disc(c, x + (k - 1.5) * 0.13, y + 0.25 + u * 0.7, 0.07 * (1 - u) + 0.02, '#FFB13D'); }
}
function drawRuby(c, x, y, t) {
  c.save(); c.translate(x, y + Math.sin(t * 2 + x * 1.3) * 0.07); disc(c, 0, 0, 0.42, 'rgba(255,90,110,.2)');
  c.beginPath(); c.moveTo(-0.34, 0.08); c.lineTo(-0.18, 0.28); c.lineTo(0.18, 0.28); c.lineTo(0.34, 0.08); c.lineTo(0, -0.36); c.closePath(); solid(c, '#E0334E', 0.34, '#7E1226', 0.035);
  c.beginPath(); c.moveTo(-0.34, 0.08); c.lineTo(0.34, 0.08); c.moveTo(-0.14, 0.08); c.lineTo(0, -0.36); c.lineTo(0.14, 0.08); c.lineTo(0, 0.28); c.closePath(); c.strokeStyle = 'rgba(255,200,210,.6)'; c.lineWidth = 0.025; c.stroke();
  c.beginPath(); c.moveTo(-0.24, 0.1); c.lineTo(-0.14, 0.24); c.lineTo(-0.04, 0.24); c.lineTo(-0.12, 0.1); c.closePath(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); c.restore();
}
// ---------- детали ----------
PARTS.cooler.x.draw = (c, x, y, q, o) => {
  const e = xState(o, q), on = !!(e && e.on), t = o && o.t || 0;
  c.save(); c.translate(x, y);
  if (on) {   // струя
    for (let k = 0; k < 10; k++) { const u = (t * 2.6 + k / 10) % 1, a = (hash1(k) - 0.6) * 0.35; disc(c, 0.42 + u * 2.7, 0.08 + u * a * 2 - u * u * 0.9, 0.05 + u * 0.13, `rgba(140,214,245,${(0.75 * (1 - u)).toFixed(2)})`); }
  }
  rrect(c, -0.34, -0.22, 0.5, 0.44, 0.13); solid(c, '#3E9AC4', 0.22, '#1F5F80', 0.032);
  rrect(c, -0.26, -0.13, 0.13, 0.26, 0.05); c.fillStyle = 'rgba(10,40,60,.55)'; c.fill(); const w = e && o.S && o.S.waterMax ? o.S.water / o.S.waterMax : 1; if (w > 0.02) { c.fillStyle = '#BFEBFA'; c.fillRect(-0.245, -0.115, 0.1, 0.23 * w); }
  c.beginPath(); c.moveTo(0.16, -0.05); c.lineTo(0.3, -0.05); c.lineTo(0.42, -0.1); c.lineTo(0.42, 0.18); c.lineTo(0.3, 0.12); c.lineTo(0.16, 0.12); c.closePath(); metal(c, 0.14, 0.025);
  drawDropIco(c, 0.03, 0, 0.13);
  c.restore();
};
PARTS.drill.x.icx = -0.3;   // значок — по центру палитры
PARTS.drill.x.draw = (c, x, y, q, o) => {
  const e = xState(o, q), on = !!(e && e.on), t = o && o.t || 0, ph = on ? (t * 6) % 1 : 0.2;
  c.save(); c.translate(x, y);
  if (e && e.bite) c.translate(Math.sin(t * 90) * 0.02, Math.cos(t * 70) * 0.02);
  c.beginPath(); c.moveTo(0.04, 0.24); c.lineTo(0.62, 0.02); c.lineTo(0.62, -0.02); c.lineTo(0.04, -0.24); c.closePath(); metal(c, 0.24, 0.03);
  c.save(); c.beginPath(); c.moveTo(0.04, 0.24); c.lineTo(0.62, 0); c.lineTo(0.04, -0.24); c.closePath(); c.clip(); c.strokeStyle = '#59606B'; c.lineWidth = 0.05; for (let k = -1; k < 5; k++) { const u = (k + ph) * 0.15; c.beginPath(); c.moveTo(u, -0.26); c.quadraticCurveTo(u + 0.14, 0, u + 0.05, 0.26); c.stroke(); } c.restore();
  rrect(c, -0.4, -0.2, 0.44, 0.4, 0.07); solid(c, '#E8743B', 0.2, '#8F3D12', 0.032);
  for (const dx of [-0.31, -0.21, -0.11]) { c.beginPath(); c.moveTo(dx, -0.1); c.lineTo(dx, 0.1); c.strokeStyle = 'rgba(70,25,5,.6)'; c.lineWidth = 0.035; c.lineCap = 'round'; c.stroke(); }
  c.restore();
};
PARTS.stonew.x.wheel = (c, x, y, r, ang, motor, rev) => {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  c.beginPath(); for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7, q = r * (k % 2 ? 0.965 : 1.0); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = THEME_DARK ? '#857976' : '#8D817C'; c.fill(); c.strokeStyle = '#463B3B'; c.lineWidth = 0.05; c.stroke();
  c.strokeStyle = 'rgba(50,38,38,.55)'; c.lineWidth = 0.035; for (let k = 0; k < 7; k++) { const a = k * 2 * Math.PI / 7 + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62); c.lineTo(Math.cos(a + 0.12) * r * 0.8, Math.sin(a + 0.12) * r * 0.8); c.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); c.stroke(); }
  c.beginPath(); c.arc(0, 0, r * 0.6, 0, Math.PI * 2); c.strokeStyle = motor ? '#C3C9D0' : 'rgba(50,38,38,.6)'; c.lineWidth = r * 0.09; c.stroke();
  if (motor) { gearPath(c, 16, r * 0.42, r * 0.54); c.fillStyle = '#B4BBC4'; c.fill(); c.strokeStyle = '#59606B'; c.lineWidth = 0.022; c.stroke(); }
  c.restore(); c.save(); c.translate(x, y);
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = rgr(c, 'sw' + r, -r * 0.35, r * 0.45, r * 0.15, 0, 0, r, [[0, 'rgba(255,255,255,.35)'], [0.55, 'rgba(255,255,255,.04)'], [1, 'rgba(0,0,0,.32)']]); c.fill();
  disc(c, 0, 0, r * 0.26, motor ? (rev ? '#3D70B8' : '#D9443A') : '#6A5E5B', '#3B3030', 0.03); disc(c, -r * 0.07, r * 0.08, r * 0.07, 'rgba(255,255,255,.55)');
  c.restore();
};
Object.assign(PARTS.cooler.x, { ico: 2.1, icx: 0.02 }); Object.assign(PARTS.drill.x, { ico: 1.75, icx: -0.1 });

WX[7].look = {
  dust: true,
  back: drawVolcBack, decor: drawVolcDecor, gem: drawRuby,
  stat: drawVolcStat,
  build(c, tr, t) { if (!tr.lavas) return; for (const M of tr.masses) { drawMassBack(c, M); drawMass(c, M); } for (const F of tr.founts) drawFount(c, F, F[3] + 0.6); },
  run(c, S) {
    const x0 = S.cabPos().x, near = (a, b) => b > x0 - 45 && a < x0 + 45;
    for (const L of S.lava) if (near(L.x0, L.x1)) L.cells.forEach((q, i) => { if (q.until > S.t) drawCrustCell(c, q.x, q.w + 0.02, L.y, 0.36, clamp((q.until - S.t) / 2, 0, 1), i); });
    for (const L of S.flow) if (near(L.x0, L.x1)) L.cells.forEach((q, i) => { if (q.until > S.t) drawCrustCell(c, q.x, q.w + 0.02, L.y + 0.08, 0.3, clamp((q.until - S.t) / 2, 0, 1), i); });
    for (const M of S.masses) if (near(M.x0, M.x1)) { drawMassBack(c, [M.x0, M.x1, M.y, M.h]); M.list.forEach((q, i) => { if (q.f) drawMassCell(c, q.x, q.y, q.w, q.h, q.hp / PHYS.drillT, Math.round((q.x - M.x0) / q.w - 0.5), Math.round((q.y - M.y) / q.h - 0.5)); }); }
    for (const F of S.tr.founts) if (near(F[0], F[0])) drawFount(c, F, S.t);
  },
  front(c, tr, t, S) { if (S) for (const q of S.dust7) { const u = (S.t - q.t) / 0.6; for (let k = 0; k < 5; k++) { const a = k * 1.3 + q.x; disc(c, q.x + Math.cos(a) * u * 0.9, q.y + Math.sin(a) * u * 0.6 - u * u * 0.9, 0.13 * (1 - u), k % 2 ? THEME_COL.rock : THEME_COL.rockEdge); } } },
  fx(S, add, rnd, dt) {
    // пар там, где вода встретила лаву; искры над горячим колесом
    for (const q of S.xp.cooler) if (q.on) { const p = q.body.getWorldPoint(q.lp); for (const L of S.lava.concat(S.flow)) if (p.x > L.x0 - PHYS.coolL && p.x < L.x1 && Math.random() < 34 * dt) add(clamp(p.x + rnd(0.6, PHYS.coolL), L.x0, L.x1), L.y + 0.1, rnd(-0.4, 0.4), rnd(1, 2.4), rnd(0.12, 0.22), 0.4, rnd(0.6, 1.3), '240,244,246', 0.6); }
    if (S.heat > 0) for (const w of S.wheels) if (Math.random() < 20 * dt) { const p = w.body.getPosition(); add(p.x + rnd(-0.3, 0.3), p.y - w.r + 0.1, rnd(-1, 1), rnd(1, 3), 0.07, 0.02, 0.5, '255,150,50', 0.9); }
  }
};
Object.assign(WX_SND, {
  hiss: () => { tone(2600, 0.5, 'sawtooth', 0.012, 900); tone(3400, 0.35, 'square', 0.006, 1500, 0.04); },
  crunch: () => { tone(110 + Math.random() * 40, 0.07, 'square', 0.05, 50); },
  fount: () => { tone(70, 0.6, 'triangle', 0.09, 140); tone(400, 0.4, 'sawtooth', 0.012, 160, 0.03); },
  fill: () => [520, 700, 940].forEach((f, i) => tone(f, 0.08, 'sine', 0.07, f * 1.3, i * 0.05))
});
