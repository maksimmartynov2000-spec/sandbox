// ===================== Холст: камера, рисунок, сборка пальцем =====================
const cv = document.getElementById('cv');
let cx2 = cv.getContext('2d');   // картинки меню (79-home.js) на время подставляют своё полотно
let VW = 0, VH = 0, DPR = 1;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  VW = cv.clientWidth; VH = cv.clientHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  placeEdit(); palFit();
  if (G) { G.dirty = true; G.vr = G.mix = null; }
}
// правка (отменить, вернуть, гараж, очистить): на широком экране — в шапке, на узком — над счётчиком деталей
function placeEdit() {
  const el = $('#gEdit'), bar = VW > VH || VW >= 700;
  if (bar !== el.classList.contains('inbar') || !el.parentNode) { el.classList.toggle('inbar', bar); if (bar) $('#gTools').before(el); else $('#gFoot').before(el); }
}
window.addEventListener('resize', () => { resize(); if (G) setTimeout(resize, 120); });

// свободная часть экрана (без шапки, палитры, подвала)
function viewRect() {
  if (G && G.vr) return G.vr;   // в заезде место не меняется: растёт строка в шапке — картинка не прыгает
  const r = { x: 0, y: 0, w: VW, h: VH };
  const top = $('.gbar').getBoundingClientRect().bottom;
  r.y = top; r.h = VH - top;
  if (G && G.phase === 'build') {
    const p = $('#pal').getBoundingClientRect(), land = VW > VH;
    if (land) { r.x = p.right; r.w = VW - p.right; } else { r.h = p.top - r.y; }
    const f = $('#gFoot .go');
    if (f && !land) r.h = Math.min(r.h, f.getBoundingClientRect().top - r.y + 10);
    const ed = $('#gEdit'), nt = $('#gNote');
    if (!land && !ed.classList.contains('inbar') && !ed.hidden) r.h = Math.min(r.h, ed.getBoundingClientRect().top - r.y + 6);
    // подсказка сетку не закрывает: стоя (и на большом экране) сетка ниже неё, на телефоне боком — левее
    if (!nt.hidden) {
      const q = nt.getBoundingClientRect();
      if (land && VH < 500) r.w = Math.min(r.w, q.left - r.x + 2);
      else { const d = q.bottom - r.y - 6; if (d > 0) { r.y += d; r.h -= d; } }
    }
    const pc = $('#gCount');
    if (f && land) r.w = Math.min(r.w, Math.min(f.getBoundingClientRect().left, pc ? pc.getBoundingClientRect().left : Infinity) - r.x - 4);   // сетка не уходит под «Пуск» и счётчик
  } else {
    const f = $('#gFoot').getBoundingClientRect();
    if (VW <= VH) r.h = Math.min(r.h, f.top - r.y + 40);
    if (G && G.phase === 'run') G.vr = r;
  }
  return r;
}
// камера: мир → экран (sx = ox + x·s, sy = oy − y·s)
function camBuild() {
  const r = viewRect(), W = G.grid.W, H = G.grid.H, land = VW > VH;
  if (G.preview) {
    const tr = G.tr || (G.tr = buildTrack(curLv().tr));
    if (longTrack()) return camLong(r, tr);
    const x0 = -4, x1 = tr.endX + 10, y0 = Math.min(tr.lo, 0) - 1.5, y1 = Math.max(tr.hi, BUILD_Y + H) + 4;
    const s = Math.min(r.w / (x1 - x0), r.h / (y1 - y0));
    if (s < PV_MIN) return camLong(r, tr);   // целиком она вышла бы ниткой — крупнее и листается
    return { s, ox: r.x + (r.w - (x1 - x0) * s) / 2 - x0 * s, oy: r.y + r.h - (r.h - (y1 - y0) * s) / 2 + y0 * s };
  }
  const side = land && VH < 500 && !$('#gNote').hidden;   // справа — подсказка
  const padX = side ? 0.8 : land ? 3.2 : 1.1, padY = 1.4;
  const tl = curLv().trailer ? trailerSpan(curLv().trailer) + 0.4 : 0;   // место слева под прицеп
  const s = Math.min(78, r.w / (W + padX * 2 + tl - (land && !side ? 1.5 : 0)), r.h / (H + padY * 2 + 0.6));
  const gx = side ? r.x + s * 0.7 + (r.w - s * 0.9 - (W + tl) * s) / 2 + tl * s : land ? r.x + Math.max(s * (1.0 + tl), (r.w - W * s) * 0.32) : r.x + (r.w - (W + tl) * s) / 2 + tl * s;
  const gy = r.y + (r.h + H * s) / 2 + s * 0.35;   // экранный y нижнего ряда сетки
  return { s, ox: gx, oy: gy + BUILD_Y * s };
}
const curLv = () => G.lv;
const longTrack = () => !!G.lv.trial;
// «Вся трасса»: мельче PV_MIN точек на метр ничего не разглядеть — такую трассу листают пальцем (G.pvx — что посередине)
const PV_MIN = 12;
const pvLong = () => longTrack() || !!G.pvL;
function camLong(r, tr) {
  const s = clamp(r.w / 60, longTrack() ? 8 : PV_MIN, 22), half = r.w / s / 2;
  G.pvL = true;
  G.pvx = clamp(G.pvx == null ? half - 4 : G.pvx, half - 6, Math.max(half - 6, tr.endX + 12 - half));
  let g = 0, n = 0;
  for (let k = -3; k <= 3; k++) { const y = groundAt(tr, G.pvx + k * half / 4); if (y !== null) { g += y; n++; } }
  g = n ? g / n : 0;
  return { s, ox: r.x + r.w / 2 - G.pvx * s, oy: r.y + r.h * 0.6 + (g + 1) * s };
}
function toScreen(cam, x, y) { return [cam.ox + x * cam.s, cam.oy - y * cam.s]; }
function toWorld(cam, sx, sy) { return [(sx - cam.ox) / cam.s, (cam.oy - sy) / cam.s]; }
function setCam(c, cam) { c.setTransform(cam.s * DPR, 0, 0, -cam.s * DPR, cam.ox * DPR, cam.oy * DPR); }

