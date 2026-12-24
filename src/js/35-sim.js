// ===================== Заезд: физика =====================
// simCreate(уровень, машинка, режим) → S; simStep(S, { gas: -1|0|1, gad: bool }) — шаг 1/60 с.
// Режимы: 'drive' — газ и «штучки» кнопками; 'auto' — моторы всегда вперёд, штучки включаются в зоне-молнии.
// Состояние: S.state = 'run' | 'win' | 'fail', S.why — причина, S.picked — звёздочка собрана.
// Задания: 'flag' — доехать до флага, 'time' — доехать за lv.time секунд, 'cargo' — довезти груз (lv.load: ящик,
// 'glass' — стекло, бьётся от сильного удара, 'ball' — мяч, катится), 'target' — сбить мишень (lv.target — x или список x),
// 'tow' — довезти прицеп за флаг (lv.trailer: { cargo — сколько грузов lv.load на нём, heavy — тяжёлый });
// lv.time у 'tow' — ещё и успеть за столько секунд. Второй мир: 'drop' — сбросить ящик с крюка в корзину (lv.basket — x корзины,
// lv.drops — сколько ящиков нужно, по умолчанию 1).
// Ввод: { gas, gad — ракеты, fan — вентиляторы и винты (держать), drop — сбросить ящик, pop — лопнуть шар (по нажатию) }.
// В автопилоте: ракеты — в зоне lv.zone (нет зоны — сразу), вентиляторы и винты — в зонах lv.zones.fan (нет зон — всегда),
// каждая зона lv.zones.drop — один ящик, каждая зона lv.zones.pop — один шар. Шары лопаются только во втором мире
// (кнопкой, в зоне и о камень потолка или сосульку); первым лопается передний шар, первым сбрасывается передний ящик.
const DT = 1 / 60;
const AUTO_LIMIT = 60;      // автопилот: не дольше минуты
const STUCK_T = 6;          // автопилот: столько секунд без продвижения — «застряла»
const ROOF_T = 3;           // толщина потолка тоннеля
const BALL_R = 0.36;        // мяч-груз

function machineGeom(m) {
  // жёсткие элементы: { k, nodes: [ключи узлов], f: описание формы в клетках }
  const el = [];
  const cab = m.cab;
  el.push({ k: 'cab', nodes: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => nkey(cab[0] + a, cab[1] + b)), f: { box: [cab[0] + 0.5, cab[1] + 0.5, 0.45, 0.45, 0], d: PHYS.cabD } });
  for (const q of m.parts) {
    if (q.t === 'beam') {
      const L = edgeLen(q.a, q.b), ang = Math.atan2(q.b[1] - q.a[1], q.b[0] - q.a[0]);
      el.push({ k: 'beam', q, nodes: edgeNodes(q.a, q.b).map((p) => nkey(p[0], p[1])), f: { box: [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, L / 2 + PHYS.beamW / 2, PHYS.beamW / 2, ang], d: PHYS.beamD } });
    } else if (q.t === 'plate') {
      el.push({ k: 'plate', q, nodes: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => nkey(q.c[0] + a, q.c[1] + b)), f: { box: [q.c[0] + 0.5, q.c[1] + 0.5, 0.48, 0.48, 0], d: PHYS.plateD } });
    } else if (q.t === 'weight') {
      el.push({ k: 'weight', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.3, 0.3, 0], d: PHYS.weightD } });
    } else if (q.t === 'rocket') {
      const dv = ROCKET_DIRS[q.d || 0];
      el.push({ k: 'rocket', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.45, 0.17, Math.atan2(dv[1], dv[0])], d: PHYS.rocketD } });
    } else if (q.t === 'wing') {
      el.push({ k: 'wing', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 1, 0.06, 0], d: PHYS.wingD } });
    } else if (q.t === 'fan') {
      el.push({ k: 'fan', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.3, 0.3, 0], d: PHYS.fanD } });
    } else if (q.t === 'prop') {
      el.push({ k: 'prop', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1] + 0.12, 0.55, 0.05, 0], d: PHYS.fanD } });
    } else if (q.t === 'hook') {
      el.push({ k: 'hook', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1] - 0.1, 0.08, 0.16, 0], d: 1 } });
    } else if (q.t === 'float') {
      el.push({ k: 'float', q, nodes: [nkey(q.p[0], q.p[1])], f: { circle: [q.p[0], q.p[1], PHYS.floatR], d: PHYS.floatD } });
    } else if (q.t === 'jet') {
      const dv = ROCKET_DIRS[q.d || 0];
      el.push({ k: 'jet', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.4, 0.2, Math.atan2(dv[1], dv[0])], d: PHYS.jetD } });
    } else if (q.t === 'tank') {
      el.push({ k: 'tank', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.24, 0.3, 0], d: PHYS.tankD } });
    } else if (q.t === 'sensor') {
      el.push({ k: 'sensor', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.18, 0.18, 0], d: PHYS.sensorD } });
    } else if (q.t === 'winch') {
      el.push({ k: 'winch', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.26, 0.26, 0], d: PHYS.winchD } });
    } else if (q.t === 'magnet') {
      el.push({ k: 'magnet', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.24, 0.24, 0], d: PHYS.magD } });
    } else if (q.t === 'battery') {
      el.push({ k: 'battery', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.2, 0.26, 0], d: PHYS.batD } });
    } else if (q.t === 'claw') {
      el.push({ k: 'claw', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1], 0.14, 0.14, 0], d: PHYS.clawD } });
    } else if (q.t === 'umbrella') {
      el.push({ k: 'umbrella', q, nodes: [nkey(q.p[0], q.p[1])], f: { box: [q.p[0], q.p[1] + 0.9, 0.9, 0.08, 0], d: PHYS.umbD } });
    } else if (PARTS[q.t] && PARTS[q.t].x && !PARTS[q.t].wheel) {   // детали миров с шестого
      const X = PARTS[q.t].x, dv = X.turn ? ROCKET_DIRS[q.d || 0] : [1, 0], y = q.p[1] + (X.dy || 0);
      el.push({ k: q.t, q, x: true, nodes: [nkey(q.p[0], q.p[1])], f: X.r ? { circle: [q.p[0], y, X.r], d: X.d } : { box: [q.p[0], y, X.hb[0], X.hb[1], Math.atan2(dv[1], dv[0])], d: X.d } });
    }
  }
  return el;
}

