// ===================== Машинка: данные и правила сборки =====================
// Машинка — простой JSON: { cab: [i, j] — клетка кабины, parts: [...] }.
// Деталь: { t: 'beam'|'spring', a: [i, j], b: [i, j] } · { t: узловая, p: [i, j], d?: 0..3 } · { t: 'plate', c: [i, j] }.
// Узлы сетки: i = 0…W, j = 0…H; клетки: i = 0…W-1, j = 0…H-1.
function newMachine(grid) {
  return { cab: grid && grid.cab ? grid.cab.slice() : [1, 1], parts: [] };
}
const mCount = (m) => m.parts.length;
const sameNode = (a, b) => a[0] === b[0] && a[1] === b[1];
const edgeLen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// узлы сетки, через которые проходит балка (дырочки планки)
function edgeNodes(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = gcd(dx, dy) || 1, out = [];
  for (let k = 0; k <= n; k++) out.push([a[0] + dx / n * k, a[1] + dy / n * k]);
  return out;
}

function partAt(m, t, p) { return m.parts.find((q) => q.t === t && q.p && sameNode(q.p, p)); }
function slotAt(m, slot, p) { return m.parts.find((q) => q.p && PARTS[q.t].slot === slot && sameNode(q.p, p)); }

// Можно ли поставить деталь: { ok } или { ok: false, why }
function canPlace(m, part, grid, extra) {
  const P = PARTS[part.t];
  if (!P) return { ok: false, why: 'Нет такой детали' };
  const inNode = (p) => p[0] >= 0 && p[1] >= 0 && p[0] <= grid.W && p[1] <= grid.H;
  if (part.tw != null) {
    if (part.t !== 'spring' || !(part.tw >= 0 && part.tw < (grid.trl || 0))) return { ok: false, why: 'Здесь нет колеса прицепа' };
    if (m.parts.some((q) => q.tw === part.tw)) return { ok: false, why: 'Пружина здесь уже есть' };
    return { ok: true };
  }
  if (P.kind === 'edge') {
    if (!inNode(part.a) || !inNode(part.b)) return { ok: false, why: 'За пределами сетки' };
    if (sameNode(part.a, part.b)) return { ok: false, why: 'Нужны две разные точки' };
    if (edgeLen(part.a, part.b) > P.max + 0.01) return { ok: false, why: `${P.name} — не длиннее ${P.max} клеток` };
    if (m.parts.some((q) => q.a && ((sameNode(q.a, part.a) && sameNode(q.b, part.b)) || (sameNode(q.a, part.b) && sameNode(q.b, part.a)))))
      return { ok: false, why: 'Здесь уже есть деталь' };
    return { ok: true };
  }
  if (P.kind === 'cell') {
    const c = part.c;
    if (c[0] < 0 || c[1] < 0 || c[0] >= grid.W || c[1] >= grid.H) return { ok: false, why: 'За пределами сетки' };
    if (sameNode(c, m.cab)) return { ok: false, why: 'Здесь кабина' };
    if (m.parts.some((q) => q.c && sameNode(q.c, c))) return { ok: false, why: 'Здесь уже есть пластина' };
    return { ok: true };
  }
  if (!inNode(part.p)) return { ok: false, why: 'За пределами сетки' };
  if (part.t === 'motor') {
    const w = slotAt(m, 'wheel', part.p);
    if (!w) return { ok: false, why: 'Мотор ставится на колесо' };
    if (w.t === 'ski') return { ok: false, why: 'Мотор не ставится на лыжу — только на колесо' };
    if (w.t === 'leg') return { ok: false, why: 'Мотор не ставится на ногу — только на колесо' };
    if (!isWheelT(w.t)) return { ok: false, why: 'Мотор ставится на колесо' };
    if (partAt(m, 'motor', part.p)) return { ok: false, why: 'Мотор здесь уже есть' };
    return { ok: true };
  }
  if (part.t === 'hitch' && m.parts.some((q) => q.t === 'hitch')) return { ok: false, why: 'Сцепка уже есть — она одна на машинку' };
  if (slotAt(m, P.slot, part.p)) {
    const why = { wheel: 'Здесь уже есть колесо', hinge: 'Здесь уже есть шарнир или серво', gad: 'Узел занят', tow: 'Сцепка здесь уже есть' }[P.slot];
    return { ok: false, why };
  }
  return { ok: true };
}

