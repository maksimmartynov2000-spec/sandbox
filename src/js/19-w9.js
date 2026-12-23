// ===================== Девятый мир «Джунгли»: физика =====================
// Тяжесть обычная. Детали: прыгун (подбрасывает машинку), когтистое колесо (не вязнет в болоте и держится на мху), кошка (цепляется за кольцо на лиане и качает машинку через пропасть).
// Участки:
//   ['spik', w]            шипы шириной w: наехали — проигрыш, только перепрыгнуть
//   ['swamp', L]           болото: обычные колёса вязнут, чем меньше колесо, тем сильнее; когтистые — почти нет
//   ['moss', L, dh]        замшелый склон: обычные колёса скользят, когтистые держат
//   ['roll', L, v, s]      катящийся камень: машинка въехала на участок L — через s секунд с дальнего конца навстречу катится камень со скоростью v
//   ['totem', P, s, h, R]  каменный идол: раз в P с (сдвиг s) пускает стрелу навстречу на высоте h, летит R м; спасает пластина спереди или прыжок
//   ['monk', h]            обезьяна на лиане на высоте h: машинка проехала под ней — кидает вслед два ореха, прямо в кабину; спасает пластина над кабиной
//   ['ring', h, dx]        кольцо на лиане на высоте h над карандашом (через dx м) — за него цепляется кошка; карандаш не двигается
//   ['vbr', L, T]          подвесной мост: первое колесо наехало — через T с рвутся верёвки
// Общие участки здесь: ['V'] — огромный валун сзади, ['p'] — плот, ['Y'] — золотые идолы.
Object.assign(PHYS, {
  paw: { d: 1.05, fr: 1.5, torque: 46, speed: 9 },         // когтистое колесо
  jumpV: 7.2, jumpM: 5, jumpR: 1.6,            // прыгун: скорость вверх (м/с) для машинки массой до jumpM (один прыгун), перезарядка (с)
  swampF0: 26, swampK: 13, swampP: 1.4,        // болото: сопротивление колеса (как у глубокого снега), сильнее для маленьких
  mossFr: 0.16, pawMoss: 1.7,                  // мох: трение обычного и когтистого колеса
  grapR: 9, grapV: 6, grapK: 5,                // кошка: дальность, скорость подтягивания, как держит ровно
  rollR: 0.55, rollSee: 5, dartV: 13, nutR: 0.24, nutD: 2.5                       // радиус камня, скорость стрелы
});
const VBR_W = 0.8, TOTEM_R = 16;
xPart('jumper', 'jm', { name: 'Прыгун', kind: 'node', slot: 'gad', x: { hb: [0.3, 0.26], d: 1.2, ord: 4 }, about: 'Лягушачьи лапы: нажмите «Прыжок» — машинка подпрыгнет на два метра. Тяжёлой машинке нужно два прыгуна.' });
xPart('paw', 'pw', { name: 'Когтистое колесо', kind: 'node', slot: 'wheel', wheel: true, r: 0.8, x: { ord: 6 }, about: 'Не вязнет в болоте и держится на замшелом склоне.' });
xPart('grap', 'gp', { name: 'Кошка', kind: 'node', slot: 'gad', x: { hb: [0.26, 0.26], d: 0.9, ord: 4 }, about: 'Пока держите «Кошка», цепляется за кольцо впереди и качает машинку, как на лиане. Отпустили — полетела дальше. Ставьте повыше.' });
xOp('spik', 'spiks', (p, [, w]) => { p.add('spiks', [p.r3(p.x), p.r3(p.x + w), p.r3(p.y)]); p.pt(p.x + w, p.y); });
xOp('swamp', 'swamps', (p, [, L]) => { p.add('swamps', [p.r3(p.x), p.r3(p.x + L), p.r3(p.y)]); p.pt(p.x + L, p.y); });
xOp('moss', 'mosses', (p, [, L, dh]) => { p.add('mosses', [p.r3(p.x), p.r3(p.x + L)]); p.pt(p.x + L, p.y + (dh || 0)); });
xOp('roll', 'rolls', (p, [, L, v, s]) => p.add('rolls', [p.r3(p.x), p.r3(p.x + L), p.r3(p.y), v, s || 0]));
xOp('totem', 'totems', (p, [, P, s, h, R]) => p.add('totems', [p.r3(p.x), p.r3(p.y), P, s || 0, h || 1.4, R || TOTEM_R]));
xOp('monk', 'monks', (p, [, h]) => p.add('monks', [p.r3(p.x), p.r3(p.y), h || 6]));
xOp('ring', 'rings', (p, [, h, dx]) => p.add('rings', [p.r3(p.x + (dx || 0)), p.r3(p.y + h)]));
xOp('vbr', 'vbrs', (p, [, L, T]) => { p.add('vbrs', [p.r3(p.x), p.r3(p.x + L), p.r3(p.y), T || 0]); p.gap(L, 0); });
XHOLD.push('grap'); XPRESS.push('jump');
// поворачивает всю машинку (корпус вместе с колёсами) к горизонтали: k — как быстро, m — как жёстко (1 — сразу)
function trimCar(S, k, m) {
  const pl = planck, B = carBodies(S), a = Math.atan2(Math.sin(S.cab.getAngle()), Math.cos(S.cab.getAngle())), dw = (-a * k - S.cab.getAngularVelocity()) * m;
  let M = 0, x = 0, y = 0; for (const b of B) { const c = b.getWorldCenter(), q = b.getMass(); M += q; x += c.x * q; y += c.y * q; } x /= M; y /= M;
  for (const b of B) { const c = b.getWorldCenter(), v = b.getLinearVelocity(); b.setLinearVelocity(pl.Vec2(v.x - dw * (c.y - y), v.y + dw * (c.x - x))); }
  for (const q of S.bodies) q.body.setAngularVelocity(q.body.getAngularVelocity() + dw);
  if (S.trl) for (const c of S.trl.secs) { const u = c.body, z = Math.atan2(Math.sin(u.getAngle()), Math.cos(u.getAngle())), w = u.getAngularVelocity(); u.setAngularVelocity(w + (-z * k - w) * m); }
}
// пластина ли в этой точке машинки
const plateAt = (S, p) => S.bodies.some((B) => { const q = B.body.getLocalPoint(p); return B.draw.some((e) => e.k === 'plate' && q.x > e.q.c[0] - 0.05 && q.x < e.q.c[0] + 1.05 && q.y > e.q.c[1] - 0.05 && q.y < e.q.c[1] + 1.05); });
// длинные трассы: мосты дальше 45 м от машинки «спят» (не считаются) — иначе на бесконечной трассе десяток мостов качается сразу
function vbrNear(S) {
  const x = S.cabPos().x;
  for (const B of S.vbrs) { const on = B.x0 < x + 45 && B.x1 > x - 45; if (on !== B.on) { B.on = on; for (const q of B.list) q.b.setActive(on); } }
}
WX[9] = {
  name: 'Джунгли', sub: 'Прыгун, когтистые колёса, кошка на лианах, болото, стрелы и валуны',
  base: ['beam', 'wheel', 'motor', 'big', 'spring', 'hinge', 'plate', 'weight'],
  unlock: { drive: [[1, ['jumper']], [6, ['paw']], [16, ['grap']], [66, ['hitch']]], auto: [[1, ['jumper', 'sensor']], [6, ['paw']], [16, ['grap']], [66, ['hitch']]] },
  create(S) {
    const pl = planck, tr = S.tr, W = S.world;
    S.jumpAt = -9; S.jumpN = 0; S.rolls = tr.rolls.map(([x0, x1, y, v, s]) => ({ x0, x1, y, v, s, t0: null, x: x1, a: 0, end: false }));
    S.totems = tr.totems.map(([x, y, P, s, h, R]) => ({ x, y, P, s, h, R, n: -1 })); S.darts = []; S.nuts = []; S.monks = tr.monks.map(([x, y, h]) => ({ x, y, h, n: 0, t: 0 }));
    S.vbrs = tr.vbrs.map(([x0, x1, y, T]) => {
      const L = x1 - x0, n = Math.max(3, Math.round(L / VBR_W)), base = W.createBody({ position: pl.Vec2(0, 0) }), at = (k) => { const u = k / n; return pl.Vec2(x0 + L * u, y - 0.16 * L * u * (1 - u)); }, list = []; let prev = base, j0 = null;
      for (let k = 0; k < n; k++) {
        const a = at(k), b = at(k + 1), w = Math.hypot(b.x - a.x, b.y - a.y), q = W.createDynamicBody({ position: pl.Vec2((a.x + b.x) / 2, (a.y + b.y) / 2), angle: Math.atan2(b.y - a.y, b.x - a.x), angularDamping: 3, linearDamping: 0.4 });
        q.createFixture(pl.Box(w / 2 + 0.01, 0.09, pl.Vec2(0, -0.09), 0), { density: 3.5, friction: PHYS.groundFr, userData: 'plank' });
        const j = W.createJoint(pl.RevoluteJoint({}, prev, q, a)); if (!k) j0 = j; prev = q; list.push({ b: q, w });
      }
      W.createJoint(pl.RevoluteJoint({}, prev, base, at(n)));
      return { x0, x1, y, T, list, j0, t0: null, cut: false };
    });
    if (tr.mosses.length) W.on('pre-solve', (ct) => {
      const a = ct.getFixtureA(), b = ct.getFixtureB(), g = a.getUserData() === 'ground' ? b : b.getUserData() === 'ground' ? a : null; if (!g) return;
      const w = S.wheels.find((z) => z.body === g.getBody()), x = g.getBody().getPosition().x; if (!inSpan(tr.mosses, x)) return;
      ct.setFriction(w && w.q && w.q.t === 'paw' ? PHYS.pawMoss : PHYS.mossFr);
    });
    if (S.crates.length) noRub(S);
    S.rope = null; S.rung = {}; S.ropeOff = -9;
  },
  ctl(S, inp, auto, sense, senseUp) { const j = pressed(S, inp, 'jump'); return auto ? { jump: senseUp, grap: sense } : { jump: j, grap: !!inp.grap }; },
  step(S) {
    const pl = planck, xi = S.xi, c = S.cabPos();
    const all = () => carBodies(S).concat(S.crates, S.trl ? S.trl.secs.map((x) => x.body).concat(S.trl.wheels) : []);
    // кошка: зацепилась за ближайшее кольцо впереди, подтягивает и качает
    if (S.rope) {
      const R = S.rope, p = R.g.body.getWorldPoint(R.g.lp), v = R.g.body.getLinearVelocity(), a = Math.atan2(p.x - R.x, R.y - p.y);   // угол от вертикали, вперёд — плюс
      R.len = Math.max(R.min, Math.min(R.len, Math.hypot(p.x - R.x, p.y - R.y) + 0.05) - PHYS.grapV * DT); R.j.setMaxLength(R.len);
      trimCar(S, PHYS.grapK, 0.4);
      const go = S.mode === 'auto' ? (a > 0.55 || (a > 0.12 && v.x < 1)) || S.t - R.t > 5 : !xi.grap;
      if (go) { S.world.destroyJoint(R.j); S.rung[R.k] = S.t; S.rope = null; S.ropeOff = S.t; S.events.push('unhook'); }
    } else if (xi.grap && S.xp.grap.length) {
      let best = null;
      for (const g of S.xp.grap) { const p = g.body.getWorldPoint(g.lp); S.tr.rings.forEach(([x, y], k) => { const d = Math.hypot(x - p.x, y - p.y); if (x > p.x + 0.6 && y > p.y + 1 && d < PHYS.grapR && !(S.t - (S.rung[k] ?? -9) < 2) && (!best || d < best.d)) best = { g, x, y, k, d, p }; }); }
      if (best) {
        const st = S.ringBody || (S.ringBody = S.world.createBody({ position: pl.Vec2(0, 0) })), min = Math.max(1.6, best.y - best.p.y - 0.7);
        S.rope = { g: best.g, x: best.x, y: best.y, k: best.k, len: best.d, min, t: S.t, j: S.world.createJoint(pl.RopeJoint({ maxLength: best.d, localAnchorA: pl.Vec2(best.x, best.y), localAnchorB: best.g.lp, collideConnected: true }, st, best.g.body)) };
        S.events.push('hook');
      }
    }
    // прыжок
    if (xi.jump && S.xp.jumper.length && S.t - S.jumpAt > PHYS.jumpR && !S.rope && wheelsOn(S)) {
      const B = all(), M = B.reduce((s, b) => s + b.getMass(), 0), v = PHYS.jumpV * Math.min(1, PHYS.jumpM * S.xp.jumper.length / M);
      for (const b of B) { const u = b.getLinearVelocity(); b.setLinearVelocity(pl.Vec2(u.x, Math.max(u.y, 0) * 0.3 + v)); } for (const x of S.bodies) x.body.setAngularVelocity(x.body.getAngularVelocity() * 0.2);
      S.jumpAt = S.t; S.jumpN++; S.events.push('jump');
    }
    // после прыжка лапы ещё мгновение держат машинку ровно
    if ((S.t - S.jumpAt < 1.2 || S.t - S.ropeOff < 1.4) && !S.rope && !wheelsOn(S)) trimCar(S, 3, 0.15);
    for (const g of S.xp.grap) g.on = !!S.rope && S.rope.g === g;
    for (const j of S.xp.jumper) j.on = S.t - S.jumpAt < 0.35;
    // болото: колёса вязнут
    if (S.tr.swamps.length) for (const w of S.wheels.concat(S.trl ? S.trl.wheels.map((body) => ({ body, r: TRL.r, trl: 1 })) : [])) {
      const p = w.body.getPosition(), Z = S.tr.swamps.find((q) => p.x > q[0] && p.x < q[1]); if (!Z || p.y - w.r - Z[2] > 0.15) continue;
      const vx = w.body.getLinearVelocity().x, k = Math.pow(w.r, -PHYS.swampP) * (w.q && w.q.t === 'paw' ? 0.06 : w.trl ? 0.12 : 1);
      w.body.applyForceToCenter(pl.Vec2(-k * (PHYS.swampF0 * clamp(vx / 0.25, -1, 1) + PHYS.swampK * vx), 0), true);
    }
    // камни
    for (const R of S.rolls) {
      if (R.t0 === null) { if (c.x > R.x0 && c.x < R.x1) { R.t0 = S.t + R.s; S.events.push('rumble'); } continue; }
      if (R.end || S.t < R.t0) continue;
      R.x -= R.v * DT; R.a += R.v * DT / PHYS.rollR; if (R.x < R.x0 - 6) R.end = true;
    }
    for (const T of S.totems) { const n = Math.floor((S.t - T.s) / T.P); if (n > T.n && S.t >= T.s) { T.n = n; if (c.x < T.x - 5 && c.x > T.x - 32) { S.darts.push({ x: T.x - 0.5, y: T.y + T.h, x1: T.x - T.R }); S.events.push('dart'); } } }
    // обезьяны: первый орех — когда кабина под ней, второй — вдогонку
    for (const Q of S.monks) if (Q.n < 2 && (Q.n ? S.t - Q.t > 0.75 : c.x > Q.x - 0.5 && c.x < Q.x + 6)) {
      Q.n++; Q.t = S.t; const v = S.cab.getLinearVelocity(), b = S.world.createDynamicBody({ position: pl.Vec2(c.x + 0.05, Math.max(Q.y + Q.h, c.y + 3)), angularVelocity: 4 });
      b.createFixture(pl.Circle(PHYS.nutR), { density: PHYS.nutD, friction: 0.5, restitution: 0.3, userData: 'rock' }); b.setLinearVelocity(pl.Vec2(v.x, -2)); S.nuts.push({ b, t: S.t }); S.events.push('nut');
    }
    S.nuts = S.nuts.filter((q) => {
      const p = q.b.getPosition(), g = groundAt(S.tr, p.x); if (S.t - q.t > 3 || (g !== null && p.y < g + PHYS.nutR + 0.1)) { S.world.destroyBody(q.b); return false; }
      if (plateAt(S, pl.Vec2(p.x, p.y - PHYS.nutR - 0.08)) || plateAt(S, pl.Vec2(p.x - 0.2, p.y - PHYS.nutR)) || plateAt(S, pl.Vec2(p.x + 0.2, p.y - PHYS.nutR))) { S.world.destroyBody(q.b); S.events.push('clang'); return false; }
      if (S.state === 'run' && q.b.getLinearVelocity().y < -2) { const u = S.cab.getWorldVector(pl.Vec2(0, 1)), rx = p.x - c.x, ry = p.y - c.y, h = rx * u.x + ry * u.y, z = Math.abs(rx * u.y - ry * u.x); if (h > 0.2 && h < 0.6 + PHYS.nutR && z < 0.5 + PHYS.nutR * 0.8) S.nutHit = true; }
      return true;
    });
    if (S.lv.cps) vbrNear(S);
    for (const B of S.vbrs) {
      const on = S.wheels.some((w) => { const p = w.body.getPosition(); return p.x > B.x0 + 0.3 && p.x < B.x1 && p.y > B.y - 3; });
      if (B.t0 === null) { if (on) { B.t0 = S.t; S.events.push('creak'); } } else if (B.T && !B.cut && S.t - B.t0 > B.T) { B.cut = true; S.world.destroyJoint(B.j0); S.events.push('snap'); }
    }
  },
  after(S) {
    if (S.state !== 'run') return;
    const c = S.cabPos();
    for (const Z of S.tr.spiks) if (c.x > Z[0] - 9 && c.x < Z[1] + 9) for (let x = Z[0] + 0.25; x <= Z[1] - 0.2; x += 0.4) if (touchesDisc(S, x, Z[2] + 0.2, 0.18, ['cargo'])) { S.spiked = true; break; }
    for (const R of S.rolls) if (R.t0 !== null && !R.end && S.t >= R.t0 && Math.abs(R.x - c.x) < 9 && touchesDisc(S, R.x, R.y + PHYS.rollR, PHYS.rollR - 0.05, ['cargo'])) { S.rolled = true; break; }
    S.darts = S.darts.filter((d) => {
      d.x -= PHYS.dartV * DT; if (d.x < d.x1) return false;
      const g = groundAt(S.tr, d.x); if (g !== null && d.y < g) return false;
      let u = null; const p = planck.Vec2(d.x - 0.15, d.y);
      S.world.queryAABB(planck.AABB(planck.Vec2(p.x - 0.01, p.y - 0.01), planck.Vec2(p.x + 0.01, p.y + 0.01)), (f) => { const q = f.getUserData(); if ((q === 'm' || q === 'cargo' || q === 'trl') && f.getShape().testPoint(f.getBody().getTransform(), p)) { u = f; return false; } return true; });
      if (!u) return true;
      if (plateAt(S, p)) { S.events.push('clang'); return false; }
      S.dartHit = true; return false;
    });
  },
  goal: {},
  // датчик «стена» видит и катящийся камень
  see: (S, p, f) => S.rolls.some((R) => R.t0 !== null && !R.end && S.t >= R.t0 && Math.abs(p.y - R.y) < 2 && R.x > p.x && R.x - p.x < PHYS.rollSee),
  fail: (S) => (S.spiked ? 'Машинка наехала на шипы' : S.rolled ? 'Камень сбил машинку' : S.dartHit ? 'Стрела попала в машинку' : S.nutHit ? 'Орех попал в кабину' : null),
  hud: (S) => [S.xp.jumper.length ? (S.t - S.jumpAt > PHYS.jumpR ? 'Прыжок готов' : 'Прыгун отдыхает') : '', S.rope ? 'Кошка держит' : ''],
  refill(S) { S.jumpAt = -9; },
  whyMap: { 'Лавина догнала': 'Валун догнал', 'Собраны не все образцы': 'Собраны не все идолы' },
  ico: '<path d="M12 21.5V10"/><path d="M12 10C9 5.5 5.5 5 3 6.5 6 6.7 9 8 12 10zM12 10c3-4.5 6.5-5 9-3.5-3 .2-6 1.5-9 3.5zM12 10C8 8.7 4.7 10.2 3.7 13 6.5 11.5 9.2 11 12 10zM12 10c4-1.3 7.3.2 8.3 3-2.8-1.5-5.5-2-8.3-3z"/><path d="M7 21.5h10"/>',
  words: { collect: ['Взять идола', 'Собрать идолов'], gems: 'Идолы', items: 'колбы' },
  pads: [
    { k: 'jump', t: ['jumper'], n: 'Прыжок', keys: ['ArrowUp', 'w', 'ц', ' '], svg: '<path d="M12 3v11M7.5 7.5L12 3l4.5 4.5"/><path d="M5 20.5c0-3 3-4 7-4s7 1 7 4"/>' },
    { k: 'grap', t: ['grap'], n: 'Кошка', keys: ['e', 'у'], svg: '<circle cx="17" cy="5.5" r="2.8"/><path d="M15 7.5L7.5 15"/><path d="M4 12.5c-.6 3.6 2 7.5 6.5 7.5M7.5 15l3.3 3.3M7.5 15l-3 .3"/>' }
  ],
  why: {
    'Машинка наехала на шипы': 'Жмите «Прыжок» за два-три метра до шипов. Перед прыжком нужен разгон.',
    'Камень сбил машинку': 'Камень катится навстречу: подпустите его поближе и прыгайте.',
    'Стрела попала в машинку': 'Стрелы летят на одной высоте: закройте машинку пластиной спереди.',
    'Орех попал в кабину': 'Обезьяна целит прямо в кабину — накройте её пластиной сверху.',
    'Валун догнал': 'Нужна машинка быстрее: большие колёса, меньше лишнего веса.',
    'Машинка упала': 'Держите «Кошка» у края — она зацепится за кольцо. Отпускайте, когда машинку вынесло вперёд и вверх. А подвесной мост проезжайте быстро: верёвки скоро порвутся.',
    'Машинка застряла': 'В болоте и на мху обычные колёса буксуют — поставьте когтистые с моторами.',
    'Собраны не все идолы': 'За идолом надо прыгнуть или долететь на кошке.'
  },
  whyAuto: {
    'Машинка наехала на шипы': 'Датчик «метка» включает прыгун у жёлтой полосы. Прыгает только машинка на колёсах — и не чаще раза в полторы секунды.',
    'Камень сбил машинку': 'Прыгун слушается датчика: «стена» видит камень издалека, «метка» — жёлтую полосу.',
    'Машинка упала': 'Датчик «обрыв» включает кошку у края. Кошка сама отпускает, когда машинку вынесло вперёд.'
  },
  autoTxt(parts) {
    let t = 'Автопилот: моторы крутят вперёд без остановки.';
    if (parts.includes('sensor')) t += ' Прыгун и кошка слушаются датчиков: «метка» видит жёлтую полосу, «обрыв» — край пропасти, «стена» — ступеньку или катящийся камень. Кошка сама отпускает кольцо, когда машинку вынесло вперёд.';
    return t;
  }
};
