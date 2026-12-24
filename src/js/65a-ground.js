// ===================== Земля под дорогой: слои и находки, миры 1–5 (версия 27) =====================
// Только вид: физика об этом не знает. Всё считается один раз кусками по CHK метров и хранится при трассе, в кадре рисуются 2–3 куска.
// Цвета приглушены (soil): находки видно, если смотреть, но от дороги они не отвлекают.
const CHK = 24;
const MIXC = new Map();
// цвет между a и b: k = 0 — a, 1 — b, больше 1 — ещё дальше за b
function mixC(a, b, k) {
  const key = a + b + k; let v = MIXC.get(key); if (v) return v;
  if (MIXC.size > 400) MIXC.clear();
  const p = rgbOf(a), q = rgbOf(b); v = `rgb(${[0, 1, 2].map((i) => Math.round(clamp(p[i] + (q[i] - p[i]) * k, 0, 255))).join(',')})`;
  MIXC.set(key, v); return v;
}
const soil = (col, k) => mixC(THEME_COL.ground, col, k);
// d — глубина слоёв, м; f — насколько слой темнее; wave — волнистость; step — через сколько метров находка; near, deep — что лежит ближе к дороге и глубже
const SOIL = {
  1: { d: [1.7, 3.9, 6.9], f: [0.75, 1.5, 2.3], wave: 1, step: 4.3, near: ['gear', 'worm', 'bolt', 'ammo', 'beam', 'nut', 'bone', 'spring'], deep: ['ammo', 'gear', 'mole', 'dino', 'beam', 'chest', 'wrench', 'bone'] },
  2: { d: [1.5, 3.4, 6.2], f: [0.7, 1.4, 2.1], wave: 1.5, step: 4.6, near: ['quartz', 'ammo', 'crack', 'fish', 'quartz', 'crack'], deep: ['mine', 'quartz', 'fish', 'geode', 'ammo', 'pick'] },
  3: { d: [1.3, 3.1, 5.9], f: [0.7, 1.35, 2.05], wave: 0.7, step: 4.9, near: ['ice', 'meteor', 'crack', 'meteor', 'ice'], deep: ['ice', 'probe', 'geode', 'meteor', 'cave', 'ice'] },
  4: { d: [1.05, 4.6, 7.6], f: [0.9, 1.5, 2.3], wave: 0, step: 5.2, pipes: [[1.95, 0.42, '#6E8296'], [3.05, 0.2, '#B4744A'], [5.7, 0.6, '#5F7F78']], near: ['valve', 'gauge', 'valve', 'joint'], deep: ['pump', 'gear', 'gauge', 'gear', 'cable'] },
  5: { d: [0.95, 4.2, 7.2], f: [0.9, 1.5, 2.3], wave: 0, step: 5.6, pipes: [[1.75, 0.3, '#5FA8D3'], [2.5, 0.16, '#E0A040'], [3.2, 0.22, '#7DBE7A'], [5.5, 0.5, '#7F92AC']], near: ['drops', 'valve', 'drops', 'gauge'], deep: ['server', 'cable', 'server', 'drops', 'vent'] }
};
const SOILS = new WeakMap();
// высота поверхности куска земли s (первая и последняя точки s — не поверхность, а отвесный край) в точке x
function segY(s, x) { let k = 1; const n = s.length - 2; while (k < n - 1 && s[k + 1][0] < x) k++; const a = s[k], b = s[Math.min(k + 1, n)]; return b[0] === a[0] ? Math.min(a[1], b[1]) : a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1); }
function soilChunk(tr, w, n) {
  let M = SOILS.get(tr); if (!M) SOILS.set(tr, M = new Map());
  const key = w * 1e5 + n; let C = M.get(key); if (C) return C;
  if (M.size > 40) M.clear();
  const Q = SOIL[w], a = n * CHK, b = a + CHK + 0.4; C = { bands: Q.d.map(() => new Path2D()), pipes: (Q.pipes || []).map(() => [0, 1, 2].map(() => new Path2D())), finds: [], cut: 1e9, low: -1e9 };   // cut — ниже слои закрывают всё, low — дно слоёв
  const segs = tr.segs.filter((s) => s.length > 3 && s[1][0] < b && s[s.length - 2][0] > a);
  for (const s of segs) {
    const s0 = s[1][0], s1 = s[s.length - 2][0], y = (x) => segY(s, x);
    // пологая линия: средняя высота вокруг, чтобы слой не повторял каждую кочку
    const mid = (x) => { let q = 0; for (let k = -4; k <= 4; k++) q += y(clamp(x + k * 1.6, s0, s1)); return q / 9; };
    const lay = (x, d, k) => Math.min(y(x) - 0.75 - k * 0.35, mid(x) - d + Q.wave * (0.26 * Math.sin(x * 0.42 + k * 2.1) + 0.2 * Math.sin(x * 0.17 + k * 1.3)));
    const x0 = Math.max(a, s0), x1 = Math.min(b, s1), N = Math.max(1, Math.ceil((x1 - x0) / 0.8)), X = Array.from({ length: N + 1 }, (_, i) => x0 + (x1 - x0) * i / N), low = Math.min(...s.slice(1, -1).map((p) => p[1])) - PIT;   // дно
    // полоса — от своего верха до верха следующей и ещё 0,4 м (на мелком виде это 3 точки экрана, шва не видно): закрашивать одно и то же по три раза незачем
    const strip = (P, up, dn) => { X.forEach((x, i) => (i ? P.lineTo(x, up(x)) : P.moveTo(x, up(x)))); for (let i = N; i >= 0; i--) P.lineTo(X[i], dn(X[i])); P.closePath(); };
    Q.d.forEach((d, k) => strip(C.bands[k], (x) => Math.max(low, lay(x, d, k)), k + 1 < Q.d.length ? (x) => Math.max(low, lay(x, Q.d[k + 1], k + 1) - 0.4) : () => low));
    (Q.pipes || []).forEach(([d, r], k) => [[r / 2 + 0.045, -r / 2 - 0.045], [r / 2, -r / 2], [r * 0.24, r * 0.02]].forEach(([p, q], j) => strip(C.pipes[k][j], (x) => lay(x, d, 0) + p, (x) => lay(x, d, 0) + q)));   // тень, труба, блик
    C.low = Math.max(C.low, low); for (const x of X) C.cut = Math.min(C.cut, lay(x, Q.d[0], 0) - 0.4);
    // находки: клетка step метров, в каждой — одна у дороги и одна глубже, но не везде
    for (let i = Math.floor(a / Q.step); i * Q.step < a + CHK; i++) for (const deep of [0, 1]) {
      const q = hash1(i * 2 + deep + w * 57), x = (i + 0.15 + hash1(i + 71 + deep * 13) * 0.7) * Q.step; if (x < a || x >= a + CHK || q < (Q.pipes ? 0.12 : 0.22)) continue;
      const T = deep ? Q.deep : Q.near, t = T[Math.floor(hash1(i * 3 + deep * 5 + w) * T.length)], r = FIND_R[t] || 0.6;
      if (x - r < s0 + 0.3 || x + r > s1 - 0.3) continue;
      let v = Q.pipes ? (deep ? lay(x, t === 'cable' || t === 'gear' || t === 'pump' ? 7.1 : 7.4, 0) : lay(x, Q.pipes[t === 'drops' || t === 'gauge' ? 0 : i % 2 ? 0 : 1][0], 0)) : mid(x) - (deep ? 4.4 + hash1(i + 5) * 3.6 : 1.5 + hash1(i + 9) * 1.9);
      const top = Math.min(y(x - r), y(x), y(x + r), y(x - r / 2), y(x + r / 2)) - 0.75 - r; if (!Q.pipes) v = Math.min(v, top); else if (v > top + 0.35) continue;
      if (v - r < low) continue;
      C.finds.push([t, x, v, hash1(i + 17 + deep), i]);
    }
  }
  M.set(key, C); return C;
}
// куски, которые видно на x0…x1
function soilView(tr0, w, x0, x1) {
  const tr = tr0.src || tr0, L = []; for (let n = Math.floor(x0 / CHK); n <= x1 / CHK; n++) L.push(soilChunk(tr, w, n));
  return { L, cut: Math.min(...L.map((C) => C.cut)), low: Math.max(...L.map((C) => C.low)) };
}
function drawSoil(c, { L }, w, x0, x1) {
  const Q = SOIL[w];
  Q.d.forEach((d, k) => { c.fillStyle = soil(THEME_COL.groundDeep, Q.f[k]); for (const C of L) c.fill(C.bands[k]); });
  if (Q.pipes) {
    Q.pipes.forEach(([, , col], k) => [soil(THEME_COL.groundDeep, 3), soil(col, THEME_DARK ? 0.4 : 0.5), soil(col, THEME_DARK ? 0.62 : 0.3)].forEach((cc, j) => { c.fillStyle = cc; for (const C of L) c.fill(C.pipes[k][j]); }));
  }
}
// находки — поверх камней, иначе камень ложится на кристалл
function drawFinds(c, { L }, x0, x1) {
  for (const C of L) for (const [t, x, y, q, i] of C.finds) { const r = FIND_R[t] || 0.6; if (x + r < x0 || x - r > x1) continue; c.save(); c.translate(x, y); FINDS[t](c, q, i); c.restore(); }
}