// Поставить деталь (с проверкой). Возвращает { ok, why }.
function placePart(m, part, grid) {
  const r = canPlace(m, part, grid);
  if (r.ok) m.parts.push(plain(part));
  return r;
}

// Убрать деталь. С колесом уходит и его мотор.
function removePart(m, part) {
  const i = m.parts.indexOf(part);
  if (i < 0) return;
  m.parts.splice(i, 1);
  if (PARTS[part.t].slot === 'wheel') {
    const mo = partAt(m, 'motor', part.p);
    if (mo) m.parts.splice(m.parts.indexOf(mo), 1);
  }
}

// Перенести деталь на [dx, dy] клеток (q — 'cab' или деталь машинки m). Колесо едет вместе с мотором.
// Прежняя машинка не меняется: { ok, why, m — новая машинка, q — деталь на новом месте }.
function movePart(m, q, dx, dy, grid) {
  const out = { cab: m.cab.slice(), parts: m.parts.slice() }, sh = (p) => [p[0] + dx, p[1] + dy];
  if (q === 'cab') {
    const c = sh(m.cab);
    if (c[0] < 0 || c[1] < 0 || c[0] >= grid.W || c[1] >= grid.H) return { ok: false, why: 'За пределами сетки' };
    if (m.parts.some((x) => x.c && sameNode(x.c, c))) return { ok: false, why: 'Здесь пластина' };
    out.cab = c;
    return { ok: true, m: out, q: { c } };
  }
  const i = out.parts.indexOf(q);
  if (i < 0 || q.tw != null) return { ok: false, why: 'Эта деталь не переносится' };
  const mo = PARTS[q.t].slot === 'wheel' ? partAt(m, 'motor', q.p) : null;
  const put = (x) => { const y = plain(x); for (const k of ['a', 'b', 'p', 'c']) if (y[k]) y[k] = sh(y[k]); return y; };
  const nq = put(q);
  out.parts = out.parts.filter((x) => x !== q && x !== mo);
  for (const x of mo ? [nq, put(mo)] : [nq]) {
    const r = canPlace(out, x, grid);
    if (!r.ok) return r;
    out.parts.push(x);
  }
  // деталь остаётся на своём месте в списке — порядок сборки не меняется
  const rest = m.parts.filter((x) => x !== q && x !== mo), at = m.parts.slice(0, i).filter((x) => x !== mo).length;
  out.parts = rest.slice(0, at).concat(mo ? [nq, put(mo)] : [nq], rest.slice(at));
  return { ok: true, m: out, q: nq };
}
// Поставить готовую машинку («Гараж») на сетку другого уровня: сначала сдвинуть, чтобы поместилась, потом убрать лишнее.
// { m, miss: { вид детали: сколько не встало } }
function bringMachine(src, grid, allowed) {
  let i0 = src.cab[0], i1 = src.cab[0] + 1, j0 = src.cab[1], j1 = src.cab[1] + 1;
  for (const q of src.parts) for (const p of [q.a, q.b, q.p, q.c, q.c && [q.c[0] + 1, q.c[1] + 1]]) if (p) { i0 = Math.min(i0, p[0]); i1 = Math.max(i1, p[0]); j0 = Math.min(j0, p[1]); j1 = Math.max(j1, p[1]); }
  const fit = (a, b, n) => (a < 0 ? -a : b > n ? Math.max(-a, n - b) : 0), dx = fit(i0, i1, grid.W), dy = fit(j0, j1, grid.H);
  const sh = (p) => [p[0] + dx, p[1] + dy];
  const m = fitMachine({ cab: sh(src.cab), parts: src.parts.map((q) => { const y = plain(q); for (const k of ['a', 'b', 'p', 'c']) if (y[k]) y[k] = sh(y[k]); return y; }) }, grid, allowed);
  const miss = {}, n = (list, t) => list.filter((q) => q.t === t).length;
  for (const t of new Set(src.parts.map((q) => q.t))) { const d = n(src.parts, t) - n(m.parts, t); if (d > 0) miss[t] = d; }
  return { m, miss };
}

