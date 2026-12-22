// Лаборатория (пятый мир): рисунок фона, стальных стен и потолков, магнитных полей, зарядок и образцов в колбах.
// В мастерской — по трассе, в заезде — по состоянию S.

// фон: белая стена из плитки, синяя полоса, шкафы и экраны (медленнее камеры)
function drawLabBack(c, cam, base) {
  const s = cam.s * 0.6, k = 0.25;
  c.fillStyle = THEME_COL.wall; c.fillRect(0, 0, VW, base - 0.5 * s);
  // плитка
  const t = 1.2 * s, ox = ((cam.ox * k) % t + t) % t;
  c.strokeStyle = THEME_COL.tile; c.lineWidth = 1;
  c.beginPath();
  for (let x = -ox; x < VW + t; x += t) { c.moveTo(x, 0); c.lineTo(x, base); }
  for (let y = base - 0.5 * s; y > 0; y -= t) { c.moveTo(0, y); c.lineTo(VW, y); }
  c.stroke();
  // синяя полоса
  c.fillStyle = THEME_COL.stripe; c.fillRect(0, base - 4.2 * s, VW, 0.35 * s);
  // шкафы с колбами и экраны
  const step = 9;
  const x0 = Math.floor((cam.ox * k) / (step * s)) - 1;
  for (let n = x0; n < x0 + VW / (step * s) + 3; n++) {
    const x = n * step * s - cam.ox * k, sd = Math.sin(n * 12.9898) * 0.5 + 0.5;
    if (sd > 0.45) {   // шкаф
      c.fillStyle = THEME_COL.far2; c.fillRect(x, base - 3.4 * s, 2.6 * s, 2.9 * s);
      c.fillStyle = THEME_COL.win; c.fillRect(x + 0.15 * s, base - 3.25 * s, 2.3 * s, 1.2 * s);
      for (let q = 0; q < 3; q++) { c.fillStyle = ['#7DBE7A', '#5FA8D3', '#E8743B'][(n + q + 9) % 3]; c.globalAlpha = 0.7; c.fillRect(x + (0.4 + q * 0.7) * s, base - 2.6 * s, 0.3 * s, 0.5 * s); c.globalAlpha = 1; }
    } else {   // экран с графиком
      c.fillStyle = THEME_COL.far2; c.fillRect(x, base - 7.2 * s, 3.2 * s, 2 * s);
      c.fillStyle = THEME_DARK ? '#0E1A24' : '#24394D'; c.fillRect(x + 0.12 * s, base - 7.08 * s, 2.96 * s, 1.76 * s);
      c.strokeStyle = '#5AD06A'; c.lineWidth = Math.max(1, 0.08 * s); c.beginPath();
      for (let u = 0; u <= 1.001; u += 0.1) c.lineTo(x + (0.25 + u * 2.7) * s, base - (6.2 + Math.sin(u * 9 + n) * 0.5) * s);
      c.stroke();
    }
  }
  c.fillStyle = THEME_COL.far; c.fillRect(0, base - 0.5 * s, VW, VH);
}