// opt.cp — начать с чекпойнта (номер в lv.cps) — в испытаниях
function simCreate(lv, m, mode, opt) {
  const pl = planck;
  const X = WX[lv.w], g = lv.w === 3 ? PHYS.moonG : X && X.g ? X.g : PHYS.g;   // на Луне тяжесть втрое слабее
  const world = new pl.World({ gravity: pl.Vec2(0, -g) });
  const tr = buildTrack(lv.tr);
  const S = { lv, m, mode, world, tr, t: 0, state: 'run', why: '', picked: false, bodies: [], wheels: [], springs: [], balloons: [], rockets: [], wings: [], crates: [], glass: new Map(), targets: [], trl: null, star: null, cab: null, best: 0, bestT: 0, zoneOn: false, endT: 0, events: [],
    fans: [], props: [], umbs: [], hooks: [], drops: [], walls: [], debris: [], boxes: [], basket: null, thin: [], shards: [], gates: [], buttons: [], lifts: [], scree: [], cables: [], skis: [], floats: [], floatFx: new Set(), wet: 0, rocks: [], stones: [], geys: [], avs: [], winches: [], anchors: [], canPop: lv.w === 2, zl: {}, inPrev: {},
    g, tq: lv.w === 3 ? PHYS.moonTq : X && X.tq ? X.tq : 1, X, xi: {}, xp: {}, jets: [], legs: [], fuel: 0, hitMax: 0,
    servos: [], sensors: [], sense: false, senseT: 0, presses: [], wgates: [], lasers: [],
    mags: [], charge: 0, chargeMax: 0, pistons: [], claws: [], items: [] };
  S.flagX = lv.flag != null ? lv.flag : tr.endX + 3;

  // земля
  const ground = world.createBody(); S.ground = ground;
  for (const s of tr.segs) ground.createFixture(pl.Chain(s.map((p) => pl.Vec2(p[0], p[1])), false), { friction: PHYS.groundFr, userData: 'ground' });
  // потолки тоннелей — толстые плиты над дорогой
  for (const [x0, x1, y0, y1, T = ROOF_T] of tr.roofs) ground.createFixture(pl.Polygon([pl.Vec2(x0, y0), pl.Vec2(x1, y1), pl.Vec2(x1, y1 + T), pl.Vec2(x0, y0 + T)]), { friction: T > ROOF_T ? 0 : 0.4, userData: 'roof' });   // высокая скала — скользкая: по ней колёсами не вскарабкаться
  // сосульки — треугольники под потолком
  for (const [x, y, len, w] of tr.spikes) ground.createFixture(pl.Polygon([pl.Vec2(x - w / 2, y + 0.05), pl.Vec2(x, y - len), pl.Vec2(x + w / 2, y + 0.05)]), { friction: 0.4, userData: 'roof' });
  // деревянные стены: стоят намертво, пока их не ударят сильно
  for (const [x, y, h, J] of tr.walls) {
    const b = world.createBody({ position: pl.Vec2(x + 0.22, y + h / 2) });
    b.createFixture(pl.Box(0.22, h / 2), { friction: 0.6, userData: 'wall' });
    S.walls.push({ body: b, x, y, h, J: J || PHYS.wallJ, broke: false, hit: 0 });
  }
  if (S.walls.length) world.on('post-solve', (ct, imp) => {
    const fa = ct.getFixtureA(), fb = ct.getFixtureB();
    const wf = fa.getUserData() === 'wall' ? fa : fb.getUserData() === 'wall' ? fb : null;
    if (!wf) return;
    const w = S.walls.find((x) => x.body === wf.getBody()); if (!w || w.broke) return;
    let J = 0; for (let k = 0; k < ct.getManifold().pointCount; k++) J += imp.normalImpulses[k];
    w.hit = Math.max(w.hit, J);
    if (J > w.J) w.broke = true;   // ломаем после шага: во время шага тела трогать нельзя
  });
  // стопки ящиков
  for (const [x, y, n] of tr.boxes) for (let k = 0; k < n; k++) {
    const b = world.createDynamicBody({ position: pl.Vec2(x + 0.4, y + 0.4 + k * 0.8) });
    b.createFixture(pl.Box(0.38, 0.38), { density: 0.35, friction: 0.7, userData: 'box' });
    S.boxes.push(b);
  }
  // тонкий лёд: плита над пропастью; считаем, какой вес на неё давит (post-solve), и ломаем после шага
  for (const [x0, x1, y, M] of tr.thin) {
    const b = world.createBody({ position: pl.Vec2((x0 + x1) / 2, y - PHYS.thinT / 2) });
    b.createFixture(pl.Box((x1 - x0) / 2 + 0.05, PHYS.thinT / 2), { friction: PHYS.thinFr, userData: 'thin' });
    S.thin.push({ body: b, x0, x1, y, M, J: 0, hist: [], load: 0, broke: false });
  }
  if (S.thin.length) world.on('post-solve', (ct, imp) => {
    const fa = ct.getFixtureA(), fb = ct.getFixtureB();
    const f = fa.getUserData() === 'thin' ? fa : fb.getUserData() === 'thin' ? fb : null;
    if (!f) return;
    const th = S.thin.find((x) => x.body === f.getBody()); if (!th) return;
    for (let k = 0; k < ct.getManifold().pointCount; k++) th.J += imp.normalImpulses[k];
  });
  // ворота (в пещере — до потолка) и кнопки: i-я кнопка открывает i-е ворота
  for (const [x, y, h] of tr.gates) {
    const b = world.createKinematicBody({ position: pl.Vec2(x + 0.25, y + h / 2) });
    b.createFixture(pl.Box(0.25, h / 2), { friction: 0.6, userData: 'gate' });
    S.gates.push({ body: b, x, y, h, open: false, rise: 0 });
  }
  for (const [x, y] of tr.buttons) S.buttons.push({ x, y, on: false, t: 0 });
  // подъёмники: площадка во всю ширину шахты, ходит по расписанию или по вызову
  for (const L of tr.lifts) {
    const [x0, x1, y0, y1, P] = L, hw = (x1 - x0) / 2 - 0.05, y = liftY(L, 0);
    const b = world.createKinematicBody({ position: pl.Vec2((x0 + x1) / 2, y - 0.15) });
    b.createFixture(pl.Box(hw, 0.15), { friction: 0.9, userData: 'lift' });
    S.lifts.push({ body: b, L, x0, x1, y0, y1, P, y, st: 'down', t: 0, on: 0 });
  }
  // осыпь: каменные плиты; плита обваливается через T секунд после первого касания
  for (const [x0, x1, y, T, n] of tr.scree) {
    const w = (x1 - x0) / n;
    for (let k = 0; k < n; k++) {
      const b = world.createBody({ position: pl.Vec2(x0 + (k + 0.5) * w, y - 0.25) });
      b.createFixture(pl.Box(w / 2 - 0.02, 0.25), { density: 2, friction: 0.8, userData: 'scree', filterCategoryBits: 0x0020, filterMaskBits: 0xFFDF });   // плиты друг за друга не цепляются
      S.scree.push({ body: b, x: x0 + (k + 0.5) * w, y, hw: w / 2 - 0.02, T, touch: null, fall: false });
    }
  }
  if (S.scree.length) world.on('begin-contact', (ct) => {
    for (const [f, o] of [[ct.getFixtureA(), ct.getFixtureB()], [ct.getFixtureB(), ct.getFixtureA()]]) {
      if (f.getUserData() !== 'scree') continue;
      const u = o.getUserData(); if (u === 'ground' || u === 'scree' || u === 'debris') continue;
      const sc = S.scree.find((x) => x.body === f.getBody()); if (sc && sc.touch === null) sc.touch = S.t;
    }
  });
  // канатные дороги: крюк цепляется к канату (каретка едет по канату)
  for (const cb of tr.cables) S.cables.push({ cb, on: null });
  // камнепад, гейзеры, лавины, якоря
  for (const [x, y, P, s0, H] of tr.rocks) S.rocks.push({ x, y, P, s: s0, H, n: -1 });
  for (const g of tr.geysers) S.geys.push({ g, x: g[0], y: g[1], H: g[4], on: false });
  for (const [x0, x1, v, d] of tr.avs) S.avs.push({ x0, x1, v, d, front: null });
  for (const [x, y, h] of tr.anchors) S.anchors.push({ x, y, h, used: false });
  // Луна: канистры и образцы, парящие платформы, плиты лунотрясения, шлюзы, метеоритный дождь
  S.cans = tr.cans.map(([x, y]) => ({ x, y, got: false }));
  S.gems = tr.gems.map(([x, y]) => ({ x, y, got: false }));
  // платформа и бортик впереди: бортик опущен, только пока платформа стоит у правого края (иначе автопилот съехал бы в пропасть)
  S.ferries = tr.ferries.map((F) => {
    const b = world.createKinematicBody({ position: pl.Vec2(ferryX(F, 0), F[2] - 0.2) });
    b.createFixture(pl.Box(FERRY_W / 2, 0.2), { friction: 0.9, userData: 'ferry' });
    const g = world.createKinematicBody({ position: pl.Vec2(ferryX(F, 0) + FERRY_W / 2 - 0.08, F[2] + 0.35) });
    g.createFixture(pl.Box(0.08, 0.35), { friction: 0.5, userData: 'ferry' });
    return { body: b, gate: g, F, st: 'left', u: 0, on: 0, gy: 1 };
  });
  S.quakes = tr.quakes.map((Q) => {
    const [x0, x1, y, , , n] = Q, w = (x1 - x0) / n, plates = [];
    for (let k = 0; k < n; k++) {
      const b = world.createKinematicBody({ position: pl.Vec2(x0 + (k + 0.5) * w, y - 0.3) });
      b.createFixture(pl.Box(w / 2 - 0.03, 0.3), { friction: 0.8, userData: 'quake' });
      plates.push({ body: b, y0: y - 0.3, k });
    }
    return { Q, plates, on: false };
  });
  S.doors = tr.doors.map(([x, y, T, h]) => {
    ground.createFixture(pl.Box(0.55, 15, pl.Vec2(x + 0.25, y + h + 0.15 + 15), 0), { friction: 0.4, userData: 'roof' });   // стена базы над проёмом
    const b = world.createKinematicBody({ position: pl.Vec2(x + 0.25, y + h / 2) });
    b.createFixture(pl.Box(0.25, h / 2), { friction: 0.6, userData: 'door' });
    return { body: b, x, y, T, h, st: 'shut', t: 0, rise: 0, on: 0 };
  });
  S.mets = tr.mets.map(([x0, x1, P, s0, y]) => ({ x0, x1, P, s: s0, y, n: -1 }));
  // Завод: прессы, ворота с кнопкой на стене, бункеры под решёткой, лазеры, конвейеры
  S.presses = tr.presses.map((Pr) => {
    const h = pressH(Pr, 0), b = world.createKinematicBody({ position: pl.Vec2(Pr[0] + PRESS_W / 2, Pr[1] + h + 0.5) });
    b.createFixture(pl.Box(PRESS_W / 2, 0.5), { friction: 0.6, userData: 'press' });
    return { Pr, body: b, h };
  });
  S.wgates = tr.wgates.map(([x, y, h, hb]) => {
    const b = world.createKinematicBody({ position: pl.Vec2(x + 0.25, y + h / 2) });
    b.createFixture(pl.Box(0.25, h / 2), { friction: 0, userData: 'gate' });   // гладкие: поднимаясь, не тянут за собой стрелу
    return { body: b, x, y, h, hb, open: false, rise: 0 };
  });
  for (const [x0, x1, y, d] of tr.hoppers) {   // решётка держит машинку, груз (категория 0x0040) проваливается сквозь неё в бункер
    ground.createFixture(pl.Box((x1 - x0) / 2, 0.06, pl.Vec2((x0 + x1) / 2, y - 0.06), 0), { friction: PHYS.groundFr, userData: 'grate', filterMaskBits: 0xFFAF });
    ground.createFixture(pl.Box((x1 - x0) / 2, 0.15, pl.Vec2((x0 + x1) / 2, y - d - 0.15), 0), { friction: 0.8, userData: 'hopper' });
  }
  S.lasers = tr.lasers.map((Z) => ({ Z, on: false }));
  // Лаборатория: стальные потолки (плиты), образцы в колбах, зарядки
  for (const [x0, y0, x1, y1, nx, ny, slab] of tr.steel) if (slab) ground.createFixture(pl.Box(Math.hypot(x1 - x0, y1 - y0) / 2, 0.25, pl.Vec2((x0 + x1) / 2 - nx * 0.25, (y0 + y1) / 2 - ny * 0.25), Math.atan2(y1 - y0, x1 - x0)), { friction: PHYS.groundFr, userData: 'steel' });
  for (const [x, gy] of tr.items) {
    const b = world.createDynamicBody({ position: pl.Vec2(x, gy + 0.36) });
    b.createFixture(pl.Box(0.2, 0.35), { density: PHYS.itemD, friction: 0.8, restitution: 0.02, userData: 'item' });
    S.items.push({ body: b, x, held: false });
  }
  S.chargers = tr.chargers.map(([x, y]) => ({ x, y }));
  if (tr.belts.length) world.on('pre-solve', (ct) => {   // лента конвейера: поверхность земли едет со скоростью ленты
    const a = ct.getFixtureA().getUserData(), b = ct.getFixtureB().getUserData();
    if (a !== 'ground' && b !== 'ground') return;
    const wm = ct.getWorldManifold(null); if (!wm || !wm.points || !wm.points.length) return;
    const p = wm.points[0], bt = beltAt(tr, p.x);
    if (bt && Math.abs(p.y - bt[2]) < 0.15) ct.setTangentSpeed(a === 'ground' ? bt[3] : -bt[3]);
  });
  // лунная пыль: скользко
  if (tr.dust.length) world.on('pre-solve', (ct) => {
    const a = ct.getFixtureA().getUserData(), b = ct.getFixtureB().getUserData();
    if (a !== 'ground' && b !== 'ground') return;
    const wm = ct.getWorldManifold(null);
    if (wm && wm.points && wm.points.length && inSpan(tr.dust, wm.points[0].x)) ct.setFriction(PHYS.dustFr);
  });
  // корзина: стенки ловят только сброшенные ящики, машинка проезжает мимо (корзина стоит в стороне от дороги)
  if (lv.basket != null) {
    const gy = groundAt(tr, lv.basket) || 0, b = world.createBody({ position: pl.Vec2(lv.basket, gy) });
    for (const sx of [-1.2, 1.2]) b.createFixture(pl.Box(0.08, 0.45, pl.Vec2(sx, 0.45), 0), { friction: 0.6, userData: 'basket', filterCategoryBits: 0x0008, filterMaskBits: 0x0010 });
    S.basket = { x: lv.basket, y: gy };
  }
  // груз не должен касаться земли
  world.on('begin-contact', (ct) => {
    const fa = ct.getFixtureA(), fb = ct.getFixtureB(), a = fa.getUserData(), b = fb.getUserData();
    if ((a === 'cargo' && b === 'ground') || (a === 'ground' && b === 'cargo')) {
      const x = (a === 'cargo' ? fa : fb).getBody().getPosition().x;
      if (!tr.hoppers.some(([x0, x1]) => x > x0 - 0.5 && x < x1 + 0.5)) S.cargoHit = true;   // стенки бункера — не земля
    }
  });
  // лыжи: по снегу, льду и тонкому льду почти без трения, по камню — туго
  if (m.parts.some((q) => q.t === 'ski')) world.on('pre-solve', (ct) => {
    const fa = ct.getFixtureA(), fb = ct.getFixtureB(), a = fa.getUserData(), b = fb.getUserData();
    if (a !== 'ski' && b !== 'ski') return;
    const o = a === 'ski' ? b : a;
    const wm = ct.getWorldManifold(null), x = wm && wm.points && wm.points.length ? wm.points[0].x : fa.getBody().getPosition().x;
    ct.setFriction(S.braking ? 1 : o === 'thin' || o === 'scree' || ((o === 'ground') && (onSnow(tr, x) || onIce(tr, x))) ? PHYS.skiIce : PHYS.skiFr);
  });
  // стенки шахты подъёмника гладкие: колёса не карабкаются по ним, пока площадка едет
  if (tr.lifts.length) world.on('pre-solve', (ct) => {
    const a = ct.getFixtureA().getUserData(), b = ct.getFixtureB().getUserData();
    if (a !== 'ground' && b !== 'ground') return;
    const wm = ct.getWorldManifold(null); if (!wm || !wm.points || !wm.points.length) return;
    const p = wm.points[0];
    for (const [x0, x1, y0, y1] of tr.lifts) if ((Math.abs(p.x - x1) < 0.12 && p.y < y1 - 0.08) || (Math.abs(p.x - x0) < 0.12 && p.y < y0 - 0.08)) { ct.setFriction(0); return; }
  });
  // лёд: на нём почти нет трения
  if (tr.ice.length) world.on('pre-solve', (ct) => {
    const a = ct.getFixtureA().getUserData(), b = ct.getFixtureB().getUserData();
    if (a !== 'ground' && b !== 'ground') return;
    const wm = ct.getWorldManifold(null);
    if (wm && wm.points && wm.points.length && onIce(tr, wm.points[0].x)) ct.setFriction(PHYS.iceFr);
  });
  // стекло бьётся от сильного удара: скачок скорости больше PHYS.glassDv
  if (lv.load === 'glass') world.on('post-solve', (ct, imp) => {
    for (const f of [ct.getFixtureA(), ct.getFixtureB()]) {
      const bd = f.getBody();
      if (!S.glass.has(bd) || S.broke) continue;
      const J = Math.max(0, ...imp.normalImpulses.slice(0, ct.getManifold().pointCount)), dv = J / bd.getMass();
      if (S.state === 'run') S.glassMax = Math.max(S.glassMax || 0, dv);   // самый сильный удар до финиша (для подбора уровней и тестов)
      if (dv > S.glass.get(bd)) { S.broke = true; S.brokeAt = bd.getPosition().clone(); }
    }
  });

  // машинка: поднимаем так, чтобы самая нижняя точка была чуть над землёй
  const box = machineBox(m);
  S.cpFrom = opt && opt.cp != null ? opt.cp : -1;
  S.cp = S.cpFrom;   // последний пройденный чекпойнт
  const X0 = S.cp >= 0 ? lv.cps[S.cp] : 0;
  let gmax = -Infinity;
  for (let x = X0 + box.x0; x <= X0 + box.x1 + 0.001; x += 0.25) { const g = groundAt(tr, x); if (g !== null) gmax = Math.max(gmax, g); }
  const Y0 = (gmax === -Infinity ? 0 : gmax) + 0.03 - box.y0;
  S.X0 = X0; S.Y0 = Y0;
  const W = (i, j) => pl.Vec2(X0 + i, Y0 + j);
  const MF = { filterGroupIndex: -1 }; // детали машинки друг с другом не сталкиваются

  const el = machineGeom(m);
  const hinges = new Set(m.parts.filter((q) => q.t === 'hinge' || q.t === 'servo').map((q) => nkey(q.p[0], q.p[1])));
  S.hingeSet = new Set(m.parts.filter((q) => q.t === 'hinge').map((q) => nkey(q.p[0], q.p[1])));
  // объединяем жёсткие элементы через общие узлы (кроме узлов с шарниром)
  const par = el.map((_, i) => i);
  const find = (i) => (par[i] === i ? i : (par[i] = find(par[i])));
  const byNode = new Map();
  el.forEach((e, i) => e.nodes.forEach((k) => { if (!byNode.has(k)) byNode.set(k, []); byNode.get(k).push(i); }));
  for (const [k, list] of byNode) if (!hinges.has(k)) for (let i = 1; i < list.length; i++) par[find(list[i])] = find(list[0]);
  const comps = new Map();
  el.forEach((e, i) => { const r = find(i); if (!comps.has(r)) comps.set(r, []); comps.get(r).push(e); });
  const compBody = new Map();
  for (const [r, list] of comps) {
    const body = world.createDynamicBody({ position: W(0, 0), angularDamping: 0.05 });
    const draw = [];
    for (const e of list) {
      if (e.f.circle && e.x) { const [cx, cy, r] = e.f.circle; body.createFixture(pl.Circle(pl.Vec2(cx, cy), r), Object.assign({ density: e.f.d, friction: 0.6, restitution: 0.05, userData: 'm' }, MF)); }
      else if (e.f.circle) { const [cx, cy, r] = e.f.circle; S.floatFx.add(body.createFixture(pl.Circle(pl.Vec2(cx, cy), r), Object.assign({ density: e.f.d, friction: 0.6, restitution: 0.05, userData: 'm' }, MF))); }
      else { const [cx, cy, hx, hy, a] = e.f.box; body.createFixture(pl.Box(hx, hy, pl.Vec2(cx, cy), a), Object.assign({ density: e.f.d, friction: 0.6, restitution: 0.05, userData: 'm' }, MF)); }
      if (e.k === 'float') S.floats.push({ body, q: e.q });
      draw.push(e);
      if (e.k === 'cab') S.cab = body;
      if (e.x) (S.xp[e.k] = S.xp[e.k] || []).push({ body, q: e.q, on: false, lp: pl.Vec2(e.q.p[0], e.q.p[1] + (PARTS[e.k].x.dy || 0)), dir: pl.Vec2(...ROCKET_DIRS[PARTS[e.k].dirs === 2 && e.q.d ? 2 : e.q.d || 0]) });
      if (e.k === 'rocket') S.rockets.push({ body, q: e.q, fuel: PHYS.rocketFuel, on: false, lp: pl.Vec2(e.q.p[0], e.q.p[1]), dir: pl.Vec2(...ROCKET_DIRS[e.q.d || 0]) });
      if (e.k === 'wing') S.wings.push({ body, lp: pl.Vec2(e.q.p[0], e.q.p[1]) });
      if (e.k === 'fan') S.fans.push({ body, q: e.q, on: false, lp: pl.Vec2(e.q.p[0], e.q.p[1]), dir: pl.Vec2(...ROCKET_DIRS[e.q.d || 0]), spin: 0 });
      if (e.k === 'prop') S.props.push({ body, q: e.q, on: false, lp: pl.Vec2(e.q.p[0], e.q.p[1] + 0.12), spin: 0 });
      if (e.k === 'umbrella') S.umbs.push({ body, q: e.q, lp: pl.Vec2(e.q.p[0], e.q.p[1] + 0.9) });
      if (e.k === 'hook') S.hooks.push({ body, q: e.q });
      if (e.k === 'jet') S.jets.push({ body, q: e.q, on: false, lp: pl.Vec2(e.q.p[0], e.q.p[1]), dir: pl.Vec2(...ROCKET_DIRS[e.q.d || 0]) });
      if (e.k === 'tank') S.fuel += PHYS.tankFuel;
      if (e.k === 'sensor') S.sensors.push({ body, q: e.q, lp: pl.Vec2(e.q.p[0], e.q.p[1]), on: false, air: 0 });
      if (e.k === 'magnet') S.mags.push({ body, q: e.q, lp: pl.Vec2(e.q.p[0], e.q.p[1]), on: false, pull: 0 });
      if (e.k === 'battery') S.chargeMax += PHYS.batCharge;
      if (e.k === 'claw') S.claws.push({ body, q: e.q, lp: pl.Vec2(e.q.p[0], e.q.p[1]), joint: null, held: null, relT: -9 });
      if (e.k === 'winch') S.winches.push({ body, q: e.q, lp: pl.Vec2(e.q.p[0], e.q.p[1]), a: null, L: 0, on: false });
    }
    compBody.set(r, body);
    S.bodies.push({ body, draw, area: list.reduce((a, e) => a + (e.f.circle ? Math.PI * e.f.circle[2] ** 2 : 4 * e.f.box[2] * e.f.box[3]), 0) });
  }
  const nodeBodies = (k) => {
    const list = byNode.get(k) || [];
    const out = [];
    for (const i of list) { const b = compBody.get(find(i)); if (!out.includes(b)) out.push(b); }
    return out;
  };
  // шарниры и серво: серво крутит детали узла относительно той, где кабина (d: 0 — против часовой стрелки, 1 — по часовой)
  const cabBody = S.cab;
  for (const k of hinges) {
    const bs = nodeBodies(k);
    const [i, j] = unkey(k);
    const sv = m.parts.find((q) => q.t === 'servo' && nkey(q.p[0], q.p[1]) === k);
    if (!sv) { for (let n = 1; n < bs.length; n++) world.createJoint(pl.RevoluteJoint({ collideConnected: false }, bs[0], bs[n], W(i, j))); continue; }
    if (!bs.length) continue;   // серво в узле, где держаться не за что (конец пружины, пустое место): просто не работает
    const A = bs.includes(cabBody) ? cabBody : bs[0], sg = sv.d ? -1 : 1, joints = [];
    for (const B of bs) if (B !== A) joints.push(world.createJoint(pl.RevoluteJoint({ collideConnected: false, enableLimit: true, lowerAngle: sg > 0 ? -0.02 : -PHYS.servoA, upperAngle: sg > 0 ? PHYS.servoA : 0.02, enableMotor: true, maxMotorTorque: PHYS.servoT, motorSpeed: 0 }, A, B, W(i, j))));
    S.servos.push({ q: sv, sg, joints, host: A, lp: A.getLocalPoint(W(i, j)), on: false });
  }
  // колёса
  const wheelAt = new Map();
  for (const q of m.parts) {
    if (!isWheelT(q.t)) continue;
    const P = PHYS[q.t], r = PARTS[q.t].r, k = nkey(q.p[0], q.p[1]);
    const body = world.createDynamicBody({ position: W(q.p[0], q.p[1]), angularDamping: 0.02 });
    body.createFixture(pl.Circle(r), Object.assign({ density: P.d, friction: P.fr, restitution: 0.08, userData: 'm' }, MF));
    const mo = partAt(m, 'motor', q.p), motor = !!mo;
    const w = { body, q, r, motor, joint: null, P, k, rev: !!(mo && mo.d) };
    const host = nodeBodies(k)[0];
    if (host) w.joint = world.createJoint(pl.RevoluteJoint({ enableMotor: false, maxMotorTorque: P.torque * S.tq, motorSpeed: 0 }, host, body, W(q.p[0], q.p[1])));
    wheelAt.set(k, w);
    S.wheels.push(w);
  }
  // лыжи: отдельная планка на оси в своём узле, качается вслед за склоном (±0,35 рад); только на пружине — подвеска, как у колеса
  for (const q of m.parts) {
    if (q.t !== 'ski') continue;
    const k = nkey(q.p[0], q.p[1]);
    const body = world.createDynamicBody({ position: W(q.p[0], q.p[1]), angularDamping: 2 });
    // полоз — ряд маленьких кругов (гладко проходит стыки плит и изломы склона), нос загнут вверх
    for (let k = 0; k < 6; k++) body.createFixture(pl.Circle(pl.Vec2(-0.68 + k * 0.3, -0.43), 0.08), Object.assign({ density: PHYS.skiD * 3, friction: PHYS.skiFr, restitution: 0.02, userData: 'ski' }, MF));
    body.createFixture(pl.Circle(pl.Vec2(0.98, -0.33), 0.08), Object.assign({ density: PHYS.skiD, friction: PHYS.skiFr, userData: 'ski' }, MF));
    const w = { body, q, r: 0.5, motor: false, joint: null, P: PHYS.wheel, k, ski: true };
    const host = nodeBodies(k)[0];
    if (host) w.joint = world.createJoint(pl.RevoluteJoint({ enableLimit: true, lowerAngle: -0.35, upperAngle: 0.35 }, host, body, W(q.p[0], q.p[1])));
    wheelAt.set(k, w);
    S.skis.push(w);
  }
  // ноги: подошва на стойке с пружиной. Выдвинута (PHYS.legL под узлом — ниже колёс) в полёте, когда работают двигатели и без газа;
  // на газу поджата (PHYS.legIn), чтобы не тормозить о дорогу. Ход пружины — до PHYS.legT вверх от выдвинутой
  for (const q of m.parts) {
    if (q.t !== 'leg') continue;
    const k = nkey(q.p[0], q.p[1]), host = nodeBodies(k)[0], L = PHYS.legL;
    const body = world.createDynamicBody({ position: W(q.p[0], q.p[1] - L), angularDamping: 2 });
    body.createFixture(pl.Box(0.34, 0.07), Object.assign({ density: PHYS.legD, friction: PHYS.legFr, restitution: 0, userData: 'm' }, MF));
    const w = { body, q, r: 0.5, motor: false, joint: null, P: PHYS.wheel, k, leg: true };
    if (host) {
      w.joint = world.createJoint(pl.PrismaticJoint({ enableLimit: true, lowerTranslation: -0.04, upperTranslation: L - PHYS.legIn + PHYS.legT }, host, body, W(q.p[0], q.p[1] - L), pl.Vec2(0, 1)));
      w.ext = 1;
      w.spr = world.createJoint(pl.DistanceJoint({ frequencyHz: PHYS.legHz, dampingRatio: PHYS.legDamp, collideConnected: false }, host, body, W(q.p[0], q.p[1]), W(q.p[0], q.p[1] - L)));
    }
    wheelAt.set(k, w);
    S.legs.push(w);
  }
  // пружины: колесо только на пружине — подвеска (ходит вдоль пружины), иначе — мягкая связь
  const endOf = (p) => { const k = nkey(p[0], p[1]); const b = nodeBodies(k)[0]; if (b) return { body: b }; const w = wheelAt.get(k); return w ? { body: w.body, wheel: w } : null; };
  const springs = m.parts.filter((q) => q.t === 'spring' && q.tw == null);
  springs.sort((a, b) => (endOf(b.a) && endOf(b.a).wheel && !endOf(b.a).wheel.joint ? 1 : 0) + (endOf(b.b) && endOf(b.b).wheel && !endOf(b.b).wheel.joint ? 1 : 0)
    - ((endOf(a.a) && endOf(a.a).wheel && !endOf(a.a).wheel.joint ? 1 : 0) + (endOf(a.b) && endOf(a.b).wheel && !endOf(a.b).wheel.joint ? 1 : 0)));
  for (const q of springs) {
    let A = endOf(q.a), B = endOf(q.b), pa = q.a, pb = q.b;
    if (!A || !B || A.body === B.body) { S.springs.push({ q, joint: null }); continue; }
    if (B.wheel && !B.wheel.joint && !(A.wheel && !A.wheel.joint)) { [A, B] = [B, A]; [pa, pb] = [pb, pa]; }
    if (A.wheel && !A.wheel.joint) {
      // A — свободное колесо: подвеска на пружине
      const ax = pl.Vec2(pa[0] - pb[0], pa[1] - pb[1]); ax.normalize();
      const w = A.wheel;
      w.joint = world.createJoint(pl.WheelJoint({ enableMotor: false, maxMotorTorque: w.P.torque * S.tq, motorSpeed: 0, frequencyHz: PHYS.suspHz, dampingRatio: PHYS.suspDamp }, B.body, w.body, W(pa[0], pa[1]), ax));
      S.springs.push({ q, joint: w.joint, susp: true, a: B.body, b: w.body, la: B.body.getLocalPoint(W(pb[0], pb[1])) });
    } else {
      const j = world.createJoint(pl.DistanceJoint({ frequencyHz: PHYS.springHz, dampingRatio: PHYS.springDamp, collideConnected: false }, A.body, B.body, W(pa[0], pa[1]), W(pb[0], pb[1])));
      S.springs.push({ q, joint: j });
    }
  }
  // поршни: основание держится за деталь в своём первом узле, шток с подушкой на конце ходит вдоль оси (PHYS.pistonX);
  // если во втором узле есть деталь — шток приварен к ней и толкает её
  for (const q of m.parts) {
    if (q.t !== 'piston') continue;
    let A = endOf(q.a), B = endOf(q.b), pa = q.a, pb = q.b;
    if (!A && B) { [A, B] = [B, A]; [pa, pb] = [pb, pa]; }
    if (!A) { S.pistons.push({ q, joint: null }); continue; }
    if (B && B.body === A.body) B = null;
    const L = edgeLen(pa, pb), ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]), ux = (pb[0] - pa[0]) / L, uy = (pb[1] - pa[1]) / L;
    const rod = world.createDynamicBody({ position: W(0, 0), angularDamping: 0.05 });
    // шток — от середины до конца, на конце — подушка
    rod.createFixture(pl.Box(L / 4 + 0.05, 0.07, pl.Vec2(pa[0] + ux * L * 0.75, pa[1] + uy * L * 0.75), ang), Object.assign({ density: PHYS.pistonD, friction: 0.6, userData: 'm' }, MF));
    rod.createFixture(pl.Box(0.08, 0.2, pl.Vec2(pb[0], pb[1]), ang), Object.assign({ density: PHYS.pistonD, friction: 0.9, userData: 'm' }, MF));
    // цилиндр — от основания до середины, на детали основания
    A.body.createFixture(pl.Box(L / 4, 0.14, pl.Vec2(pa[0] + ux * L * 0.25, pa[1] + uy * L * 0.25), ang), Object.assign({ density: PHYS.pistonD, friction: 0.6, userData: 'm' }, MF));
    const joint = world.createJoint(pl.PrismaticJoint({ enableLimit: true, lowerTranslation: 0, upperTranslation: PHYS.pistonX, enableMotor: true, maxMotorForce: PHYS.pistonF, motorSpeed: -PHYS.pistonV, collideConnected: false }, A.body, rod, W(pa[0], pa[1]), pl.Vec2(ux, uy)));
    if (B) world.createJoint(pl.WeldJoint({ collideConnected: false }, rod, B.body, W(pb[0], pb[1])));
    S.pistons.push({ q, joint, rod, A: A.body, la: A.body.getLocalPoint(W(pa[0], pa[1])), lb: rod.getLocalPoint(W(pb[0], pb[1])), on: false });
    S.bodies.push({ body: rod, draw: [], area: L * 0.15 });
  }
  // шары: тянут вверх свой узел
  for (const q of m.parts) {
    if (q.t !== 'balloon') continue;
    const e = endOf(q.p);
    S.balloons.push({ q, ci: S.balloons.length, body: e ? e.body : null, lp: e ? e.body.getLocalPoint(W(q.p[0], q.p[1])) : null, sway: 0, popped: false });
  }

  // крюки: под каждым — ящик на сварке; «Сброс» её отпускает. Сначала сбрасывается передний (больше x, потом выше)
  for (const h of S.hooks) {
    const b = world.createDynamicBody({ position: W(h.q.p[0], h.q.p[1] - 0.6) });
    b.createFixture(pl.Box(0.32, 0.32), { density: PHYS.hookD, friction: 0.8, restitution: 0.05, userData: 'drop', filterGroupIndex: -1 });
    h.crate = b;
    h.joint = world.createJoint(pl.WeldJoint({}, h.body, b, W(h.q.p[0], h.q.p[1] - 0.25)));
    S.drops.push(b);
  }
  S.hooks.sort((a, b) => b.q.p[0] - a.q.p[0] || b.q.p[1] - a.q.p[1]);
  S.popOrder = S.balloons.slice().sort((a, b) => b.q.p[0] - a.q.p[0] || b.q.p[1] - a.q.p[1]);
  // ветер и поток ловят и колёса
  for (const w of S.wheels) w.area = Math.PI * w.r * w.r;
  // прицеп: цепляется к сцепке; без сцепки стоит за машинкой; секции — друг за другом
  const tspec = lv.trailer || null;
  if (tspec) {
    const secs = trailerAt(m, tspec).map((g) => trailerGeom(X0 + g.hx, Y0 + g.hy, Y0 + g.gy, g.len));
    const TF = { filterGroupIndex: -1, userData: 'trl' }, susp = trlSprings(m);
    const T = { secs: [], joint: null, wheels: [] };
    const h = hitchOf(m);
    secs.forEach((tg, si) => {
      const bed = world.createDynamicBody({ position: pl.Vec2(0, 0), angularDamping: 0.05 });
      const box = (cx, cy, hw, hh, a, d) => bed.createFixture(pl.Box(hw, hh, pl.Vec2(cx, cy), a || 0), Object.assign({ density: d, friction: 0.6, restitution: 0.05 }, TF));
      box((tg.x0 + tg.x1) / 2, tg.by, tg.len / 2, TRL.bedT, 0, tspec.heavy ? PHYS.trailer.heavyD : PHYS.trailer.bedD);
      for (const px of [tg.x0 + TRL.postW, tg.x1 - TRL.postW]) box(px, tg.by + TRL.bedT + TRL.post / 2, TRL.postW, TRL.post / 2, 0, 1);
      const [[ax, ay], [bx, by]] = tg.bar;
      box((ax + bx) / 2, (ay + by) / 2, Math.hypot(bx - ax, by - ay) / 2 + 0.08, 0.08, Math.atan2(by - ay, bx - ax), 1);
      const sec = { body: bed, g: tg, wheels: [] };
      tg.wheels.forEach(([wx, wy], wi) => {
        const k = si * 2 + wi;
        const wb = world.createDynamicBody({ position: pl.Vec2(wx, wy), angularDamping: 0.02 });
        wb.createFixture(pl.Circle(TRL.r), Object.assign({ density: PHYS.wheel.d, friction: PHYS.trailer.fr, restitution: 0.08 }, TF));
        // пружина на колесе — подвеска: колесо ходит вверх-вниз
        if (susp.has(k)) world.createJoint(pl.WheelJoint({ frequencyHz: PHYS.trailer.suspHz, dampingRatio: PHYS.trailer.suspDamp }, bed, wb, pl.Vec2(wx, wy), pl.Vec2(0, 1)));
        else world.createJoint(pl.RevoluteJoint({}, bed, wb, pl.Vec2(wx, wy)));
        const w = { body: wb, k, susp: susp.has(k), lx: wx };
        sec.wheels.push(w); T.wheels.push(wb);
      });
      if (si === 0) {
        if (h && h.ok) {
          const host = nodeBodies(nkey(h.p[0], h.p[1]))[0];
          T.joint = world.createJoint(pl.RevoluteJoint({ collideConnected: false }, host, bed, pl.Vec2(tg.hx, tg.hy)));
          S.hitch = { body: host, lp: host.getLocalPoint(pl.Vec2(tg.hx, tg.hy)) };
        }
      } else world.createJoint(pl.RevoluteJoint({ collideConnected: false }, T.secs[si - 1].body, bed, pl.Vec2(tg.hx, tg.hy)));
      // груз на платформе
      for (const cxk of trailerCargoX(tg, tspec.cargo || 0)) {
        const b = world.createDynamicBody({ position: pl.Vec2(cxk, tg.by + TRL.bedT + (lv.load === 'ball' ? BALL_R : 0.38) + 0.02) });
        if (lv.load === 'ball') b.createFixture(pl.Circle(BALL_R), { density: 1, friction: 0.6, restitution: 0.15, userData: 'cargo', filterCategoryBits: 0x0040 });
        else b.createFixture(pl.Box(0.38, 0.38), { density: 0.7, friction: 0.8, restitution: 0.02, userData: 'cargo', filterCategoryBits: 0x0040 });
        if (lv.load === 'glass') { S.glass.set(b, PHYS.glassDv); if (!sec.glass) sec.glass = b; }   // на прицепе стекло бьётся ещё и от тряски платформы (ниже, в simStep)
        S.crates.push(b);
      }
      T.secs.push(sec);
    });
    S.trl = T;
  }
  // сцепка без прицепа (обычный уровень) — просто рисуется на своём месте
  if (!S.hitch) { const h = hitchOf(m); if (h && h.ok) { const host = nodeBodies(nkey(h.p[0], h.p[1]))[0]; S.hitch = { body: host, lp: host.getLocalPoint(W(h.p[0], h.p[1])) }; } }
  // груз — сверху на машинку
  for (const col of lv.cargo || []) {
    const top = topAt(m, col);
    const gy = groundAt(tr, X0 + col + 0.5) || 0;
    const y = top === -Infinity ? gy - Y0 + 0.4 : top + 0.4;
    const b = world.createDynamicBody({ position: W(col + 0.5, y + 0.02) });
    if (lv.load === 'ball') b.createFixture(pl.Circle(BALL_R), { density: 1, friction: 0.6, restitution: 0.15, userData: 'cargo', filterCategoryBits: 0x0040 });
    else b.createFixture(pl.Box(0.38, 0.38), { density: 0.7, friction: 0.8, restitution: 0.02, userData: 'cargo', filterCategoryBits: 0x0040 });
    if (lv.load === 'glass') S.glass.set(b, PHYS.glassDv);
    S.crates.push(b);
  }
  // мишени
  for (const gx of targetsOf(lv)) {
    const gy = groundAt(tr, gx) || 0;
    const b = world.createDynamicBody({ position: pl.Vec2(gx, gy + 1.2) });
    b.createFixture(pl.Box(0.18, 1.2), { density: 0.5, friction: 0.7, userData: 'target' });
    S.targets.push({ body: b, x: gx, y: gy + 1.2 });
  }
  if (lv.star) {
    const gy = groundAt(tr, lv.star[0]);
    S.star = { x: lv.star[0], y: (gy === null ? 0 : gy) + lv.star[1] };
  }
  S.mass = S.bodies.reduce((a, b) => a + b.body.getMass(), 0) + S.wheels.concat(S.skis, S.legs).reduce((a, w) => a + w.body.getMass(), 0);
  // Луна: сильный удар (скачок скорости кабины за шаг больше PHYS.crashDv) — машинка разбилась; пружины и ноги смягчают (в simStep)
  S.charge = S.chargeMax; S.fuel0 = S.fuel;
  S.left = lv.allow ? lv.allow[0] : null;   // бесконечная трасса: секунд до конца
  S.zone = lv.zone || null;
  S.cabLP = pl.Vec2(m.cab[0] + 0.5, m.cab[1] + 0.5);
  S.cabPos = () => S.cab.getWorldPoint(S.cabLP);
  S.startX = S.cabPos().x;
  S.best = S.startX;
  if (X) { for (const id in PARTS) if (PARTS[id].x && !S.xp[id]) S.xp[id] = []; X.create(S); }
  return S;
}