// Подогнать машинку под сетку уровня: убрать то, что вылезает, и детали, которых нет в уровне.
function fitMachine(m, grid, allowed) {
  const out = { cab: m.cab.slice(), parts: [] };
  if (out.cab[0] >= grid.W || out.cab[1] >= grid.H) out.cab = grid.cab.slice();
  for (const q of m.parts) {
    if (allowed && !allowed.includes(q.t)) continue;
    placePart(out, q, grid);
  }
  return out;
}

// Ближайшая к точке деталь (для ластика и поворота ракеты): x, y — в клетках
function partHit(m, x, y, tol) {
  let best = null, bd = tol;
  const consider = (q, d) => { if (d < bd) { bd = d; best = q; } };
  for (const q of m.parts) {
    const P = PARTS[q.t];
    if (q.tw != null) continue;   // пружины прицепа снимаются нажатием на колесо прицепа
    if (P.kind === 'node') {
      // мотор «ближе» колеса — чтобы его можно было снять отдельно
      const r = q.t === 'motor' ? 0 : q.t === 'big' ? 0.25 : 0.1;
      consider(q, Math.max(0, Math.hypot(x - q.p[0], y - q.p[1]) - r));
    } else if (P.kind === 'edge') {
      const ax = q.a[0], ay = q.a[1], bx = q.b[0], by = q.b[1];
      const L2 = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2, 0, 1);
      consider(q, Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))) + 0.05);
    } else {
      const cx = q.c[0] + 0.5, cy = q.c[1] + 0.5;
      consider(q, Math.max(Math.abs(x - cx), Math.abs(y - cy)) <= 0.5 ? 0.3 : 9);
    }
  }
  return best;
}

