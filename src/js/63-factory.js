// Завод (четвёртый мир): рисунок цеха и его участков — конвейеры, прессы, ворота с кнопкой, бункеры с решёткой,
// лазеры, метки для датчиков; масло (лёд) — тёмные пятна.
// В мастерской — по трассе (подвижное в начальном положении), в заезде — по состоянию S.

// фон: стена цеха с окнами (медленнее камеры) и фермы под крышей
function drawHall(c, cam, base) {
  const s = cam.s * 0.6, k = 0.25;
  c.fillStyle = THEME_COL.wall; c.fillRect(0, 0, VW, base - 0.5 * s + 1);
  // колонны и окна в два ряда
  const step = 6;
  const x0 = Math.floor((-cam.ox * k) / (step * s)) - 1;
  for (let n = x0; n < x0 + VW / (step * s) + 3; n++) {
    const x = n * step * s + cam.ox * k;
    c.fillStyle = THEME_COL.far2; c.fillRect(x - 0.35 * s, 0, 0.7 * s, base - 0.5 * s);
    for (const [y, h] of [[base - 5.6 * s, 2.4 * s], [base - 9.4 * s, 2.4 * s]]) {
      if (x > VW || x + 5.2 * s < 0) continue;
      const lw = Math.max(1, 0.12 * s), px = x + 0.9 * s, pw = 4.2 * s;   // рама и шесть стёкол — прямоугольниками: дешевле обводки
      c.fillStyle = THEME_COL.truss; c.fillRect(px - lw / 2, y - lw / 2, pw + lw, h + lw);
      c.fillStyle = THEME_COL.win; for (let i = 0; i < 6; i++) c.fillRect(px + (i % 3) * pw / 3 + lw / 2, y + (i > 2 ? h / 2 : 0) + lw / 2, pw / 3 - lw, h / 2 - lw);
    }
  }
  // фермы
  const ty = Math.min(base - 12 * s, VH * 0.08);
  c.strokeStyle = THEME_COL.truss; c.lineWidth = Math.max(1, 0.14 * s);
  c.beginPath(); c.moveTo(0, ty); c.lineTo(VW, ty); c.moveTo(0, ty + 1.2 * s); c.lineTo(VW, ty + 1.2 * s);
  const st = 1.5 * s, o = ((-cam.ox * k) % (2 * st) + 2 * st) % (2 * st);
  for (let x = -o - 2 * st; x < VW + 2 * st; x += st) { c.moveTo(x, ty); c.lineTo(x + st, ty + 1.2 * s); c.moveTo(x + st, ty); c.lineTo(x, ty + 1.2 * s); }
  c.stroke();
  drawHallMore(c, cam, base, ty);
  // полоса пола у стены
  c.fillStyle = THEME_COL.far; c.fillRect(0, base - 0.5 * s, VW, VH);
}

// жёлто-чёрная полоса
function hazard(c, x, y, w, h, st) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = '#F2B630'; c.fillRect(x, y, w, h);
  c.fillStyle = '#2B2E33';
  const d = st || 0.3;
  for (let u = x - h - d; u < x + w + h; u += 2 * d) { c.beginPath(); c.moveTo(u, y); c.lineTo(u + d, y); c.lineTo(u + d + h, y + h); c.lineTo(u + h, y + h); c.closePath(); c.fill(); }
  c.restore();
}
function label(c, x, y, txt, size, col) {
  c.save(); c.translate(x, y); c.scale(1, -1);
  c.fillStyle = col || (THEME_DARK ? '#E8EEF4' : '#2B2E33'); c.font = `bold ${size || 0.4}px system-ui, sans-serif`; c.textAlign = 'center'; c.fillText(txt, 0, 0); c.restore();
}