// стоя (экран выше, чем шире): видно 13–18 м трассы, машинка посередине, камера заранее смотрит на подъёмы и спуски впереди
const runSpan = (r) => (VW > VH ? 15 : clamp(r.w / 55, 13, 18));
function camRun() {
  const S = G.S, r = viewRect(), port = VW <= VH, dt = (G.fdt === undefined ? DT : G.fdt) * 60;
  const s = port ? clamp(Math.min(r.w / runSpan(r), r.h / 8.5), 20, 64) : clamp(Math.min(r.w / 15, r.h / 8.5), 24, 70);
  const p = S.cabPos();
  let ty = p.y + 0.8;
  if (port) {
    let g = 0, n = 0;
    for (let k = 2; k <= 10; k += 2) { const y = groundAt(S.tr, p.x + k); if (y !== null) { g += y; n++; } }
    if (n) ty = ty * 0.6 + (g / n + 1.6) * 0.4;
  }
  const tx = p.x + (r.w / s) * 0.12;
  if (!G.cam) G.cam = { x: tx, y: ty };
  G.cam.x += (tx - G.cam.x) * (1 - Math.pow(0.88, dt)); G.cam.y += (ty - G.cam.y) * (1 - Math.pow(0.92, dt));   // по времени: на 60 и на 120 Гц одинаково
  return { s, ox: r.x + r.w / 2 - G.cam.x * s, oy: r.y + r.h * 0.55 + G.cam.y * s };
}

// ---------- облёт трассы при открытии: от финиша к старту, потом камера опускается к мастерской ----------
const FLY_HOLD = 0.7, FLY_ZOOM = 0.9;   // секунд: постоять у флага; переход к мастерской
const RM_Q = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null, reduceMotion = () => !!(RM_Q && RM_Q.matches);
const easeIO = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
function flyStart() {
  if (!G || UI.still || window.__noFly || reduceMotion() || G.lv.endless) return false;
  const lv = curLv(), tr = G.tr || (G.tr = buildTrack(lv.tr));
  const x1 = lv.flag != null ? lv.flag : tr.endX + 3, x0 = G.grid.W / 2;
  const pan = longTrack() ? clamp((x1 - x0) / 40, 4.2, 12) : clamp((x1 - x0) / 16, 1.4, 4.2);   // длинная трасса — дольше, но не утомительно
  G.fly = { t0: performance.now(), x0, x1, pan, dur: FLY_HOLD + pan + FLY_ZOOM };
  G.dirty = true;
  return true;
}
function flyEnd() {
  if (!G || !G.fly) return;
  G.fly = null; G.dirty = true;
  if (G.noteAfter) { G.noteAfter = false; showNote(); }
}
function camFly(now) {
  const F = G.fly, t = (now - F.t0) / 1000, r = viewRect(), tr = G.tr, B = camBuild();
  const s = VW > VH ? clamp(Math.min(r.w / 15, r.h / 8.5), 24, 70) : clamp(Math.min(r.w / runSpan(r), r.h / 8.5), 20, 64);   // масштаб как в заезде
  const x = F.x1 + (F.x0 - F.x1) * easeIO(clamp((t - FLY_HOLD) / F.pan, 0, 1));
  let gy = 0, n = 0;
  for (let k = -3; k <= 3; k++) { const g = groundAt(tr, x + k * 1.5); if (g !== null) { gy += g; n++; } }
  gy = n ? gy / n : 0;
  const ccx = r.x + r.w / 2, ccy = r.y + r.h * (VW > VH ? 0.6 : 0.55);
  const bx = (ccx - B.ox) / B.s, by = (B.oy - ccy) / B.s;           // что в середине экрана у мастерской
  const k = easeIO(clamp((t - FLY_HOLD - F.pan) / FLY_ZOOM, 0, 1));
  const S2 = s * Math.pow(B.s / s, k), cx = x + (bx - x) * k, cy = gy + 2 + (by - gy - 2) * k;
  return { cam: { s: S2, ox: ccx - cx * S2, oy: ccy + cy * S2 }, k, done: t >= F.dur };
}

