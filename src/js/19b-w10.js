// ===================== Десятый мир «Будущее»: физика =====================
// Тяжесть обычная. Детали: телепорт (скачок вперёд сквозь силовые стены и через пропасти), гравитатор (пока держат, тяжесть тянет вверх: машинка едет по потолку),
// замедлитель (лазеры, тиски, дроны и мосты из света идут вчетверо медленнее; у него свои часы мира — S.wt).
// Участки:
//   ['bar', h]             силовая стена высотой h: не пробить и не перепрыгнуть, только скачок
//   ['gc', L, h, dx, dh]   магистраль на потолке: плита над следующими L метрами (начиная через dx) на высоте h, к концу выше на dh; карандаш не двигается
//   ['pl', L]              плазма на дороге: коснулись — проигрыш
//   ['pt', L, h, dx]       плазма под потолком высотой h
//   ['las', P, s, on, h]   лазерная завеса: период P, сдвиг s, первые on секунд горит
//   ['crush', P, s, o]     тиски: раз в P с створка открыта o секунд, потом мгновенно падает
//   ['holo', L, P, s, on]  мост из света над пропастью: первые on секунд периода есть, потом гаснет
//   ['scan', L, P, s, h]   дрон над L метрами: летает туда-обратно за P с; туда — без луча, обратно, навстречу машинке, — с лучом до земли
//   ['port', L, dh, b]     портал: въехали в синий круг — выехали из оранжевого за пропастью L (выше на dh), скорость та же; b — место позади оранжевого круга
//   ['pfl', D, n, dh]      портал на дне шахты глубиной D: сколько набрали, падая, с такой скоростью и вылетим вбок — через пропасть n
// Общие участки здесь: ['R'] — разгонная полоса, ['p'] — парящая платформа, ['Y'] — кристаллы.
Object.assign(PHYS, {
  blinkD: 5.6, blinkD2: 3, blinkR: 2, blinkUp: 2, blinkQ: 0.7,    // телепорт: скачок (м), прибавка за второй телепорт, перезарядка (с), на какую ступеньку поднимает, сколько секунд нажатие ждёт свободного места
  chronT: 5, chronK: 0.25, chronRec: 0.4,                // замедлитель: заряд (с), во сколько раз медленнее, сколько заряда возвращается за секунду
  gravW: 6.5, gravSky: 26                                // гравитатор: как быстро переворачивается машинка; выше — улетела в небо
});
const CRUSH_W = 1.4, CRUSH_H = 3.4, SCAN_H = 5, PORT_H = 3.2, GC_T = 0.5, PIT_W = 5;
xPart('blink', 'bk', { name: 'Телепорт', kind: 'node', slot: 'gad', x: { hb: [0.28, 0.28], d: 0.9, ord: 4 }, about: 'Нажмите «Скачок» — машинка окажется на пять с половиной метров впереди: сквозь силовую стену, через яму, на уступ до двух метров. Длинная машинка сквозь стену не проскочит. Второй телепорт прибавит ещё три метра.' });
xPart('grav', 'gv', { name: 'Гравитатор', kind: 'node', slot: 'gad', x: { hb: [0.28, 0.28], d: 1, ord: 4 }, about: 'Пока держите «Гравитация», машинку тянет вверх: она переворачивается и едет по потолку. Отпустили — снова вниз.' });
xPart('chron', 'ch', { name: 'Замедлитель', kind: 'node', slot: 'gad', x: { hb: [0.28, 0.28], d: 0.9, ord: 4 }, about: 'Пока держите «Время», лазеры, тиски, дроны и мосты из света идут вчетверо медленнее, а машинка — как обычно. Заряда на пять секунд, потом он копится снова.' });
xOp('bar', 'fbars', (p, [, h]) => { p.add('fbars', [p.r3(p.x), p.r3(p.y), h || 3]); });
xOp('gc', 'gcs', (p, [, L, h, dx, dh]) => { const x0 = p.x + (dx || 0); p.add('gcs', [p.r3(x0), p.r3(p.y + h), p.r3(x0 + L), p.r3(p.y + h + (dh || 0))]); });
xOp('pl', 'plas', (p, [, L]) => { p.add('plas', [p.r3(p.x), p.r3(p.x + L), p.r3(p.y), 1]); p.pt(p.x + L, p.y); });
xOp('pt', 'plas', (p, [, L, h, dx]) => p.add('plas', [p.r3(p.x + (dx || 0)), p.r3(p.x + (dx || 0) + L), p.r3(p.y + h), -1]));
xOp('las', 'lases', (p, [, P, s, on, h]) => p.add('lases', [p.r3(p.x), p.r3(p.y), P, s || 0, on == null ? P / 2 : on, h || 4]));
xOp('crush', 'crushes', (p, [, P, s, o]) => { p.add('crushes', [p.r3(p.x), p.r3(p.y), P, s || 0, o]); p.pt(p.x + CRUSH_W, p.y); });
xOp('holo', 'holos', (p, [, L, P, s, on]) => { p.add('holos', [p.r3(p.x), p.r3(p.x + L), p.r3(p.y), P, s || 0, on]); p.gap(L, 0); });
xOp('scan', 'scans', (p, [, L, P, s, h]) => p.add('scans', [p.r3(p.x), p.r3(p.x + L), p.r3(p.y), P, s || 0, h || SCAN_H]));
xOp('port', 'ports', (p, [, L, dh, b]) => { const x = p.x, y = p.y, k = b || 4.5; p.gap(L, dh || 0); p.add('ports', [p.r3(x), p.r3(y), p.r3(p.x + k), p.r3(p.y), 0]); p.pt(p.x + k + 1, p.y); });
xOp('pfl', 'ports', (p, [, D, n, dh]) => { const x = p.x, y = p.y; p.gap(PIT_W, 0); p.pt(p.x + 5, p.y); p.add('ports', [p.r3(x), p.r3(y - D), p.r3(p.x - 0.6), p.r3(p.y), D]); p.gap(n, dh || 0); });
XHOLD.push('grav', 'chron'); XPRESS.push('blink');
// часы мира: пока время замедлено, фаза отстаёт от обычного времени
const wPhase = (P, s) => (S, j) => { const q = P(S.tr)[j]; return q ? [s(q)[0], s(q)[1] + S.t - S.wt] : null; };
XPH.las = wPhase((t) => t.lases, (q) => [q[2], q[3]]); XPH.crush = wPhase((t) => t.crushes, (q) => [q[2], q[3]]); XPH.holo = wPhase((t) => t.holos, (q) => [q[3], q[4]]); XPH.scan = wPhase((t) => t.scans, (q) => [q[3], q[4]]);
XCNT.las = (t) => t.lases.length; XCNT.crush = (t) => t.crushes.length; XCNT.holo = (t) => t.holos.length; XCNT.scan = (t) => t.scans.length;
// створка тисков: на какой высоте её низ (секунды от открытия)
function crushY(q, t) { const u = phaseOf(t, q[2], q[3]), H = CRUSH_H; return u < q[4] ? H : u < q[4] + 0.14 ? H * (1 - (u - q[4]) / 0.14) : u > q[2] - 0.35 ? H * (1 - (q[2] - u) / 0.35) : 0; }
const scanX = (q, t) => { const u = phaseOf(t, q[3], q[4]) / q[3]; return q[0] + (q[1] - q[0]) * (u < 0.5 ? u * 2 : 2 - u * 2); };
const scanOn = (q, t) => phaseOf(t, q[3], q[4]) > q[3] / 2;   // обратно дрон летит с лучом
const lasOn = (q, t) => phaseOf(t, q[2], q[3]) < q[4], holoOn = (q, t) => phaseOf(t, q[3], q[4]) < q[5];
// низ потолочной магистрали над точкой x
function gcAt(tr, x) { for (const [x0, y0, x1, y1] of tr.gcs || []) if (x >= x0 && x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); return null; }
// всё, что едет вместе: машинка, груз на ней, прицеп
const wholeCar = (S) => carBodies(S).concat(S.crates, S.hooks.filter((h) => h.joint).map((h) => h.crate), S.trl && S.trl.joint ? S.trl.secs.map((x) => x.body).concat(S.trl.wheels) : []);
const mainCar = (S) => carBodies(S).concat(S.crates.filter((b) => !S.trl || !S.trl.secs.some((x) => Math.abs(b.getPosition().x - x.body.getPosition().x) < 2 && b.getPosition().x < S.cabPos().x - 2.4)));
// что машинка задевает лучом от точки a до точки b
function beamHit(S, a, b) { let r = false; S.world.rayCast(a, b, (f) => { const u = f.getUserData(); if (u === 'm' || u === 'trl' || u === 'cargo') { r = true; return 0; } return -1; }); return r; }
function boxHit(S, x0, y0, x1, y1) {
  let r = false; const pl = planck;
  S.world.queryAABB(pl.AABB(pl.Vec2(x0, y0), pl.Vec2(x1, y1)), (f) => {
    const u = f.getUserData(); if (u !== 'm' && u !== 'cargo' && u !== 'trl') return true; const xf = f.getBody().getTransform();
    for (let x = x0; x <= x1 + 1e-6; x += 0.1) for (let y = y0; y <= y1 + 1e-6; y += Math.max(0.05, Math.min(0.1, y1 - y0))) if (f.getShape().testPoint(xf, pl.Vec2(x, y))) { r = true; return false; }
    return true;
  });
  return r;
}
// перенести все тела на (dx, dy): сначала проверить, что там свободно. up — на сколько можно приподнять. Возвращает сдвиг или null
function warpFit(S, B, dx, dy, up) {
  const pl = planck, tr = S.tr, AB = []; let lo = 0, hi = 0, x0 = Infinity, x1 = -Infinity;
  for (const b of B) for (let f = b.getFixtureList(); f; f = f.getNext()) { if (f.isSensor()) continue; const A = new pl.AABB(); f.getShape().computeAABB(A, b.getTransform(), 0); AB.push([A, f]); x0 = Math.min(x0, A.lowerBound.x + dx); x1 = Math.max(x1, A.upperBound.x + dx); }
  for (const [A, f] of AB) {
    const l = A.lowerBound, u = A.upperBound, n = Math.max(2, Math.ceil((u.x - l.x) / 0.2)), cir = f.getType() === 'circle', cx = (l.x + u.x) / 2, cy = (l.y + u.y) / 2, r = (u.x - l.x) / 2;
    for (let k = 0; k <= n; k++) {
      const x = l.x + (u.x - l.x) * k / n, h = cir ? Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))) : 0, yl = (cir ? cy - h : l.y) + dy, yu = (cir ? cy + h : u.y) + dy, g = groundAt(tr, x + dx), q = gcAt(tr, x + dx);
      if (g !== null && yl > g - 3) lo = Math.max(lo, g + 0.02 - yl); if (q !== null && yu < q + 3) hi = Math.max(hi, yu + 0.02 - q);
    }
  }
  if ((lo > 0.03 && hi > 0.03) || lo > up || hi > up) return null;
  const sy = lo > 0 ? lo : -hi;
  for (const [x, y, h] of tr.fbars) if (x > x0 - 0.15 && x < x1 + 0.15 && AB.some(([A]) => A.lowerBound.y + dy + sy < y + h && A.upperBound.y + dy + sy > y)) return null;
  for (const Q of S.crushes) if (Q.q[0] + CRUSH_W > x0 && Q.q[0] < x1 && crushY(Q.q, S.wt) < CRUSH_H - 0.1) return null;
  return [dx, dy + sy];
}
function warpBy(S, B, [dx, dy]) { for (const b of B) { const p = b.getPosition(); b.setTransform(planck.Vec2(p.x + dx, p.y + dy), b.getAngle()); b.setAwake(true); } if (S.trl) for (const s of S.trl.secs) s.jv = null; }
// повернуть все тела вокруг кабины на угол a (сразу)
function warpTurn(S, B, a) {
  const c = S.cab.getPosition(), cx = c.x, cy = c.y, co = Math.cos(a), si = Math.sin(a);
  for (const b of B) { const p = b.getPosition(), x = p.x - cx, y = p.y - cy; b.setTransform(planck.Vec2(cx + x * co - y * si, cy + x * si + y * co), b.getAngle() + a); }
}
// поворачивает машинку целиком (с грузом) к углу tg: быстро, но плавно
function flipCar(S, tg) {
  const pl = planck, B = mainCar(S); let d = tg - S.cab.getAngle(); d = Math.atan2(Math.sin(d), Math.cos(d));
  if (Math.abs(d) > 2.6) d = Math.abs(d);   // из положения «вверх ногами» и обратно — всегда в одну сторону
  const w = clamp(d * 9, -PHYS.gravW, PHYS.gravW), dw = (w - S.cab.getAngularVelocity()) * 0.35; if (Math.abs(d) < 0.02 && Math.abs(dw) < 0.05) return;
  let M = 0, x = 0, y = 0; for (const b of B) { const c = b.getWorldCenter(), q = b.getMass(); M += q; x += c.x * q; y += c.y * q; } x /= M; y /= M;
  for (const b of B) { const c = b.getWorldCenter(), v = b.getLinearVelocity(); b.setLinearVelocity(pl.Vec2(v.x - dw * (c.y - y), v.y + dw * (c.x - x))); }
  for (const b of S.bodies.map((q) => q.body).concat(B.filter((b) => S.crates.includes(b)))) b.setAngularVelocity(b.getAngularVelocity() + dw);
}
WX[10] = {
  name: 'Будущее', sub: 'Телепорт, гравитатор, замедлитель времени, порталы, лазеры и мосты из света',
  base: ['beam', 'wheel', 'motor', 'big', 'spring', 'hinge', 'plate', 'weight'],
  unlock: { drive: [[1, ['blink']], [6, ['grav']], [16, ['chron']], [66, ['hitch']]], auto: [[1, ['blink', 'sensor']], [6, ['grav']], [16, ['chron']], [66, ['hitch']]] },
  brake: true,
  create(S) {
    const pl = planck, tr = S.tr, W = S.world;
    S.wt = 0; S.slow = false; S.chg = S.xp.chron.length ? PHYS.chronT : 0; S.gup = false; S.gOn = false; S.gT = -9; S.blinkAt = -9; S.blinkNo = -9; S.blinkQ = -9; S.blinks = []; S.portT = -9; S.ports = tr.ports.map((q) => ({ q, t: -9 }));
    for (const [x, y, h] of tr.fbars) S.ground.createFixture(pl.Box(0.12, h / 2, pl.Vec2(x, y + h / 2), 0), { friction: 0.2, userData: 'ground' });
    for (const [x0, y0, x1, y1] of tr.gcs) S.ground.createFixture(pl.Polygon([pl.Vec2(x0, y0), pl.Vec2(x1, y1), pl.Vec2(x1 + 0.3, y1 + GC_T), pl.Vec2(x0 - 0.3, y0 + GC_T)]), { friction: PHYS.groundFr, userData: 'ground' });
    S.crushes = tr.crushes.map((q) => { const b = W.createKinematicBody({ position: pl.Vec2(q[0] + CRUSH_W / 2, q[1] + crushY(q, 0) + CRUSH_H / 2) }); b.createFixture(pl.Box(CRUSH_W / 2, CRUSH_H / 2), { friction: 0.3, userData: 'gate' }); return { q, body: b, h: crushY(q, 0) }; });
    S.holos = tr.holos.map((q) => { const b = W.createBody({ position: pl.Vec2((q[0] + q[1]) / 2, q[2] - 0.12) }); b.createFixture(pl.Box((q[1] - q[0]) / 2 + 0.05, 0.12), { friction: PHYS.groundFr, userData: 'ground' }); const on = holoOn(q, 0); b.setActive(on); return { q, body: b, on }; });
    if (S.crates.length) noRub(S);
  },
  ctl(S, inp, auto, sense, senseUp) {
    const j = pressed(S, inp, 'blink'); if (!auto) return { blink: j, grav: !!inp.grav, chron: !!inp.chron };
    // автопилот: гравитатор включается, если над машинкой есть магистраль, и сам выключается у её конца
    const c = S.cabPos(), up = gcAt(S.tr, c.x + 0.5) !== null;
    if (!S.gOn && senseUp && up && S.t - S.gT > 1) S.gOn = true; else if (S.gOn && gcAt(S.tr, c.x + 2.2) === null) { S.gOn = false; S.gT = S.t; }
    return { blink: !up && !S.gOn && (senseUp || (sense && S.blinkNo > S.blinkAt)), grav: S.gOn, chron: sense };   // под магистралью — на потолок, без скачка
  },
  step(S) {
    const pl = planck, xi = S.xi, c = S.cabPos();
    // время
    S.slow = !!xi.chron && S.xp.chron.length > 0 && S.chg > 0;
    if (S.slow !== !!S.slowWas) { S.events.push(S.slow ? 'slow' : 'unslow'); S.slowWas = S.slow; }
    if (S.xp.chron.length) S.chg = clamp(S.chg + (S.slow ? -1 / S.xp.chron.length : PHYS.chronRec) * DT, 0, PHYS.chronT);
    S.wt += DT * (S.slow ? PHYS.chronK : 1);
    for (const e of S.xp.chron) e.on = S.slow;
    // тяжесть
    const up = !!xi.grav && S.xp.grav.length > 0;
    if (up !== S.gup) { S.gup = up; S.flipT = S.t; S.world.setGravity(pl.Vec2(0, up ? S.g : -S.g)); for (const b of wholeCar(S)) b.setAwake(true); S.events.push(up ? 'gup' : 'gdown'); }
    for (const e of S.xp.grav) e.on = up;
    if (S.xp.grav.length && S.flipT !== undefined) { const a = Math.atan2(Math.sin(S.cab.getAngle()), Math.cos(S.cab.getAngle())); if (S.t - S.flipT < 2.5 && (!wheelsOn(S) || Math.abs(up ? Math.PI - Math.abs(a) : a) > 0.7) && S.t - S.flipT > 0.12) flipCar(S, up ? Math.PI : 0); }
    // скачок
    for (const e of S.xp.blink) e.on = S.t - S.blinkAt < 0.3;
    if (xi.blink) S.blinkQ = S.t;   // нажали рано — ждёт, пока впереди найдётся место
    if (S.xp.blink.length && S.t - S.blinkQ < PHYS.blinkQ && S.t - S.blinkAt > PHYS.blinkR) {
      const B = wholeCar(S), d = PHYS.blinkD + PHYS.blinkD2 * (S.xp.blink.length - 1), w = warpFit(S, B, d, 0, PHYS.blinkUp);
      if (!w) { if (S.t - S.blinkNo > 0.6) S.events.push('nope'); S.blinkNo = S.t; }
      else { S.blinkQ = -9; S.blinks.push({ t: S.t, x: c.x, y: c.y, x1: c.x + w[0], y1: c.y + w[1], a: S.cab.getAngle() }); warpBy(S, B, w); S.blinkAt = S.t; S.events.push('blink'); }
    }
    // порталы
    for (const Q of S.ports) {
      const [ax, ay, bx, by, D] = Q.q, p = S.cabPos(); if (S.t - S.portT < 0.5) break;
      const inA = D ? p.x > ax && p.x < ax + PIT_W && p.y < ay + 1 : p.x >= ax && p.x < ax + 1.5 && p.y > ay && p.y < ay + PORT_H; if (!inA) continue;
      const B = wholeCar(S);
      if (!D) { const w = warpFit(S, B, bx - ax, by - ay, 2); if (!w) continue; warpBy(S, B, w); }
      else {   // падали — вылетаем вбок с той же скоростью, ровно
        const v = S.cab.getLinearVelocity(), sp = Math.hypot(v.x, v.y); warpTurn(S, B, -Math.atan2(Math.sin(S.cab.getAngle()), Math.cos(S.cab.getAngle())));
        const w = warpFit(S, B, bx - p.x, by + 1.1 - p.y, 3); if (!w) continue; warpBy(S, B, w); for (const b of B) { b.setLinearVelocity(pl.Vec2(sp * 0.97, sp * 0.24)); } for (const q of S.bodies) q.body.setAngularVelocity(0);
      }
      Q.t = S.t; S.portT = S.t; S.events.push('portal');
    }
    // тиски и мосты из света
    for (const K of S.crushes) {
      const [x, y] = K.q, h = crushY(K.q, S.wt + DT * (S.slow ? PHYS.chronK : 1));
      if (h < K.h - 1e-4 && S.state === 'run' && boxHit(S, x + 0.1, y + h - 0.05, x + CRUSH_W - 0.1, y + h + 0.1)) S.crushed = true;
      if (h < 0.05 && K.h >= 0.05 && Math.abs(c.x - x) < 25) S.events.push('press'); K.h = h; K.body.setLinearVelocity(pl.Vec2(0, (y + h + CRUSH_H / 2 - K.body.getPosition().y) / DT));
    }
    for (const H of S.holos) { const on = holoOn(H.q, S.wt); if (on !== H.on) { H.on = on; H.body.setActive(on); if (Math.abs(c.x - H.q[0]) < 20) S.events.push(on ? 'holo' : 'holoff'); if (!on) for (const b of wholeCar(S)) b.setAwake(true); } }
  },
  after(S) {
    if (S.state !== 'run') return; const c = S.cabPos(), V = planck.Vec2;
    for (const [x0, x1, y, d] of S.tr.plas) if (c.x > x0 - 9 && c.x < x1 + 9 && beamHit(S, V(x0 + 0.15, y + 0.13 * d), V(x1 - 0.15, y + 0.13 * d))) S.plasma = true;
    for (const q of S.tr.lases) if (Math.abs(q[0] - c.x) < 9 && lasOn(q, S.wt) && beamHit(S, V(q[0], q[1] + 0.05), V(q[0], q[1] + q[5]))) S.lased = true;
    for (const q of S.tr.scans) if (c.x > q[0] - 9 && c.x < q[1] + 9) { const x = scanX(q, S.wt); if (scanOn(q, S.wt) && beamHit(S, V(x, q[2] + 0.05), V(x, q[2] + q[5] - 0.3))) S.scanned = true; }
    const g = groundAt(S.tr, c.x); if (S.gup && gcAt(S.tr, c.x) === null && c.y > (g === null ? S.skyY || 0 : (S.skyY = g)) + PHYS.gravSky) S.sky = true;
  },
  goal: {},
  // датчик «стена» видит лазеры, тиски, дрона и мост из света
  see: (S, p) => { const L = (x) => x > p.x && x - p.x < 5; return S.tr.lases.some((q) => L(q[0])) || S.tr.crushes.some((q) => L(q[0])) || S.tr.holos.some((q) => p.x < q[1] && q[0] - p.x < 5) || S.tr.scans.some((q) => p.x < q[1] && q[0] - p.x < 5); },
  fail: (S) => (S.plasma ? 'Машинка попала в плазму' : S.lased ? 'Лазер задел машинку' : S.crushed ? 'Тиски сжали машинку' : S.scanned ? 'Луч дрона задел машинку' : S.sky ? 'Машинка улетела в небо' : null),
  hud: (S) => [S.xp.blink.length ? (S.t - S.blinkNo < 0.4 && S.t - S.blinkQ < PHYS.blinkQ ? 'Скачку что-то мешает' : S.t - S.blinkAt > PHYS.blinkR ? 'Скачок готов' : 'Телепорт заряжается') : '', S.xp.chron.length ? 'Время ' + Math.ceil(S.chg * S.xp.chron.length) + ' с' : ''],
  refill(S) { S.blinkAt = -9; if (S.xp.chron.length) S.chg = PHYS.chronT; },
  whyMap: { 'Собраны не все образцы': 'Собраны не все кристаллы' },
  ico: '<circle cx="12" cy="12" r="4.2"/><ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-24 12 12)"/><path d="M19 3.5v3M17.5 5h3M4.5 17.5v3M3 19h3"/>',
  words: { collect: ['Взять кристалл', 'Собрать кристаллы'], gems: 'Кристаллы', items: 'колбы' },
  pads: [
    { k: 'blink', t: ['blink'], n: 'Скачок', keys: ['ArrowUp', 'w', 'ц', ' '], svg: '<path d="M3 7.5L7.5 12 3 16.5M9 7.5l4.5 4.5L9 16.5"/><path d="M18 4v3M18 10.5v3M18 17v3"/>' },
    { k: 'grav', t: ['grav'], n: 'Гравитация', keys: ['e', 'у'], svg: '<path d="M4 3.5h16"/><path d="M12 21V8M7.5 12L12 7.5 16.5 12"/>' },
    { k: 'chron', t: ['chron'], n: 'Время', keys: ['q', 'й'], svg: '<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/>' }
  ],
  why: {
    'Машинка застряла': 'Силовую стену не пробить: подъезжайте вплотную и жмите «Скачок». Длинная машинка не поместится.',
    'Машинка попала в плазму': 'Плазму не проехать: держите «Гравитация» и проезжайте по потолку или перескочите её.',
    'Лазер задел машинку': 'Держите «Время» перед завесой: лучи погаснут надолго. Или перескочите завесу.',
    'Тиски сжали машинку': 'Створка открыта совсем недолго: замедлите время, как только она поднялась.',
    'Луч дрона задел машинку': 'Навстречу дрон летит с лучом, обратно — без. Въезжайте, когда он полетел вперёд, и замедлите время. Или перескочите луч.',
    'Машинка улетела в небо': 'Гравитация тянет вверх, пока держите кнопку: включайте её только под магистралью.',
    'Машинка упала': 'Через пропасть — скачком, по потолку или по мосту из света, пока он горит.',
    'Собраны не все кристаллы': 'Кристаллы бывают и под потолком: за ними — с гравитатором.'
  },
  whyAuto: {
    'Машинка застряла': 'Датчик «стена» включает телепорт у силовой стены. Длинная машинка не проскочит.',
    'Машинка попала в плазму': 'Гравитатор слушается датчика: «метка» видит жёлтую полосу, «обрыв» — край пропасти.',
    'Лазер задел машинку': 'Замедлитель слушается датчика «стена»: он видит лазеры издалека.',
    'Машинка упала': 'Датчик «обрыв» включает телепорт или гравитатор у края пропасти.'
  },
  autoTxt(parts) {
    let t = 'Автопилот: моторы крутят вперёд без остановки.';
    if (parts.includes('sensor')) t += ' Телепорт, гравитатор и замедлитель слушаются датчиков: «метка» видит жёлтую полосу, «обрыв» — край пропасти, «стена» — силовую стену, лазеры, тиски и дронов. С магистрали на потолке машинка спускается сама.';
    return t;
  }
};