// место детали новых миров на сетке: [x, y, полуширина, полувысота] (с учётом поворота)
function xBox(q) {
  const X = PARTS[q.t].x, hb = X.r ? [X.r, X.r] : X.hb, v = X.turn && ROCKET_DIRS[q.d || 0][1] !== 0;
  return [q.p[0], q.p[1] + (X.dy || 0), v ? hb[1] : hb[0], v ? hb[0] : hb[1]];
}
// Габариты машинки в клетках (для показа и для подъёма над землёй)
function machineBox(m) {
  let x0 = m.cab[0], y0 = m.cab[1], x1 = m.cab[0] + 1, y1 = m.cab[1] + 1;
  const add = (x, y, r) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
  for (const q of m.parts) {
    if (q.a) { add(q.a[0], q.a[1], 0.11); add(q.b[0], q.b[1], 0.11); }
    else if (q.c) { add(q.c[0], q.c[1], 0); add(q.c[0] + 1, q.c[1] + 1, 0); }
    else if (isWheelT(q.t)) add(q.p[0], q.p[1], PARTS[q.t].r);
    else if (PARTS[q.t].x) { const b = xBox(q); add(b[0] - b[2], b[1] - b[3], 0); add(b[0] + b[2], b[1] + b[3], 0); }
    else if (q.t === 'rocket' || q.t === 'wing') add(q.p[0], q.p[1], q.t === 'wing' ? 0.2 : 0.45);
    else if (q.t === 'weight') add(q.p[0], q.p[1], 0.3);
    else if (q.t === 'ski') { add(q.p[0] - 0.8, q.p[1] - 0.51, 0); add(q.p[0] + 1.05, q.p[1], 0); }
    else if (q.t === 'float') add(q.p[0], q.p[1], PHYS.floatR);
    else if (q.t === 'hitch') add(q.p[0], q.p[1], 0.16);
    else if (q.t === 'fan') add(q.p[0], q.p[1], 0.32);
    else if (q.t === 'winch') add(q.p[0], q.p[1], 0.28);
    else if (q.t === 'jet') add(q.p[0], q.p[1], 0.42);
    else if (q.t === 'tank') add(q.p[0], q.p[1], 0.3);
    else if (q.t === 'sensor') add(q.p[0], q.p[1], 0.22);
    else if (q.t === 'servo') add(q.p[0], q.p[1], 0.24);
    else if (q.t === 'magnet') add(q.p[0], q.p[1], 0.26);
    else if (q.t === 'battery') add(q.p[0], q.p[1], 0.26);
    else if (q.t === 'claw') add(q.p[0], q.p[1], 0.3);
    else if (q.t === 'leg') { add(q.p[0] - 0.36, q.p[1] - PHYS.legL - 0.08, 0); add(q.p[0] + 0.36, q.p[1], 0); }
    else if (q.t === 'prop') { add(q.p[0] - 0.55, q.p[1], 0); add(q.p[0] + 0.55, q.p[1] + 0.2, 0); }
    else if (q.t === 'hook') { add(q.p[0], q.p[1], 0.1); add(q.p[0] - 0.32, q.p[1] - 0.93, 0); add(q.p[0] + 0.32, q.p[1] - 0.93, 0); }   // ящик висит под крюком
    else if (q.t === 'umbrella') { add(q.p[0] - 0.9, q.p[1], 0); add(q.p[0] + 0.9, q.p[1] + 1.0, 0); }
  }
  return { x0, y0, x1, y1 };
}

// Самая высокая точка машинки над столбцом [x, x+1] — сюда кладут груз
function topAt(m, x) {
  let top = -Infinity;
  const over = (a, b) => b > x + 0.05 && a < x + 0.95;
  if (over(m.cab[0], m.cab[0] + 1)) top = Math.max(top, m.cab[1] + 1);
  for (const q of m.parts) {
    if (q.c && over(q.c[0], q.c[0] + 1)) top = Math.max(top, q.c[1] + 1);
    else if (q.a) {
      const lo = Math.min(q.a[0], q.b[0]), hi = Math.max(q.a[0], q.b[0]);
      if (!over(lo - 0.11, hi + 0.11)) continue;
      // стойка на краю столбца — стенка «коробки»: груз (0,76 м) встаёт между стойками, а не на них
      if (hi === lo) { if (lo > x + 0.1 && lo < x + 0.9) top = Math.max(top, Math.max(q.a[1], q.b[1]) + 0.11); continue; }
      // высота отрезка на краях и середине столбца
      for (const xs of [x + 0.05, x + 0.5, x + 0.95]) {
        if (xs < lo || xs > hi) continue;
        const t = (xs - q.a[0]) / (q.b[0] - q.a[0]);
        top = Math.max(top, q.a[1] + t * (q.b[1] - q.a[1]) + 0.11);
      }
    } else if (q.p) {
      const r = isWheelT(q.t) ? PARTS[q.t].r : PARTS[q.t].x ? xBox(q)[3] + (PARTS[q.t].x.dy || 0) : q.t === 'weight' ? 0.3 : q.t === 'rocket' ? 0.45 : q.t === 'wing' ? 0.06 : q.t === 'fan' ? 0.32 : q.t === 'jet' ? 0.42 : q.t === 'tank' ? 0.3 : q.t === 'sensor' ? 0.2 : q.t === 'magnet' || q.t === 'battery' ? 0.26 : q.t === 'claw' ? 0.2 : q.t === 'prop' ? 0.2 : q.t === 'umbrella' ? 1 : q.t === 'float' ? PHYS.floatR : 0;
      if (r && over(q.p[0] - r, q.p[0] + r)) top = Math.max(top, q.p[1] + r);
    }
  }
  return top;
}