// сели на площадку: кабина над ней, у земли, ровно, машинка почти стоит — 0,8 с подряд
function landed(S) {
  const pd = S.tr.pads[S.lv.pad || 0]; if (!pd) return false;
  const c = S.cabPos(), v = S.cab.getLinearVelocity();
  const ok = c.x > pd[0] + 0.2 && c.x < pd[1] - 0.2 && c.y - pd[2] < 3.5 && Math.abs(Math.atan2(Math.sin(S.cab.getAngle()), Math.cos(S.cab.getAngle()))) < 0.6 && Math.hypot(v.x, v.y) < 0.35;
  // стоять нужно на посадочных ногах: подошва касается площадки
  const legs = S.legs.some((w) => { const p = w.body.getPosition(); if (p.x < pd[0] || p.x > pd[1]) return false; for (let e = w.body.getContactList(); e; e = e.next) if (e.contact.isTouching()) return true; return false; });
  S.landT = ok && legs ? (S.landT || 0) + DT : 0;
  S.noLegT = ok && !legs ? (S.noLegT || 0) + DT : 0;
  return S.landT > 0.8;
}
// площадка шлюза перед закрытой дверью: машинка ждёт
function doorWait(S, cx) { return S.doors.some((d) => cx > d.x - 3.4 && cx < d.x - 0.2 && d.st !== 'open'); }
// Луна за шаг: невесомость и тяжёлые зоны, разгонный рельс, платформы, лунотрясение, шлюзы, метеориты
function moonStep(S) {
  const pl = planck, tr = S.tr, c = S.cabPos();
  if (tr.zerog.length || tr.heavy.length) for (let b = S.world.getBodyList(); b; b = b.getNext()) {
    if (!b.isDynamic()) continue;
    const x = b.getPosition().x;
    if (inSpan(tr.zerog, x)) b.applyForceToCenter(pl.Vec2(0, b.getMass() * S.g), true);
    const h = inSpan(tr.heavy, x); if (h) b.applyForceToCenter(pl.Vec2(0, -b.getMass() * S.g * (h[2] - 1)), true);
  }
  if (tr.rails.length) {
    const rl = inSpan(tr.rails, c.x);
    if (rl && c.y - rl[2] < 2.6) {
      const vx = S.cab.getLinearVelocity().x, k = clamp(5 * (rl[3] - vx), 0, 30);
      if (k > 0) for (const b of S.bodies.map((x) => x.body).concat(S.wheels.map((w) => w.body), S.legs.map((w) => w.body))) b.applyForceToCenter(pl.Vec2(b.getMass() * k, 0), true);
    }
  }
  for (const F of S.ferries) {
    const [x0, x1, y, P] = F.F, a = x0 + FERRY_W / 2 + 0.05, b = x1 - FERRY_W / 2 - 0.05;
    let nx, atR;
    if (P) { nx = ferryX(F.F, S.t + DT); atR = Math.abs(nx - b) < 0.02; }
    else {   // по вызову: заехали и простояли 0,5 с — везёт; у правого края ждёт, пока съедут, и через 1 с возвращается
      const px = F.body.getPosition().x, onIt = c.y - y < 2.5 && c.y > y - 0.5 && S.wheels.concat(S.legs).every((w) => Math.abs(w.body.getPosition().x - px) < FERRY_W / 2);   // все колёса на платформе
      if (F.st === 'left') { F.on = onIt ? F.on + DT : 0; if (F.on > 0.5) { F.st = 'go'; F.u = 0; S.events.push('lift'); } }
      else if (F.st === 'go') { F.u = Math.min(1, F.u + DT / 2.2); if (F.u >= 1) { F.st = 'right'; F.on = 0; } }
      else if (F.st === 'right') { F.on = onIt ? 0 : F.on + DT; if (F.on > 1) { F.st = 'back'; F.u = 0; } }
      else { F.u = Math.min(1, F.u + DT / 2.2); if (F.u >= 1) F.st = 'left'; }
      const e = (1 - Math.cos(Math.PI * F.u)) / 2;
      nx = F.st === 'left' ? a : F.st === 'go' ? a + (b - a) * e : F.st === 'right' ? b : b + (a - b) * e;
      atR = F.st === 'right';
    }
    F.body.setLinearVelocity(pl.Vec2((nx - F.body.getPosition().x) / DT, 0));
    F.gy = clamp(F.gy + (atR ? -3 : 3) * DT, 0, 1);   // бортик: 1 — поднят, 0 — опущен
    const gp = F.gate.getPosition(), gx = nx + FERRY_W / 2 - 0.08, gy = y - 0.4 + 0.75 * F.gy;
    F.gate.setLinearVelocity(pl.Vec2((gx - gp.x) / DT, (gy - gp.y) / DT));
  }
  for (const Q of S.quakes) {
    const on = quakeOn(Q.Q, S.t + DT);
    if (on && !Q.on && Math.abs(c.x - Q.Q[0]) < 30) S.events.push('quake');
    Q.on = on;
    for (const p of Q.plates) {
      const ny = p.y0 + (on ? QUAKE_A * Math.sin((S.t + DT) * 22 + p.k * 1.9) : 0);
      p.body.setLinearVelocity(pl.Vec2(0, (ny - p.body.getPosition().y) / DT));
    }
  }
  for (const d of S.doors) {
    const onPad = c.x > d.x - 3.4 && c.x < d.x - 0.2 && c.y - d.y < 2.5;
    if (d.st === 'shut') { d.on = onPad ? d.on + DT : 0; if (d.on > 0.4) { d.st = 'rise'; S.events.push('door'); } }
    else if (d.st === 'rise') { d.rise = Math.min(d.h + 0.1, d.rise + 3 * DT); if (d.rise >= d.h + 0.1) { d.st = 'open'; d.t = 0; } }
    else if (d.st === 'open') { d.t += DT; if (d.t > d.T) { d.st = 'fall'; S.events.push('door'); } }
    else if (d.st === 'fall') {
      d.rise = Math.max(0, d.rise - 1.6 * DT);
      if (d.rise === 0) { d.st = 'shut'; d.on = 0; }
      // под опускающейся дверью — машинка: проигрыш
      const bottom = d.y + d.rise, parts = S.bodies.map((x) => x.body.getPosition()).concat(S.wheels.map((w) => w.body.getPosition()), [c]);
      if (S.state === 'run' && parts.some((p) => p.x > d.x - 0.7 && p.x < d.x + 1.2 && p.y < bottom + 0.2 && p.y > d.y - 0.5)) S.doorHit = true;
    }
    d.body.setLinearVelocity(pl.Vec2(0, ((d.y + d.h / 2 + d.rise) - d.body.getPosition().y) / DT));
  }
  for (const M of S.mets) {
    const n = Math.floor((S.t - M.s) / M.P);
    if (n > M.n && S.t >= M.s) {
      M.n = n;
      const u = ((n * 0.618 + 0.31) % 1), x = M.x0 + u * (M.x1 - M.x0) + 4.5, gy = groundAt(tr, x - 4.5);
      const b = S.world.createDynamicBody({ position: pl.Vec2(x, (gy === null ? M.y : gy) + 14), bullet: true });
      b.createFixture(pl.Circle(PHYS.metR), { density: PHYS.metD, friction: 0.5, restitution: 0.1, userData: 'rock' });
      b.setLinearVelocity(pl.Vec2(-3.2, -10));
      S.stones.push({ body: b, t0: S.t, met: true });
      if (Math.abs(c.x - x) < 25) S.events.push('meteor');
    }
  }
}
// касается ли машинка точки (канистра, образец, звёздочка)
function touchesPoint(S, x, y) {
  const pl = planck;
  let hit = false;
  S.world.queryAABB(pl.AABB(pl.Vec2(x - 0.45, y - 0.45), pl.Vec2(x + 0.45, y + 0.45)), (f) => {
    if (f.getUserData() !== 'm') return true;
    const xf = f.getBody().getTransform();
    for (const [dx, dy] of [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) if (f.getShape().testPoint(xf, pl.Vec2(x + dx, y + dy))) { hit = true; return false; }
    return true;
  });
  return hit;
}
function simTouchesStar(S) {
  const pl = planck, st = S.star;
  let hit = false;
  S.world.queryAABB(pl.AABB(pl.Vec2(st.x - 0.45, st.y - 0.45), pl.Vec2(st.x + 0.45, st.y + 0.45)), (f) => {
    if (f.getUserData() !== 'm') return true;
    // точная проверка: центр звезды внутри или рядом с формой
    const xf = f.getBody().getTransform();
    for (const [dx, dy] of [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) {
      if (f.getShape().testPoint(xf, pl.Vec2(st.x + dx, st.y + dy))) { hit = true; return false; }
    }
    return true;
  });
  return hit;
}

function simStep(S, inp) {
  if (S.state === 'done') return;
  const pl = planck;
  inp = inp || {};
  let gas = S.mode === 'auto' ? 1 : (inp.gas || 0);
  if (S.state !== 'run') gas = 0; // после финиша газа нет, колёса тормозят (simBrake)
  const cx = S.cabPos().x;
  // штучки
  let gad = false, fan = false, drop = false, pop = false, winch = false, jet = false, servo = false, mag = false, pist = false;
  // датчики: пока сработал хоть один — работают серво и ракеты, крюк сбрасывает ящик (по одному на каждое срабатывание)
  const sense = S.sensors.length > 0 && S.state === 'run' && sensorStep(S);
  const senseUp = sense && !S.sense; S.sense = sense;
  if (S.state === 'run') {
    if (S.mode === 'auto' && S.lv.w >= 4) { gad = sense; servo = sense; pist = sense; drop = senseUp; mag = true; }   // Завод и Лаборатория: датчики; магниты в автопилоте включены всегда
    else if (S.mode === 'auto') {
      if (!S.zoneOn && (!S.zone || (cx >= S.zone[0] && cx <= S.zone[1]))) { S.zoneOn = true; if (S.rockets.length) S.events.push('zone'); }
      gad = S.zoneOn;
      const Z = S.lv.zones || {}, inZ = (z) => z && cx >= z[0] && cx <= z[1];
      fan = !Z.fan || Z.fan.some(inZ);
      jet = !Z.jet || Z.jet.some(inZ);
      winch = true;   // лебёдка в автопилоте цепляется сама, как только якорь впереди в пределах троса
      // зона сброса и зона шаров срабатывают по разу, при въезде
      for (const k of ['drop', 'pop']) (Z[k] || []).forEach((z, i) => { if (inZ(z) && !S.zl[k + i]) { S.zl[k + i] = 1; if (k === 'drop') drop = true; else pop = true; } });
    } else {
      gad = !!inp.gad; fan = !!inp.fan; winch = !!inp.winch; jet = !!inp.jet; servo = !!inp.servo; mag = !!inp.mag; pist = !!inp.pist;
      drop = !!inp.drop && !S.inPrev.drop; pop = !!inp.pop && !S.inPrev.pop;   // по нажатию, а не пока держат
    }
    if (sense) { gad = true; servo = true; pist = true; } if (senseUp) drop = true;
    if (S.X) { S.xi = S.X.ctl(S, inp, S.mode === 'auto', sense, senseUp); if (S.X.keep) drop = !!inp.drop && !S.inPrev.drop; }   // keep — датчики не отпускают груз клешни и крюка
  } else if (S.X) S.xi = {};
  S.servoOn = servo; S.magOn = mag; S.pistOn = pist;
  for (const P of S.pistons) if (P.joint) { P.on = pist; P.joint.setMotorSpeed(pist ? PHYS.pistonV : -PHYS.pistonV); }
  for (const sv of S.servos) {   // серво: к четверти оборота, пока включено, и обратно к нулю
    sv.on = servo;
    const tg = servo ? sv.sg * PHYS.servoA : 0;
    for (const j of sv.joints) j.setMotorSpeed(clamp(7 * (tg - j.getJointAngle()), -PHYS.servoW, PHYS.servoW));
  }
  S.inPrev = { drop: !!inp.drop, pop: !!inp.pop };
  S.fanOn = fan; S.winchOn = winch; S.jetOn = jet && S.fuel > 0;
  if (drop) {
    const h = S.hooks.find((x) => x.joint), cl = !h && S.claws.filter((x) => x.joint).sort((a, b) => b.q.p[0] - a.q.p[0] || b.q.p[1] - a.q.p[1])[0];
    if (cl) {   // отпущенный образец снова сталкивается со всем; решётку бункера проходит, как ящик с крюка
      S.world.destroyJoint(cl.joint); cl.joint = null; cl.relT = S.t; cl.held.relT = S.t; S.events.push('drop');
      for (let f = cl.held.getFixtureList(); f; f = f.getNext()) f.setFilterData({ groupIndex: -1, categoryBits: 0x0050, maskBits: 0xFFFF });
      const it = S.items.find((x) => x.body === cl.held); if (it) { it.held = false; it.rel = S.t; }
    }
    if (h) {   // отпущенный ящик ловит корзина (пока висит — проходит сквозь её стенки, как и машинка)
      S.world.destroyJoint(h.joint); h.joint = null; S.events.push('drop'); h.relT = S.t;
      // корзина ловит (0x0010), решётка бункера пропускает (у неё в маске нет 0x0010 и 0x0040)
      h.crate.getFixtureList().setFilterData({ groupIndex: -1, categoryBits: 0x0050, maskBits: 0xFFFF });
    }
  }
  if (pop && S.canPop) { const b = S.popOrder.find((x) => !x.popped && x.body); if (b) popBalloon(S, b); }
  // автопилот: над посадочной площадкой моторы выключаются и колёса тормозят; на площадке шлюза — ждёт, пока дверь откроется
  if (S.mode === 'auto' && S.state === 'run') {
    const pd = S.lv.task === 'land' && S.tr.pads[S.lv.pad || 0];
    if (pd && cx > pd[0] - 10 && cx <= pd[0] + 0.6) gas = 0.3;   // к площадке подъезжает тихо
    if ((pd && cx > pd[0] + 0.6 && cx < pd[1]) || doorWait(S, cx)) gas = -2;
    if (S.X && S.X.wait && S.X.wait(S, cx)) gas = -2;
    // платформа по вызову: подъезжает тихо (иначе с разгона перевернётся о бортик) и стоит, пока везут
    for (const F of S.ferries || []) if (!F.F[3] && F.st !== 'right' && cx > F.F[0] - 5 && cx < F.F[1]) gas = 0.3;
  }
  if ((S.lv.w === 3 || (S.X && S.X.brake)) && S.mode !== 'auto' && gas === 0 && S.state === 'run') gas = -2;   // на Луне без газа колёса с мотором держат (иначе катится без конца)
  if (S.legs.length) {   // ноги выдвигаются в полёте, на двигателях и без газа (когда машинка почти стоит)
    // в полёте: ни колёса, ни ноги не касаются, и до земли больше 0,6 м (иначе поджатые ноги сразу выдвигались бы снова)
    const air = !S.wheels.concat(S.legs).some((w) => { for (let e = w.body.getContactList(); e; e = e.next) if (e.contact.isTouching()) return true; return false; })
      && S.wheels.every((w) => { const p = w.body.getPosition(), g = groundAt(S.tr, p.x); return g === null || p.y - w.r - g > 0.6; });
    S.airT = air ? (S.airT || 0) + DT : 0;
    const v = S.cab.getLinearVelocity(), slow = Math.abs(v.x) < 1.2;   // на ходу ноги не выдвигаются (подошва зацепилась бы — кувырок)
    S.legOn = S.jetOn || (gas <= 0 && slow) || S.airT > 0.25 ? 0 : (S.legOn || 0) + DT;   // после посадки ноги держат ещё 0,6 с — смягчают удар
    const out = S.legOn < 0.6;
    for (const w of S.legs) if (w.spr) {
      w.ext = clamp(w.ext + (out ? 1 : -1) * DT / 0.35, 0, 1);
      w.spr.setLength(PHYS.legIn + (PHYS.legL - PHYS.legIn) * w.ext);
    }
  }
  for (const w of S.wheels) {
    if (!w.motor || !w.joint) continue;
    const dark = S.tr.shade.length && inSpan(S.tr.shade, w.body.getPosition().x);   // лунная ночь: в тени мотор не крутит
    w.joint.enableMotor(gas !== 0 && !dark);
    w.joint.setMotorSpeed((gas === -2 ? 0 : gas > 0 ? -w.P.speed * Math.min(1, gas) : gas < 0 ? w.P.speed * 0.6 : 0) * (w.rev ? -1 : 1) * (S.gup ? -1 : 1));
  }
  for (const r of S.rockets) {
    r.on = gad && r.fuel > 0;
    if (!r.on) continue;
    r.fuel = Math.max(0, r.fuel - DT);
    const f = r.body.getWorldVector(r.dir);
    r.body.applyForce(pl.Vec2(f.x * PHYS.rocketF, f.y * PHYS.rocketF), r.body.getWorldPoint(r.lp), true);
  }
  // двигатели: толкают, пока включены и есть топливо (общее на все)
  let burn = 0;
  for (const j of S.jets) {
    j.on = S.jetOn; if (!j.on) continue;
    burn += PHYS.jetBurn * DT;
    const f = j.body.getWorldVector(j.dir);
    j.body.applyForce(pl.Vec2(f.x * PHYS.jetF, f.y * PHYS.jetF), j.body.getWorldPoint(j.lp), true);
  }
  if (burn) {
    S.fuel = Math.max(0, S.fuel - burn);
    // двигатели держат машинку ровно (как маневровые сопла): вращение гасится, наклон выправляется
    for (const x of S.bodies) {
      const B = x.body, a = Math.atan2(Math.sin(B.getAngle()), Math.cos(B.getAngle())), w = B.getAngularVelocity();
      B.setAngularVelocity(w + (-a * PHYS.jetLevel - w) * 0.12);
    }
  }
  for (const b of S.balloons) if (b.body && !b.popped) {
    const wp = b.body.getWorldPoint(b.lp);
    let f = PHYS.balloonF;
    if (S.lv.w === 2) { const g = groundAt(S.tr, wp.x); f *= clamp((PHYS.balloonH + 2 - (wp.y - (g === null ? S.tr.lo : g))) / 2, 0, 1); }   // во втором мире выше balloonH над землёй шары слабеют
    b.body.applyForce(pl.Vec2(0, f), wp, true);
  }
  // вентиляторы толкают в свою сторону, винты тянут вверх (слабее, если машинка накренилась)
  for (const f of S.fans) {
    f.on = fan; if (!fan) continue;
    const d = f.body.getWorldVector(f.dir);
    f.body.applyForce(pl.Vec2(d.x * PHYS.fanF, d.y * PHYS.fanF), f.body.getWorldPoint(f.lp), true);
  }
  for (const p of S.props) {
    p.on = fan; if (!fan) continue;
    const up = p.body.getWorldVector(pl.Vec2(0, 1)), at = p.body.getWorldPoint(p.lp);
    // высоко над землёй винт тянет слабее: выше PHYS.propH метров — меньше, ещё на 2 м выше — совсем не тянет
    let gy = groundAt(S.tr, at.x); if (gy === null) gy = Math.max(groundAt(S.tr, at.x - 4) ?? S.tr.lo, groundAt(S.tr, at.x + 4) ?? S.tr.lo);
    const k = Math.max(0, up.y) * clamp((PHYS.propH + 2 - (at.y - gy)) / 2, 0, 1);
    const vy = p.body.getLinearVelocityFromWorldPoint(at).y;   // винт гасит качание вверх-вниз: так машинка зависает, а не прыгает
    p.body.applyForce(pl.Vec2(0, PHYS.propF * k - PHYS.propDamp * vy), at, true);
    // и выравнивает машинку (как гироскоп у квадрокоптера), иначе от толчка вентилятора она кувыркается
    const ang = Math.atan2(Math.sin(p.body.getAngle()), Math.cos(p.body.getAngle()));
    p.body.applyTorque(-PHYS.propLevel * ang - PHYS.propLevel * 0.4 * p.body.getAngularVelocity(), true);
  }
  // зонт: падает — тормозит, сбоку чуть гасит скорость
  for (const u of S.umbs) {
    const p = u.body.getWorldPoint(u.lp), v = u.body.getLinearVelocityFromWorldPoint(p);
    const fy = v.y < 0 ? PHYS.umbK * v.y * v.y : 0;
    u.body.applyForce(pl.Vec2(-0.08 * PHYS.umbK * v.x * Math.abs(v.x), fy), p, true);
    if (v.y < -1) u.body.applyTorque(-PHYS.umbLevel * u.body.getAngle() - PHYS.umbLevel * 0.4 * u.body.getAngularVelocity(), true);   // и держит машинку ровно — садится на колёса
  }
  // ветер и восходящий поток: сила по площади деталей; шары и зонт ловят их сильнее
  if (S.tr.winds.length) {
    const blow = (body, pt, area) => { const [fx, fy] = windAt(S.tr, pt.x, pt.y, S.t); if (fx || fy) body.applyForce(pl.Vec2(fx * area, fy * area), pt, true); };
    for (const b of S.bodies) blow(b.body, b.body.getWorldCenter(), b.area);
    for (const w of S.wheels) blow(w.body, w.body.getWorldCenter(), w.area);
    for (const b of S.balloons) if (b.body && !b.popped) blow(b.body, b.body.getWorldPoint(b.lp), PHYS.windBalloon);
    for (const u of S.umbs) blow(u.body, u.body.getWorldPoint(u.lp), PHYS.umbA);
  }
  for (const w of S.wings) {
    const p = w.body.getWorldPoint(w.lp), v = w.body.getLinearVelocityFromWorldPoint(p);
    const ax = w.body.getWorldVector(pl.Vec2(1, 0)), up = w.body.getWorldVector(pl.Vec2(0, 1));
    const fwd = v.x * ax.x + v.y * ax.y;
    const lift = fwd > 0 ? PHYS.wingK * fwd * fwd * clamp(1 - Math.abs(v.x * up.x + v.y * up.y) / (Math.abs(fwd) + 1), 0, 1) : 0;
    const sp = Math.hypot(v.x, v.y), drag = PHYS.wingDrag * sp;
    w.body.applyForce(pl.Vec2(up.x * lift - v.x * drag, up.y * lift - v.y * drag), p, true);
  }
  // глубокий снег: колесо, которое катится по снегу, вязнет — чем меньше колесо, тем сильнее
  if (S.tr.snow.length) for (const w of S.wheels) {
    const p = w.body.getPosition();
    if (!onSnow(S.tr, p.x)) continue;
    const g = groundAt(S.tr, p.x); if (g === null || p.y - w.r - g > 0.15) continue;
    const vx = w.body.getLinearVelocity().x, k = Math.pow(w.r, -PHYS.snowP);
    w.body.applyForceToCenter(pl.Vec2(-k * (PHYS.snowF0 * clamp(vx / 0.25, -1, 1) + PHYS.snowK * vx), 0), true);
  }
  // лыжи в снегу и на льду: лёгкое сопротивление (иначе с вентилятором разгоняются без предела)
  for (const w of S.skis) {
    const p = w.body.getPosition();
    if (!onSnow(S.tr, p.x) && !onIce(S.tr, p.x)) continue;
    const g = groundAt(S.tr, p.x); if (g === null || p.y - 0.5 - g > 0.15) continue;
    w.body.applyForceToCenter(pl.Vec2(-PHYS.skiK * w.body.getLinearVelocity().x, 0), true);
  }
  for (const th of S.thin) th.J = 0;
  if (S.lifts.length) liftStep(S);
  if (S.tr.lakes.length) waterStep(S, gas);
  for (const c of S.cables) if (c.on) {   // каретка на канате: трение
    const v = c.on.tro.getLinearVelocity();
    c.on.tro.applyForceToCenter(pl.Vec2(-v.x * PHYS.cableDrag * S.mass, -v.y * PHYS.cableDrag * S.mass), true);
  }
  if (S.rocks.length || S.mets.length) rockStep(S);
  if (S.geys.length) geyserStep(S);
  if (S.winches.length) winchStep(S, winch);
  if (S.lv.w >= 3) moonStep(S);
  if (S.presses.length || S.wgates.length || S.lasers.length) factoryStep(S);
  if (S.mags.length || S.claws.length) labStep(S, mag);
  if (S.X) S.X.step(S, gas);
  if (S.braking) for (const body of S.bodies.map((b) => b.body).concat(S.trl ? S.trl.secs.map((x) => x.body) : [])) {   // после финиша: в воздухе тоже гасим скорость вперёд (шары, крылья)
    const v = body.getLinearVelocity();
    body.applyForceToCenter(pl.Vec2(-v.x * body.getMass() * PHYS.brakeAir * (S.lv.w === 3 ? 2.5 : 1), 0), true);   // на Луне колёса держат слабее
  }
  const v0 = S.lv.w === 3 ? S.cab.getLinearVelocity().clone() : null;
  S.world.step(DT, 8, 3);
  S.t += DT;
  if (v0) {   // Луна: скачок скорости кабины за шаг (без тяжести) — сила удара
    const v1 = S.cab.getLinearVelocity(), dv = Math.hypot(v1.x - v0.x, v1.y - v0.y + S.g * DT);
    if (S.state === 'run') S.hitMax = Math.max(S.hitMax, dv);
    if (dv > PHYS.crashDv) S.crash = true;
  }
  for (const h of S.hooks) if (!h.joint) { const v = h.crate.getLinearVelocity(); h.rest = Math.hypot(v.x, v.y) < 0.15 ? (h.rest || 0) + DT : 0; }
  // осыпь: плиты, которых коснулись T секунд назад, падают
  for (const sc of S.scree) if (!sc.fall && sc.touch !== null && S.t - sc.touch > sc.T) {
    sc.fall = true; sc.body.setDynamic(); sc.body.setLinearVelocity(planck.Vec2(0, -0.5)); sc.body.setAngularVelocity((sc.x * 7) % 2 > 1 ? 0.8 : -0.8); S.events.push('crumble');
  }
  if (S.cables.length) cableStep(S);
  if (S.X && S.X.after) S.X.after(S);
  // лавина: сходит, когда кабина въехала на участок, и катится, пока не дойдёт до его конца
  for (const a of S.avs) {
    if (a.front === null) { if (S.state === 'run' && S.cabPos().x > a.x0) { a.front = a.x0 - a.d; a.t0 = S.t; S.events.push('avalanche'); } continue; }
    if (a.front < a.x1) a.front = Math.min(a.x1, a.front + a.v * DT);
  }
  // сломанные стены — на доски
  for (const w of S.walls) if (w.broke && w.body) wallBreak(S, w);
  // тонкий лёд: средний вес за 0,25 с больше порога — трескается
  for (const th of S.thin) if (!th.broke) {
    th.hist.push(th.J / DT / S.g); if (th.hist.length > 15) th.hist.shift();
    th.load = th.hist.reduce((a, v) => a + v, 0) / 15;
    S.thinMax = Math.max(S.thinMax || 0, th.load / th.M);   // для подбора уровней и тестов
    if (th.load > th.M) thinBreak(S, th);
  }
  // кнопки: на них лежит ящик — ворота с тем же номером поднимаются и больше не закрываются
  S.buttons.forEach((bt, i) => {
    if (bt.on) return;
    const free = S.hooks.filter((h) => !h.joint).map((h) => h.crate).concat(S.boxes);
    const hit = free.some((b) => { const p = b.getPosition(); return Math.abs(p.x - bt.x) < 1.2 && p.y > bt.y - 0.2 && p.y < bt.y + 0.9; });
    bt.t = hit ? bt.t + DT : 0;
    if (bt.t > 0.05) { bt.on = true; S.events.push('click'); const g = S.gates[i]; if (g) { g.open = true; S.events.push('gate'); } }
  });
  for (const g of S.gates) {
    if (!g.open || g.rise >= g.h + 0.1) { g.body.setLinearVelocity(planck.Vec2(0, 0)); continue; }
    g.rise += PHYS.gateV * DT; g.body.setLinearVelocity(planck.Vec2(0, PHYS.gateV));
  }
  // шар лопается о камень потолка и сосульки
  if (S.canPop && (S.tr.roofs.length || S.tr.spikes.length)) for (const b of S.balloons) if (b.body && !b.popped && balloonHitsRock(S, b)) popBalloon(S, b);

  // звёздочка
  if (S.star && !S.picked && S.state !== 'fail' && simTouchesStar(S)) { S.picked = true; S.events.push('star'); }
  // канистры и образцы: коснулись — взяли
  for (const k of S.cans) if (!k.got && S.state === 'run' && touchesPoint(S, k.x, k.y)) { k.got = true; S.fuel += PHYS.canFuel; S.events.push('fuel'); }
  for (const k of S.gems) if (!k.got && S.state === 'run' && touchesPoint(S, k.x, k.y)) { k.got = true; S.events.push('gem'); }
  for (const k of S.chargers) if (S.state === 'run' && S.charge < S.chargeMax - 0.3 && touchesPoint(S, k.x, k.y)) { S.charge = S.chargeMax; S.events.push('charge'); }

  const c = S.cabPos(), lv0 = S.lv;
  if (S.tr.lakes.length) { const wy = waterAt(S.tr, c.x); S.wet = wy !== null && c.y < wy - 0.3 ? S.wet + DT : 0; }
  // стекло на прицепе бьётся от тряски платформы: скачки её вертикальной скорости за 3 шага в сумме больше PHYS.trailer.jolt.
  // Колёса прицепа на пружинах тряску гасят (так стекло считается по платформе, а не по случайным подскокам самого стекла)
  if (S.trl && S.lv.load === 'glass') for (const sec of S.trl.secs) {
    if (!sec.glass) continue;
    const vy = sec.body.getLinearVelocity().y;
    sec.jh = (sec.jh || []).concat(sec.jv == null ? 0 : Math.abs(vy - sec.jv)).slice(-3); sec.jv = vy;
    const j = sec.jh[0] + (sec.jh[1] || 0) + (sec.jh[2] || 0);
    if (S.state === 'run') { S.joltMax = Math.max(S.joltMax || 0, j); if (j > PHYS.trailer.jolt && !S.broke) { S.broke = true; S.brokeAt = sec.glass.getPosition().clone(); } }
  }
  if (lv0.cps && S.state === 'run') cpStep(S, c);
  if (S.state === 'run') {
    if (c.x > S.best + 0.25) { S.best = c.x; S.bestT = S.t; }
    const lv = S.lv;
    let win = false;
    if (lv.task === 'cargo') win = S.crates.length > 0 && S.crates.every((b) => b.getPosition().x >= S.flagX);
    else if (lv.task === 'target') win = S.targets.length > 0 && S.targets.every(targetDown);
    else if (lv.task === 'drop') win = dropIn(S) >= (lv.drops || 1);
    else if (lv.task === 'land') win = landed(S);
    else if (lv.task === 'dump') {   // fill — в каждом бункере хотя бы по ящику
      const all = dumpCrates(S);
      win = all.length > 0 && all.every((b) => inHopper(S, b) && b.getLinearVelocity().length() < 0.3)
        && (!lv.fill || S.tr.hoppers.every((h) => all.some((b) => { const x = b.getPosition().x; return x > h[0] && x < h[1]; })));
    }
    else if (lv.task === 'bring') win = S.items.length > 0 && S.items.every((it) => it.body.getPosition().x >= S.flagX) && c.x >= S.flagX && nearGround(S, c);
    else if (lv.task === 'collect') win = S.gems.every((k) => k.got) && c.x >= S.flagX && nearGround(S, c);
    else if (S.X && S.X.goal && S.X.goal[lv.task]) win = S.X.goal[lv.task](S) && c.x >= S.flagX && nearGround(S, c);
    else if (lv.task === 'tow') win = !!S.trl && S.trl.joint && trailerRear(S) >= S.flagX && S.crates.every((b) => b.getPosition().x >= S.flagX);
    else win = c.x >= S.flagX && (S.lv.w < 2 || nearGround(S, c));   // во втором и третьем мире пролететь высоко над флагом мало — надо приземлиться
    if (lv.time && S.t > lv.time) win = false;
    const xf = S.X && !win ? S.X.fail(S, c) : null;
    if (win) { S.state = 'win'; S.endT = S.t; S.events.push('win'); simBrake(S); }
    else if (xf) fail(S, xf);
    else if (c.y < (lv.cps ? killAt(S, c.x) : S.tr.killY)) fail(S, 'Машинка упала');
    else if (S.left !== null && S.left <= 0) fail(S, 'Время вышло');
    else if (S.crash) fail(S, 'Слишком жёсткий удар — машинка разбилась');
    else if (S.metHit) fail(S, 'Метеорит попал в кабину');
    else if (S.pressHit) fail(S, 'Пресс опустился на машинку');
    else if (S.laserHit) fail(S, S.laserHit === 'cargo' ? 'Лазер задел груз' : 'Лазер задел машинку');
    else if (lv.task === 'dump' && S.cargoHit) fail(S, 'Груз упал мимо бункера');
    else if (lv.task === 'dump' && lv.fill && c.x > S.tr.hoppers[S.tr.hoppers.length - 1][1] + 12) fail(S, 'Не в каждом бункере есть ящик');
    else if (lv.task === 'dump' && S.tr.hoppers.length && c.x > S.tr.hoppers[S.tr.hoppers.length - 1][1] + 8 && dumpCrates(S).some((b) => !inHopper(S, b) && b.getPosition().x > S.tr.hoppers[S.tr.hoppers.length - 1][1])) fail(S, 'Груз не попал в бункер');
    else if (lv.task === 'dump' && S.hooks.some((h) => !h.joint && S.t - h.relT > 1 && !inHopper(S, h.crate) && h.crate.getLinearVelocity().length() < 0.3)) fail(S, 'Ящик упал мимо бункера');
    else if (lv.task === 'dump' && S.items.some((it) => it.rel != null && !it.held && S.t - it.rel > 1 && !inHopper(S, it.body) && it.body.getLinearVelocity().length() < 0.3)) fail(S, 'Колба упала мимо бункера');
    else if (S.doorHit) fail(S, 'Шлюз закрылся');
    else if (S.items.some((it) => it.body.getPosition().y < S.tr.killY + 4)) fail(S, 'Колба упала в пропасть');
    else if (lv.task === 'bring' && c.x > S.flagX + 6 && !S.items.every((it) => it.body.getPosition().x >= S.flagX)) fail(S, 'Колба осталась позади');
    else if (lv.task === 'collect' && c.x > S.flagX + 1 && !S.gems.every((k) => k.got)) fail(S, 'Собраны не все образцы');
    else if (lv.task === 'land' && c.x > S.tr.pads[lv.pad || 0][1] + 6) fail(S, 'Пролетели площадку');
    else if (lv.task === 'land' && S.noLegT > 1.5) fail(S, 'Садиться нужно на посадочные ноги');
    else if (S.wet > PHYS.drownT) fail(S, 'Машинка утонула');
    else if (S.lifts.length && inShaft(S)) fail(S, 'Машинка провалилась в шахту подъёмника');
    else if (S.rockHit) fail(S, 'Камень попал в кабину');
    else if (S.avs.some((a) => a.front !== null && a.front < a.x1 && a.front > c.x - PHYS.avKill)) fail(S, 'Лавина догнала');
    else if (lv.w > 1 && (!lv.task || lv.task === 'flag') && c.x > S.flagX + 8) fail(S, 'Пролетели флаг — надо приземлиться');
    else if (S.broke) fail(S, 'Стекло разбилось');
    else if (S.cargoHit) fail(S, lv.load === 'ball' ? 'Мяч упал на землю' : lv.load === 'glass' ? 'Стекло упало на землю' : 'Груз упал на землю');
    else if (lv.time && S.t > lv.time) fail(S, 'Не успели');
    else if (S.trl && S.trl.secs.some((x) => Math.abs(x.body.getAngle()) > 1.6)) fail(S, 'Прицеп перевернулся');
    else if (lv.task === 'tow' && S.trl && !S.trl.joint && c.x > S.flagX) fail(S, 'Прицеп остался на старте — нужна сцепка');
    else if (lv.task === 'drop' && dropLost(S)) fail(S, S.drops.length < (lv.drops || 1) ? 'Нужен крюк с ящиком' : 'Ящик не попал в корзину');
    else if (S.mode === 'auto' && S.t - S.bestT > STUCK_T) fail(S, 'Машинка застряла');
    else if (S.mode === 'auto' && S.t > AUTO_LIMIT) fail(S, 'Время вышло');
  } else if ((S.state === 'win' || S.state === 'fail') && S.t - S.endT > 1.6) S.state = S.state === 'win' ? 'won' : 'failed';
}
// груз в бункере: ниже решётки, между стенками
// груз задания «высыпать»: ящики в кузове и ящики на крюках
function dumpCrates(S) { return S.crates.concat(S.hooks.map((h) => h.crate), S.items.map((it) => it.body)); }
function inHopper(S, b) { const p = b.getPosition(); return S.tr.hoppers.some(([x0, x1, y]) => p.x > x0 && p.x < x1 && p.y < y - 0.3); }
// датчики: обновить каждый, вернуть — сработал ли хоть один
function sensorStep(S) {
  const pl = planck, w = S.world, solid = (f) => { const u = f.getUserData(); return f.getFilterMaskBits() !== 0 && u !== 'm' && u !== 'cargo' && u !== 'drop' && u !== 'trl' && u !== 'trolley' && u !== 'ski' && u !== 'debris' && u !== 'grate' && u !== 'basket' && u !== 'item'; };
  // в полёте: ни одно колесо (лыжа, нога) не касается земли
  const touch = S.wheels.concat(S.skis, S.legs).some((x) => { for (let e = x.body.getContactList(); e; e = e.next) if (e.contact.isTouching()) return true; return false; });
  S.airT = touch ? 0 : (S.airT || 0) + DT;
  let any = false;
  for (const z of S.sensors) {
    const p = z.body.getWorldPoint(z.lp), f = z.body.getWorldVector(pl.Vec2(1, 0)), k = z.q.d || 0;
    let on = false;
    const ray = (a, b, hitOn) => { let hit = false; w.rayCast(a, b, (fx, pt, n, fr) => { if (!solid(fx)) return -1; hit = true; return 0; }); return hitOn ? hit : !hit; };
    if (k === 0) on = ray(p, pl.Vec2(p.x + f.x * PHYS.sensorL, p.y + f.y * PHYS.sensorL), true) || !!(S.X && S.X.see && S.X.see(S, p, f));
    else if (k === 1) { const q = pl.Vec2(p.x + f.x * 0.8, p.y + f.y * 0.8); on = ray(q, pl.Vec2(q.x, q.y - PHYS.cliffL), false); }
    else if (k === 2) on = S.airT > PHYS.airT;
    else on = !!inSpan(S.tr.marks, p.x);
    if (on) z.hold = S.t + PHYS.sensorHold; else if (S.t < (z.hold || 0)) on = true;   // сработал — держит ещё sensorHold секунд
    z.on = on; if (on) any = true;
  }
  return any;
}
// Завод за шаг: прессы, ворота с кнопкой на стене, лазеры
function factoryStep(S) {
  const pl = planck;
  // какая деталь машинки (или груз) задевает полосу x0…x1, y0…y1: проверяем точки полосы через 0,1 м
  const hits = (x0, y0, x1, y1) => {
    let r = null;
    S.world.queryAABB(pl.AABB(pl.Vec2(x0, y0), pl.Vec2(x1, y1)), (f) => {
      const u = f.getUserData(); if (u !== 'm' && u !== 'cargo' && u !== 'ski' && u !== 'trl') return true;   // прицеп — как машинка
      const xf = f.getBody().getTransform();
      for (let x = x0; x <= x1 + 1e-6; x += Math.max(0.05, Math.min(0.1, x1 - x0))) for (let y = y0; y <= y1 + 1e-6; y += Math.max(0.05, Math.min(0.1, y1 - y0))) if (f.getShape().testPoint(xf, pl.Vec2(x, y))) { r = u === 'cargo' ? 'cargo' : 'm'; return false; }
      return true;
    });
    return r;
  };
  for (const P of S.presses) {
    const [x, y] = P.Pr, h = pressH(P.Pr, S.t + DT);
    if (h < P.h - 1e-4 && S.state === 'run' && hits(x + 0.1, y + h - 0.05, x + PRESS_W - 0.1, y + h + 0.1)) S.pressHit = true;   // опускается на машинку
    if (h < P.h - 0.5 && P.h >= P.Pr[4] - 0.01 && Math.abs(S.cabPos().x - x) < 25) S.events.push('press');
    P.h = h;
    P.body.setLinearVelocity(pl.Vec2(0, (y + h + 0.5 - P.body.getPosition().y) / DT));
  }
  for (const g of S.wgates) {
    if (!g.open && S.state === 'run' && touchesPoint(S, g.x - PHYS.btnDX, g.y + g.hb)) { g.open = true; S.events.push('click'); S.events.push('gate'); }
    if (!g.open || g.rise >= g.h + 0.1) { g.body.setLinearVelocity(pl.Vec2(0, 0)); continue; }
    g.rise += PHYS.wgateV * DT; g.body.setLinearVelocity(pl.Vec2(0, PHYS.wgateV));
  }
  for (const L of S.lasers) {
    const [x, y, , , h] = L.Z, on = laserOn(L.Z, S.t);
    if (on && !L.on && Math.abs(S.cabPos().x - x) < 25) S.events.push('laser');
    L.on = on;
    if (on && S.state === 'run' && !S.laserHit) { const r = hits(x - 0.04, y + 0.05, x + 0.04, y + h); if (r) S.laserHit = r; }
  }
}
// Лаборатория за шаг: магниты (сталь и поле, заряд батарей) и клешни
function steelNear(tr, x, y) {   // ближайшая точка стали с той стороны, куда смотрит её поверхность: { d, x, y } или null
  let best = null;
  for (const [ax, ay, bx, by, nx, ny] of tr.steel) {
    const L2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = L2 ? clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2, 0, 1) : 0;
    const px = ax + t * (bx - ax), py = ay + t * (by - ay), d = Math.hypot(x - px, y - py);
    if ((x - px) * nx + (y - py) * ny < -0.05) continue;   // магнит за сталью — не тянет
    if (!best || d < best.d) best = { d, x: px, y: py };
  }
  return best;
}
function labStep(S, on) {
  const pl = planck, tr = S.tr;
  let used = 0;
  for (const M of S.mags) {
    M.on = on && S.charge > 0; M.pull = 0;
    if (!M.on) continue;
    const p = M.body.getWorldPoint(M.lp);
    let fx = 0, fy = 0;
    const st = steelNear(tr, p.x, p.y);
    if (st && st.d < PHYS.magR) {
      const k = PHYS.magF * (1 - st.d / PHYS.magR) ** 0.7, d = Math.max(st.d, 0.01);
      fx += (st.x - p.x) / d * k; fy += (st.y - p.y) / d * k;
    }
    const F = inSpan(tr.fields, p.x);
    if (F && p.y > F[2] - 1 && p.y < F[3]) fy += PHYS.fieldF * clamp((F[3] - p.y) / PHYS.fieldTop, 0, 1);
    if (fx || fy) { M.body.applyForce(pl.Vec2(fx, fy), p, true); M.pull = Math.hypot(fx, fy); used++; }
  }
  if (used && S.state === 'run') S.charge = Math.max(0, S.charge - used * DT);
  // клешни хватают образец, ящик или груз ближе PHYS.clawR (после «Сброса» — не раньше чем через 0,8 с) и поднимают к себе
  for (const C of S.claws) {
    if (C.joint || S.t - C.relT < 0.8) continue;
    const p = C.body.getWorldPoint(C.lp), R = PHYS.clawR;
    let got = null, gd = R;
    S.world.queryAABB(pl.AABB(pl.Vec2(p.x - R, p.y - R), pl.Vec2(p.x + R, p.y + R)), (f) => {
      const u = f.getUserData(); if (u !== 'item' && u !== 'box' && u !== 'cargo') return true;
      const b = f.getBody(); if (S.claws.some((x) => x.held === b && x.joint) || (b.relT != null && S.t - b.relT < 1)) return true;   // только что отпущенный не ловится снова
      const bb = f.getAABB(0), dx = Math.max(bb.lowerBound.x - p.x, 0, p.x - bb.upperBound.x), dy = Math.max(bb.lowerBound.y - p.y, 0, p.y - bb.upperBound.y), d = Math.hypot(dx, dy);
      if (d < gd) { gd = d; got = { b, hh: (bb.upperBound.y - bb.lowerBound.y) / 2 }; }
      return true;
    });
    if (!got) continue;
    const b = got.b, cy = b.getPosition().y, ty = p.y - 0.12 - got.hh;
    if (ty > cy) { b.setTransform(pl.Vec2(p.x, ty), 0); b.setLinearVelocity(C.body.getLinearVelocityFromWorldPoint(p)); b.setAngularVelocity(0); }   // подтянуть под клешню
    C.joint = S.world.createJoint(pl.WeldJoint({ collideConnected: false }, C.body, b, b.getPosition()));
    C.held = b;
    // в клешне ни с чем не сталкивается: висит под ней и не цепляет стены и края
    for (let f = b.getFixtureList(); f; f = f.getNext()) f.setFilterData({ groupIndex: -1, categoryBits: f.getFilterCategoryBits(), maskBits: 0 });
    const it = S.items.find((x) => x.body === b); if (it) it.held = true;
    S.events.push('grab');
  }
}
// подъёмники: по расписанию — liftY; по вызову — ждёт внизу, пока на площадке кабина, едет вверх, ждёт, пока кабина уедет, и спускается
function liftStep(S) {
  const c = S.cabPos();
  for (const L of S.lifts) {
    let ny;
    if (L.P) ny = liftY(L.L, S.t + DT);
    else {
      const D = Math.max(1.5, Math.abs(L.y1 - L.y0) / 1.8), onP = c.x > L.x0 + 0.2 && c.x < L.x1 - 0.2 && c.y > L.y - 0.3, e = (u) => (1 - Math.cos(Math.PI * clamp(u, 0, 1))) / 2;
      L.t += DT;
      if (L.st === 'down') { L.on = onP ? L.on + DT : 0; if (L.on > 0.5) { L.st = 'up'; L.t = 0; S.events.push('lift'); } ny = L.y0; }
      else if (L.st === 'up') { ny = L.y0 + (L.y1 - L.y0) * e(L.t / D); if (L.t >= D) { L.st = 'top'; L.t = 0; L.on = 0; } }
      else if (L.st === 'top') { ny = L.y1; L.on = onP ? 0 : L.on + DT; if (L.on > 1) { L.st = 'back'; L.t = 0; } }
      else { ny = L.y1 + (L.y0 - L.y1) * e(L.t / D); if (L.t >= D) { L.st = 'down'; L.t = 0; L.on = 0; } }
    }
    L.body.setLinearVelocity(planck.Vec2(0, (ny - (L.body.getPosition().y + 0.15)) / DT));
    L.y = ny;
  }
}
// вода: выталкивает погружённую часть каждой детали (поплавок — сильнее), тормозит; колёса с мотором гребут
function subPoly(pts, wy) {   // часть выпуклого многоугольника ниже уровня воды: площадь и центр
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ia = a.y <= wy, ib = b.y <= wy;
    if (ia) out.push(a);
    if (ia !== ib) { const t = (wy - a.y) / (b.y - a.y); out.push({ x: a.x + (b.x - a.x) * t, y: wy }); }
  }
  let A = 0, cx = 0, cy = 0;
  for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length], cr = a.x * b.y - b.x * a.y; A += cr; cx += (a.x + b.x) * cr; cy += (a.y + b.y) * cr; }
  if (Math.abs(A) < 1e-9) return null;
  return { A: Math.abs(A) / 2, x: cx / (3 * A), y: cy / (3 * A) };
}
function waterStep(S, gas) {
  const pl = planck;
  for (let b = S.world.getBodyList(); b; b = b.getNext()) {
    if (!b.isDynamic()) continue;
    let sub = 0;
    for (let f = b.getFixtureList(); f; f = f.getNext()) {
      const sh = f.getShape(), xf = b.getTransform(), pts = [];
      if (sh.getType() === 'circle') { const c = pl.Transform.mul(xf, sh.getCenter()), r = sh.getRadius(); for (let k = 0; k < 12; k++) pts.push({ x: c.x + r * Math.cos(k * Math.PI / 6), y: c.y + r * Math.sin(k * Math.PI / 6) }); }
      else if (sh.getType() === 'polygon') for (const v of sh.m_vertices) { const p = pl.Transform.mul(xf, v); pts.push({ x: p.x, y: p.y }); }
      else continue;
      const mx = pts.reduce((a, p) => a + p.x, 0) / pts.length, wy = waterAt(S.tr, mx);
      if (wy === null || Math.min(...pts.map((p) => p.y)) >= wy) continue;
      const P = subPoly(pts, wy); if (!P) continue;
      const at = pl.Vec2(P.x, P.y), v = b.getLinearVelocityFromWorldPoint(at), rho = PHYS.water * (S.floatFx.has(f) ? PHYS.floatK : 1), u = currentAt(S.tr, mx);
      b.applyForce(pl.Vec2(-PHYS.waterDrag * P.A * (v.x - u), S.g * rho * P.A - PHYS.waterDrag * P.A * v.y), at, true);
      sub += P.A;
    }
    if (sub > 0.05 && !S.splash && (S.bodies.some((x) => x.body === b) || S.wheels.some((x) => x.body === b))) { S.splash = true; S.events.push('splash'); }
    const w = S.wheels.find((x) => x.body === b);
    if (w && w.motor && gas && sub > 0) b.applyForceToCenter(pl.Vec2(PHYS.paddle * Math.sign(gas) * (gas < 0 ? 0.6 : 1) * Math.min(1, sub / (Math.PI * w.r * w.r)), 0), true);
  }
}
// канатная дорога: крюк, подъехавший под канат (канат над ним не выше PHYS.cableBand), цепляется — каретка едет по канату; в конце отпускает
function cableStep(S) {
  const pl = planck;
  for (const c of S.cables) {
    const [ax, ay, bx, by] = c.cb;
    if (c.on) {
      const p = c.on.tro.getPosition();
      if (p.x > bx - 0.3 || p.x < ax + 0.2) { S.world.destroyBody(c.on.tro); c.last = p.clone(); c.on = null; c.done = true; S.events.push('click'); }
      continue;
    }
    if (c.done) continue;
    for (const h of S.hooks) {
      const hp = h.body.getWorldPoint(pl.Vec2(h.q.p[0], h.q.p[1]));
      if (hp.x < ax + 0.5 || hp.x > bx - 1.5) continue;
      const d = cableY(c.cb, hp.x) - hp.y;
      if (d < -0.1 || d > PHYS.cableBand) continue;
      const dir = pl.Vec2(bx - ax, by - ay); dir.normalize();
      const tro = S.world.createDynamicBody({ position: pl.Vec2(hp.x, cableY(c.cb, hp.x)) });
      tro.createFixture(pl.Circle(0.15), { density: 1, filterGroupIndex: -1, filterMaskBits: 0, userData: 'trolley' });
      S.world.createJoint(pl.PrismaticJoint({}, S.ground, tro, tro.getPosition(), dir));
      S.world.createJoint(pl.RevoluteJoint({ collideConnected: false }, tro, h.body, hp));
      c.on = { tro, h };
      S.events.push('click');
      break;
    }
  }
}
// камнепад: каждые P секунд со скалы падает камень; полежав немного, рассыпается. Камень, задевший кабину, — проигрыш
function rockStep(S) {
  const pl = planck, c = S.cabPos();
  for (const R of S.rocks) {
    const n = Math.floor((S.t - R.s) / R.P);
    if (n > R.n && S.t >= R.s) {
      R.n = n;
      for (const [dx, dy] of [[-0.55, 0], [0.55, 0.7]]) {   // по два камня: один чуть позже
        const b = S.world.createDynamicBody({ position: pl.Vec2(R.x + dx, R.y + R.H + dy), angularDamping: 0.3 });
        b.createFixture(pl.Circle(PHYS.rockR), { density: PHYS.rockD, friction: 0.7, restitution: 0.1, userData: 'rock' });
        b.setLinearVelocity(pl.Vec2(0, -2)); b.setAngularVelocity(dx > 0 ? -1.5 : 1.5);
        S.stones.push({ body: b, t0: S.t, R });
      }
      if (Math.abs(c.x - R.x) < 25) S.events.push('rock');
    }
  }
  S.stones = S.stones.filter((st) => {
    const p = st.body.getPosition();
    const gy = st.met ? groundAt(S.tr, p.x) : null;   // метеорит, долетевший до земли, сгорает (не мешает на дороге)
    if (S.t - st.t0 > (st.met ? 3 : 2.2) || p.y < S.tr.killY || (gy !== null && p.y < gy + PHYS.metR + 0.12)) { S.world.destroyBody(st.body); return false; }
    if (S.state === 'run' && st.body.getLinearVelocity().y < -3) {   // падающий камень попал сверху в кабину (лежащий на дороге не считается)
      const up = S.cab.getWorldVector(planck.Vec2(0, 1)), rx = p.x - c.x, ry = p.y - c.y, h = rx * up.x + ry * up.y, s = Math.abs(rx * up.y - ry * up.x), R = st.met ? PHYS.metR : PHYS.rockR;
      if (h > 0.2 && h < 0.45 + R + 0.1 && s < 0.45 + R * 0.9) { if (st.met) S.metHit = true; else S.rockHit = true; }
    }
    return true;
  });
}
// гейзер: пока бьёт и кабина над ним — машинку (и груз) тянет вверх, к высоте H — слабее
function geyserStep(S) {
  const pl = planck, c = S.cabPos();
  for (const G of S.geys) {
    const on = geyserOn(G.g, S.t);
    if (on && !G.on && Math.abs(c.x - G.x) < 25) S.events.push('geyser');
    G.on = on;
    if (!on) continue;
    const bodies = S.bodies.map((b) => b.body).concat(S.wheels.map((w) => w.body), S.skis.map((w) => w.body), S.legs.map((w) => w.body));
    if (!bodies.some((b) => Math.abs(b.getPosition().x - G.x) < PHYS.geyW)) continue;   // над струёй — хоть какая-то часть машинки
    // струя разгоняет кабину ровно настолько, чтобы она долетела примерно до высоты H над жерлом
    const h = G.y + G.H - c.y;
    if (h <= 0) continue;
    const vt = Math.sqrt(2 * S.g * h), vy = S.cab.getLinearVelocity().y;
    const k = clamp(S.g + 6 * (vt - vy), 0, PHYS.geyA);
    if (k <= 0) continue;
    bodies.push(...S.crates, ...S.hooks.filter((hk) => hk.joint).map((hk) => hk.crate));
    const fx = clamp(3 * (PHYS.geyFx - S.cab.getLinearVelocity().x), 0, 8);   // и относит вперёд — на уступ
    for (const b of bodies) b.applyForceToCenter(pl.Vec2(b.getMass() * fx, b.getMass() * k), true);
    for (const b of S.bodies) b.body.setAngularVelocity(b.body.getAngularVelocity() * 0.9);   // в струе машинку не крутит
  }
}
// лебёдка: включена — цепляет трос за ближайший якорь впереди (не дальше PHYS.winchR) и тянет к нему; трос не отпускает назад
function winchStep(S, on) {
  const pl = planck;
  for (const w of S.winches) {
    const p = w.body.getWorldPoint(w.lp);
    w.on = on && S.state === 'run';
    if (!w.a) {
      if (!w.on) continue;
      let best = null, bd = PHYS.winchR;
      for (const a of S.anchors) { if (a.used || a.x < p.x - 0.3) continue; const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; best = a; } }
      if (!best) continue;
      w.a = best; best.used = true; w.L = bd; S.events.push('winch');
    }
    const a = w.a, dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy);
    if (d < 0.4 || p.x > a.x - 0.2) { w.a = null; w.done = (w.done || 0) + 1; S.events.push('click'); continue; }
    // кабина ниже площадки якоря — трос через край скалы тянет вверх (машинка поднимается по отвесу);
    // выше — прямо к якорю. Скорость — не больше PHYS.winchV
    const c = S.cabPos(), v = S.cab.getLinearVelocity(), gy = groundAt(S.tr, a.x) ?? a.y - a.h;
    let fx, fy;
    if (c.y < gy + 0.9 && dx > 0.3) {
      fy = v.y < PHYS.winchV ? S.g + PHYS.winchA * 0.5 : S.g;
      fx = v.x < 0.6 ? PHYS.winchA * 0.4 : 0;
    } else {
      const ux = dx / d, uy = dy / d, va = v.x * ux + v.y * uy;
      const k = va < PHYS.winchV ? PHYS.winchA : S.g * Math.max(0, uy);
      fx = k * ux; fy = k * uy;
    }
    if (!w.on) { fx = 0; fy = 0; }
    w.L = Math.min(w.L, d);
    if (d > w.L + 0.05) { const T = 40 * (d - w.L); fx += (dx / d) * T; fy += (dy / d) * T; }   // трос натянут: назад не пускает
    const F = Math.hypot(fx, fy) * S.mass, ux = fx * S.mass / (F || 1), uy = fy * S.mass / (F || 1);
    if (F > 0) {   // тянет всю машинку целиком (колёса тоже), без рывка за один угол
      const parts = S.bodies.map((b) => b.body).concat(S.wheels.map((q) => q.body), S.skis.map((q) => q.body), S.legs.map((q) => q.body));
      for (const b of parts) b.applyForceToCenter(pl.Vec2(F * ux * b.getMass() / S.mass, F * uy * b.getMass() / S.mass), true);
    }
  }
}
// колесо или кабина в шахте подъёмника под площадкой
function inShaft(S) {
  const pts = S.wheels.concat(S.skis).map((w) => w.body.getPosition()).concat([S.cabPos()]);
  return S.lifts.some((L) => pts.some((p) => p.x > L.x0 && p.x < L.x1 && p.y < L.body.getPosition().y - 0.3));
}
function nearGround(S, c) { const g = groundAt(S.tr, c.x); return g !== null && c.y - g < 3; }
// шар лопнул: больше не тянет
function popBalloon(S, b) { b.popped = true; b.popT = S.t; b.popAt = b.body.getWorldPoint(b.lp).clone(); S.events.push('pop'); }
// где сейчас шар (центр) — он висит на нитке над своим узлом
function balloonPos(b) { const p = b.body.getWorldPoint(b.lp); return { x: p.x + b.sway, y: p.y + 1.6 - Math.abs(b.sway) * 0.3 }; }
function balloonHitsRock(S, b) {
  const p = balloonPos(b), top = p.y + 0.44, R = 0.36;
  const ry = roofAt(S.tr, p.x);
  if (ry !== null && top > ry && p.y < ry + ROOF_T) return true;
  for (const [x, y, len, w] of S.tr.spikes) {
    if (top < y - len || p.y - 0.44 > y) continue;
    const half = (w / 2) * clamp((top - (y - len)) / len, 0, 1);
    if (Math.abs(p.x - x) < half + R) return true;
  }
  return false;
}
// стена сломалась: вместо неё — доски, они разлетаются вперёд и не мешают машинке
function wallBreak(S, w) {
  const pl = planck, n = Math.max(2, Math.round(w.h / 0.55)), v = S.cab.getLinearVelocity();
  S.world.destroyBody(w.body); w.body = null;
  for (let k = 0; k < n; k++) {
    const b = S.world.createDynamicBody({ position: pl.Vec2(w.x + 0.22, w.y + (k + 0.5) * w.h / n), angle: 0 });
    b.createFixture(pl.Box(0.12, w.h / n / 2 - 0.02), { density: 0.4, friction: 0.6, filterGroupIndex: -1, userData: 'debris' });
    b.setLinearVelocity(pl.Vec2(Math.max(2, v.x) * (0.7 + 0.15 * (k % 3)), 1.5 + 1.2 * k / n));
    b.setAngularVelocity(k % 2 ? -4 : 3);
    S.debris.push({ body: b, hh: w.h / n / 2 - 0.02 });
  }
  S.events.push('crash');
}
// тонкий лёд проломился: вместо плиты — льдинки, они падают в пропасть
function thinBreak(S, th) {
  const pl = planck, n = Math.max(3, Math.round((th.x1 - th.x0) / 1.2)), w = (th.x1 - th.x0) / n;
  th.broke = true; S.world.destroyBody(th.body); th.body = null;
  for (let k = 0; k < n; k++) {
    const b = S.world.createDynamicBody({ position: pl.Vec2(th.x0 + (k + 0.5) * w, th.y - PHYS.thinT / 2), angle: 0 });
    b.createFixture(pl.Box(w / 2 - 0.04, PHYS.thinT / 2), { density: 0.5, friction: 0.3, filterGroupIndex: -1, userData: 'debris' });
    b.setLinearVelocity(pl.Vec2(0, -1 - (k % 2)));
    b.setAngularVelocity(k % 2 ? -1.2 : 1);
    S.shards.push({ body: b, hw: w / 2 - 0.04 });
  }
  S.events.push('crack');
}
// сколько сброшенных ящиков лежит в корзине
function dropIn(S) {
  if (!S.basket) return 0;
  let n = 0;
  for (const h of S.hooks) if (!h.joint && h.rest > 0.25 && inBasket(S, h.crate)) n++;
  return n;
}
function inBasket(S, b) { if (!S.basket) return false; const p = b.getPosition(); return Math.abs(p.x - S.basket.x) < 1.1 && p.y < S.basket.y + 1.1 && p.y > S.basket.y - 0.5; }
// сброшенные ящики легли мимо (все отпущены и лежат) или машинка уехала за флаг
function dropLost(S) {
  if (S.cabPos().x >= S.flagX) return true;
  if (S.hooks.some((h) => h.joint)) return false;
  return S.hooks.every((h) => h.crate.getPosition().y < S.tr.killY || (h.rest > 0.6 && !inBasket(S, h.crate)));
}
// управление эталона: ref.gad, ref.fan — где держать (отрезки x), ref.drop, ref.pop — где нажать (x), ref.wait — где ждать порыва или затишья,
// ref.lift — где ждать площадку подъёмника
function refCtl(ref) {
  const st = { d: 0, p: 0 };
  for (const q of XPRESS) st['x' + q] = 0;
  return (S) => {
    const x = S.cabPos().x, inR = (r) => !!(r && r.some(([a, b]) => x >= a && x <= b));
    const o = { gas: inR(ref && ref.stop) ? 0 : inR(ref && ref.slow) ? 0.3 : 1, gad: inR(ref && ref.gad), fan: inR(ref && ref.fan), winch: inR(ref && ref.winch), jet: inR(ref && ref.jet), servo: inR(ref && ref.servo), mag: !!ref && (ref.mag === 1 || inR(ref.mag)), pist: inR(ref && ref.pist), drop: false, pop: false };
    for (const k of XHOLD) o[k] = !!ref && (ref[k] === 1 || inR(ref[k]));
    // Лаборатория: ref.mag — где держать «Магнит» (1 — всё время), ref.pist — где держать «Поршни»
    // ref.tip — где остановиться и держать «Серво» (опрокинуть кузов над бункером)
    if (inR(ref && ref.tip)) { o.servo = true; o.gas = S.cab.getLinearVelocity().x > 0.2 ? -1 : 0; }
    // ref.slow — отрезки, где эталон едет тихо (как игрок, который подгазовывает), ref.stop — где отпускает газ (на Луне — тормозит)
    // нажатие: одна позиция — один шаг «нажато», следующий — «отпущено»
    for (const [k, list] of [['d', 'drop'], ['p', 'pop'], ...XPRESS.map((q) => ['x' + q, q])]) {
      const L = (ref && ref[list]) || [];
      if (st[k + 'h']) { st[k + 'h'] = 0; continue; }
      if (st[k] < L.length && x >= L[st[k]]) { st[k]++; st[k + 'h'] = 1; o[list] = true; }
    }
    // ожидание порыва: ref.wait — [x0, x1, xw, need, want]: на отрезке x0…x1 стоять (тормозить), пока ветер в точке xw
    // не будет want (0 — тихо, 1 — дует) ещё need секунд подряд; дальше ехать не останавливаясь
    (ref && ref.wait || []).forEach(([a, b, xw, need, want], i) => {
      if (st['w' + i] || x < a || x > b) return;
      let okw = true;
      for (let dt = 0; dt <= need + 1e-6; dt += 0.25) { const f = Math.abs(windAt(S.tr, xw, null, S.t + dt)[0]) > 0.01 ? 1 : 0; if (f !== (want || 0)) { okw = false; break; } }
      if (okw) { st['w' + i] = 1; return; }
      o.gas = S.cab.getLinearVelocity().x > 0.2 ? -1 : 0;
    });
    // подъёмник: ref.lift — [x0, x1, i, need]: на x0…x1 стоять, пока i-я площадка не будет внизу ещё need секунд подряд
    (ref && ref.lift || []).forEach(([a, b, li, need], i) => {
      const L = S.lifts[li];
      if (!L || st['l' + i] || x < a || x > b) return;
      let okl = true;
      for (let dt = 0; dt <= need + 1e-6; dt += 0.1) if (liftY(L.L, S.t + dt) > L.y0 + 0.02) { okl = false; break; }
      if (okl) { st['l' + i] = 1; return; }
      o.gas = S.cab.getLinearVelocity().x > 0.2 ? -1 : 0;
    });
    // Луна: ref.hold — [x0, x1, вид, i, от, до]: на x0…x1 стоять, пока фаза i-го участка не попадёт в [от, до];
    // вид 'f' — парящая платформа (доля периода), 'q' — лунотрясение (секунды от начала толчков), 'm' — метеоритный дождь (секунды от метеорита),
    // 'd' — шлюз (ждать, пока i-я дверь откроется; от и до не нужны), 'x' — пресс, 'z' — лазер (секунды от начала периода)
    (ref && ref.hold || []).forEach(([a, b, k, j, lo, hi], i) => {
      if (st['h' + i] || x < a || x > b) return;
      if (k === 'd') {   // шлюз: стоять на площадке, пока дверь не поднимется
        const D = S.doors[j];
        if (!D || D.st === 'open') { st['h' + i] = 1; return; }
        o.gas = S.cab.getLinearVelocity().x > 0.2 ? -1 : 0; return;
      }
      const xq = XPH[k] && XPH[k](S, j), L = xq ? xq : k === 'f' ? S.tr.ferries[j] : k === 'q' ? S.tr.quakes[j] : k === 'x' ? S.tr.presses[j] : k === 'z' ? S.tr.lasers[j] : S.tr.mets[j];
      if (!L) return;
      const per = xq ? xq[0] : k === 'm' || k === 'x' || k === 'z' ? L[2] : L[3], sh = xq ? xq[1] : k === 'm' || k === 'x' || k === 'z' ? L[3] : L[4];
      let ph = ((((S.t - sh) % per) + per) % per);
      if (k === 'f') ph /= per;
      if (lo <= hi ? ph >= lo && ph <= hi : ph >= lo || ph <= hi) { st['h' + i] = 1; return; }   // от > до — через конец периода
      o.gas = S.cab.getLinearVelocity().x > 0.2 ? -1 : 0;
      for (const q of XHOLD) if (ref[q] === 1) o[q] = false;   // то, что эталон держит всё время (винты), на время ожидания отпускает
    });
    // камнепад: ref.rock — [x0, x1, i, a]: на x0…x1 стоять, пока после очередного камня i-й скалы не пройдёт a секунд (камень пролетел)
    (ref && ref.rock || []).forEach(([a, b, ri, after], i) => {
      const R = S.rocks[ri];
      if (!R || st['r' + i] || x < a || x > b) return;
      const ph = (((S.t - R.s) % R.P) + R.P) % R.P;
      if (ph >= after && ph < after + 0.3) { st['r' + i] = 1; return; }
      o.gas = S.cab.getLinearVelocity().x > 0.2 ? -1 : 0;
    });
    return o;
  };
}
// финиш: колёса плавно тормозят, чтобы машинка остановилась недалеко за флагом (в воздухе тормоз не действует)
function simBrake(S) {
  S.braking = true;
  for (const w of S.wheels) w.body.setAngularDamping(PHYS.brake);
  if (S.trl) for (const b of S.trl.wheels) b.setAngularDamping(PHYS.brake);
}
// задний край прицепа
function trailerRear(S) {
  const T = S.trl.secs[S.trl.secs.length - 1], b = T.body;
  return Math.min(b.getWorldPoint(planck.Vec2(T.g.x0, T.g.by)).x, b.getWorldPoint(planck.Vec2(T.g.x1, T.g.by)).x);
}
// мишень сбита: упала или сдвинута с места
function targetDown(t) { const b = t.body, p = b.getPosition(); return Math.abs(b.getAngle()) > 0.7 || Math.hypot(p.x - t.x, p.y - t.y) > 1.2; }
function targetsOf(lv) { return lv.target == null ? [] : [].concat(lv.target); }
// испытания: проехали чекпойнт — ракеты, баки, батареи и запасы новых миров снова полные, на бесконечной трассе прибавилось время
function cpStep(S, c) {
  if (S.left !== null) S.left -= DT;
  const cps = S.lv.cps;
  while (S.cp + 1 < cps.length && c.x >= cps[S.cp + 1]) {
    S.cp++; S.events.push('cp');
    for (const r of S.rockets) r.fuel = PHYS.rocketFuel;
    S.fuel = Math.max(S.fuel, S.fuel0); S.charge = S.chargeMax;
    if (S.X && S.X.refill) S.X.refill(S);   // воздух, торпеды, вода, мячи, заряд замедлителя
    if (S.left !== null) S.left += S.lv.allow[S.cp + 1] || 0;
  }
}
// на длинной трассе «упала» считается от земли рядом, а не от самой низкой точки всей трассы
function killAt(S, x) {
  let lo = Infinity;
  for (let d = -24; d <= 24; d += 4) { const g = groundAt(S.tr, x + d); if (g !== null) lo = Math.min(lo, g); }
  return lo === Infinity ? S.tr.killY : lo - 8;
}
function fail(S, why) { S.state = 'fail'; S.why = (S.X && S.X.whyMap && S.X.whyMap[why]) || why; S.endT = S.t; S.events.push('fail'); }

// Итог заезда: какие звёзды заработаны
function simStars(S) {
  const won = S.state === 'win' || S.state === 'won';
  // испытание: доехал, без чекпойнтов, быстрее времени (S.t0 — сколько секунд прошло до продолжения с чекпойнта)
  if (S.lv.trial) return { goal: won, budget: won && S.cpFrom < 0, pick: won && (S.t0 || 0) + S.endT <= S.lv.limT };
  return { goal: won, budget: won && mCount(S.m) <= S.lv.lim, pick: won && (!S.lv.star || S.picked) };
}

// Прогнать заезд целиком (для проверок): ctl(S) → ввод
function simRun(lv, m, mode, ctl, maxT) {
  const S = simCreate(lv, m, mode);
  const lim = maxT || 90;
  while (S.state === 'run' && S.t < lim) simStep(S, ctl ? ctl(S) : { gas: 1 });
  return S;
}