// сталь: стены и пол — толстая синяя полоса с заклёпками по поверхности; потолок — плита на тягах
function drawSteel(c, tr) {
  if (!tr.steel || !tr.steel.length) return;
  for (const [ax, ay, bx, by, nx, ny, slab] of tr.steel) {
    if (slab) {   // плита толщиной 0,5 над линией ax,ay — bx,by, тяги вверх, заклёпки
      const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
      c.save(); c.translate(ax, ay); c.rotate(Math.atan2(uy, ux));
      c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.07;
      for (let u = 0.6; u < L; u += 3) { c.beginPath(); c.moveTo(u, 0.5); c.lineTo(u, 40); c.stroke(); }
      rrect(c, 0, 0, L, 0.5, 0.06); c.fillStyle = PAINT.labSteel; c.fill(); c.strokeStyle = PAINT.labSteelEdge; c.lineWidth = 0.05; c.stroke();
      for (let u = 0.3; u < L - 0.1; u += 0.6) disc(c, u, 0.12, 0.05, PAINT.labRivet);
      c.restore();
      continue;
    }
    const L = Math.hypot(bx - ax, by - ay);
    c.beginPath(); c.moveTo(ax - nx * 0.09, ay - ny * 0.09); c.lineTo(bx - nx * 0.09, by - ny * 0.09);
    c.strokeStyle = PAINT.labSteelEdge; c.lineWidth = 0.26; c.lineCap = 'round'; c.stroke();
    c.strokeStyle = PAINT.labSteel; c.lineWidth = 0.16; c.stroke();
    for (let u = 0.3; u < L; u += 0.6) disc(c, ax + (bx - ax) * u / L - nx * 0.09, ay + (by - ay) * u / L - ny * 0.09, 0.045, PAINT.labRivet);
  }
}
// магнитное поле: фиолетовая зона с бегущими вверх шевронами
function drawFields(c, tr, t) {
  for (const [x0, x1, y0, y1] of tr.fields || []) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, 'rgba(150,110,230,.05)'); g.addColorStop(1, 'rgba(150,110,230,.22)');
    c.fillStyle = g; c.fillRect(x0, y0 - 6, x1 - x0, y1 - y0 + 6);
    c.strokeStyle = 'rgba(130,90,220,.55)'; c.lineWidth = 0.06; c.setLineDash([0.3, 0.2]);
    c.beginPath(); c.moveTo(x0, y1); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
    const sp = 1.4, off = (t * 1.2) % sp;
    c.strokeStyle = 'rgba(130,90,220,.5)'; c.lineWidth = 0.07; c.lineCap = 'round';
    for (let x = x0 + 0.8; x < x1 - 0.3; x += 1.6) for (let y = y0 - 2 + off; y < y1 - 0.3; y += sp) {
      c.beginPath(); c.moveTo(x - 0.22, y - 0.12); c.lineTo(x, y + 0.1); c.lineTo(x + 0.22, y - 0.12); c.stroke();
    }
    // излучатели внизу по краям
    for (const x of [x0, x1]) { rrect(c, x - 0.2, y1 - 0.3, 0.4, 0.6, 0.08); c.fillStyle = '#6A5AA8'; c.fill(); disc(c, x, y1, 0.1, '#C9B8FF'); }
  }
}
// зарядка: площадка с молнией
function drawCharger(c, x, y, used) {
  rrect(c, x - 0.45, y - 0.02, 0.9, 0.16, 0.05); c.fillStyle = '#2B2E33'; c.fill();
  c.fillStyle = used ? 'rgba(90,208,106,.35)' : '#5AD06A'; c.fillRect(x - 0.38, y + 0.1, 0.76, 0.05);
  c.save(); c.globalAlpha = used ? 0.4 : 1; boltIcon(c, x, y + 0.55, 0.35); c.restore();
}
// образец: колба с зелёной жидкостью (x, y — центр тела)
function drawFlask(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang || 0);
  c.beginPath(); c.moveTo(-0.07, 0.35); c.lineTo(-0.07, 0.08); c.lineTo(-0.2, -0.28); c.quadraticCurveTo(-0.2, -0.35, -0.13, -0.35); c.lineTo(0.13, -0.35); c.quadraticCurveTo(0.2, -0.35, 0.2, -0.28); c.lineTo(0.07, 0.08); c.lineTo(0.07, 0.35); c.closePath();
  c.fillStyle = 'rgba(200,230,245,.55)'; c.fill();
  c.save(); c.clip(); c.fillStyle = '#5AD06A'; c.fillRect(-0.25, -0.4, 0.5, 0.3); c.fillStyle = 'rgba(255,255,255,.6)'; disc(c, -0.06, -0.22, 0.03, 'rgba(255,255,255,.7)'); c.restore();
  c.strokeStyle = '#4E93BE'; c.lineWidth = 0.035; c.stroke();
  c.fillStyle = '#7D848E'; c.fillRect(-0.09, 0.3, 0.18, 0.07);
  c.restore();
}
function drawLabStatic(c, tr, t) {
  if (!tr.steel) return;
  drawFields(c, tr, t);
  drawSteel(c, tr);
}
function drawLabBuild(c, tr) {
  if (!tr.steel) return;
  for (const [x, y] of tr.chargers) drawCharger(c, x, y, false);
  for (const [x, gy] of tr.items) drawFlask(c, x, gy + 0.36, 0);
}
function drawLabRun(c, S) {
  if (!S.chargers) return;
  for (const k of S.chargers) drawCharger(c, k.x, k.y, S.chargeMax > 0 && S.charge > S.chargeMax - 0.3);
  for (const it of S.items) { const p = it.body.getPosition(); drawFlask(c, p.x, p.y, it.body.getAngle()); }
  // поршни: цилиндр от основания, шток до подушки
  for (const P of S.pistons) {
    if (!P.joint) continue;
    const a = P.A.getWorldPoint(P.la), b = P.rod.getWorldPoint(P.lb), L = edgeLen(P.q.a, P.q.b);
    drawPiston(c, [a.x, a.y], [b.x, b.y], L);
  }
}