// ===================== Прицеп =====================
// Прицеп даёт уровень (lv.trailer), игрок ставит сцепку и, по желанию, пружины на колёса прицепа.
// Прицеп: { len: 'short' | 'long' (по умолчанию обычный), n: 2 — двойной (вторая секция цепляется за первую),
//   cargo — сколько грузов lv.load на каждой секции, heavy — тяжёлый }.
// Секция: дышло от сцепки назад к платформе на двух колёсах, стойки по краям, чтобы груз не съезжал.
// Без сцепки (или если она висит в пустом узле) прицеп стоит за машинкой.
// Пружина на колесе прицепа — деталь { t: 'spring', tw: номер колеса } (0, 1 — первая секция, 2, 3 — вторая):
// колесо ходит вверх-вниз на подвеске, и груз меньше трясёт.
const TRL = { r: 0.5, bar: 1.1, len: 2.4, bedY: 1.05, bedT: 0.1, post: 0.6, postW: 0.11 };
const TRL_LEN = { short: 1.8, long: 3.6 };
const trlLen = (spec) => TRL_LEN[spec && spec.len] || TRL.len;
const trlN = (spec) => (spec ? spec.n || 1 : 0);
function trailerGeom(hx, hy, gy, len) {
  len = len || TRL.len;
  const x1 = hx - TRL.bar, x0 = x1 - len, by = gy + TRL.bedY, ins = len < 2 ? 0.35 : 0.45;
  return { x0, x1, by, gy, hx, hy, len, wheels: [[x0 + ins, gy + TRL.r], [x1 - ins, gy + TRL.r]], bar: [[x1, by], [hx, hy]] };
}
// где на секции лежат грузы (x центров)
function trailerCargoX(g, n) { const out = []; for (let k = 0; k < n; k++) out.push((g.x0 + g.x1) / 2 + (n > 1 ? (k - (n - 1) / 2) * 1.0 : 0)); return out; }
// сцепка машинки: { p — узел, ok — держится ли за жёсткую деталь (балку, раму, пластину, кабину) }
function hitchOf(m) {
  const q = m.parts.find((x) => x.t === 'hitch');
  if (!q) return null;
  const k = nkey(q.p[0], q.p[1]);
  return { p: q.p, ok: machineGeom(m).some((e) => e.nodes.includes(k)) };
}
// где стоят секции прицепа относительно машинки (в клетках сетки, земля — низ машинки)
function trailerAt(m, spec) {
  const box = machineBox(m), h = hitchOf(m), gy = box.y0, len = trlLen(spec), out = [];
  out.push(h && h.ok ? trailerGeom(h.p[0], h.p[1], gy, len) : trailerGeom(box.x0 - 0.5, gy + TRL.bedY, gy, len));
  for (let k = 1; k < trlN(spec || {}); k++) { const p = out[k - 1]; out.push(trailerGeom(p.x0 - 0.05, p.by, gy, len)); }
  return out;
}
// сколько места слева занимает прицеп (для камеры мастерской)
function trailerSpan(spec) { return spec ? trlN(spec) * (TRL.bar + trlLen(spec) + 0.05) : 0; }
// пружины на колёсах прицепа
const trlSprings = (m) => new Set(m.parts.filter((q) => q.t === 'spring' && q.tw != null).map((q) => q.tw));
// сетка мастерской уровня (trl — сколько колёс у прицепа: под них можно ставить пружины)
function levelGrid(lv) { return { W: lv.W, H: lv.H, cab: lv.cab, trl: lv.trailer ? trlN(lv.trailer) * 2 : 0 }; }