// ---------- финиш: конфетти и надпись ----------
const PARTY_T = 2.6;
const PARTY_TXT = { flag: 'Финиш!', cargo: 'Доставлено!', target: 'Мишень сбита!', time: 'Успели!', tow: 'Прицеп доставлен!', dump: 'Высыпано!' };
function partyStart(now) { G.party = { t0: now, ps: null }; G.dirty = true; }
function drawParty(cam, now) {
  const P = G.party, t = (now - P.t0) / 1000;
  if (t > PARTY_T) { G.party = null; return; }
  const c = cx2, r = viewRect(), S = G.S;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (!P.ps && !reduceMotion()) {
    // конфетти вылетают от флага (или от машинки, если флаг за краем экрана)
    let [fx, fy] = toScreen(cam, S.flagX, (groundAt(S.tr, S.flagX) || 0) + 3);
    if (fx > VW - 20 || fx < 20) [fx, fy] = toScreen(cam, S.cabPos().x, S.cabPos().y + 1);
    const cols = PAINT.balloons.concat(['#D9443A', '#FFFFFF']);
    P.ps = [];
    for (let i = 0; i < 120; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = 380 + Math.random() * 520;
      P.ps.push({ x: fx, y: fy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 5 + Math.random() * 6, h: 3 + Math.random() * 4,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, col: cols[i % cols.length], sw: Math.random() * 6 });
    }
    P.last = now;
  }
  if (P.ps) {
    const dt = Math.min(0.05, (now - P.last) / 1000); P.last = now;
    c.globalAlpha = clamp((PARTY_T - t) / 0.6, 0, 1);
    for (const q of P.ps) {
      q.vy += 900 * dt; q.vx *= 1 - 1.2 * dt; q.vy *= 1 - 0.8 * dt;
      q.x += (q.vx + Math.sin(t * 6 + q.sw) * 40) * dt; q.y += q.vy * dt; q.r += q.vr * dt;
      c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.scale(1, Math.abs(Math.cos(q.r * 0.7)) * 0.8 + 0.2);
      c.fillStyle = q.col; c.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); c.restore();
    }
    c.globalAlpha = 1;
  }
  // надпись: выпрыгивает и держится, пока не появится итог
  const plv = G.lv;
  const txt = plv.task === 'target' && targetsOf(plv).length > 1 ? 'Мишени сбиты!' : PARTY_TXT[plv.task === 'flag' && plv.load ? 'cargo' : plv.task] || 'Финиш!';
  const u = clamp(t / 0.35, 0, 1);
  const sc = 0.55 + 0.45 * (1 - Math.pow(1 - u, 3)) + 0.12 * Math.sin(u * Math.PI);
  const fs = clamp(Math.min(VW * 0.1, r.h * 0.13), 30, 64);
  c.save();
  c.globalAlpha = clamp(t / 0.15, 0, 1) * clamp((PARTY_T - 0.4 - t) / 0.4, 0, 1);
  c.translate(r.x + r.w / 2, r.y + r.h * 0.26); c.scale(sc, sc);
  c.font = `800 ${fs}px ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = fs * 0.16; c.strokeStyle = THEME_COL.text; c.strokeText(txt, 0, 0);
  c.fillStyle = '#F2B630'; c.fillText(txt, 0, 0);
  c.restore();
}

// длинная трасса уходит вверх и вниз на десятки метров — дальний план держится у её средней высоты (сглажено по 160 м), а не у нуля
const BACKY = new WeakMap();
function backY(tr, x) {
  let H = BACKY.get(tr);
  if (!H) {
    const g = [], N = Math.ceil(tr.endX / 10) + 1; let last = 0;
    for (let k = 0; k <= N; k++) { const y = groundAt(tr, k * 10); if (y !== null) last = y; g.push(last); }
    H = g.map((_, k) => { let a = 0; for (let j = -8; j <= 8; j++) a += g[clamp(k + j, 0, N)]; return a / 17; });
    BACKY.set(tr, H);
  }
  const u = clamp(x / 10, 0, H.length - 1.001), k = Math.floor(u);
  return H[k] + (H[k + 1] - H[k]) * (u - k);
}
// до какой высоты экрана виден дальний план: ниже самого низкого места дороги — сплошная земля. Есть яма или край трассы — виден до низа
function backLow(tr, cam) {
  const x0 = -cam.ox / cam.s - 1, x1 = (VW - cam.ox) / cam.s + 1, s = tr.segs.find((q) => q[1][0] <= x0 && q[q.length - 2][0] >= x1); if (!s) return VH;
  let y = Math.min(segY(s, x0), segY(s, x1)); for (let k = 1; k < s.length - 1; k++) if (s[k][0] > x0 && s[k][0] < x1 && s[k][1] < y) y = s[k][1];
  return clamp(Math.ceil(cam.oy - y * cam.s) + 2, 0, VH);
}
// небо только до земли вдали: ниже его закрывают холмы и горы. Граница — ровно по точкам экрана: дробная обрезка сглаживается и стоит дорого
const skyTo = (c, base) => { c.save(); c.beginPath(); c.rect(0, 0, VW, clamp(Math.ceil(base) + 2, 0, VH)); c.clip(); skyFill(c, VW, VH); c.restore(); };
// дальний план мира w; base — экранный y земли вдали
function drawBack(c, cam, base, w) {
  const X = WX[w];
  if (X) X.look.back(c, cam, base);
  else if (w === 3) {
    // Луна: звёзды (почти не двигаются), Земля и пологие дальние кратеры
    c.fillStyle = THEME_COL.sky; c.fillRect(0, 0, VW, base + 2);
    drawMoonSky(c, cam);
    const er = Math.max(18, Math.min(VW, VH) * 0.06), ex = VW * 0.78 + cam.ox * 0.008;
    drawEarth(c, ex, ex - er < VW / 2 + 112 ? skyY(VH * 0.16, er + 12) : VH * 0.16, er);   // на узком главном экране — под названием
    for (const [k, col, amp, sp] of [[0.18, THEME_COL.far2, 3, 0.05], [0.32, THEME_COL.far, 2, 0.09]]) {
      const s = cam.s * 0.6;
      if (amp === 2) drawMoonBase(c, cam, base, col);   // база стоит за ближним валом
      const h1 = amp === 2 ? VH : base + 2;   // дальний вал — только до ближнего
      c.beginPath(); c.moveTo(0, h1);
      for (let x = -20; x <= VW + 40; x += 10) {
        const wx = (x - cam.ox * k) / s, u = wx * sp, f = u - Math.floor(u), sd = Math.sin(Math.floor(u) * 7.31) * 0.5 + 0.5;
        const cr = f > 0.25 && f < 0.75 ? -Math.sin((f - 0.25) * 2 * Math.PI) * 0.6 * amp * sd : 0;   // чаша кратера с валом
        c.lineTo(x, base - (amp * (0.6 + 0.4 * Math.cos(u * 1.7)) + cr + 1.2) * s);
      }
      c.lineTo(VW, h1); c.closePath(); c.fillStyle = col; c.fill();
    }
  } else if (w === 5) {
    drawLabBack(c, cam, base);
  } else if (w === 4) {
    drawHall(c, cam, base);
  } else if (w === 2) {
    skyTo(c, base); drawAlpSky(c, cam, VW, VH); drawClouds(c, cam, VW, VH, base); drawPeaks(c, cam, VW, VH, base); drawAlps(c, cam, VW, VH, base);
  } else {
    skyTo(c, base); drawMeadowSky(c, cam, VW, VH, base); drawClouds(c, cam, VW, VH, base); drawHills(c, cam, VW, VH, base, base + 0.3 * cam.s + 2); drawMeadow(c, cam, VW, VH, base);
  }
}
function drawScene(cam, t) {
  const c = cx2, lv = curLv(), X = WX[lv.w];
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const base = cam.oy - (0.5 + (lv.trial || X ? backY(G.tr || (G.tr = buildTrack(lv.tr)), (VW / 2 - cam.ox) / cam.s) : 0)) * cam.s;
  let tr = G.tr || (G.tr = buildTrack(lv.tr));
  // под землёй дальнего плана не видно — там он и не рисуется
  c.save(); c.beginPath(); c.rect(0, 0, VW, backLow(tr, cam)); c.clip(); drawBack(c, cam, base, lv.w); c.restore();
  setCam(c, cam);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const flagX = lv.flag != null ? lv.flag : tr.endX + 3;
  if (G.mode === 'auto') {
    // зоны автопилота: ракеты — жёлтая с молнией, вентиляторы — голубая, сброс — коричневая, шары — розовая
    const zone = (z, col, ico) => {
      drawZone(c, z, tr.lo, tr.hi, col);
      const zx = (z[0] + z[1]) / 2, zy = (groundAt(tr, zx) ?? 0) + 4.2;
      ico(zx, zy);
    };
    if (lv.zone) zone(lv.zone, null, (x, y) => boltIcon(c, x, y, 1.1));
    const Z = lv.zones || {};
    for (const z of Z.fan || []) zone(z, ZONE_COL.fan, (x, y) => drawFan(c, x, y, 0, false, 0));
    for (const z of Z.jet || []) zone(z, ZONE_COL.jet, (x, y) => drawJet(c, x, y, 1, false, 0));
    for (const z of Z.drop || []) zone(z, ZONE_COL.drop, (x, y) => drawDrop(c, x, y, 0));
    for (const z of Z.pop || []) zone(z, ZONE_COL.pop, (x, y) => drawBalloon(c, x, y - 0.9, x, y + 0.1, 0));
  }
  tr = trackPart(tr, (-cam.ox) / cam.s, (VW - cam.ox) / cam.s);
  drawWinds(c, tr, t);
  drawTrack(c, tr, { w: lv.w, x0: (-cam.ox) / cam.s - 1, x1: (VW - cam.ox) / cam.s + 1, y0: (cam.oy - VH) / cam.s - 1 });
  drawMoonStatic(c, tr, t);
  drawFactoryStatic(c, tr, t);
  drawLabStatic(c, tr, t);
  if (X && X.look.stat) X.look.stat(c, tr, t);
  if (lv.basket != null) drawBasket(c, lv.basket, groundAt(tr, lv.basket) || 0);
  const ft = G.phase === 'run' && !reduceMotion() ? t : null, fy = groundAt(G.tr, flagX) || 0;
  (lv.cps || []).forEach((x, k) => { if (Math.abs(x - (VW / 2 - cam.ox) / cam.s) < VW / cam.s) drawCheck(c, x, groundAt(G.tr, x) || 0, ft, G.phase === 'run' && k <= G.S.cp); });
  drawFlag(c, flagX, fy, ft);
  return { tr, flagX };
}

// рисуем только то, что рядом с экраном (x0…x1). Участок пересчитывается раз в 30 м
function trackPart(tr, x0, x1) {
  const a = Math.floor((x0 - 30) / 30) * 30, b = Math.ceil((x1 + 30) / 30) * 30, P = G.part;
  if (P && P.of === tr && P.a === a && P.b === b) return P.tr;
  const out = Object.assign({}, tr, { src: tr });   // src — вся трасса: по ней считаются слои земли
  for (const k in tr) if (Array.isArray(tr[k]) && k !== 'segs' && k !== 'tops') out[k] = tr[k].filter((e) => !Array.isArray(e) || typeof e[0] !== 'number' || (e[0] >= a - 90 && e[0] <= b));   // механизмы короче 90 м
  const cut = (s) => { let i = 0, j = s.length - 1; while (i < j && s[i + 1][0] < a) i++; while (j > i && s[j - 1][0] > b) j--; return s.slice(i, j + 1); };
  out.segs = tr.segs.map(cut).filter((s) => s.length > 1 && s[s.length - 1][0] >= a && s[0][0] <= b);
  out.tops = tr.tops.map(cut).filter((s) => s.length > 1 && s[s.length - 1][0] >= a && s[0][0] <= b);
  G.part = { of: tr, a, b, tr: out };
  return out;
}

// всё, что стоит на трассе до заезда: звёздочка, мишени, стены, механизмы, вода, снег
function drawStill(c, tr, lv, t) {
  if (lv.star) { const gy = groundAt(tr, lv.star[0]); drawStar(c, lv.star[0], (gy === null ? 0 : gy) + lv.star[1], 0); }
  for (const gx of targetsOf(lv)) drawTarget(c, gx, (groundAt(tr, gx) || 0) + 1.2, 0);
  for (const [x, y, h] of tr.walls) drawWall(c, x + 0.22, y + h / 2, h);
  for (const [x, y, n] of tr.boxes) for (let k = 0; k < n; k++) drawBox(c, x + 0.4, y + 0.4 + k * 0.8);
  for (const [x0, x1, y] of tr.thin) drawThin(c, x0, x1, y, 0);
  for (const [x, y] of tr.buttons) drawButton(c, x, y, false);
  for (const [x, y, h] of tr.gates) drawGate(c, x, y, h, 0);
  for (const L of tr.lifts) drawLift(c, L, liftY(L, 0));
  for (const [x0, x1, y, , n] of tr.scree) { const w = (x1 - x0) / n; for (let k = 0; k < n; k++) drawScree(c, x0 + (k + 0.5) * w, y - 0.25, 0, w / 2 - 0.02, 0); }
  for (const cb of tr.cables) drawCable(c, tr, cb);
  for (const [x, y, , , H] of tr.rocks) drawRockfall(c, tr, x, y, H);
  for (const g of tr.geysers) drawGeyser(c, g[0], g[1], g, t);
  for (const [x, y, h] of tr.anchors) drawAnchor(c, tr, x, y, h, false);
  for (const [x0] of tr.avs) drawAvSign(c, tr, x0);
  drawSnow(c, tr);
  drawLakes(c, tr, t);
  drawMoonBuild(c, tr, t);
  drawFactoryBuild(c, tr, t);
  drawLabBuild(c, tr);
  const X = WX[lv.w];
  if (X && X.look.build) X.look.build(c, tr, t);
  if (X && X.look.front) X.look.front(c, tr, t, null);
  drawShade(c, tr);
}

// доска мастерской: сетка с дырочками; a — насколько видна
function drawBoard(c, a) {
  const W = G.grid.W, H = G.grid.H;
  c.globalAlpha = a;
  rrect(c, -0.5, -0.5, W + 1, H + 1, 0.3); c.fillStyle = THEME_COL.board; c.fill(); c.strokeStyle = THEME_COL.boardLine; c.lineWidth = 0.04; c.stroke();
  c.strokeStyle = THEME_COL.grid; c.lineWidth = 0.03;
  for (let i = 0; i <= W; i++) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.stroke(); }
  for (let j = 0; j <= H; j++) { c.beginPath(); c.moveTo(0, j); c.lineTo(W, j); c.stroke(); }
  for (let i = 0; i <= W; i++) for (let j = 0; j <= H; j++) disc(c, i, j, 0.06, THEME_COL.node);
  c.globalAlpha = 1;
}
function render(now) {
  if (!G) return;
  themeFor(curLv().w);
  const t = (now - G.t0) / 1000;
  const c = cx2;
  if (G.phase === 'build') {
    let cam = camMix(camBuild(), now), boardA = G.mix && G.mix.board ? G.mix.k : 1;
    G.camB = cam;
    if (G.fly) { const f = camFly(now); if (f.done) flyEnd(); else { cam = f.cam; boardA = f.k; } }
    const { tr } = drawScene(cam, t);
    const lv = curLv();
    drawStill(c, tr, lv, t);
    c.save(); c.translate(0, BUILD_Y);
    drawBoard(c, boardA);
    c.globalAlpha = boardA;
    for (const col of lv.cargo || []) {
      const top = topAt(G.m, col);
      drawCrate(c, col + 0.5, (top === -Infinity ? 0 : top) + 0.4, 0, true, lv.load);
    }
    const tspec = trlSpec();
    if (tspec) {   // прицеп: за сцепкой или (без сцепки) стоит позади; пружины на его колёсах
      const h = hitchOf(G.m), on = h && h.ok, susp = trlSprings(G.m);
      c.globalAlpha = boardA * (on ? 1 : 0.55);
      trailerAt(G.m, tspec).forEach((g, si) => {
        drawTrailer(c, g);
        g.wheels.forEach(([wx, wy], wi) => {
          drawWheel(c, wx, wy, TRL.r, 0, false);
          if (susp.has(si * 2 + wi)) { drawSpring(c, [wx, g.by - TRL.bedT], [wx, wy]); disc(c, wx, wy, 0.07, PAINT.steel, PAINT.steelEdge, 0.02); }   // поверх колеса
          if (G.tool === 'spring' && !susp.has(si * 2 + wi)) disc(c, wx, wy, TRL.r + 0.1, null, '#2F9E5A', 0.05);   // сюда можно поставить пружину
        });
        for (const cx of trailerCargoX(g, tspec.cargo || 0)) drawCrate(c, cx, g.by + TRL.bedT + (lv.load === 'ball' ? 0.36 : 0.38) + 0.02, 0, true, lv.load);
      });
      c.globalAlpha = boardA;
    }
    if (G.drag && G.drag.mv) drawMove(c, G.drag.mv, boardA); else drawMachine(c, G.m, { guide: true });
    c.globalAlpha = 1;
    if (G.tut) drawTut(c, now);
    // подсветка: начало балки, перетаскивание
    if (G.pend) disc(c, G.pend[0], G.pend[1], 0.24, null, '#2F9E5A', 0.07);
    if (G.drag && G.drag.a && G.drag.b) {
      const okk = canPlace(G.m, { t: G.tool, a: G.drag.a, b: G.drag.b }, G.grid).ok;
      c.globalAlpha = 0.6;
      if (G.tool === 'spring') drawSpring(c, G.drag.a, G.drag.b); else drawBeam(c, G.drag.a, G.drag.b);
      c.globalAlpha = 1;
      disc(c, G.drag.b[0], G.drag.b[1], 0.24, null, okk ? '#2F9E5A' : '#D9443A', 0.07);
      disc(c, G.drag.a[0], G.drag.a[1], 0.24, null, '#2F9E5A', 0.07);
    }
    drawPop(c, now);
    if (G.flash && now - G.flash.at < 400) disc(c, G.flash.p[0], G.flash.p[1], 0.3, null, '#D9443A', 0.08);
    c.restore();
    G.dirty = !!G.fly || !!G.mix || !!G.pop || !!(G.tut && !G.preview && !reduceMotion()) || !!(G.flash && now - G.flash.at < 400);
    return;
  }
  // заезд
  const S = G.S;
  const cam = camShake(camMix(G.camR = camRun(), now), G.fdt || 0);
  const trp = drawScene(cam, t).tr;
  if (G.mix) { c.save(); c.translate(0, BUILD_Y); drawBoard(c, 1 - G.mix.k); c.restore(); }   // «Пуск»: доска растворяется, машинка остаётся на месте
  if (S.star && !S.picked) drawStar(c, S.star.x, S.star.y, t);
  for (const tg of S.targets) { const b = tg.body, p = b.getPosition(); drawTarget(c, p.x, p.y, b.getAngle()); }
  for (const w of S.walls) if (w.body) drawWall(c, w.x + 0.22, w.y + w.h / 2, w.h);
  for (const d of S.debris) drawPlank(c, d.body, d.hh);
  for (const b of S.boxes) { const p = b.getPosition(); drawBox(c, p.x, p.y, b.getAngle()); }
  for (const th of S.thin) if (!th.broke) drawThin(c, th.x0, th.x1, th.y, th.load / th.M);
  for (const d of S.shards) drawShard(c, d.body, d.hw);
  for (const bt of S.buttons) drawButton(c, bt.x, bt.y, bt.on);
  for (const g of S.gates) drawGate(c, g.x, g.y, g.h, g.rise);
  for (const L of S.lifts) drawLift(c, L.L, L.body.getPosition().y + 0.15);
  for (const sc of S.scree) { const p = sc.body.getPosition(); drawScree(c, p.x, p.y, sc.body.getAngle(), sc.hw, sc.touch === null ? 0 : ago(S, sc.touch) / sc.T); }
  for (const cb of S.cables) drawCable(c, S.tr, cb.cb, cb.on && cb.on.tro.getPosition(), cb.on && cb.on.h.body.getWorldPoint(planck.Vec2(cb.on.h.q.p[0], cb.on.h.q.p[1])));
  for (const R of S.rocks) drawRockfall(c, S.tr, R.x, R.y, R.H);
  for (const G2 of S.geys) drawGeyser(c, G2.x, G2.y, G2.g, S.t);
  for (const a of S.anchors) drawAnchor(c, S.tr, a.x, a.y, a.h, a.used);
  for (const a of S.avs) drawAvSign(c, S.tr, a.x0);
  drawMoonRun(c, S);
  drawFactoryRun(c, S);
  drawLabRun(c, S);
  if (S.X && S.X.look.run) S.X.look.run(c, S);
  for (const st of S.stones) { const p = st.body.getPosition(); if (st.met) { const v = st.body.getLinearVelocity(); drawMeteor(c, p.x, p.y, v.x, v.y); } else drawRock(c, p.x, p.y, st.body.getAngle()); }
  for (const w of S.winches) if (w.a) drawRope(c, w.body.getWorldPoint(w.lp), w.a);
  drawShadow(c, S);
  if (G.ghost) drawGhost(c, S, G.ghost);
  if (!reduceMotion()) { if (!G.fx || G.fx.S !== S) G.fx = { S, ps: [], t: S.t, w: [] }; fxStep(G.fx, S); drawFx(c, G.fx); }
  drawSim(c, S, { noSki: true });
  drawSnow(c, trp);
  drawSkis(c, S);
  drawLakes(c, trp, S.t);
  for (const a of S.avs) if (a.front !== null) drawAvalanche(c, S.tr, a.x0, a.front, S.t);
  for (const b of S.crates) { const p = b.getPosition(); drawCrate(c, p.x, p.y, b.getAngle(), false, S.lv.load, S.broke); }
  if (S.X && S.X.look.front) S.X.look.front(c, trp, S.t, S);
  drawShade(c, trp);
  drawSparks(c, G.fdt || 0);
  if (G.party) drawParty(cam, now);
}

// стук при приземлении и скорость для шороха колёс (0 — колёса в воздухе)
function landSnd(S, dt) {
  const L = S.ls || (S.ls = { air: 0, vy: 0, t: -1 }), on = S.wheels.some((w) => touching(w.body)), v = S.cab.getLinearVelocity();
  if (on) { if (L.air > 0.22 && L.vy < -2.6 && S.t - L.t > 0.3) { L.t = S.t; sfx('land'); if (L.vy < -6) shake((-L.vy - 4) / 9); } L.air = 0; } else L.air += dt;
  L.vy = v.y;
  return on && S.state === 'run' ? Math.abs(v.x) : 0;
}
// перенос детали: машинка, какой она станет; не встаёт — деталь бледная, кольцо красное
function drawMove(c, V, a) {
  const r = V.r, pt = (q, x, y) => { const p = partPt(q === 'cab' ? { c: G.m.cab } : q); return [p[0] + x, p[1] + y]; };
  const p = pt(V.q, V.dx, V.dy), rad = V.q === 'cab' || V.q.c ? 0.66 : V.q.a ? 0.3 : 0.5;
  if (!V.dx && !V.dy) drawMachine(c, G.m, { guide: true });
  else if (r.ok) drawMachine(c, r.m, { guide: true });
  else {
    const rest = V.q === 'cab' ? G.m.parts : G.m.parts.filter((x) => x !== V.q && !(x.t === 'motor' && V.q.t !== 'motor' && isWheelT(V.q.t) && sameNode(x.p, V.q.p)));
    drawMachine(c, { cab: G.m.cab, parts: rest }, { guide: true });
    c.globalAlpha = a * 0.5;
    if (V.q === 'cab') drawCab(c, G.m.cab[0] + V.dx, G.m.cab[1] + V.dy);
    else { c.save(); c.beginPath(); c.rect(-4, -4, G.grid.W + 8, G.grid.H + 8); c.clip(); const q = plain(V.q); for (const k of ['a', 'b', 'p', 'c']) if (q[k]) q[k] = [q[k][0] + V.dx, q[k][1] + V.dy]; drawElems(c, machineGeom({ cab: G.m.cab, parts: [q] }).filter((e) => e.k !== 'cab'), {}); if (isWheelT(q.t)) drawWheelT(c, q.t, q.p[0], q.p[1], PARTS[q.t].r, 0, false); if (q.t === 'spring') drawSpring(c, q.a, q.b); c.restore(); }
    c.globalAlpha = a;
  }
  disc(c, p[0], p[1], rad + 0.1, null, !V.dx && !V.dy ? '#F2B630' : r.ok ? '#2F9E5A' : '#D9443A', 0.06);
}

// уровень на время: в шапке — сколько секунд осталось; с двигателями — сколько топлива
function runTimer(S) {
  if (S.lv.trial) { runTrial(S); return; }
  const left = S.lv.time ? Math.max(0, S.lv.time - (S.state === 'run' ? S.t : S.endT)) : null;
  const parts = [];
  if (left !== null) parts.push(`Осталось ${left.toFixed(1)} с из ${S.lv.time}`);
  if (S.jets.length) parts.push(`Топливо ${S.fuel.toFixed(1)} с`);
  if (S.X && S.X.hud) parts.push(...S.X.hud(S).filter(Boolean));
  if (S.gems && S.gems.length) parts.push(`${S.X ? S.X.words.gems : 'Образцы'} ${S.gems.filter((g) => g.got).length} из ${S.gems.length}`);
  if (!parts.length) return;
  const txt = parts.join(' · ');
  const el = $('#gTask');
  if (el.textContent !== txt) el.textContent = txt;
  el.classList.toggle('hurry', S.state === 'run' && left !== null && left < 3);
}
// испытание: сколько прошло и который флажок; бесконечная трасса: сколько осталось и сколько проехали
function runTrial(S) {
  const lv = S.lv, parts = [];
  if (lv.endless) parts.push(`Осталось ${Math.max(0, S.left).toFixed(1)} с`, `${runMeters(S)} м`);
  else { parts.push(`${(S.t0 + (S.state === 'run' ? S.t : S.endT)).toFixed(1)} с из ${lv.limT}`, `Флажки ${S.cp + 1} из ${lv.cps.length}`); }
  if (S.jets.length) parts.push(`Топливо ${S.fuel.toFixed(1)} с`);
  if (S.X && S.X.hud) parts.push(...S.X.hud(S).filter(Boolean));
  const txt = parts.join(' · '), el = $('#gTask');
  if (el.textContent !== txt) el.textContent = txt;
  el.classList.toggle('hurry', S.state === 'run' && !!lv.endless && S.left < 4);   // !! — с undefined toggle просто переключает туда-сюда
}
// кадр заезда: тела — между двумя последними шагами расчёта (77a-smooth)
function renderRun(now) { tweenDraw(G.S, G.acc / DT, () => render(now)); }
function loop() {
  if (!G) return;
  G.raf = requestAnimationFrame((now) => {
    if (!G) return;
    if (G.phase === 'run') {
      const S = G.S;
      const dt = G.last ? Math.min(0.1, (now - G.last) / 1000) : DT;
      const k = window.__fast || 1;   // проверки ускоряют заезд
      G.acc += dt * k;
      let n = 0;
      G.fdt = G.paused ? 0 : dt * k;
      if (G.paused) { G.acc -= dt * k; if (G.dirty) { renderRun(now); G.dirty = false; } G.last = now; loop(); return; }
      while (G.acc >= DT && n < 6 * k) { tweenMark(S); simStep(S, G.inp); ghostRec(S); G.acc -= DT; n++; }
      if (n === 6 * k) G.acc = 0;
      hitMarks(S);
      for (const ev of S.events.splice(0)) {
        if (ev === 'star') { sfx('star'); starTake(S); }
        else if (ev === 'win') { sfx('win'); partyStart(now); }
        else if (ev === 'fail') sfx('fail');
        else if (ev === 'cp') { sfx('gem'); toast(S.lv.endless ? `Флажок! +${Math.round(S.lv.allow[S.cp + 1] || 0)} с` : 'Флажок!', 1300); const b = $('#gCp'); if (b) b.hidden = false; }
        else if (ev === 'zone') toast('Молния! Ракеты включились', 1400);
        else if (ev === 'pop' || ev === 'drop' || ev === 'crash' || ev === 'crack' || ev === 'click' || ev === 'gate' || ev === 'lift' || ev === 'crumble' || ev === 'splash' || ev === 'rock' || ev === 'geyser' || ev === 'avalanche' || ev === 'winch' || ev === 'fuel' || ev === 'gem' || ev === 'meteor' || ev === 'quake' || ev === 'door' || WX_SND[ev]) sfx(ev);
      }
      let rate = 0; for (const w of S.wheels) if (w.motor) rate = Math.max(rate, Math.abs(w.body.getAngularVelocity()));
      sndLoop((S.mode === 'auto' || G.inp.gas) && S.state === 'run' ? rate + 2 : 0, S.rockets.some((r) => r.on) || (S.jetOn && S.state === 'run' && S.jets.length > 0) || (S.fanOn && S.state === 'run' && (S.fans.length + S.props.length) > 0), landSnd(S, dt));
      if (S.lv.time || S.lv.trial || S.jets.length || S.X || (S.gems && S.gems.length)) runTimer(S);
      if ((S.state === 'won' || S.state === 'failed') && !G.resShown) { sndLoop(0, false); showResult(); musWorld(S.lv.w, false); }
      padGauge(S);
      renderRun(now);
    } else {
      if (G.dirty) render(now);
      sndLoop(0, false);
    }
    G.last = now;
    loop();
  });
}

// ---------- сборка пальцем ----------
function gridPt(e) {
  const r = cv.getBoundingClientRect();
  if (!G.camB) G.camB = camBuild();   // коснулись раньше первого кадра
  const [x, y] = toWorld(G.camB, e.clientX - r.left, e.clientY - r.top);
  return [x, y - BUILD_Y];
}
function nearNode(p, tol) {
  const i = Math.round(p[0]), j = Math.round(p[1]);
  if (i < 0 || j < 0 || i > G.grid.W || j > G.grid.H) return null;
  return Math.hypot(p[0] - i, p[1] - j) <= (tol || 0.48) ? [i, j] : null;
}
function cellAt(p) {
  const i = Math.floor(p[0]), j = Math.floor(p[1]);
  return i >= 0 && j >= 0 && i < G.grid.W && j < G.grid.H ? [i, j] : null;
}
function flash(p, why) { G.flash = { p, at: performance.now() }; G.dirty = true; if (why) toast(why); sfx('no'); }
function commit(part) {
  const r = canPlace(G.m, part, G.grid);
  if (!r.ok) { flash(part.p || part.b || part.c || [0, 0], r.why); return false; }
  remember(); G.m.parts.push(part); popStart(part); sfx('put'); saved();
  return true;
}
// прицеп в мастерской 
function trlSpec() { const lv = curLv(); return lv.trailer || null; }
// номер колеса прицепа под пальцем (или -1)
function trlWheelAt(p) {
  const sp = trlSpec(); if (!sp) return -1;
  let best = -1, bd = TRL.r + 0.15;
  trailerAt(G.m, sp).forEach((g, si) => g.wheels.forEach(([wx, wy], wi) => { const d = Math.hypot(p[0] - wx, p[1] - wy); if (d < bd) { bd = d; best = si * 2 + wi; } }));
  return best;
}
function tapAt(p) {
  const t = G.tool;
  // пружина на колесо прицепа: нажатие пружиной — поставить или снять, ластиком — снять
  if (t === 'spring') {
    const k = trlWheelAt(p);
    if (k >= 0) {
      const ex = G.m.parts.find((q) => q.tw === k);
      if (ex) { remember(); removePart(G.m, ex); sfx('del'); saved(); return; }
      commit({ t: 'spring', tw: k }); return;
    }
  }
  if (t === 'erase') { eraseAt(p, true); return; }
  if (t === 'cab') {
    const c = cellAt(p); if (!c) return;
    if (G.m.parts.some((q) => q.c && sameNode(q.c, c))) { flash([c[0] + 0.5, c[1] + 0.5], 'Здесь пластина'); return; }
    remember(); G.m.cab = c; popStart({ c }); sfx('put'); saved(); return;
  }
  const P = PARTS[t];
  if (P.kind === 'cell') {
    const c = cellAt(p); if (!c) return;
    const ex = G.m.parts.find((q) => q.c && sameNode(q.c, c));
    if (ex) { remember(); removePart(G.m, ex); sfx('del'); saved(); return; }
    commit({ t, c }); return;
  }
  const n = nearNode(p); if (!n) return;
  if (P.kind === 'edge') {
    if (G.pend && sameNode(G.pend, n)) { G.pend = null; G.dirty = true; return; }
    if (G.pend) { const a = G.pend; G.pend = null; commit({ t, a, b: n }); return; }
    G.pend = n; G.dirty = true; sfx('turn'); return;
  }
  // узловые детали: повторное нажатие — повернуть ракету или снять деталь (мотор в Лаборатории: сначала — обратный)
  const same = t === 'motor' ? partAt(G.m, 'motor', n) : G.m.parts.find((q) => q.t === t && q.p && sameNode(q.p, n));
  if (same) {
    remember();
    if (t === 'motor' && !same.d && curLv().w === 5) { same.d = 1; sfx('turn'); toast('Мотор крутит назад — для колёс, которые едут по потолку. Ещё раз — снять', 2400); }
    else if (PARTS[t].dir) {
      same.d = ((same.d || 0) + 1) % (PARTS[t].dirs || 4); sfx('turn');
      if (t === 'servo') toast(same.d ? 'Серво: поворот по часовой стрелке' : 'Серво: поворот против часовой стрелки', 1800);
      if (t === 'sensor') toast('Датчик: ' + SENSOR_KINDS[same.d] + ' — ' + SENSOR_ABOUT[same.d], 2400);
    }
    else { removePart(G.m, same); sfx('del'); }
    saved(); return;
  }
  if (t === 'hitch') {   // сцепка одна: нажатие на другой узел переносит её
    const old = G.m.parts.find((q) => q.t === 'hitch');
    if (old) { remember(); old.p = n; popStart(old); sfx('put'); saved(); return; }
  }
  commit(PARTS[t].dir ? { t, p: n, d: 0 } : { t, p: n });
}
function eraseAt(p, sound) {
  const k = trlWheelAt(p), tq = k >= 0 && G.m.parts.find((x) => x.tw === k);
  const q = tq || partHit(G.m, p[0], p[1], 0.42);
  if (!q) return false;
  remember(); removePart(G.m, q); if (sound) sfx('del'); saved();
  return true;
}
// ---------- перенос поставленной детали ----------
// С балкой и пружиной деталь поднимает удержание (палец рисует новую балку), с остальными — сразу ведите: { q, p0, dx, dy, r }
const HOLD_MS = 320;
function dragHit(p) {
  const n = nearNode(p, 0.42), t = G.tool;
  let q = (n && G.m.parts.find((x) => x.t === t && x.p && sameNode(x.p, n))) || partHit(G.m, p[0], p[1], 0.42);
  if (q && q.t === 'motor' && t !== 'motor') q = G.m.parts.find((x) => isWheelT(x.t) && sameNode(x.p, q.p)) || q;   // мотор едет вместе с колесом
  const c = q ? null : cellAt(p);
  return q || (c && sameNode(c, G.m.cab) ? 'cab' : null);
}
function liftPart(d, p) {
  d.a = d.b = null; d.mv = { q: d.q, p0: d.p0, dx: 0, dy: 0, r: null };
  sfx('pick'); if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) { /* нельзя */ }
  moveTo(d, p);
}
function moveTo(d, p) {
  const V = d.mv, dx = Math.round(p[0] - V.p0[0]), dy = Math.round(p[1] - V.p0[1]);
  if (!V.r || dx !== V.dx || dy !== V.dy) { V.dx = dx; V.dy = dy; V.r = movePart(G.m, V.q, dx, dy, G.grid); }
  G.dirty = true;
}
function dropPart(d) {
  const V = d.mv; G.dirty = true;
  if (!V.dx && !V.dy) return;
  if (V.r.ok) { remember(); G.m = V.r.m; popStart(V.r.q); sfx('put'); saved(); return; }
  const p = partPt(V.q === 'cab' ? { c: G.m.cab } : V.q); flash([p[0] + V.dx, p[1] + V.dy], V.r.why);
}
cv.addEventListener('pointerdown', (e) => {
  if (!G || G.phase !== 'build') return;
  if (G.drag && G.drag.id !== e.pointerId) return;   // второй палец не мешает первому
  sndUnlock();
  if (G.fly) { flyEnd(); return; }
  if (G.preview && pvLong()) { G.pvd = { id: e.pointerId, x: e.clientX, at: G.pvx, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* нет захвата */ } return; }
  if (G.preview) { pvSet(false); return; }
  try { cv.setPointerCapture(e.pointerId); } catch (x) { /* нет захвата */ }
  const p = gridPt(e);
  const P = PARTS[G.tool];
  if (P && P.kind === 'edge') {
    const n = nearNode(p);
    if (n && !G.pend) G.drag = { a: n, b: null, moved: false, id: e.pointerId };
    else G.drag = { tap: p, id: e.pointerId };
  } else if (G.tool === 'erase') { G.drag = { erase: true, any: eraseAt(p, true), id: e.pointerId }; }
  else G.drag = { tap: p, id: e.pointerId };
  const d = G.drag;
  if (!d.erase) {
    d.p0 = p; d.q = dragHit(p);
    if (d.q && P && P.kind === 'edge') setTimeout(() => { if (G && G.drag === d && !d.moved && !d.mv) liftPart(d, d.last || p); }, HOLD_MS);
  }
  G.dirty = true;
});
// «Вся трасса» — показать или убрать
function pvSet(on) {
  mixStart(G.camB, boardAt, 320);
  G.preview = on; G.pvx = null; G.pvL = false; G.dirty = true;
  const b = $('[data-g="preview"]'); if (b) b.classList.toggle('on', on);
  if (on) { camBuild(); if (pvLong()) toast('Ведите пальцем, чтобы посмотреть трассу', 2200); }
}
// листание длинной трассы; касание без движения — обратно к мастерской
cv.addEventListener('pointermove', (e) => {
  if (!G || !G.pvd || G.pvd.id !== e.pointerId) return;
  const d = e.clientX - G.pvd.x; if (Math.abs(d) > 6) G.pvd.moved = true;
  if (G.pvd.moved) { G.pvx = G.pvd.at - d * 1.5 / G.camB.s; G.dirty = true; }
});
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, (e) => {
  if (!G || !G.pvd || G.pvd.id !== e.pointerId) return;
  const tap = !G.pvd.moved && ev === 'pointerup'; G.pvd = null;
  if (tap && G.preview) pvSet(false);
});
cv.addEventListener('pointermove', (e) => {
  if (!G || !G.drag || G.drag.id !== e.pointerId) return;
  const p = gridPt(e);
  if (G.drag.erase) { if (eraseAt(p, false)) { G.drag.any = true; sfx('del'); } return; }
  const d = G.drag; d.last = p;
  if (d.mv) { moveTo(d, p); return; }
  if (d.tap && d.q && Math.hypot(p[0] - d.p0[0], p[1] - d.p0[1]) > 0.35) { liftPart(d, p); return; }
  if (G.drag.a) {
    const n = nearNode(p, 0.4);
    if (n && !sameNode(n, G.drag.a)) { G.drag.b = n; G.drag.moved = true; }
    else if (Math.hypot(p[0] - G.drag.a[0], p[1] - G.drag.a[1]) > 0.6) { G.drag.moved = true; G.drag.b = null; }
    G.dirty = true;
  }
});
cv.addEventListener('pointerup', (e) => {
  if (!G || !G.drag || G.drag.id !== e.pointerId) return;
  const d = G.drag; G.drag = null;
  if (d.erase) { if (!d.any) toast('Здесь нет детали'); G.dirty = true; return; }
  if (d.mv) { dropPart(d); return; }
  if (d.a) {
    if (d.moved && d.b) commit({ t: G.tool, a: d.a, b: d.b });
    else if (!d.moved) { G.pend = d.a; sfx('turn'); }
    G.dirty = true; return;
  }
  tapAt(d.tap);
  G.dirty = true;
});
cv.addEventListener('pointercancel', () => { if (G) { G.drag = null; G.dirty = true; } });
