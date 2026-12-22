// ===================== Рисунок: металлический конструктор =====================
// Все функции рисуют в координатах сетки/мира (метры, ось y вверх); масштаб задаёт вызывающий.
const COL = {
  light: { bg: '#F3F1EC', grid: '#E4DFD4', node: '#BDB5A6', board: 'rgba(255,255,255,.55)', boardLine: '#DDD6C8', ground: '#D8CDB8', groundTop: '#7C9A66', groundDeep: '#C9BDA5', cave: '#B9AC94', hole: '#F3F1EC', far: '#E8E4DB', text: '#2B2D31' },
  dark: { bg: '#15181D', grid: '#22272F', node: '#3E4550', board: 'rgba(255,255,255,.03)', boardLine: '#2A3039', ground: '#2B313A', groundTop: '#5F7F55', groundDeep: '#242931', cave: '#1A1E24', hole: '#15181D', far: '#1C2027', text: '#ECEEF1' }
};
const PAINT = {
  beam: '#D9443A', beamEdge: '#A8322B', plate: '#3D70B8', plateEdge: '#2B5590', cab: '#F2B630', cabEdge: '#C68E17',
  steel: '#C5CAD1', steelEdge: '#7D848E', tire: '#2F3237', tireEdge: '#1E2024', hub: '#F2B630', hubEdge: '#B9861A',
  weight: '#4A4F57', weightEdge: '#2F3338', rocket: '#E8743B', rocketEdge: '#B4541F', wing: '#8DB9D9', wingEdge: '#5D8DB0',
  crate: '#C99659', crateEdge: '#8F6534', glass: 'rgba(150,205,235,.55)', glassEdge: '#4E93BE', ball: '#F08A3E', ballEdge: '#A9551C',
  fan: '#5FA8D3', fanEdge: '#3C7EA6', prop: '#C5CAD1', propEdge: '#7D848E', umb: '#E86A6A', umbEdge: '#B44848', wood: '#C08A4E', woodEdge: '#8A5D2C',
  ski: '#2F80C0', skiEdge: '#1E5A8C', buoy: '#E8743B', buoyEdge: '#B4541F', water: 'rgba(70,150,205,.42)', waterTop: 'rgba(40,120,180,.85)',
  labSteel: '#7F9CC0', labSteelEdge: '#4D6A8F', labRivet: '#3F5A7D',
  ice: '#BFE3F5', iceEdge: '#7FBFE0', roof: '#8C7B66', star: '#F2B630', starEdge: '#C68E17', flag: '#D9443A', balloons: ['#E86A6A', '#5FA8D3', '#F2B630', '#7DBE7A']
};
// второй мир «Горы»: камень вместо травы, холодное небо, тёмные пещеры
const COL2 = {
  light: Object.assign({}, COL.light, { bg: '#E7ECF0', ground: '#BDB6AA', groundTop: '#8C8F94', groundDeep: '#A9A296', cave: '#6F675C', far: '#D3DBE2', far2: '#C3CDD6', rock: '#9E968A', rockEdge: '#7B7368', snow: '#F7F9FB', drift: '#FFFFFF', driftEdge: '#C3D2DF' }),
  dark: Object.assign({}, COL.dark, { bg: '#11151B', ground: '#2E3138', groundTop: '#5B616B', groundDeep: '#262A30', cave: '#0B0D11', far: '#1A2029', far2: '#222A35', rock: '#3D4149', rockEdge: '#2A2D33', snow: '#5D6672', drift: '#8792A0', driftEdge: '#5E6875' })
};
// третий мир «Луна»: чёрное небо со звёздами и Землёй, серый реголит (в обеих темах небо тёмное)
const COL3 = {
  light: Object.assign({}, COL.light, { bg: '#1B1F2A', grid: '#3A4150', node: '#6E7787', board: 'rgba(255,255,255,.08)', boardLine: '#454D5C', ground: '#A9A8A4', groundTop: '#D9D8D3', groundDeep: '#8F8E8A', cave: '#2A2C31', hole: '#1B1F2A', far: '#7E7E80', far2: '#5F6066', rock: '#8C8B88', rockEdge: '#6B6A67', snow: '#E9E8E4', text: '#ECEEF1', sky: '#0E1118', star: 'rgba(255,255,255,.85)', dust: 'rgba(225,222,212,.75)' }),
  dark: Object.assign({}, COL.dark, { bg: '#0B0D12', grid: '#262B35', node: '#4A5260', board: 'rgba(255,255,255,.04)', boardLine: '#2C323C', ground: '#5E5E5D', groundTop: '#9A9994', groundDeep: '#4C4C4B', cave: '#141518', hole: '#0B0D12', far: '#3C3D40', far2: '#2C2D31', rock: '#555553', rockEdge: '#3E3E3D', snow: '#A8A7A2', sky: '#06070A', star: 'rgba(255,255,255,.7)', dust: 'rgba(160,158,150,.7)' })
};
// четвёртый мир «Завод»: цех — бетонный пол, стена с окнами, фермы под крышей
const COL4 = {
  light: Object.assign({}, COL.light, { bg: '#E6E3DC', ground: '#B3B1AC', groundTop: '#6F747B', groundDeep: '#A09E99', cave: '#5E5A55', far: '#D6D1C7', far2: '#C9C3B8', wall: '#D9D3C8', win: '#BFD6E6', truss: '#9AA1AA', rock: '#9E968A', rockEdge: '#7B7368', snow: '#F7F9FB' }),
  dark: Object.assign({}, COL.dark, { bg: '#14171C', ground: '#3A3D42', groundTop: '#6A7079', groundDeep: '#2F3236', cave: '#0E1013', far: '#1D2128', far2: '#232831', wall: '#1E2229', win: '#2C4256', truss: '#3E4652', rock: '#3D4149', rockEdge: '#2A2D33', snow: '#5D6672' })
};
// пятый мир «Лаборатория»: белая плитка, синяя полоса, пол — серый наливной
const COL5 = {
  light: Object.assign({}, COL.light, { bg: '#EEF1F4', ground: '#C9CED6', groundTop: '#5B6B80', groundDeep: '#B5BBC4', cave: '#4E5663', far: '#E1E6EC', far2: '#D3DAE2', wall: '#E9EDF1', tile: '#DCE2E8', stripe: '#8FB2DB', win: '#C9DCEB', rock: '#9E968A', rockEdge: '#7B7368', snow: '#F7F9FB' }),
  dark: Object.assign({}, COL.dark, { bg: '#13171D', ground: '#353B44', groundTop: '#6C7C92', groundDeep: '#2C3139', cave: '#0E1013', far: '#1C2129', far2: '#252B35', wall: '#1A1F26', tile: '#232932', stripe: '#2F4A6E', win: '#2A3E52', rock: '#3D4149', rockEdge: '#2A2D33', snow: '#5D6672' })
};
let THEME_COL = COL.light, THEME_DARK = false;
// цвета под мир уровня
function themeFor(w) { THEME_COL = (w === 5 ? COL5 : w === 4 ? COL4 : w === 3 ? COL3 : w === 2 ? COL2 : COL)[THEME_DARK ? 'dark' : 'light']; }

function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r);
  c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r);
  c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath();
}
function disc(c, x, y, r, fill, stroke, lw) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 0.04; c.stroke(); }
}