// неподвижное: метки, ленты конвейеров, бункеры с решёткой, станины прессов, излучатели лазеров
function drawFactoryStatic(c, tr, t) {
  if (!tr.belts) return;
  // метки на полу для датчика
  for (const [a, b] of tr.marks) {
    const y = groundAt(tr, (a + b) / 2) ?? 0;
    hazard(c, a, y - 0.02, b - a, 0.14, 0.25);
    c.fillStyle = 'rgba(242,182,48,.12)'; c.fillRect(a, y + 0.12, b - a, 2.2);
  }
  // масло (лёд в цехе): чёрные блестящие лужи
  // (сама корка льда рисуется в drawTrack, поверх — пятна)
  if (curLv().w === 4) for (const [a, b] of tr.ice || []) for (let x = a + 0.4; x < b - 0.3; x += 1.3) {
    const y = groundAt(tr, x); if (y === null) continue;
    c.beginPath(); c.ellipse(x, y + 0.04, 0.45 + 0.15 * Math.sin(x * 2.1), 0.07, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(20,22,26,.75)'; c.fill();
    c.beginPath(); c.ellipse(x - 0.12, y + 0.07, 0.14, 0.025, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(160,190,230,.6)'; c.fill();
  }
  // конвейеры: лента, ролики, бегущие шевроны по ходу ленты
  for (const [a, b, y, v] of tr.belts) {
    c.fillStyle = '#3A3D42'; c.fillRect(a, y - 0.32, b - a, 0.32);
    for (let x = a + 0.3; x < b - 0.1; x += 0.7) disc(c, x, y - 0.17, 0.12, PAINT.steel, PAINT.steelEdge, 0.03);
    c.fillStyle = '#26282C'; c.fillRect(a, y - 0.06, b - a, 0.08);
    const d = v >= 0 ? 1 : -1, sp = 0.9, off = ((t * v) % sp + sp) % sp;
    c.save(); c.beginPath(); c.rect(a, y - 0.1, b - a, 0.6); c.clip();
    for (let x = a - sp + off; x < b + sp; x += sp) {
      c.beginPath(); c.moveTo(x - 0.12 * d, y + 0.02); c.lineTo(x + 0.06 * d, y + 0.02); c.lineTo(x + 0.2 * d, y + 0.02);
      c.moveTo(x - 0.1 * d, y + 0.0); c.lineTo(x + 0.1 * d, y + 0.0);
      c.strokeStyle = Math.abs(v) > 0.01 ? '#F2B630' : '#777'; c.lineWidth = 0.05; c.stroke();
    }
    c.restore();
    // табличка со скоростью и стрелкой
    const mx = (a + b) / 2;
    c.beginPath(); c.moveTo(mx - 0.5 * d, y + 1.2); c.lineTo(mx + 0.4 * d, y + 1.2); c.moveTo(mx + 0.2 * d, y + 1.38); c.lineTo(mx + 0.45 * d, y + 1.2); c.lineTo(mx + 0.2 * d, y + 1.02);
    c.strokeStyle = 'rgba(242,182,48,.85)'; c.lineWidth = 0.09; c.lineCap = 'round'; c.stroke();
  }
  // бункеры: стенки, дно, решётка сверху
  for (const [x0, x1, y, d] of tr.hoppers) {
    c.fillStyle = THEME_DARK ? '#22252A' : '#8C8A85'; c.fillRect(x0, y - d - 0.3, x1 - x0, d + 0.3);
    c.fillStyle = THEME_DARK ? '#1A1C20' : '#6F6D68'; c.fillRect(x0 + 0.15, y - d, x1 - x0 - 0.3, d);
    hazard(c, x0 - 0.15, y - d - 0.3, x1 - x0 + 0.3, 0.3, 0.3);
    c.fillStyle = '#5C6470'; for (const x of [x0 - 0.15, x1]) c.fillRect(x, y - d - 0.3, 0.15, d + 0.3);
    // решётка
    c.fillStyle = '#7D848E'; c.fillRect(x0, y - 0.12, x1 - x0, 0.06);
    c.strokeStyle = '#5C6470'; c.lineWidth = 0.05;
    c.beginPath(); for (let x = x0 + 0.25; x < x1; x += 0.35) { c.moveTo(x, y - 0.12); c.lineTo(x, y); } c.stroke();
    c.fillStyle = '#9AA1AA'; c.fillRect(x0, y - 0.03, x1 - x0, 0.05);
  }
  // станины прессов: две колонны и верхняя балка
  for (const [x, y, , , H] of tr.presses) {
    const top = y + H + 1.4;
    c.fillStyle = '#5C6470';
    c.fillRect(x - 0.35, y, 0.25, top - y); c.fillRect(x + PRESS_W + 0.1, y, 0.25, top - y);
    c.fillRect(x - 0.45, top, PRESS_W + 0.9, 0.5);
    hazard(c, x - 0.35, y, 0.25, 0.9, 0.2); hazard(c, x + PRESS_W + 0.1, y, 0.25, 0.9, 0.2);
  }
  // лазеры: излучатель на полу и приёмник сверху
  for (const [x, y, , , h] of tr.lasers) {
    c.fillStyle = '#2B2E33'; c.fillRect(x - 0.25, y - 0.05, 0.5, 0.25); c.fillRect(x - 0.25, y + h, 0.5, 0.25);
    c.fillStyle = '#5C6470'; c.fillRect(x - 0.08, y + h + 0.25, 0.16, 30);
  }
}
// пресс: шток от станины и плита с полосой
function drawPress(c, Pr, h) {
  const [x, y, , , H] = Pr, top = y + H + 1.4, b = y + h;
  c.fillStyle = PAINT.steel; c.fillRect(x + PRESS_W / 2 - 0.15, b + 1, 0.3, top - b - 1);
  rrect(c, x, b, PRESS_W, 1, 0.08); c.fillStyle = '#8C939C'; c.fill(); c.strokeStyle = '#4F545B'; c.lineWidth = 0.05; c.stroke();
  hazard(c, x + 0.05, b + 0.04, PRESS_W - 0.1, 0.22, 0.2);
}
// ворота: рифлёная створка; кнопка висит на кронштейне за PHYS.btnDX до ворот
function drawWGate(c, x, y, h, hb, rise, on, ceil) {
  const b = y + rise;
  c.fillStyle = '#AEB5BD'; c.fillRect(x, b, 0.5, h);
  c.strokeStyle = '#5C6470'; c.lineWidth = 0.05; c.strokeRect(x, b, 0.5, h);
  c.beginPath(); for (let k = 0.3; k < h; k += 0.3) { c.moveTo(x + 0.04, b + k); c.lineTo(x + 0.46, b + k); } c.strokeStyle = 'rgba(60,66,74,.45)'; c.lineWidth = 0.03; c.stroke();
  hazard(c, x, b, 0.5, 0.25, 0.15);
  // кронштейн и кнопка
  const bx = x - PHYS.btnDX, by = y + hb, top = ceil ? y + h : y + Math.max(h, hb + 1.2) + 0.2;
  c.strokeStyle = '#5C6470'; c.lineWidth = 0.1; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + 0.25, top); c.lineTo(bx, top); c.lineTo(bx, by + 0.3); c.stroke();
  if (!ceil) { c.beginPath(); c.moveTo(x + 0.25, y + h); c.lineTo(x + 0.25, top); c.stroke(); }
  rrect(c, bx - 0.28, by + 0.12, 0.56, 0.24, 0.05); c.fillStyle = '#2B2E33'; c.fill();
  c.beginPath(); c.ellipse(bx, by + 0.1, 0.24, 0.16, 0, Math.PI, 0); c.fillStyle = on ? '#5AD06A' : '#D9443A'; c.fill();
  c.strokeStyle = on ? '#2F7A3A' : '#7A1F18'; c.lineWidth = 0.04; c.stroke();
}
// луч лазера: горит — яркий красный, погас — тонкий пунктир
function drawLaser(c, Z, on, t) {
  const [x, y, , , h] = Z;
  if (on) {
    c.strokeStyle = 'rgba(255,60,60,.35)'; c.lineWidth = 0.28; c.beginPath(); c.moveTo(x, y + 0.2); c.lineTo(x, y + h); c.stroke();
    c.strokeStyle = 'rgba(255,90,90,.95)'; c.lineWidth = 0.07 + 0.02 * Math.sin(t * 40); c.stroke();
  } else {
    c.strokeStyle = 'rgba(255,90,90,.35)'; c.lineWidth = 0.03; c.setLineDash([0.12, 0.18]); c.beginPath(); c.moveTo(x, y + 0.2); c.lineTo(x, y + h); c.stroke(); c.setLineDash([]);
  }
  disc(c, x, y + 0.08, 0.1, on ? '#FF5A5A' : '#6B2A2A');
}
const gateCeil = (tr, x) => roofAt(tr, x + 0.25) !== null;
// мастерская: прессы, ворота и лазеры в начальном положении
function drawFactoryBuild(c, tr, t) {
  if (!tr.belts) return;
  for (const Pr of tr.presses) drawPress(c, Pr, pressH(Pr, 0));
  for (const [x, y, h, hb] of tr.wgates) drawWGate(c, x, y, h, hb, 0, false, gateCeil(tr, x));
  for (const Z of tr.lasers) drawLaser(c, Z, laserOn(Z, 0), t);
}
// заезд
function drawFactoryRun(c, S) {
  if (!S.presses) return;
  for (const P of S.presses) drawPress(c, P.Pr, P.h);
  for (const g of S.wgates) drawWGate(c, g.x, g.y, g.h, g.hb, g.rise, g.open, gateCeil(S.tr, g.x));
  for (const L of S.lasers) drawLaser(c, L.Z, L.on, S.t);
}