// ---------- сами находки: в метрах, вокруг нуля; q — случайное 0…1, оно же наклон ----------
const FIND_R = { gear: 0.6, bolt: 0.45, nut: 0.35, beam: 0.95, worm: 0.45, ammo: 0.5, bone: 0.6, spring: 0.55, mole: 0.95, dino: 1.5, chest: 0.65, wrench: 0.75, quartz: 0.6, crack: 0.9, fish: 0.85, mine: 1.6, geode: 0.7, pick: 0.75, ice: 0.75, meteor: 0.6, probe: 0.95, cave: 1, valve: 0.5, gauge: 0.45, joint: 0.4, pump: 0.95, cable: 0.8, drops: 0.6, server: 0.75, vent: 0.7 };
const lineF = (c, col, w, pts, close) => { c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (close) c.closePath(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const polyF = (c, col, pts) => { c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = col; c.fill(); };
const tint = (col, k) => soil(col, (THEME_DARK ? 0.5 : 0.62) * (k || 1));
const dark = (k) => soil(THEME_COL.groundDeep, k || 4);
const bone = () => (THEME_DARK ? soil('#C9C6BC', 0.42) : soil('#FBF6EA', 0.85));
const cogPath = (c, r, n, h) => { c.beginPath(); for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, d = Math.PI / n; for (const [u, v] of [[-0.62, r], [-0.38, r + h], [0.38, r + h], [0.62, r]]) c.lineTo(Math.cos(a + u * d) * v, Math.sin(a + u * d) * v); } c.closePath(); };
const FINDS = {
  // Мастерская: потерянные детали конструктора и то, что обычно лежит в земле
  gear(c, q, i) { c.rotate(q * 6); const r = 0.3 + (i % 3) * 0.06; cogPath(c, r, 9, 0.1); c.fillStyle = tint(THEME_COL === COL4.light || THEME_COL === COL4.dark ? '#7F8B99' : '#C9853F'); c.fill(); disc(c, 0, 0, r * 0.62, dark(3)); disc(c, 0, 0, r * 0.24, tint('#C9853F', 1.2)); for (let k = 0; k < 3; k++) { c.rotate(2.0944); c.fillStyle = tint('#C9853F'); c.fillRect(-0.035, 0, 0.07, r * 0.7); } },
  bolt(c, q) { c.rotate(q * 6); c.fillStyle = tint('#8C949E'); c.fillRect(-0.08, -0.42, 0.16, 0.6); rrect(c, -0.2, 0.16, 0.4, 0.2, 0.05); c.fill(); lineF(c, dark(4), 0.035, [[-0.08, -0.3], [0.08, -0.24]]); lineF(c, dark(4), 0.035, [[-0.08, -0.16], [0.08, -0.1]]); lineF(c, dark(4), 0.035, [[-0.08, -0.02], [0.08, 0.04]]); },
  nut(c, q) { c.rotate(q * 6); polyF(c, tint('#8C949E'), Array.from({ length: 6 }, (_, k) => [Math.cos(k * 1.0472) * 0.27, Math.sin(k * 1.0472) * 0.27])); disc(c, 0, 0, 0.13, dark(3)); },
  beam(c, q) { c.rotate((q - 0.5) * 1.4); rrect(c, -0.85, -0.13, 1.7, 0.26, 0.13); c.fillStyle = tint('#C4544A'); c.fill(); for (let k = -2; k <= 2; k++) disc(c, k * 0.34, 0, 0.065, dark(3)); },
  worm(c, q) { c.rotate((q - 0.5) * 1.2); c.beginPath(); c.moveTo(-0.38, 0); c.bezierCurveTo(-0.2, 0.26, -0.08, -0.26, 0.1, 0); c.quadraticCurveTo(0.22, 0.16, 0.36, 0.04); c.strokeStyle = tint('#E08A86'); c.lineWidth = 0.12; c.lineCap = 'round'; c.stroke(); disc(c, 0.36, 0.07, 0.022, dark(6)); },
  ammo(c, q) { c.rotate(q * 6); disc(c, 0, 0, 0.42, bone()); c.beginPath(); for (let k = 0; k <= 34; k++) { const a = k * 0.42, r = 0.03 + k * 0.0112; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.strokeStyle = dark(3); c.lineWidth = 0.045; c.lineCap = 'round'; c.stroke(); for (let k = 0; k < 9; k++) { const a = k * 0.7; lineF(c, dark(2.4), 0.028, [[Math.cos(a) * 0.29, Math.sin(a) * 0.29], [Math.cos(a) * 0.4, Math.sin(a) * 0.4]]); } },
  bone(c, q) { c.rotate((q - 0.5) * 2.4); c.fillStyle = bone(); c.fillRect(-0.36, -0.065, 0.72, 0.13); for (const [x, y] of [[-0.4, 0.09], [-0.4, -0.09], [0.4, 0.09], [0.4, -0.09]]) disc(c, x, y, 0.115, bone()); },
  spring(c, q) { c.rotate((q - 0.5) * 2); lineF(c, tint('#7D8794'), 0.06, Array.from({ length: 9 }, (_, k) => [-0.44 + k * 0.11, k % 2 ? 0.17 : -0.17])); },
  mole(c) { c.beginPath(); c.ellipse(0, 0, 0.9, 0.52, 0, 0, 6.2832); c.fillStyle = dark(3.2); c.fill(); const f = THEME_DARK ? '#5D5A63' : '#7A7078'; c.beginPath(); c.ellipse(-0.06, -0.12, 0.44, 0.34, 0, 0, 6.2832); c.fillStyle = tint(f, 1.35); c.fill(); c.beginPath(); c.ellipse(0.34, -0.12, 0.14, 0.1, 0, 0, 6.2832); c.fill(); disc(c, 0.47, -0.1, 0.055, tint('#E58F92', 1.5)); disc(c, 0.17, 0.02, 0.03, '#1E2024'); for (const s of [-0.22, 0.16]) { c.beginPath(); c.ellipse(s, -0.42, 0.11, 0.06, 0, 0, 6.2832); c.fillStyle = tint('#E5A79A', 1.3); c.fill(); } c.strokeStyle = tint('#C6CBD2'); c.lineWidth = 0.035; c.beginPath(); c.arc(0.18, 0.02, 0.085, 0, 6.2832); c.stroke(); },
  dino(c, q) { if (q > 0.5) c.scale(-1, 1); const b = bone(), l = dark(2.6);
    lineF(c, b, 0.11, [[-1.35, 0.25], [-0.95, 0.02], [-0.5, 0.1], [0, 0.2], [0.45, 0.18], [0.75, 0.34]]);   // хребет от хвоста к шее
    for (let k = 0; k < 5; k++) { const x = -0.42 + k * 0.2; c.beginPath(); c.moveTo(x, 0.14); c.quadraticCurveTo(x + 0.12, -0.1, x - 0.02, -0.34 + Math.abs(k - 2) * 0.05); c.strokeStyle = b; c.lineWidth = 0.06; c.stroke(); }
    c.beginPath(); c.ellipse(0.98, 0.42, 0.27, 0.2, -0.15, 0, 6.2832); c.fillStyle = b; c.fill(); polyF(c, b, [[1.05, 0.52], [1.45, 0.36], [1.42, 0.26], [1.02, 0.24]]); disc(c, 0.95, 0.46, 0.065, l); lineF(c, l, 0.03, [[1.12, 0.33], [1.42, 0.31]]);
    lineF(c, b, 0.08, [[-0.5, 0.08], [-0.62, -0.26], [-0.44, -0.46]]); lineF(c, b, 0.07, [[0.42, 0.14], [0.5, -0.14], [0.66, -0.2]]); },
  chest(c, q) { c.rotate((q - 0.5) * 0.4); c.fillStyle = tint('#9A6A3C', 1.2); c.fillRect(-0.5, -0.36, 1, 0.4); c.beginPath(); c.moveTo(-0.5, 0.08); c.quadraticCurveTo(-0.48, 0.4, 0, 0.4); c.quadraticCurveTo(0.48, 0.4, 0.5, 0.08); c.closePath(); c.fill(); lineF(c, dark(5), 0.05, [[-0.5, 0.06], [0.5, 0.06]]); for (const x of [-0.34, 0.34]) { c.fillStyle = tint('#E0B040'); c.fillRect(x - 0.045, -0.36, 0.09, 0.68); } c.fillStyle = tint('#F2C640', 1.4); c.fillRect(-0.09, -0.08, 0.18, 0.2); },
  wrench(c, q) { c.rotate(q * 3); c.fillStyle = tint('#8C949E'); c.fillRect(-0.5, -0.07, 1, 0.14); for (const s of [-1, 1]) { disc(c, s * 0.52, 0, 0.18, tint('#8C949E')); c.fillStyle = dark(2.4); c.fillRect(s > 0 ? 0.52 : -0.72, -0.07, 0.2, 0.14); } },
  // Горы: кристаллы, окаменелости, старая штольня
  quartz(c, q, i) { const col = [['#8FB7E6', '#C4DBF6'], ['#B79BE0', '#DCCDF4'], ['#7FC7B4', '#BFE6DB']][i % 3]; c.rotate((q - 0.5) * 0.9); for (const [x, h, w, a] of [[-0.24, 0.5, 0.17, 0.45], [0.24, 0.55, 0.18, -0.4], [0, 0.85, 0.24, 0]]) { c.save(); c.translate(x, -0.35); c.rotate(a); polyF(c, tint(col[0], 1.15), [[-w / 2, 0], [-w / 2, h * 0.72], [0, h], [w / 2, h * 0.72], [w / 2, 0]]); polyF(c, tint(col[1], 1.25), [[-w / 2, 0], [-w / 2, h * 0.72], [0, h], [-w * 0.05, 0]]); c.restore(); } },
  geode(c, q, i) { c.rotate(q * 6); const cr = THEME_COL === COL3.light || THEME_COL === COL3.dark ? '#7FC0E8' : i % 2 ? '#B79BE0' : '#7FB2E6'; c.beginPath(); for (let k = 0; k < 9; k++) { const a = k * 0.698; c.lineTo(Math.cos(a) * (0.6 + hash1(k + i) * 0.1), Math.sin(a) * (0.5 + hash1(k + i + 4) * 0.1)); } c.closePath(); c.fillStyle = dark(3.4); c.fill(); for (let k = 0; k < 9; k++) { const a = k * 0.698; polyF(c, tint(cr, k % 2 ? 1.3 : 0.95), [[Math.cos(a - 0.3) * 0.5, Math.sin(a - 0.3) * 0.42], [Math.cos(a) * 0.2, Math.sin(a) * 0.17], [Math.cos(a + 0.3) * 0.5, Math.sin(a + 0.3) * 0.42]]); } },
  fish(c, q) { c.rotate((q - 0.5) * 0.8); if (q > 0.6) c.scale(-1, 1); const b = bone(); lineF(c, b, 0.06, [[-0.5, 0], [0.42, 0]]); for (let k = 0; k < 6; k++) { const x = -0.36 + k * 0.13, h = 0.1 + Math.sin((k + 1) * 0.5) * 0.16; lineF(c, b, 0.04, [[x - 0.06, h], [x, 0], [x - 0.06, -h]]); } polyF(c, b, [[0.4, 0.2], [0.76, 0], [0.4, -0.2]]); disc(c, 0.52, 0.04, 0.035, dark(3)); polyF(c, b, [[-0.48, 0], [-0.78, 0.24], [-0.68, 0], [-0.78, -0.24]]); },
  crack(c, q, i) { if (i % 2) c.scale(-1, 1); c.rotate((q - 0.5) * 0.5); const d = dark(3.2); lineF(c, d, 0.05, [[-0.8, 0.42], [-0.42, 0.2], [-0.3, -0.06], [0.12, -0.16], [0.3, -0.42], [0.72, -0.5]]); lineF(c, d, 0.035, [[-0.3, -0.06], [-0.55, -0.3]]); lineF(c, d, 0.035, [[0.12, -0.16], [0.38, 0.06], [0.62, 0.08]]); },
  pick(c, q) { c.rotate((q - 0.5) * 2); lineF(c, tint('#A87B4C', 1.1), 0.1, [[0, -0.62], [0, 0.42]]); c.beginPath(); c.moveTo(-0.55, 0.22); c.quadraticCurveTo(0, 0.62, 0.55, 0.22); c.quadraticCurveTo(0, 0.42, -0.55, 0.22); c.closePath(); c.fillStyle = tint('#7D8794', 1.2); c.fill(); },
  mine(c, q) { if (q > 0.6) c.scale(-1, 1); const wd = tint('#9A7148', 1.05); c.beginPath(); c.moveTo(-1.5, -0.6); c.lineTo(-1.42, 0.3); c.quadraticCurveTo(0, 0.86, 1.42, 0.3); c.lineTo(1.5, -0.6); c.closePath(); c.fillStyle = dark(4.2); c.fill(); for (const x of [-1.2, 0, 1.2]) lineF(c, wd, 0.11, [[x, -0.58], [x, x ? 0.34 : 0.5]]); lineF(c, wd, 0.12, [[-1.32, 0.36], [0, 0.54], [1.32, 0.36]]); lineF(c, tint('#7D8794'), 0.045, [[-1.46, -0.54], [1.46, -0.54]]);
    polyF(c, tint('#6C7682', 1.1), [[-0.82, 0], [-0.7, -0.38], [-0.22, -0.38], [-0.1, 0]]); for (const x of [-0.6, -0.32]) disc(c, x, -0.44, 0.09, tint('#B9862F', 1.2)); for (const [x, y] of [[-0.62, 0.05], [-0.44, 0.1], [-0.28, 0.04]]) disc(c, x, y, 0.11, tint('#E3B23C', 1.1)); disc(c, 0.62, 0.12, 0.2, tint('#F2C65A', 0.45)); disc(c, 0.62, 0.12, 0.09, tint('#FFD978', 1.5)); lineF(c, dark(2), 0.03, [[0.62, 0.2], [0.62, 0.42]]); },
  // Луна: лёд, метеориты, старый зонд, пещеры
  ice(c, q, i) { c.rotate((q - 0.5) * 1.1); const a = tint('#9CD0EA', 1.1), b = tint('#D8F0FB', 1.3); polyF(c, a, [[-0.7, -0.08], [-0.34, 0.24], [0.22, 0.2], [0.68, 0.02], [0.3, -0.26], [-0.3, -0.24]]); polyF(c, b, [[-0.34, 0.24], [0.22, 0.2], [0.02, 0.0], [-0.42, 0.02]]); lineF(c, b, 0.03, [[0.02, 0], [0.3, -0.26]]); lineF(c, b, 0.03, [[-0.42, 0.02], [-0.3, -0.24]]); if (i % 2) polyF(c, a, [[0.62, 0.3], [0.8, 0.4], [0.9, 0.26], [0.72, 0.18]]); },
  meteor(c, q, i) { c.rotate(q * 6); c.beginPath(); for (let k = 0; k < 9; k++) { const a = k * 0.698, r = 0.36 + hash1(k + i * 3) * 0.14; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = tint('#6A5B58', 1.1); c.fill(); for (const [x, y, r] of [[-0.12, 0.1, 0.1], [0.16, -0.06, 0.07], [-0.02, -0.2, 0.06]]) disc(c, x, y, r, dark(5)); lineF(c, tint('#E0A070', 0.9), 0.035, [[-0.3, -0.12], [-0.1, -0.06], [0.06, 0.12], [0.28, 0.18]]); },
  probe(c, q) { c.rotate((q - 0.5) * 1.3); const m = tint('#AEB6C0', 1.15), p = tint('#4F78B0', 1.1); c.fillStyle = p; c.fillRect(-0.92, -0.17, 0.5, 0.34); c.fillRect(0.42, -0.17, 0.5, 0.34); for (const x of [-0.75, -0.58, 0.58, 0.75]) lineF(c, m, 0.025, [[x, -0.17], [x, 0.17]]); lineF(c, m, 0.05, [[-0.44, 0], [0.44, 0]]); rrect(c, -0.24, -0.24, 0.48, 0.48, 0.07); c.fillStyle = m; c.fill(); disc(c, 0, -0.02, 0.1, tint('#D9A53A', 1.3)); lineF(c, m, 0.04, [[0.08, 0.24], [0.2, 0.5]]); disc(c, 0.21, 0.52, 0.055, tint('#D9443A', 1.2)); },
  cave(c, q) { if (q > 0.5) c.scale(-1, 1); c.beginPath(); c.moveTo(-0.95, -0.1); c.quadraticCurveTo(-0.7, 0.42, -0.1, 0.36); c.quadraticCurveTo(0.6, 0.46, 0.95, 0.02); c.quadraticCurveTo(0.6, -0.44, 0, -0.36); c.quadraticCurveTo(-0.7, -0.46, -0.95, -0.1); c.fillStyle = dark(4.5); c.fill(); for (const [x, h] of [[-0.5, 0.2], [-0.2, 0.32], [0.2, 0.22], [0.5, 0.28]]) polyF(c, tint('#9CD0EA', 1.1), [[x - 0.08, -0.36], [x, -0.36 + h], [x + 0.08, -0.36]]); },
  // Завод и Лаборатория: то, что проложено под полом
  valve(c) { const m = tint('#8792A0', 1.1); rrect(c, -0.2, -0.26, 0.4, 0.52, 0.06); c.fillStyle = m; c.fill(); lineF(c, m, 0.08, [[0, 0.2], [0, 0.42]]); c.beginPath(); c.ellipse(0, 0.44, 0.27, 0.075, 0, 0, 6.2832); c.fillStyle = tint('#D9443A', 1.2); c.fill(); for (const [x, y] of [[-0.13, -0.18], [0.13, -0.18], [-0.13, 0.18], [0.13, 0.18]]) disc(c, x, y, 0.03, dark(4)); },
  joint(c) { for (const x of [-0.13, 0.13]) { rrect(c, x - 0.07, -0.3, 0.14, 0.6, 0.03); c.fillStyle = tint('#8792A0', 1.1); c.fill(); for (const y of [-0.22, 0.22]) disc(c, x, y, 0.028, dark(4)); } },
  gauge(c, q) { lineF(c, tint('#8792A0', 1.1), 0.07, [[0, -0.1], [0, 0.2]]); disc(c, 0, 0.36, 0.26, tint('#8792A0', 1.2)); disc(c, 0, 0.36, 0.2, soil('#FFFFFF', THEME_DARK ? 0.45 : 0.8)); const a = 0.6 + q * 2; lineF(c, tint('#D9443A', 1.4), 0.035, [[0, 0.36], [Math.cos(a) * 0.15, 0.36 + Math.sin(a) * 0.15]]); disc(c, 0, 0.36, 0.03, dark(6)); },
  pump(c) { const m = tint('#7E8D9C', 1.1); c.fillStyle = m; c.fillRect(-0.85, -0.42, 1.7, 0.12); rrect(c, -0.15, -0.3, 0.85, 0.56, 0.12); c.fill(); for (let k = 0; k < 4; k++) lineF(c, dark(3), 0.04, [[0.05 + k * 0.15, -0.2], [0.05 + k * 0.15, 0.17]]); disc(c, -0.42, -0.04, 0.34, tint('#5F9A8E', 1.15)); disc(c, -0.42, -0.04, 0.19, dark(3)); for (let k = 0; k < 3; k++) lineF(c, tint('#5F9A8E', 1.4), 0.055, [[-0.42, -0.04], [-0.42 + Math.cos(k * 2.09) * 0.18, -0.04 + Math.sin(k * 2.09) * 0.18]]); c.fillStyle = tint('#5F9A8E', 1.15); c.fillRect(-0.52, 0.24, 0.2, 0.32); },
  cable(c) { ['#D9443A', '#E0B040', '#4F86C0'].forEach((k, n) => { const y = 0.16 - n * 0.16; c.beginPath(); c.moveTo(-0.72, y); c.bezierCurveTo(-0.3, y + 0.24, 0.1, y - 0.24, 0.42, 0.16 - n * 0.16); c.strokeStyle = tint(k); c.lineWidth = 0.075; c.lineCap = 'round'; c.stroke(); }); rrect(c, 0.36, -0.3, 0.4, 0.6, 0.06); c.fillStyle = tint('#6C7682', 1.2); c.fill(); for (const y of [-0.16, 0, 0.16]) disc(c, 0.56, y, 0.045, dark(5)); },
  drops(c, q, i) { const col = ['#5FA8D3', '#7DBE7A', '#E0708A'][i % 3]; rrect(c, -0.5, -0.2, 1, 0.4, 0.2); c.fillStyle = soil('#FFFFFF', THEME_DARK ? 0.12 : 0.45); c.fill(); c.strokeStyle = tint('#8792A0'); c.lineWidth = 0.05; c.stroke(); rrect(c, -0.44, -0.14, 0.52 + q * 0.3, 0.28, 0.14); c.fillStyle = tint(col, 1.1); c.fill(); for (const [x, y, r] of [[-0.24, 0.03, 0.05], [-0.04, -0.04, 0.035], [0.08, 0.05, 0.028]]) disc(c, x, y, r, soil('#FFFFFF', THEME_DARK ? 0.4 : 0.8)); },
  server(c, q, i) { rrect(c, -0.62, -0.42, 1.24, 0.84, 0.08); c.fillStyle = tint('#5E6B7C', 1.2); c.fill(); for (let k = 0; k < 3; k++) { c.fillStyle = dark(4.5); c.fillRect(-0.52, -0.32 + k * 0.24, 1.04, 0.16); for (let j = 0; j < 4; j++) disc(c, -0.42 + j * 0.13, -0.24 + k * 0.24, 0.032, ['#5AD06A', '#F2B630', '#5FA8D3', '#5AD06A'][(i + j + k) % 4]); c.fillStyle = tint('#8792A0'); c.fillRect(0.16, -0.27 + k * 0.24, 0.28, 0.05); } },
  vent(c) { rrect(c, -0.6, -0.34, 1.2, 0.68, 0.07); c.fillStyle = tint('#8792A0', 1.1); c.fill(); for (let k = 0; k < 4; k++) { c.fillStyle = dark(4); c.fillRect(-0.48, -0.25 + k * 0.145, 0.96, 0.07); } }
};