// --- детали (в координатах сетки) ---
function drawBeam(c, a, b, color, edge) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), w = PHYS.beamW;
  c.save(); c.translate(a[0], a[1]); c.rotate(ang);
  rrect(c, -w / 2, -w / 2, L + w, w, w / 2);
  c.fillStyle = color || PAINT.beam; c.fill();
  c.strokeStyle = edge || PAINT.beamEdge; c.lineWidth = 0.035; c.stroke();
  // дырочки на каждом узле сетки, через который идёт балка
  const n = gcd(b[0] - a[0], b[1] - a[1]) || 1;
  for (let k = 0; k <= n; k++) disc(c, L * k / n, 0, 0.045, THEME_COL.hole);
  c.restore();
}
function drawPlate(c, x, y) {
  rrect(c, x + 0.02, y + 0.02, 0.96, 0.96, 0.1);
  c.fillStyle = PAINT.plate; c.fill(); c.strokeStyle = PAINT.plateEdge; c.lineWidth = 0.035; c.stroke();
  for (const [dx, dy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) disc(c, x + dx, y + dy, 0.05, 'rgba(0,0,0,.25)');
}
function drawCab(c, x, y, face) {
  rrect(c, x + 0.05, y + 0.05, 0.9, 0.9, 0.16);
  c.fillStyle = PAINT.cab; c.fill(); c.strokeStyle = PAINT.cabEdge; c.lineWidth = 0.04; c.stroke();
  // Болтик: шестигранная головка болта с глазами
  const cx = x + 0.5, cy = y + 0.52, r = 0.3;
  c.beginPath();
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; c.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
  c.closePath(); c.fillStyle = PAINT.steel; c.fill(); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.03; c.stroke();
  const blink = face && face.blink;
  for (const s of [-1, 1]) {
    if (blink) { c.beginPath(); c.moveTo(cx + s * 0.11 - 0.04, cy + 0.04); c.lineTo(cx + s * 0.11 + 0.04, cy + 0.04); c.strokeStyle = '#2B2D31'; c.lineWidth = 0.025; c.stroke(); }
    else { disc(c, cx + s * 0.11, cy + 0.05, 0.05, '#fff'); disc(c, cx + s * 0.11 + 0.012, cy + 0.045, 0.028, '#2B2D31'); }
  }
  c.beginPath();
  if (face && face.sad) c.arc(cx, cy - 0.17, 0.07, 0.25 * Math.PI, 0.75 * Math.PI);
  else c.arc(cx, cy - 0.04, 0.08, 1.2 * Math.PI, 1.8 * Math.PI);
  c.strokeStyle = '#2B2D31'; c.lineWidth = 0.025; c.lineCap = 'round'; c.stroke();
}
function drawWeight(c, x, y) {
  c.beginPath(); c.moveTo(x - 0.3, y - 0.3); c.lineTo(x + 0.3, y - 0.3); c.lineTo(x + 0.22, y + 0.2); c.lineTo(x - 0.22, y + 0.2); c.closePath();
  c.fillStyle = PAINT.weight; c.fill(); c.strokeStyle = PAINT.weightEdge; c.lineWidth = 0.03; c.stroke();
  c.beginPath(); c.arc(x, y + 0.22, 0.1, Math.PI, 0, true); c.strokeStyle = PAINT.weight; c.lineWidth = 0.06; c.stroke();
  disc(c, x, y, 0.05, THEME_COL.hole);
}
function drawRocket(c, x, y, d, on, t) {
  const dv = ROCKET_DIRS[d || 0];
  c.save(); c.translate(x, y); c.rotate(Math.atan2(dv[1], dv[0]));
  if (on) {
    const fl = 0.45 + 0.2 * Math.sin(t * 60) + 0.1 * Math.sin(t * 37);
    c.beginPath(); c.moveTo(-0.4, 0.13); c.lineTo(-0.4 - fl, 0); c.lineTo(-0.4, -0.13); c.closePath(); c.fillStyle = '#F2B630'; c.fill();
    c.beginPath(); c.moveTo(-0.4, 0.07); c.lineTo(-0.4 - fl * 0.55, 0); c.lineTo(-0.4, -0.07); c.closePath(); c.fillStyle = '#FFF4D6'; c.fill();
  }
  // корпус, нос, стабилизаторы
  c.beginPath(); c.moveTo(-0.42, 0.24); c.lineTo(-0.25, 0.13); c.lineTo(-0.25, -0.13); c.lineTo(-0.42, -0.24); c.closePath(); c.fillStyle = PAINT.rocketEdge; c.fill();
  rrect(c, -0.42, -0.15, 0.62, 0.3, 0.06); c.fillStyle = PAINT.rocket; c.fill(); c.strokeStyle = PAINT.rocketEdge; c.lineWidth = 0.03; c.stroke();
  c.beginPath(); c.moveTo(0.2, 0.15); c.quadraticCurveTo(0.42, 0.1, 0.47, 0); c.quadraticCurveTo(0.42, -0.1, 0.2, -0.15); c.closePath(); c.fillStyle = '#F7F3EA'; c.fill(); c.strokeStyle = PAINT.rocketEdge; c.stroke();
  disc(c, 0, 0, 0.045, THEME_COL.hole);
  c.restore();
}
// двигатель: белый корпус с соплом сзади, d — куда толкает (как у ракеты); on — горит голубым пламенем
function drawJet(c, x, y, d, on, t) {
  const dv = ROCKET_DIRS[d || 0];
  c.save(); c.translate(x, y); c.rotate(Math.atan2(dv[1], dv[0]));
  if (on) {
    const fl = 0.5 + 0.15 * Math.sin((t || 0) * 55) + 0.08 * Math.sin((t || 0) * 31);
    c.beginPath(); c.moveTo(-0.42, 0.13); c.quadraticCurveTo(-0.42 - fl * 0.6, 0.1, -0.42 - fl, 0); c.quadraticCurveTo(-0.42 - fl * 0.6, -0.1, -0.42, -0.13); c.closePath(); c.fillStyle = 'rgba(95,168,240,.85)'; c.fill();
    c.beginPath(); c.moveTo(-0.42, 0.07); c.lineTo(-0.42 - fl * 0.5, 0); c.lineTo(-0.42, -0.07); c.closePath(); c.fillStyle = '#EAF6FF'; c.fill();
  }
  c.beginPath(); c.moveTo(-0.24, 0.12); c.lineTo(-0.44, 0.19); c.lineTo(-0.44, -0.19); c.lineTo(-0.24, -0.12); c.closePath(); c.fillStyle = PAINT.steelEdge; c.fill();   // сопло
  rrect(c, -0.26, -0.18, 0.6, 0.36, 0.14); c.fillStyle = '#F4F6F8'; c.fill(); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.03; c.stroke();
  c.fillStyle = PAINT.plate; c.fillRect(0.12, -0.18, 0.06, 0.36);
  disc(c, 0, 0, 0.045, THEME_COL.hole);
  c.restore();
}
// бак: белый баллон с оранжевой полосой
function drawTank(c, x, y) {
  rrect(c, x - 0.24, y - 0.3, 0.48, 0.6, 0.2); c.fillStyle = '#F4F6F8'; c.fill(); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.03; c.stroke();
  c.fillStyle = PAINT.rocket; c.fillRect(x - 0.24, y + 0.04, 0.48, 0.1);
  c.fillStyle = PAINT.steelEdge; c.fillRect(x - 0.06, y + 0.3, 0.12, 0.06);
  disc(c, x, y - 0.12, 0.045, THEME_COL.hole);
}
// посадочная нога: стойка из узла и подошва; dy — на сколько подошва поджата
function drawLeg(c, x, y, ang, dy) {
  const L = PHYS.legL - (dy || 0);
  c.save(); c.translate(x, y); c.rotate(ang || 0); c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.13; c.stroke();
  c.beginPath(); c.moveTo(0, -0.05); c.lineTo(0, -L * 0.5); c.strokeStyle = PAINT.steel; c.lineWidth = 0.07; c.stroke();
  rrect(c, -0.34, -L - 0.07, 0.68, 0.14, 0.05); c.fillStyle = PAINT.cab; c.fill(); c.strokeStyle = PAINT.cabEdge; c.lineWidth = 0.03; c.stroke();
  disc(c, 0, 0, 0.08, PAINT.steel, PAINT.steelEdge, 0.025);
  c.restore();
}
// вентилятор: кожух и лопасти, d — куда дует (как у ракеты); on — крутится
function drawFan(c, x, y, d, on, t) {
  const dv = ROCKET_DIRS[d || 0];
  c.save(); c.translate(x, y); c.rotate(Math.atan2(dv[1], dv[0]));
  if (on) {   // поток воздуха
    c.strokeStyle = 'rgba(95,168,211,.55)'; c.lineWidth = 0.05; c.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const u = ((t || 0) * 3 + k / 3) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.moveTo(-0.4 - u * 0.9, (k - 1) * 0.14); c.lineTo(-0.65 - u * 0.9, (k - 1) * 0.14); c.stroke(); }
    c.globalAlpha = 1;
  }
  rrect(c, -0.3, -0.3, 0.6, 0.6, 0.12); c.fillStyle = PAINT.fan; c.fill(); c.strokeStyle = PAINT.fanEdge; c.lineWidth = 0.035; c.stroke();
  const a0 = on ? (t || 0) * 25 : 0.3;
  for (let k = 0; k < 3; k++) { c.save(); c.rotate(a0 + k * Math.PI * 2 / 3); c.beginPath(); c.ellipse(0, 0.13, 0.07, 0.14, 0, 0, Math.PI * 2); c.fillStyle = '#F7F3EA'; c.fill(); c.restore(); }
  // стрелка «куда дует»
  c.beginPath(); c.moveTo(0.22, 0); c.lineTo(0.36, 0); c.moveTo(0.3, -0.06); c.lineTo(0.36, 0); c.lineTo(0.3, 0.06);
  c.strokeStyle = PAINT.fanEdge; c.lineWidth = 0.04; c.stroke();
  disc(c, 0, 0, 0.045, THEME_COL.hole);
  c.restore();
}
// винт: стойка и пропеллер сверху
function drawProp(c, x, y, on, t) {
  c.fillStyle = PAINT.steelEdge; c.fillRect(x - 0.04, y, 0.08, 0.14);
  const w = on ? 0.55 * Math.abs(Math.cos((t || 0) * 30)) + 0.06 : 0.55;
  c.beginPath(); c.ellipse(x, y + 0.14, w, 0.05, 0, 0, Math.PI * 2); c.fillStyle = PAINT.prop; c.fill(); c.strokeStyle = PAINT.propEdge; c.lineWidth = 0.025; c.stroke();
  if (on) { c.beginPath(); c.ellipse(x, y + 0.14, 0.6, 0.07, 0, 0, Math.PI * 2); c.strokeStyle = 'rgba(95,168,211,.5)'; c.lineWidth = 0.03; c.stroke(); }
  disc(c, x, y + 0.14, 0.06, PAINT.steel, PAINT.steelEdge, 0.02);
  disc(c, x, y, 0.045, THEME_COL.hole);
}
// крюк
function drawHook(c, x, y) {
  c.fillStyle = PAINT.steelEdge; c.fillRect(x - 0.035, y - 0.22, 0.07, 0.22);
  c.beginPath(); c.arc(x + 0.06, y - 0.26, 0.08, Math.PI, 0.1 * Math.PI, true);
  c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.06; c.lineCap = 'round'; c.stroke();
  disc(c, x, y, 0.08, PAINT.steel, PAINT.steelEdge, 0.025);
}
// зонт: ручка из узла вверх и купол
function drawUmbrella(c, x, y) {
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 0.9); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.05; c.stroke();
  c.beginPath(); c.moveTo(x - 0.95, y + 0.85);
  c.quadraticCurveTo(x - 0.9, y + 1.5, x, y + 1.55); c.quadraticCurveTo(x + 0.9, y + 1.5, x + 0.95, y + 0.85);
  for (let k = 3; k >= 0; k--) { const a = x - 0.95 + k * 0.475; c.quadraticCurveTo(a + 0.2375, y + 1.0, a, y + 0.85); }
  c.closePath(); c.fillStyle = PAINT.umb; c.fill(); c.strokeStyle = PAINT.umbEdge; c.lineWidth = 0.035; c.stroke();
  for (const dx of [-0.475, 0, 0.475]) { c.beginPath(); c.moveTo(x, y + 1.55); c.lineTo(x + dx, y + 0.86); c.strokeStyle = PAINT.umbEdge; c.lineWidth = 0.02; c.stroke(); }
  disc(c, x, y, 0.045, THEME_COL.hole);
}
// лыжа: стойка из узла, планка с загнутым носом (узел — в 0, 0)
function drawSki(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang || 0); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-0.28, -0.4); c.lineTo(0, 0); c.lineTo(0.32, -0.4); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.08; c.stroke();
  c.beginPath(); c.moveTo(-0.74, -0.45); c.lineTo(0.82, -0.45); c.quadraticCurveTo(1.06, -0.45, 1.12, -0.22);
  c.strokeStyle = PAINT.skiEdge; c.lineWidth = 0.16; c.stroke(); c.strokeStyle = PAINT.ski; c.lineWidth = 0.08; c.stroke();
  disc(c, 0, 0, 0.08, PAINT.steel, PAINT.steelEdge, 0.025);
  c.restore();
}
// поплавок: спасательный круг
function drawFloat(c, x, y) {
  const R = PHYS.floatR, r = R * 0.45;
  for (let k = 0; k < 4; k++) {
    c.beginPath(); c.arc(x, y, R, k * Math.PI / 2 + 0.4, (k + 1) * Math.PI / 2 + 0.4); c.arc(x, y, r, (k + 1) * Math.PI / 2 + 0.4, k * Math.PI / 2 + 0.4, true); c.closePath();
    c.fillStyle = k % 2 ? '#FFFFFF' : PAINT.buoy; c.fill();
  }
  disc(c, x, y, R, null, PAINT.buoyEdge, 0.035); disc(c, x, y, r, null, PAINT.buoyEdge, 0.03);
}
// лебёдка: барабан с тросом на раме (узел — в центре)
function drawWinch(c, x, y, on, t) {
  rrect(c, x - 0.27, y - 0.24, 0.54, 0.48, 0.07); c.fillStyle = PAINT.cab; c.fill(); c.strokeStyle = PAINT.cabEdge; c.lineWidth = 0.035; c.stroke();
  disc(c, x, y, 0.17, PAINT.steel, PAINT.steelEdge, 0.03);
  c.save(); c.beginPath(); c.arc(x, y, 0.15, 0, Math.PI * 2); c.clip();
  const sh = on ? (t * 1.6) % 0.08 : 0;
  c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.02;
  for (let k = -0.2; k < 0.2; k += 0.08) { c.beginPath(); c.moveTo(x - 0.2, y + k + sh); c.lineTo(x + 0.2, y + k + sh + 0.04); c.stroke(); }
  c.restore();
  disc(c, x, y, 0.045, THEME_COL.hole);
}
// серво: шестерня в узле и стрелка — в какую сторону поворачивает (d: 0 против часовой, 1 по часовой)
function drawServo(c, x, y, d, on) {
  c.save(); c.translate(x, y);
  c.beginPath();
  for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16, r = Math.floor((k + 1) / 2) % 2 ? 0.25 : 0.2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fillStyle = '#4A5A6E'; c.fill(); c.strokeStyle = '#26303C'; c.lineWidth = 0.03; c.stroke();
  disc(c, 0, 0, 0.13, on ? '#F2B630' : PAINT.steel, PAINT.steelEdge, 0.025);
  disc(c, 0, 0, 0.045, PAINT.steelEdge);
  // стрелка по дуге
  const s = d ? -1 : 1, a0 = s > 0 ? -0.5 : 0.5 + Math.PI, a1 = a0 + s * 1.2, R = 0.36;
  c.beginPath(); c.arc(0, 0, R, a0, a1, s < 0); c.strokeStyle = on ? '#F2B630' : 'rgba(242,182,48,.75)'; c.lineWidth = 0.06; c.lineCap = 'round'; c.stroke();
  const ex = Math.cos(a1) * R, ey = Math.sin(a1) * R, tx = -Math.sin(a1) * s, ty = Math.cos(a1) * s;
  c.beginPath(); c.moveTo(ex + tx * 0.13, ey + ty * 0.13); c.lineTo(ex - ty * 0.09 - tx * 0.02, ey + tx * 0.09 - ty * 0.02); c.lineTo(ex + ty * 0.09 - tx * 0.02, ey - tx * 0.09 - ty * 0.02); c.closePath();
  c.fillStyle = on ? '#F2B630' : 'rgba(242,182,48,.85)'; c.fill();
  c.restore();
}
// датчик: коробка с линзой; значок вида (стена, обрыв, полёт, метка); сработал — линза зелёная и виден луч
function drawSensor(c, x, y, d, on, guide) {
  c.save(); c.translate(x, y);
  if (d === 0 && (on || guide)) {   // луч вперёд
    c.beginPath(); c.moveTo(0.2, 0); c.lineTo(PHYS.sensorL, 0);
    c.strokeStyle = on ? 'rgba(90,208,106,.9)' : 'rgba(90,208,106,.45)'; c.lineWidth = 0.05; c.setLineDash(on ? [] : [0.12, 0.1]); c.stroke(); c.setLineDash([]);
  }
  if (d === 1 && (on || guide)) {   // луч вниз впереди
    c.beginPath(); c.moveTo(0.2, 0); c.lineTo(0.8, -0.2); c.lineTo(0.8, -PHYS.cliffL);
    c.strokeStyle = on ? 'rgba(90,208,106,.9)' : 'rgba(90,208,106,.45)'; c.lineWidth = 0.05; c.setLineDash(on ? [] : [0.12, 0.1]); c.stroke(); c.setLineDash([]);
  }
  rrect(c, -0.2, -0.17, 0.4, 0.34, 0.06); c.fillStyle = '#2B2E33'; c.fill(); c.strokeStyle = '#111316'; c.lineWidth = 0.03; c.stroke();
  disc(c, 0.03, 0, 0.12, on ? '#5AD06A' : '#3E7CC9', '#E8EEF4', 0.025);
  c.strokeStyle = '#FFFFFF'; c.fillStyle = '#FFFFFF'; c.lineWidth = 0.03; c.lineCap = 'round';
  c.beginPath();
  if (d === 0) { c.moveTo(0.08, -0.07); c.lineTo(0.08, 0.07); c.moveTo(-0.04, 0); c.lineTo(0.05, 0); }
  else if (d === 1) { c.moveTo(-0.05, 0.04); c.lineTo(0.03, 0.04); c.lineTo(0.03, -0.07); c.moveTo(0, -0.04); c.lineTo(0.03, -0.07); c.lineTo(0.06, -0.04); }
  else if (d === 2) { c.moveTo(0.03, -0.07); c.lineTo(0.03, 0.06); c.moveTo(0, 0.03); c.lineTo(0.03, 0.06); c.lineTo(0.06, 0.03); }
  c.stroke();
  if (d === 3) { c.fillStyle = '#F2B630'; c.fillRect(-0.05, -0.03, 0.16, 0.06); }
  c.restore();
}
// якорь лебёдки: столбик с кольцом (x, y — кольцо, h — высота столбика)
function drawAnchor(c, tr, x, y, h, used) {
  const g = Math.min(y - h, groundAt(tr, x) ?? y - h);   // столбик — от земли (из воды — со дна)
  c.save(); c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, g); c.lineTo(x, y - 0.1); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.1; c.stroke();
  c.beginPath(); c.moveTo(x - 0.22, g); c.lineTo(x + 0.22, g); c.lineWidth = 0.08; c.stroke();
  c.beginPath(); c.arc(x, y, 0.13, 0, Math.PI * 2); c.strokeStyle = used ? PAINT.steelEdge : '#E8B530'; c.lineWidth = 0.06; c.stroke();
  c.restore();
}
// трос лебёдки
function drawRope(c, a, b) {
  c.save(); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = THEME_DARK ? '#C9CED6' : '#3A3F46'; c.lineWidth = 0.045; c.lineCap = 'round'; c.stroke(); c.restore();
}
// камнепад: скальный карниз над дорогой (оттуда падают камни) и знак на обочине
function drawRockfall(c, tr, x, y, H) {
  const top = y + H + 0.7;
  c.save();
  c.beginPath(); c.moveTo(x - 4.5, top + 3); c.lineTo(x - 4.5, top - 0.2); c.lineTo(x - 2, top - 0.5); c.lineTo(x - 0.6, top - 0.9);
  c.lineTo(x + 0.2, top - 1.0); c.lineTo(x + 0.9, top - 0.7); c.lineTo(x + 1.2, top - 0.2); c.lineTo(x + 0.9, top + 0.3); c.lineTo(x + 1.4, top + 3); c.closePath();
  c.fillStyle = THEME_COL.rock || THEME_COL.ground; c.fill(); c.strokeStyle = THEME_COL.rockEdge || THEME_COL.groundDeep; c.lineWidth = 0.08; c.stroke();
  c.beginPath(); c.moveTo(x - 0.3, top - 0.9); c.lineTo(x - 0.1, top - 0.4); c.lineTo(x - 0.35, top); c.moveTo(x - 2.6, top - 0.4); c.lineTo(x - 2.4, top + 0.2);
  c.strokeStyle = THEME_COL.rockEdge || '#555'; c.lineWidth = 0.05; c.stroke();
  const g = groundAt(tr, x - 3) ?? y, sx = x - 3;   // знак «камнепад»
  c.beginPath(); c.moveTo(sx, g); c.lineTo(sx, g + 1.3); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.06; c.stroke();
  c.beginPath(); c.moveTo(sx, g + 1.85); c.lineTo(sx + 0.36, g + 1.22); c.lineTo(sx - 0.36, g + 1.22); c.closePath();
  c.fillStyle = '#FFFFFF'; c.fill(); c.strokeStyle = '#D9443A'; c.lineWidth = 0.07; c.lineJoin = 'round'; c.stroke();
  disc(c, sx - 0.06, g + 1.36, 0.07, '#2F3237'); disc(c, sx + 0.09, g + 1.45, 0.05, '#2F3237'); disc(c, sx + 0.02, g + 1.6, 0.04, '#2F3237');
  c.restore();
}
function drawRock(c, x, y, ang) {
  const R = PHYS.rockR;
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  c.beginPath(); for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7, r = R * (0.9 + 0.12 * Math.sin(k * 2.7)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath();
  c.fillStyle = THEME_COL.rockEdge || '#6B6F75'; c.fill(); c.strokeStyle = '#2F3237'; c.lineWidth = 0.05; c.stroke();
  c.beginPath(); c.moveTo(-R * 0.4, R * 0.2); c.lineTo(R * 0.1, R * 0.45); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.05; c.stroke();
  c.restore();
}
// гейзер: каменное жерло; перед извержением булькает, во время — столб воды и пара высотой H
function drawGeyser(c, x, y, g, t) {
  const P = g[2], ph = ((((t - g[3]) % P) + P) % P), on = ph < GEY_T, pre = P - ph < 0.8, H = g[4];
  c.save();
  if (on) {
    const k = Math.min(1, ph / 0.25) * (ph > GEY_T - 0.3 ? (GEY_T - ph) / 0.3 : 1), top = y + H * k + 0.6;
    const grd = c.createLinearGradient(0, y, 0, top);
    grd.addColorStop(0, 'rgba(150,205,235,0.95)'); grd.addColorStop(1, 'rgba(235,245,250,0.25)');
    c.beginPath(); c.moveTo(x - 0.35, y); c.quadraticCurveTo(x - 0.5, (y + top) / 2, x - 0.9, top);
    c.lineTo(x + 0.9, top); c.quadraticCurveTo(x + 0.5, (y + top) / 2, x + 0.35, y); c.closePath(); c.fillStyle = grd; c.fill();
    for (let i = 0; i < 6; i++) { const a = t * 3 + i * 1.7; disc(c, x + Math.sin(a) * 0.9, top - 0.1 + Math.cos(a * 1.3) * 0.35, 0.45 + 0.15 * Math.sin(a * 2), 'rgba(240,246,250,0.55)'); }
  } else if (pre) {
    for (let i = 0; i < 3; i++) { const u = ((t * 2 + i / 3) % 1); disc(c, x + (i - 1) * 0.22, y + 0.1 + u * 0.5, 0.08 * (1 - u) + 0.03, 'rgba(235,245,250,0.8)'); }
  }
  c.beginPath(); c.moveTo(x - 1, y - 0.05); c.quadraticCurveTo(x - 0.6, y + 0.32, x - 0.3, y + 0.12); c.lineTo(x + 0.3, y + 0.12); c.quadraticCurveTo(x + 0.6, y + 0.32, x + 1, y - 0.05); c.closePath();
  c.fillStyle = THEME_COL.rockEdge || '#6B6F75'; c.fill();
  c.beginPath(); c.ellipse(x, y + 0.12, 0.3, 0.07, 0, 0, Math.PI * 2); c.fillStyle = '#2F3237'; c.fill();
  c.restore();
}
// лавина: снежный вал, передний край — front (до x1), за ним — снег до самого начала участка
// знак «лавиноопасно» перед склоном, где сойдёт лавина
function drawAvSign(c, tr, x0) {
  const sx = x0 - 1.2, g = groundAt(tr, sx) ?? 0;
  c.save();
  c.beginPath(); c.moveTo(sx, g); c.lineTo(sx, g + 1.3); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.06; c.stroke();
  c.beginPath(); c.moveTo(sx, g + 1.85); c.lineTo(sx + 0.36, g + 1.22); c.lineTo(sx - 0.36, g + 1.22); c.closePath();
  c.fillStyle = '#FFFFFF'; c.fill(); c.strokeStyle = '#D9443A'; c.lineWidth = 0.07; c.lineJoin = 'round'; c.stroke();
  c.beginPath(); c.moveTo(sx - 0.24, g + 1.3); c.lineTo(sx + 0.1, g + 1.58); c.lineTo(sx + 0.24, g + 1.3); c.closePath(); c.fillStyle = '#2F3237'; c.fill();
  disc(c, sx - 0.1, g + 1.52, 0.06, '#2F3237'); disc(c, sx - 0.2, g + 1.43, 0.045, '#2F3237');
  c.restore();
}
function drawAvalanche(c, tr, x0, front, t) {
  const a = Math.max(x0 - 12, front - 14), n = Math.max(4, Math.ceil((front - a) / 0.35));
  const gy = (x) => groundAt(tr, x) ?? 0;
  const hgt = (x) => { const u = (front - x); return u < 0 ? 0 : Math.min(2.6, 0.9 + u * 0.9) * (u < 1.2 ? Math.sqrt(u / 1.2) : 1) + 0.15 * Math.sin(x * 3 + t * 6); };
  c.save();
  c.beginPath(); c.moveTo(a, gy(a));
  for (let k = 0; k <= n; k++) { const x = a + (front - a) * k / n; c.lineTo(x, gy(x) + hgt(x)); }
  c.lineTo(front + 0.2, gy(front + 0.2));
  for (let k = n; k >= 0; k--) { const x = a + (front - a) * k / n; c.lineTo(x, gy(x) - 0.1); }
  c.closePath(); c.fillStyle = THEME_COL.drift || '#fff'; c.fill(); c.strokeStyle = THEME_COL.driftEdge || '#ccd'; c.lineWidth = 0.06; c.stroke();
  for (let i = 0; i < 7; i++) { const u = ((t * 1.7 + i / 7) % 1), x = front - 0.4 - u * 2.2; disc(c, x + 0.3, gy(x) + hgt(x) + 0.2 + u * 0.7, 0.25 * (1 - u) + 0.08, THEME_COL.drift || '#fff'); }
  c.restore();
}
// ящик на крюке (поменьше обычного груза)
function drawDrop(c, x, y, ang, ghost) { c.save(); c.translate(x, y); c.rotate(ang || 0); c.scale(0.84, 0.84); drawCrate(c, 0, 0, 0, ghost); c.restore(); }
function drawWing(c, x, y) {
  c.beginPath(); c.moveTo(x - 1, y); c.quadraticCurveTo(x - 0.6, y + 0.16, x + 0.1, y + 0.11); c.quadraticCurveTo(x + 0.8, y + 0.05, x + 1, y - 0.02);
  c.quadraticCurveTo(x, y - 0.08, x - 1, y); c.closePath();
  c.fillStyle = PAINT.wing; c.fill(); c.strokeStyle = PAINT.wingEdge; c.lineWidth = 0.03; c.stroke();
  disc(c, x, y + 0.03, 0.045, THEME_COL.hole);
}
function drawWheel(c, x, y, r, ang, motor, t, rev) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  disc(c, 0, 0, r, PAINT.tire, PAINT.tireEdge, 0.04);
  // протектор
  c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 0.05;
  const n = r > 0.7 ? 14 : 9;
  for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n; c.beginPath(); c.moveTo(Math.cos(a) * (r - 0.03), Math.sin(a) * (r - 0.03)); c.lineTo(Math.cos(a) * (r - 0.11), Math.sin(a) * (r - 0.11)); c.stroke(); }
  const h = r * 0.56;
  if (motor) {
    // шестерёнка мотора
    c.beginPath();
    for (let k = 0; k < 20; k++) { const a = k * Math.PI / 10, R = k % 2 ? h + 0.07 : h + 0.13; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
    c.closePath(); c.fillStyle = PAINT.steel; c.fill(); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.025; c.stroke();
  }
  disc(c, 0, 0, h, PAINT.hub, PAINT.hubEdge, 0.03);
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; disc(c, Math.cos(a) * h * 0.58, Math.sin(a) * h * 0.58, h * 0.16, 'rgba(0,0,0,.22)'); }
  disc(c, 0, 0, 0.075, PAINT.steel, PAINT.steelEdge, 0.02);
  c.restore();
  if (motor && rev) {   // обратный мотор: синяя стрелка по часовой (колесо крутится назад)
    const R = r + 0.12;
    c.beginPath(); c.arc(x, y, R, 2.2, 0.9, true); c.strokeStyle = '#3E7CC9'; c.lineWidth = 0.07; c.lineCap = 'round'; c.stroke();
    const ex = x + Math.cos(0.9) * R, ey = y + Math.sin(0.9) * R, tx = Math.sin(0.9), ty = -Math.cos(0.9);
    c.beginPath(); c.moveTo(ex + tx * 0.16, ey + ty * 0.16); c.lineTo(ex - ty * 0.11, ey + tx * 0.11); c.lineTo(ex + ty * 0.11, ey - tx * 0.11); c.closePath(); c.fillStyle = '#3E7CC9'; c.fill();
  }
}
function drawSpring(c, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) return;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  c.save(); c.translate(a[0], a[1]); c.rotate(ang);
  const e = Math.min(0.18, L * 0.2), n = Math.max(4, Math.round(L * 5));
  c.beginPath(); c.moveTo(0, 0); c.lineTo(e, 0);
  for (let k = 0; k < n; k++) c.lineTo(e + (L - 2 * e) * (k + 0.5) / n, k % 2 ? -0.12 : 0.12);
  c.lineTo(L - e, 0); c.lineTo(L, 0);
  c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.07; c.lineJoin = 'round'; c.stroke();
  c.strokeStyle = PAINT.steel; c.lineWidth = 0.035; c.stroke();
  disc(c, 0, 0, 0.07, PAINT.steel, PAINT.steelEdge, 0.02); disc(c, L, 0, 0.07, PAINT.steel, PAINT.steelEdge, 0.02);
  c.restore();
}
function drawBolt(c, x, y, hinge) {
  if (hinge) { disc(c, x, y, 0.15, PAINT.steel, PAINT.steelEdge, 0.03); disc(c, x, y, 0.06, PAINT.steelEdge); return; }
  disc(c, x, y, 0.07, PAINT.steel, PAINT.steelEdge, 0.02);
}
// сцепка: стальной крюк в узле
function drawHitch(c, x, y) {
  c.beginPath(); c.arc(x - 0.13, y, 0.11, 0.25 * Math.PI, 1.75 * Math.PI);
  c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.09; c.lineCap = 'round'; c.stroke();
  c.strokeStyle = PAINT.steel; c.lineWidth = 0.045; c.stroke();
  disc(c, x, y, 0.1, PAINT.steel, PAINT.steelEdge, 0.03); disc(c, x, y, 0.04, PAINT.steelEdge);
}
// прицеп (без колёс) по геометрии trailerGeom: дышло, платформа, стойки
function drawTrailer(c, g) {
  drawBeam(c, g.bar[0], g.bar[1], PAINT.steel, PAINT.steelEdge);
  for (const px of [g.x0 + TRL.postW, g.x1 - TRL.postW]) drawBeam(c, [px, g.by], [px, g.by + TRL.bedT + TRL.post]);
  rrect(c, g.x0, g.by - TRL.bedT, g.len, TRL.bedT * 2, 0.06);
  c.fillStyle = PAINT.plate; c.fill(); c.strokeStyle = PAINT.plateEdge; c.lineWidth = 0.035; c.stroke();
  for (let x = g.x0 + 0.3; x < g.x1 - 0.1; x += 0.6) disc(c, x, g.by, 0.04, 'rgba(0,0,0,.25)');
  disc(c, g.hx, g.hy, 0.08, PAINT.steel, PAINT.steelEdge, 0.025);
}
function drawBalloon(c, ax, ay, bx, by, i) {
  c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2 + 0.1, (ay + by) / 2, bx, by - 0.4);
  c.strokeStyle = THEME_COL.text; c.globalAlpha = 0.5; c.lineWidth = 0.025; c.stroke(); c.globalAlpha = 1;
  c.beginPath(); c.ellipse(bx, by, 0.36, 0.44, 0, 0, Math.PI * 2);
  const col = PAINT.balloons[i % PAINT.balloons.length];
  c.fillStyle = col; c.fill();
  c.beginPath(); c.moveTo(bx - 0.06, by - 0.47); c.lineTo(bx + 0.06, by - 0.47); c.lineTo(bx, by - 0.42); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(bx - 0.12, by + 0.15, 0.07, 0.12, -0.5, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill();
}
// груз: ящик, стекло (kind 'glass'; broke — с трещинами) или мяч ('ball')
function drawCrate(c, x, y, ang, ghost, kind, broke) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  if (ghost) { c.globalAlpha = 0.45; c.setLineDash([0.08, 0.06]); }
  if (kind === 'ball') {
    const R = BALL_R;
    disc(c, 0, 0, R, PAINT.ball, PAINT.ballEdge, 0.04);
    c.beginPath(); c.moveTo(-R, 0); c.lineTo(R, 0); c.moveTo(0, -R); c.lineTo(0, R);
    c.moveTo(-R * 0.7, -R * 0.7); c.quadraticCurveTo(0, 0, -R * 0.7, R * 0.7); c.moveTo(R * 0.7, -R * 0.7); c.quadraticCurveTo(0, 0, R * 0.7, R * 0.7);
    c.strokeStyle = PAINT.ballEdge; c.lineWidth = 0.03; c.stroke();
    c.restore(); return;
  }
  if (kind === 'glass') {
    rrect(c, -0.38, -0.38, 0.76, 0.76, 0.12); c.fillStyle = PAINT.glass; c.fill(); c.strokeStyle = PAINT.glassEdge; c.lineWidth = 0.045; c.stroke();
    c.beginPath(); c.moveTo(-0.22, 0.24); c.lineTo(-0.22, -0.1); c.moveTo(-0.1, 0.26); c.lineTo(-0.1, 0.14);
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.06; c.lineCap = 'round'; c.stroke();
    if (broke) {
      c.beginPath(); c.moveTo(0.05, 0.38); c.lineTo(-0.05, 0.1); c.lineTo(0.12, -0.05); c.lineTo(0.02, -0.38);
      c.moveTo(-0.05, 0.1); c.lineTo(-0.38, 0.02); c.moveTo(0.12, -0.05); c.lineTo(0.38, -0.12);
      c.strokeStyle = PAINT.glassEdge; c.lineWidth = 0.035; c.stroke();
    }
    c.restore(); return;
  }
  rrect(c, -0.38, -0.38, 0.76, 0.76, 0.05); c.fillStyle = PAINT.crate; c.fill(); c.strokeStyle = PAINT.crateEdge; c.lineWidth = 0.04; c.stroke();
  c.beginPath(); c.moveTo(-0.3, -0.3); c.lineTo(0.3, 0.3); c.moveTo(-0.3, 0.3); c.lineTo(0.3, -0.3); c.stroke();
  c.restore();
}
function drawTarget(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  rrect(c, -0.12, -1.2, 0.24, 1.9, 0.05); c.fillStyle = '#B08A5C'; c.fill();
  disc(c, 0, 0.75, 0.45, '#F7F3EA', '#B4392F', 0.05); disc(c, 0, 0.75, 0.3, '#D9443A'); disc(c, 0, 0.75, 0.16, '#F7F3EA'); disc(c, 0, 0.75, 0.07, '#D9443A');
  c.restore();
}
function starPath(c, x, y, R, rot) {
  c.beginPath();
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + rot + k * Math.PI / 5, r = k % 2 ? R * 0.45 : R; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.closePath();
}
function drawStar(c, x, y, t) {
  const yy = y + Math.sin(t * 2.4) * 0.08;
  starPath(c, x, yy, 0.42, Math.sin(t * 1.3) * 0.15);
  c.fillStyle = PAINT.star; c.fill(); c.strokeStyle = PAINT.starEdge; c.lineWidth = 0.05; c.lineJoin = 'round'; c.stroke();
}
function drawFlag(c, x, y) {
  c.fillStyle = THEME_COL.text; c.fillRect(x - 0.04, y, 0.08, 3.2);
  const w = 1.3, h = 0.8, n = 4, m = 3;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    c.fillStyle = (i + j) % 2 ? '#2B2D31' : '#F7F3EA';
    c.fillRect(x + 0.04 + i * w / n, y + 3.2 - (j + 1) * h / m, w / n, h / m);
  }
  c.strokeStyle = '#2B2D31'; c.lineWidth = 0.03; c.strokeRect(x + 0.04, y + 3.2 - h, w, h);
}
const ZONE_COL = { fan: '95,168,211', drop: '192,138,78', pop: '232,106,106', jet: '232,140,60' };
function drawZone(c, z, lo, hi, rgb) {
  rgb = rgb || '242,182,48';
  c.fillStyle = `rgba(${rgb},.13)`; c.fillRect(z[0], lo - 2, z[1] - z[0], hi - lo + 30);
  c.strokeStyle = `rgba(${rgb},.55)`; c.lineWidth = 0.05; c.setLineDash([0.25, 0.2]);
  c.beginPath(); c.moveTo(z[0], lo - 2); c.lineTo(z[0], hi + 28); c.stroke(); c.setLineDash([]);
}
function boltIcon(c, x, y, s) { // молния
  c.beginPath(); c.moveTo(x + 0.1 * s, y + 0.5 * s); c.lineTo(x - 0.22 * s, y - 0.05 * s); c.lineTo(x + 0.02 * s, y - 0.05 * s);
  c.lineTo(x - 0.1 * s, y - 0.5 * s); c.lineTo(x + 0.22 * s, y + 0.07 * s); c.lineTo(x - 0.02 * s, y + 0.07 * s); c.closePath();
  c.fillStyle = PAINT.star; c.fill(); c.strokeStyle = PAINT.starEdge; c.lineWidth = 0.04; c.stroke();
}