// --- детали ---
// магнит: стальной сердечник в медной обмотке; включён и тянет — синее свечение
function drawMagnet(c, x, y, on) {
  if (on) { c.beginPath(); c.arc(x, y, 0.42, 0, Math.PI * 2); c.fillStyle = 'rgba(95,140,235,.28)'; c.fill(); }
  rrect(c, x - 0.24, y - 0.24, 0.48, 0.48, 0.07); c.fillStyle = '#B87333'; c.fill(); c.strokeStyle = '#7A4A1E'; c.lineWidth = 0.035; c.stroke();
  c.strokeStyle = 'rgba(122,74,30,.7)'; c.lineWidth = 0.025;
  for (let k = -0.16; k <= 0.17; k += 0.08) { c.beginPath(); c.moveTo(x - 0.22, y + k); c.lineTo(x + 0.22, y + k); c.stroke(); }
  disc(c, x, y, 0.11, on ? '#7FA8F0' : PAINT.labSteel, PAINT.labSteelEdge, 0.03);
}
// батарея: зелёный элемент, полоска — сколько заряда (k — доля, null — полная)
function drawBattery(c, x, y, k) {
  rrect(c, x - 0.17, y - 0.26, 0.34, 0.5, 0.06); c.fillStyle = '#2B2E33'; c.fill(); c.strokeStyle = '#111316'; c.lineWidth = 0.03; c.stroke();
  c.fillStyle = '#7D848E'; c.fillRect(x - 0.07, y + 0.24, 0.14, 0.06);
  const f = k == null ? 1 : clamp(k, 0, 1);
  c.fillStyle = f > 0.25 ? '#5AD06A' : '#E8743B'; c.fillRect(x - 0.11, y - 0.2, 0.22, 0.38 * f);
}
// клешня: две губки; closed — сжаты
function drawClaw(c, x, y, closed) {
  c.save(); c.translate(x, y);
  const o = closed ? 0.13 : 0.26;
  c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.1; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0.06); c.quadraticCurveTo(o + 0.12, 0.06, o, 0.36); c.moveTo(0, -0.06); c.quadraticCurveTo(o + 0.12, -0.06, o, -0.36); c.stroke();
  c.strokeStyle = '#E8743B'; c.lineWidth = 0.05; c.stroke();
  disc(c, 0, 0, 0.12, PAINT.steel, PAINT.steelEdge, 0.03);
  c.restore();
}
// поршень: цилиндр от основания a на половину длины, шток до подушки b
function drawPiston(c, a, b, L) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 0.05) return;
  const ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, ang = Math.atan2(uy, ux), cl = (L || d) / 2;
  c.save(); c.translate(a[0], a[1]); c.rotate(ang);
  c.fillStyle = PAINT.steel; c.fillRect(cl - 0.1, -0.06, d - cl + 0.1, 0.12);
  c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.025; c.strokeRect(cl - 0.1, -0.06, d - cl + 0.1, 0.12);
  rrect(c, -0.05, -0.15, cl + 0.05, 0.3, 0.07); c.fillStyle = '#3E7CC9'; c.fill(); c.strokeStyle = '#2B5590'; c.lineWidth = 0.035; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0.05, 0.05, cl - 0.15, 0.04);
  rrect(c, d - 0.09, -0.21, 0.16, 0.42, 0.04); c.fillStyle = '#2B2E33'; c.fill();
  disc(c, 0, 0, 0.07, PAINT.steel, PAINT.steelEdge, 0.02);
  c.restore();
}