// --- второй мир: стены, ящики, корзина, ветер ---
function drawWall(c, x, y, h, ang) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  const n = Math.max(2, Math.round(h / 0.55)), bh = h / n;
  for (let k = 0; k < n; k++) {
    rrect(c, -0.22, -h / 2 + k * bh + 0.01, 0.44, bh - 0.02, 0.05); c.fillStyle = PAINT.wood; c.fill(); c.strokeStyle = PAINT.woodEdge; c.lineWidth = 0.035; c.stroke();
    disc(c, -0.12, -h / 2 + (k + 0.5) * bh, 0.03, PAINT.woodEdge); disc(c, 0.12, -h / 2 + (k + 0.5) * bh, 0.03, PAINT.woodEdge);
  }
  c.restore();
}
function drawPlank(c, b, hh) {
  const p = b.getPosition();
  c.save(); c.translate(p.x, p.y); c.rotate(b.getAngle());
  rrect(c, -0.12, -hh, 0.24, hh * 2, 0.04); c.fillStyle = PAINT.wood; c.fill(); c.strokeStyle = PAINT.woodEdge; c.lineWidth = 0.03; c.stroke();
  c.restore();
}
function drawBox(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  rrect(c, -0.38, -0.38, 0.76, 0.76, 0.05); c.fillStyle = PAINT.wood; c.fill(); c.strokeStyle = PAINT.woodEdge; c.lineWidth = 0.04; c.stroke();
  c.beginPath(); c.moveTo(-0.38, -0.12); c.lineTo(0.38, -0.12); c.moveTo(-0.38, 0.14); c.lineTo(0.38, 0.14); c.stroke();
  c.restore();
}
function drawBasket(c, x, y) {
  c.beginPath(); c.moveTo(x - 1.25, y + 0.95); c.lineTo(x - 1.05, y); c.lineTo(x + 1.05, y); c.lineTo(x + 1.25, y + 0.95); c.closePath();
  c.fillStyle = 'rgba(192,138,78,.35)'; c.fill(); c.strokeStyle = PAINT.woodEdge; c.lineWidth = 0.08; c.stroke();
  c.lineWidth = 0.04; for (const yy of [0.3, 0.6]) { c.beginPath(); c.moveTo(x - 1.15 - yy * 0.1, y + yy); c.lineTo(x + 1.15 + yy * 0.1, y + yy); c.stroke(); }
  for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x + k * 0.33, y); c.lineTo(x + k * 0.36, y + 0.95); c.stroke(); }
}
// ветер: струйки по ходу ветра; восходящий поток — вверх. Порывы: в затишье струек нет, у начала — ветроуказатель
function drawWinds(c, tr, t) {
  for (const [a, b, fx, fy, , P, sh] of tr.winds || []) {
    const gy = groundAt(tr, (a + b) / 2) || 0, gk = gustK(P, sh, t);
    if (P) drawSock(c, fx > 0 ? a + 0.4 : b - 0.4, groundAt(tr, fx > 0 ? a + 0.4 : b - 0.4) ?? gy, gk, fx > 0 ? 1 : -1, t);
    if (gk <= 0) continue;
    c.save(); c.globalAlpha = gk;
    c.strokeStyle = fy ? 'rgba(214,150,30,.55)' : 'rgba(60,126,166,.55)'; c.lineWidth = 0.06; c.lineCap = 'round';
    const n = Math.max(3, Math.round((b - a) / 1.6));
    for (let k = 0; k < n; k++) {
      const ph = ((k * 0.618) % 1);
      if (fy) {
        const x = a + (k + 0.5) * (b - a) / n, g = groundAt(tr, x) || gy, u = ((t || 0) * 0.5 + ph) % 1, y = g + 0.5 + u * 11;
        c.globalAlpha = Math.sin(u * Math.PI) * gk;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 1.1); c.moveTo(x - 0.18, y + 0.85); c.lineTo(x, y + 1.1); c.lineTo(x + 0.18, y + 0.85); c.stroke();
      } else {
        const dir = fx > 0 ? 1 : -1, u = ((t || 0) * 0.6 * dir + ph + 10) % 1, x = a + u * (b - a), g = groundAt(tr, x) || gy, y = g + 0.8 + ((k * 1.7) % 5.5);
        c.globalAlpha = Math.sin(u * Math.PI) * 0.9 * gk;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + dir * 1.2, y); c.moveTo(x + dir * 0.95, y + 0.15); c.lineTo(x + dir * 1.2, y); c.lineTo(x + dir * 0.95, y - 0.15); c.stroke();
      }
    }
    c.restore();
  }
}
// ветроуказатель: полосатый конус на шесте — в порыв вытянут по ветру, в затишье висит
function drawSock(c, x, y, k, dir, t) {
  c.save(); c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 2.6); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.08; c.stroke();
  const ang = -Math.PI / 2 * (1 - k) + Math.sin((t || 0) * 7) * 0.06 * k;   // 0 — по ветру, −90° — висит
  c.translate(x, y + 2.5); c.scale(dir, 1); c.rotate(ang);
  for (let i = 0; i < 4; i++) {
    const x0 = 0.05 + i * 0.3, x1 = x0 + 0.3, h0 = 0.24 - i * 0.04, h1 = h0 - 0.04;
    c.beginPath(); c.moveTo(x0, -h0); c.lineTo(x1, -h1); c.lineTo(x1, h1); c.lineTo(x0, h0); c.closePath();
    c.fillStyle = i % 2 ? '#FFFFFF' : '#E8743B'; c.fill();
  }
  c.beginPath(); c.moveTo(0.05, -0.24); c.lineTo(1.25, -0.08); c.lineTo(1.25, 0.08); c.lineTo(0.05, 0.24); c.closePath();
  c.strokeStyle = '#B4541F'; c.lineWidth = 0.035; c.stroke();
  c.restore();
}
// тонкий лёд: голубая плита над пропастью; под весом идут трещины (k — нагрузка от порога)
function drawThin(c, x0, x1, y, k) {
  const T = PHYS.thinT;
  rrect(c, x0 - 0.05, y - T, x1 - x0 + 0.1, T, 0.06); c.fillStyle = PAINT.ice; c.globalAlpha = 0.92; c.fill(); c.globalAlpha = 1;
  c.strokeStyle = PAINT.iceEdge; c.lineWidth = 0.05; c.stroke();
  c.beginPath(); for (let x = x0 + 0.5; x < x1 - 0.3; x += 1.7) { c.moveTo(x, y - 0.06); c.lineTo(x + 0.4, y - 0.06); } c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 0.05; c.stroke();
  if (k > 0.45) {   // трещины тем длиннее, чем ближе вес к пределу
    const q = clamp((k - 0.45) / 0.55, 0, 1), n = Math.max(2, Math.round((x1 - x0) / 2.2));
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const cx = x0 + (i + 0.5) * (x1 - x0) / n, L = 0.3 + q * 0.9;
      c.moveTo(cx, y); c.lineTo(cx - L * 0.4, y - T * 0.5); c.lineTo(cx - L * 0.2, y - T);
      c.moveTo(cx - L * 0.4, y - T * 0.5); c.lineTo(cx - L, y - T * 0.6);
      c.moveTo(cx, y); c.lineTo(cx + L * 0.5, y - T * 0.7);
    }
    c.strokeStyle = PAINT.iceEdge; c.lineWidth = 0.045; c.globalAlpha = 0.5 + q * 0.5; c.stroke(); c.globalAlpha = 1;
  }
}
function drawShard(c, b, hw) {
  const p = b.getPosition();
  c.save(); c.translate(p.x, p.y); c.rotate(b.getAngle());
  c.beginPath(); c.moveTo(-hw, -PHYS.thinT / 2); c.lineTo(hw * 0.8, -PHYS.thinT / 2); c.lineTo(hw, PHYS.thinT / 2); c.lineTo(-hw * 0.7, PHYS.thinT / 2); c.closePath();
  c.fillStyle = PAINT.ice; c.fill(); c.strokeStyle = PAINT.iceEdge; c.lineWidth = 0.04; c.stroke();
  c.restore();
}
// ворота: деревянная решётка в каменной раме; поднимаются в потолок (rise — насколько поднялись)
function drawGate(c, x, y, h, rise) {
  c.save();
  c.beginPath(); c.rect(x - 0.2, y - 0.1, 0.9, h + 0.1); c.clip();
  c.translate(0, rise);
  rrect(c, x + 0.02, y, 0.46, h, 0.04); c.fillStyle = 'rgba(138,93,44,.35)'; c.fill();
  c.strokeStyle = PAINT.woodEdge; c.lineWidth = 0.1;
  for (const xx of [x + 0.1, x + 0.25, x + 0.4]) { c.beginPath(); c.moveTo(xx, y + 0.05); c.lineTo(xx, y + h); c.stroke(); }
  c.lineWidth = 0.08; for (let yy = y + 0.45; yy < y + h; yy += 0.7) { c.beginPath(); c.moveTo(x + 0.02, yy); c.lineTo(x + 0.48, yy); c.stroke(); }
  for (const xx of [x + 0.1, x + 0.25, x + 0.4]) { c.beginPath(); c.moveTo(xx - 0.07, y + 0.12); c.lineTo(xx, y - 0.02); c.lineTo(xx + 0.07, y + 0.12); c.fillStyle = PAINT.steelEdge; c.fill(); }
  c.restore();
}
// кнопка: жёлтая с красной шляпкой; нажата — утоплена и зелёная
function drawButton(c, x, y, on) {
  rrect(c, x - 1.1, y - 0.02, 2.2, 0.16, 0.05); c.fillStyle = PAINT.steel; c.fill(); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.04; c.stroke();
  rrect(c, x - 0.8, y + 0.1, 1.6, on ? 0.06 : 0.2, 0.06); c.fillStyle = on ? '#2F9E5A' : '#D9443A'; c.fill(); c.strokeStyle = on ? '#1F7A42' : '#A8322B'; c.stroke();
}
// подъёмник: стойки шахты, перекладина, тросы и площадка в чёрно-жёлтую полоску (y — верх площадки)
function drawLift(c, L, y) {
  const [x0, x1, y0, y1] = L, top = Math.max(y0, y1) + 2.6;
  c.save(); c.lineCap = 'round';
  c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.14;
  for (const x of [x0 + 0.1, x1 - 0.1]) { c.beginPath(); c.moveTo(x, Math.min(y0, y1) - 2); c.lineTo(x, top); c.stroke(); }
  c.lineWidth = 0.18; c.beginPath(); c.moveTo(x0 - 0.1, top); c.lineTo(x1 + 0.1, top); c.stroke();
  c.lineWidth = 0.04; for (const x of [x0 + (x1 - x0) * 0.25, x0 + (x1 - x0) * 0.75]) { c.beginPath(); c.moveTo(x, top); c.lineTo(x, y); c.stroke(); disc(c, x, top, 0.12, PAINT.steel, PAINT.steelEdge, 0.03); }
  c.beginPath(); c.rect(x0 + 0.05, y - 0.3, x1 - x0 - 0.1, 0.3); c.save(); c.clip();
  c.fillStyle = '#2F3237'; c.fillRect(x0, y - 0.3, x1 - x0, 0.3);
  c.fillStyle = PAINT.cab; for (let x = x0 - 0.3; x < x1; x += 0.6) { c.beginPath(); c.moveTo(x, y - 0.3); c.lineTo(x + 0.3, y - 0.3); c.lineTo(x + 0.6, y); c.lineTo(x + 0.3, y); c.closePath(); c.fill(); }
  c.restore();
  c.strokeStyle = PAINT.cabEdge; c.lineWidth = 0.04; c.strokeRect(x0 + 0.05, y - 0.3, x1 - x0 - 0.1, 0.3);
  c.restore();
}
// осыпь: каменная плита; когда её коснулись, по ней идут трещины (k — доля времени до обвала)
function drawScree(c, x, y, ang, hw, k) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  rrect(c, -hw, -0.25, hw * 2, 0.5, 0.08); c.fillStyle = THEME_COL.rock || THEME_COL.ground; c.fill(); c.strokeStyle = THEME_COL.rockEdge || THEME_COL.groundDeep; c.lineWidth = 0.06; c.stroke();
  c.beginPath(); c.moveTo(-hw + 0.1, 0.22); c.lineTo(hw - 0.1, 0.22); c.strokeStyle = THEME_COL.snow || '#fff'; c.lineWidth = 0.08; c.stroke();
  if (k > 0) {
    const L = Math.min(1, k) * 0.45;
    c.beginPath(); c.moveTo(-hw * 0.2, 0.25); c.lineTo(-hw * 0.2 + 0.12, 0.25 - L); c.lineTo(-hw * 0.2 - 0.05, 0.25 - L * 1.1);
    c.moveTo(hw * 0.35, -0.25); c.lineTo(hw * 0.35 - 0.1, -0.25 + L);
    c.strokeStyle = THEME_COL.rockEdge || '#555'; c.lineWidth = 0.05; c.stroke();
  }
  c.restore();
}
// канатная дорога: опоры, канат, каретка (tro — где она, hp — точка крюка)
function drawCable(c, tr, cb, tro, hp) {
  const [ax, ay, bx, by] = cb;
  c.save(); c.lineCap = 'round';
  for (const [x, y, dx] of [[ax, ay, -0.25], [bx, by, 0.25]]) {
    const g = groundAt(tr, x) ?? y - 4;
    c.beginPath(); c.moveTo(x + dx - 0.5, g); c.lineTo(x + dx, y + 0.5); c.lineTo(x + dx + 0.5, g);
    c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.1; c.stroke();
    c.beginPath(); c.moveTo(x + dx - 0.35, (g + y) / 2); c.lineTo(x + dx + 0.35, (g + y) / 2); c.lineWidth = 0.06; c.stroke();
    disc(c, x, y + 0.05, 0.16, PAINT.steel, PAINT.steelEdge, 0.04);
  }
  c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.strokeStyle = THEME_DARK ? '#9AA3AE' : '#3A3F46'; c.lineWidth = 0.05; c.stroke();
  if (tro) {
    c.beginPath(); c.moveTo(tro.x, tro.y); c.lineTo(hp.x, hp.y); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.06; c.stroke();
    rrect(c, tro.x - 0.28, tro.y - 0.08, 0.56, 0.22, 0.06); c.fillStyle = PAINT.cab; c.fill(); c.strokeStyle = PAINT.cabEdge; c.lineWidth = 0.03; c.stroke();
    disc(c, tro.x - 0.15, tro.y + 0.02, 0.07, PAINT.steel, PAINT.steelEdge, 0.02); disc(c, tro.x + 0.15, tro.y + 0.02, 0.07, PAINT.steel, PAINT.steelEdge, 0.02);
  }
  c.restore();
}
// озеро: вода поверх дна (рисуется после машинки — она в воде), рябь на поверхности
function drawLakes(c, tr, t) {
  for (const [a, b, wy, u] of tr.lakes || []) {
    let x0 = a, x1 = b;
    while (x0 < b && (groundAt(tr, x0) ?? -99) >= wy) x0 += 0.05;
    while (x1 > a && (groundAt(tr, x1) ?? -99) >= wy) x1 -= 0.05;
    if (x1 <= x0) continue;
    const n = Math.max(4, Math.ceil((x1 - x0) / 0.3)), wave = (x) => wy + 0.05 * Math.sin(x * 2.3 + (t || 0) * 2.2);
    c.beginPath(); c.moveTo(x0, wy);
    for (let k = 1; k < n; k++) { const x = x0 + (x1 - x0) * k / n; c.lineTo(x, wave(x)); }
    c.lineTo(x1, wy);
    for (let k = n; k >= 0; k--) { const x = x0 + (x1 - x0) * k / n; c.lineTo(x, Math.min(wy, groundAt(tr, x) ?? wy) - 0.05); }
    c.closePath(); c.fillStyle = PAINT.water; c.fill();
    c.beginPath(); c.moveTo(x0, wy); for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; c.lineTo(x, k === n ? wy : wave(x)); }
    c.strokeStyle = PAINT.waterTop; c.lineWidth = 0.08; c.lineCap = 'round'; c.stroke();
    if (u) {   // река: струйки бегут по течению
      c.strokeStyle = PAINT.waterTop; c.lineWidth = 0.05; c.globalAlpha = 0.8;
      const step = 1.6, sh = (((t || 0) * u) % step + step) % step;
      for (let x = x0 + sh; x < x1 - 0.6; x += step) for (const dy of [0.35, 0.95]) {
        const yy = wy - dy - (Math.floor(x / step) % 2) * 0.2, g = groundAt(tr, x) ?? wy;
        if (yy < g + 0.15) continue;
        const L = 0.5 * Math.sign(u);
        c.beginPath(); c.moveTo(x, yy); c.lineTo(x + L, yy); c.lineTo(x + L * 0.7, yy + 0.1); c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
}
// глубокий снег: белый пласт поверх дороги — рисуется после машинки, колёса в нём «тонут»
function drawSnow(c, tr) {
  for (const [a, b] of tr.snow || []) {
    const n = Math.max(2, Math.ceil((b - a) / 0.4)), top = (x) => (groundAt(tr, x) ?? 0) + 0.44 + 0.08 * Math.sin(x * 2.1) + 0.05 * Math.sin(x * 5.3 + 1);
    c.beginPath(); c.moveTo(a - 0.3, groundAt(tr, a) ?? 0);
    for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n, f = Math.min(1, k, n - k, 1); c.lineTo(x, (groundAt(tr, x) ?? 0) + (top(x) - (groundAt(tr, x) ?? 0)) * (k === 0 || k === n ? 0.4 : f)); }
    c.lineTo(b + 0.3, groundAt(tr, b) ?? 0);
    for (let k = n; k >= 0; k--) { const x = a + (b - a) * k / n; c.lineTo(x, (groundAt(tr, x) ?? 0) - 0.12); }
    c.closePath(); c.fillStyle = THEME_COL.drift || '#fff'; c.fill(); c.strokeStyle = THEME_COL.driftEdge || '#ccd'; c.lineWidth = 0.05; c.stroke();
  }
}
// пещеры второго мира: тёмная пещера под каменной плитой, сверху — снег
function drawCaves(c, tr) {
  const top = (x, y) => y + ROOF_T + 0.25 * Math.sin(x * 1.3) + 0.18 * Math.sin(x * 2.9 + 1);
  for (const [a, b, y0, y1] of tr.roofs || []) {
    const ceil = (x) => y0 + (y1 - y0) * (x - a) / (b - a || 1), n = Math.max(2, Math.ceil((b - a) / 0.5));
    // проём
    c.beginPath(); c.moveTo(a, (groundAt(tr, a) ?? y0) - 0.2);
    for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n; c.lineTo(x, (groundAt(tr, x) ?? ceil(x) - 3) - 0.2); }
    for (let k = n; k >= 0; k--) { const x = a + (b - a) * k / n; c.lineTo(x, ceil(x)); }
    c.closePath(); c.fillStyle = THEME_COL.cave; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
    // плита
    c.beginPath(); c.moveTo(a, y0);
    for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n; c.lineTo(x, ceil(x)); }
    for (let k = n; k >= 0; k--) { const x = a + (b - a) * k / n; c.lineTo(x, top(x, ceil(x))); }
    c.closePath(); c.fillStyle = THEME_COL.rock || THEME_COL.ground; c.fill(); c.strokeStyle = THEME_COL.rockEdge || THEME_COL.groundDeep; c.lineWidth = 0.1; c.stroke();
    c.beginPath(); for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n; const y = top(x, ceil(x)); k ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.strokeStyle = THEME_COL.snow || '#fff'; c.lineWidth = 0.22; c.stroke();
  }
  for (const [x, y, len, w] of tr.spikes || []) {
    c.beginPath(); c.moveTo(x - w / 2, y + 0.05); c.lineTo(x - w * 0.12, y - len * 0.55); c.lineTo(x, y - len); c.lineTo(x + w * 0.15, y - len * 0.5); c.lineTo(x + w / 2, y + 0.05); c.closePath();
    c.fillStyle = THEME_COL.rock || THEME_COL.ground; c.fill(); c.strokeStyle = THEME_COL.rockEdge || THEME_COL.groundDeep; c.lineWidth = 0.08; c.stroke();
  }
}

// --- земля ---
function drawTrack(c, tr, o) {
  o = o || {};
  const deep = tr.lo - PIT - 5;
  for (const s of tr.segs) {
    c.beginPath(); c.moveTo(s[0][0], deep);
    for (const p of s) c.lineTo(p[0], p[1]);
    c.lineTo(s[s.length - 1][0], deep); c.closePath();
    c.fillStyle = THEME_COL.ground; c.fill();
  }
  // тоннели (под кромкой дороги): гора с проёмом — тёмная пещера внутри, каменная толща над потолком, склоны к дороге
  if (o.w >= 2) drawCaves(c, tr);
  else for (const [a, b, y] of tr.roofs || []) {
    const gy = groundAt(tr, (a + b) / 2) || 0, top = y + ROOF_T, ga = groundAt(tr, a - 2.4), gb = groundAt(tr, b + 2.4);
    c.beginPath();
    c.moveTo(a - 2.4, ga === null ? gy : ga);
    const ridge = (x) => top + 0.6 + Math.sin((x - a) * 0.9) * 0.18 * Math.min(1, (x - a - 1) / 2, (b - 1 - x) / 2);
    c.bezierCurveTo(a - 1.2, top - 0.6, a - 0.6, top + 0.5, a + 1, ridge(a + 1));
    for (let x = a + 1.5; x < b - 1; x += 0.5) c.lineTo(x, ridge(x));
    c.lineTo(b - 1, ridge(b - 1));
    c.bezierCurveTo(b + 0.6, top + 0.5, b + 1.2, top - 0.6, b + 2.4, gb === null ? gy : gb);
    c.closePath();
    c.fillStyle = THEME_COL.ground; c.fill();
    c.strokeStyle = THEME_COL.groundDeep; c.lineWidth = 0.12; c.stroke();
    // проём
    c.beginPath(); c.moveTo(a, gy); c.lineTo(a, y - 0.1); c.quadraticCurveTo(a, y, a + 0.3, y); c.lineTo(b - 0.3, y); c.quadraticCurveTo(b, y, b, y - 0.1); c.lineTo(b, gy); c.closePath();
    c.fillStyle = THEME_COL.cave; c.fill();
    // кромка потолка и крепь
    c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.strokeStyle = PAINT.roof; c.lineWidth = 0.16; c.stroke();
    for (let x = a + 0.15; x <= b; x += Math.max(1.6, (b - a - 0.3) / Math.round((b - a) / 2.2))) {
      c.beginPath(); c.moveTo(x, gy + 0.05); c.lineTo(x, y); c.strokeStyle = PAINT.roof; c.lineWidth = 0.1; c.globalAlpha = 0.55; c.stroke(); c.globalAlpha = 1;
    }
  }
  // слой поглубже
  c.save();
  for (const s of tr.tops) {
    c.beginPath(); c.moveTo(s[0][0], s[0][1] - 0.6);
    for (const p of s) c.lineTo(p[0], p[1] - 0.6);
    c.strokeStyle = THEME_COL.groundDeep; c.lineWidth = 0.12; c.stroke();
  }
  for (const s of tr.tops) {
    c.beginPath(); c.moveTo(s[0][0], s[0][1]);
    for (const p of s) c.lineTo(p[0], p[1]);
    c.strokeStyle = THEME_COL.groundTop; c.lineWidth = 0.2; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
  }
  // лёд — голубая корка поверх земли
  for (const [a, b] of tr.ice || []) {
    for (const s of tr.tops) {
      const pts = s.filter((p) => p[0] >= a - 0.01 && p[0] <= b + 0.01);
      if (pts.length < 2) continue;
      c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1] + 0.02) : c.moveTo(p[0], p[1] + 0.02)));
      c.strokeStyle = PAINT.iceEdge; c.lineWidth = 0.34; c.lineCap = 'butt'; c.stroke();
      c.strokeStyle = PAINT.ice; c.lineWidth = 0.2; c.stroke();
      for (let x = a + 0.7; x < b - 0.3; x += 1.9) { const y = groundAt(tr, x); if (y === null) continue; c.beginPath(); c.moveTo(x, y + 0.05); c.lineTo(x + 0.35, y + 0.05); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.06; c.lineCap = 'round'; c.stroke(); }
    }
  }
  c.restore();
}

// --- машинка по данным (в мастерской) ---
function drawMachine(c, m, opts) {
  opts = opts || {};
  const el = machineGeom(m);
  const hinges = new Set(m.parts.filter((q) => q.t === 'hinge').map((q) => nkey(q.p[0], q.p[1])));
  // шары — за машинкой
  let bi = 0;
  for (const q of m.parts) if (q.t === 'balloon') drawBalloon(c, q.p[0], q.p[1], q.p[0] + 0.05, q.p[1] + 1.6, bi++);
  for (const q of m.parts) if (q.t === 'hook') drawDrop(c, q.p[0], q.p[1] - 0.6, 0);
  drawElems(c, el, opts);
  for (const q of m.parts) if (q.t === 'spring' && q.tw == null) drawSpring(c, q.a, q.b);   // пружины колёс прицепа рисуются у прицепа
  for (const q of m.parts) if (q.t === 'wheel' || q.t === 'big') { const mo = partAt(m, 'motor', q.p); drawWheel(c, q.p[0], q.p[1], PARTS[q.t].r, 0, !!mo, 0, !!(mo && mo.d)); }
  for (const q of m.parts) if (q.t === 'ski') drawSki(c, q.p[0], q.p[1], 0);
  for (const q of m.parts) if (q.t === 'leg') drawLeg(c, q.p[0], q.p[1], 0, 0);
  for (const q of m.parts) if (q.t === 'float') drawFloat(c, q.p[0], q.p[1]);   // поплавок — поверх колеса, иначе его не видно
  for (const e of el) if (e.k === 'winch') drawWinch(c, e.q.p[0], e.q.p[1], opts.winch, opts.t || 0);   // лебёдка — тоже поверх колеса
  for (const e of el) if (e.k === 'sensor') drawSensor(c, e.q.p[0], e.q.p[1], e.q.d || 0, opts.sense, opts.guide);   // датчик — тоже
  drawBolts(c, el, hinges, true);
  for (const q of m.parts) if (q.t === 'servo') drawServo(c, q.p[0], q.p[1], q.d || 0, false);
  for (const q of m.parts) if (q.t === 'piston') drawPiston(c, q.a, q.b);
  for (const q of m.parts) if (q.t === 'hitch') drawHitch(c, q.p[0], q.p[1]);
}
function drawElems(c, el, opts) {
  const ord = { umbrella: -1, plate: 0, wing: 1, beam: 2, weight: 3, float: 3, tank: 3, rocket: 4, jet: 4, fan: 4, prop: 4, hook: 4, winch: 4, sensor: 4, magnet: 4, battery: 3, claw: 4, cab: 5 };
  const list = el.slice().sort((a, b) => ord[a.k] - ord[b.k]);
  for (const e of list) {
    if (e.k === 'plate') drawPlate(c, e.q.c[0], e.q.c[1]);
    else if (e.k === 'beam') drawBeam(c, e.q.a, e.q.b);
    else if (e.k === 'cab') { const b = e.f.box; drawCab(c, b[0] - 0.5, b[1] - 0.5, opts.face); }
    else if (e.k === 'weight') drawWeight(c, e.q.p[0], e.q.p[1]);
    else if (e.k === 'rocket') drawRocket(c, e.q.p[0], e.q.p[1], e.q.d, opts.fire && opts.fire.has(e.q), opts.t || 0);
    else if (e.k === 'wing') drawWing(c, e.q.p[0], e.q.p[1]);
    else if (e.k === 'jet') drawJet(c, e.q.p[0], e.q.p[1], e.q.d, opts.jet, opts.t || 0);
    else if (e.k === 'tank') drawTank(c, e.q.p[0], e.q.p[1]);
    else if (e.k === 'fan') drawFan(c, e.q.p[0], e.q.p[1], e.q.d, opts.fan, opts.t || 0);
    else if (e.k === 'prop') drawProp(c, e.q.p[0], e.q.p[1], opts.fan, opts.t || 0);
    else if (e.k === 'hook') drawHook(c, e.q.p[0], e.q.p[1]);
    else if (e.k === 'umbrella') drawUmbrella(c, e.q.p[0], e.q.p[1]);
    else if (e.k === 'float') drawFloat(c, e.q.p[0], e.q.p[1]);
    else if (e.k === 'magnet') drawMagnet(c, e.q.p[0], e.q.p[1], opts.mag && opts.mag.has(e.q));
    else if (e.k === 'battery') drawBattery(c, e.q.p[0], e.q.p[1], opts.charge);
    else if (e.k === 'claw') drawClaw(c, e.q.p[0], e.q.p[1], opts.claws && opts.claws.has(e.q));
  }
}
function drawBolts(c, el, hinges, all) {
  const cnt = new Map();
  for (const e of el) for (const k of e.nodes) cnt.set(k, (cnt.get(k) || 0) + 1);
  for (const [k, n] of cnt) if (n > 1 && !hinges.has(k)) { const [i, j] = unkey(k); drawBolt(c, i, j); }
  for (const k of hinges) if (all || cnt.has(k)) { const [i, j] = unkey(k); drawBolt(c, i, j, true); }
}

// --- машинка в заезде (по телам физики) ---
function drawSkis(c, S) { for (const w of S.skis) { const p = w.body.getPosition(); drawSki(c, p.x, p.y, w.body.getAngle()); } }
function drawSim(c, S, o) {
  const t = S.t;
  // прицеп — позади машинки
  if (S.trl) for (const sec of S.trl.secs) {
    const b = sec.body, p = b.getPosition();
    c.save(); c.translate(p.x, p.y); c.rotate(b.getAngle()); drawTrailer(c, sec.g); c.restore();
    for (const w of sec.wheels) {
      const q = w.body.getPosition();
      drawWheel(c, q.x, q.y, TRL.r, w.body.getAngle(), false);
      // пружина — поверх колеса, от платформы до оси (иначе колесо её закрывает)
      if (w.susp) { const a = b.getWorldPoint(planck.Vec2(w.lx, sec.g.by - TRL.bedT)); drawSpring(c, [a.x, a.y], [q.x, q.y]); disc(c, q.x, q.y, 0.07, PAINT.steel, PAINT.steelEdge, 0.02); }
    }
  }
  const fire = new Set(S.rockets.filter((r) => r.on).map((r) => r.q));
  const face = { sad: S.state === 'fail' || S.state === 'failed', blink: Math.floor(t * 10) % 37 === 0 };
  const magSet = new Set(S.mags.filter((M) => M.pull > 0).map((M) => M.q)), clawSet = new Set(S.claws.filter((C) => C.joint).map((C) => C.q));
  // шары
  S.balloons.forEach((b) => {
    if (!b.body) return;
    if (b.popped) {   // лопнул: короткая вспышка-клочки
      const u = (t - b.popT) / 0.35; if (u > 1) return;
      const q = b.popAt;
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; disc(c, q.x + Math.cos(a) * (0.2 + u * 0.6), q.y + 1.6 + Math.sin(a) * (0.2 + u * 0.6), 0.08 * (1 - u), PAINT.balloons[b.ci % PAINT.balloons.length]); }
      return;
    }
    const p = b.body.getWorldPoint(b.lp), v = b.body.getLinearVelocity();
    b.sway += (clamp(-v.x * 0.08, -0.6, 0.6) - b.sway) * 0.08;
    drawBalloon(c, p.x, p.y, p.x + b.sway, p.y + 1.6 - Math.abs(b.sway) * 0.3, b.ci);
  });
  for (const h of S.hooks) { const p = h.crate.getPosition(); drawDrop(c, p.x, p.y, h.crate.getAngle()); }
  for (const { body, draw } of S.bodies) {
    const p = body.getPosition();
    c.save(); c.translate(p.x, p.y); c.rotate(body.getAngle());
    drawElems(c, draw, { fire, t, face, fan: S.fanOn, jet: S.jetOn && S.state === 'run', winch: S.winches.some((w) => w.a && w.on), sense: S.sense, mag: magSet, charge: S.chargeMax ? S.charge / S.chargeMax : null, claws: clawSet });
    c.restore();
  }
  for (const s of S.springs) {
    if (!s.joint) { drawSpring(c, [S.X0 + s.q.a[0], S.Y0 + s.q.a[1]], [S.X0 + s.q.b[0], S.Y0 + s.q.b[1]]); continue; }
    let A, B;
    if (s.susp) { A = s.a.getWorldPoint(s.la); B = s.b.getPosition(); }
    else { A = s.joint.getAnchorA(); B = s.joint.getAnchorB(); }
    drawSpring(c, [A.x, A.y], [B.x, B.y]);
  }
  for (const w of S.wheels) { const p = w.body.getPosition(); drawWheel(c, p.x, p.y, w.r, w.body.getAngle(), w.motor, 0, w.rev); }
  if (!o || !o.noSki) drawSkis(c, S);
  for (const w of S.legs) {   // нога: стойка от узла до подошвы
    const hb = w.joint ? w.joint.getBodyA() : null, top = hb ? hb.getWorldPoint(planck.Vec2(w.q.p[0], w.q.p[1])) : null, p = w.body.getPosition();
    if (!top) { drawLeg(c, p.x, p.y + PHYS.legL, w.body.getAngle(), 0); continue; }
    drawLeg(c, top.x, top.y, w.body.getAngle(), PHYS.legL - Math.hypot(top.x - p.x, top.y - p.y));
  }
  for (const f of S.floats) { const p = f.body.getPosition(); c.save(); c.translate(p.x, p.y); c.rotate(f.body.getAngle()); drawFloat(c, f.q.p[0], f.q.p[1]); c.restore(); }
  if (S.hitch) { const p = S.hitch.body.getWorldPoint(S.hitch.lp); drawHitch(c, p.x, p.y); }
  // лебёдка — поверх колёс (в узле колеса её иначе не видно)
  const won = S.winches.some((w) => w.a && w.on);
  for (const { body, draw } of S.bodies) {
    if (!draw.some((e) => e.k === 'winch' || e.k === 'sensor')) continue;
    const p = body.getPosition();
    c.save(); c.translate(p.x, p.y); c.rotate(body.getAngle());
    for (const e of draw) if (e.k === 'winch') drawWinch(c, e.q.p[0], e.q.p[1], won, t);
    for (const e of draw) if (e.k === 'sensor') drawSensor(c, e.q.p[0], e.q.p[1], e.q.d || 0, S.sense, false);   // датчик — тоже поверх колеса
    c.restore();
  }
  // болты и шарниры — поверх
  for (const { body, draw } of S.bodies) {
    const p = body.getPosition();
    c.save(); c.translate(p.x, p.y); c.rotate(body.getAngle());
    drawBolts(c, draw, S.hingeSet);
    c.restore();
  }
  for (const sv of S.servos) { const p = sv.host.getWorldPoint(sv.lp); drawServo(c, p.x, p.y, sv.q.d || 0, sv.on); }
}
