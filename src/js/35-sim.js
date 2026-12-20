// ===================== Заезд: физика =====================
// simCreate(уровень, машинка, режим) → S; simStep(S, { gas: -1|0|1, gad: bool }) — шаг 1/60 с.
// Режимы: 'drive' — газ и «штучки» кнопками; 'auto' — моторы всегда вперёд, штучки включаются в зоне-молнии.
// Состояние: S.state = 'run' | 'win' | 'fail', S.why — причина, S.picked — звёздочка собрана.
// Задания: 'flag' — доехать до флага, 'time' — доехать за lv.time секунд, 'cargo' — довезти груз (lv.load: ящик,
// 'glass' — стекло, бьётся от сильного удара, 'ball' — мяч, катится), 'target' — сбить мишень (lv.target — x или список x),
// 'tow' — довезти прицеп за флаг (lv.trailer: { cargo — сколько грузов lv.load на нём, heavy — тяжёлый });
// lv.time у 'tow' — ещё и успеть за столько секунд.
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
    }
  }
  return el;
}

function simCreate(lv, m, mode) {
  const pl = planck;
  const world = new pl.World({ gravity: pl.Vec2(0, -PHYS.g) });
  const tr = buildTrack(lv.tr);
  const S = { lv, m, mode, world, tr, t: 0, state: 'run', why: '', picked: false, bodies: [], wheels: [], springs: [], balloons: [], rockets: [], wings: [], crates: [], glass: new Map(), targets: [], trl: null, star: null, cab: null, best: 0, bestT: 0, zoneOn: false, endT: 0, events: [] };
  S.flagX = lv.flag != null ? lv.flag : tr.endX + 3;

  // земля
  const ground = world.createBody();
  for (const s of tr.segs) ground.createFixture(pl.Chain(s.map((p) => pl.Vec2(p[0], p[1])), false), { friction: PHYS.groundFr, userData: 'ground' });
  // потолки тоннелей — толстые плиты над дорогой
  for (const [x0, x1, y] of tr.roofs) ground.createFixture(pl.Box((x1 - x0) / 2, ROOF_T / 2, pl.Vec2((x0 + x1) / 2, y + ROOF_T / 2)), { friction: 0.4, userData: 'roof' });
  // груз не должен касаться земли
  world.on('begin-contact', (ct) => {
    const a = ct.getFixtureA().getUserData(), b = ct.getFixtureB().getUserData();
    if ((a === 'cargo' && b === 'ground') || (a === 'ground' && b === 'cargo')) S.cargoHit = true;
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
  const X0 = 0;
  let gmax = -Infinity;
  for (let x = X0 + box.x0; x <= X0 + box.x1 + 0.001; x += 0.25) { const g = groundAt(tr, x); if (g !== null) gmax = Math.max(gmax, g); }
  const Y0 = (gmax === -Infinity ? 0 : gmax) + 0.03 - box.y0;
  S.X0 = X0; S.Y0 = Y0;
  const W = (i, j) => pl.Vec2(X0 + i, Y0 + j);
  const MF = { filterGroupIndex: -1 }; // детали машинки друг с другом не сталкиваются

  const el = machineGeom(m);
  const hinges = new Set(m.parts.filter((q) => q.t === 'hinge').map((q) => nkey(q.p[0], q.p[1])));
  S.hingeSet = hinges;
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
      const [cx, cy, hx, hy, a] = e.f.box;
      body.createFixture(pl.Box(hx, hy, pl.Vec2(cx, cy), a), Object.assign({ density: e.f.d, friction: 0.6, restitution: 0.05, userData: 'm' }, MF));
      draw.push(e);
      if (e.k === 'cab') S.cab = body;
      if (e.k === 'rocket') S.rockets.push({ body, q: e.q, fuel: PHYS.rocketFuel, on: false, lp: pl.Vec2(e.q.p[0], e.q.p[1]), dir: pl.Vec2(...ROCKET_DIRS[e.q.d || 0]) });
      if (e.k === 'wing') S.wings.push({ body, lp: pl.Vec2(e.q.p[0], e.q.p[1]) });
    }
    compBody.set(r, body);
    S.bodies.push({ body, draw });
  }
  const nodeBodies = (k) => {
    const list = byNode.get(k) || [];
    const out = [];
    for (const i of list) { const b = compBody.get(find(i)); if (!out.includes(b)) out.push(b); }
    return out;
  };
  // шарниры
  for (const k of hinges) {
    const bs = nodeBodies(k);
    const [i, j] = unkey(k);
    for (let n = 1; n < bs.length; n++) world.createJoint(pl.RevoluteJoint({ collideConnected: false }, bs[0], bs[n], W(i, j)));
  }
  // колёса
  const wheelAt = new Map();
  for (const q of m.parts) {
    if (q.t !== 'wheel' && q.t !== 'big') continue;
    const P = PHYS[q.t], r = PARTS[q.t].r, k = nkey(q.p[0], q.p[1]);
    const body = world.createDynamicBody({ position: W(q.p[0], q.p[1]), angularDamping: 0.02 });
    body.createFixture(pl.Circle(r), Object.assign({ density: P.d, friction: P.fr, restitution: 0.08, userData: 'm' }, MF));
    const motor = !!partAt(m, 'motor', q.p);
    const w = { body, q, r, motor, joint: null, P, k };
    const host = nodeBodies(k)[0];
    if (host) w.joint = world.createJoint(pl.RevoluteJoint({ enableMotor: false, maxMotorTorque: P.torque, motorSpeed: 0 }, host, body, W(q.p[0], q.p[1])));
    wheelAt.set(k, w);
    S.wheels.push(w);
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
      w.joint = world.createJoint(pl.WheelJoint({ enableMotor: false, maxMotorTorque: w.P.torque, motorSpeed: 0, frequencyHz: PHYS.suspHz, dampingRatio: PHYS.suspDamp }, B.body, w.body, W(pa[0], pa[1]), ax));
      S.springs.push({ q, joint: w.joint, susp: true, a: B.body, b: w.body, la: B.body.getLocalPoint(W(pb[0], pb[1])) });
    } else {
      const j = world.createJoint(pl.DistanceJoint({ frequencyHz: PHYS.springHz, dampingRatio: PHYS.springDamp, collideConnected: false }, A.body, B.body, W(pa[0], pa[1]), W(pb[0], pb[1])));
      S.springs.push({ q, joint: j });
    }
  }
  // шары: тянут вверх свой узел
  for (const q of m.parts) {
    if (q.t !== 'balloon') continue;
    const e = endOf(q.p);
    S.balloons.push({ q, body: e ? e.body : null, lp: e ? e.body.getLocalPoint(W(q.p[0], q.p[1])) : null, sway: 0 });
  }

  // прицеп: цепляется к сцепке; без сцепки стоит за машинкой; секции — друг за другом
  const tspec = lv.trailer || (lv.sbx && m.parts.some((q) => q.t === 'hitch') ? {} : null);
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
        if (lv.load === 'ball') b.createFixture(pl.Circle(BALL_R), { density: 1, friction: 0.6, restitution: 0.15, userData: 'cargo' });
        else b.createFixture(pl.Box(0.38, 0.38), { density: 0.7, friction: 0.8, restitution: 0.02, userData: 'cargo' });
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
    if (lv.load === 'ball') b.createFixture(pl.Circle(BALL_R), { density: 1, friction: 0.6, restitution: 0.15, userData: 'cargo' });
    else b.createFixture(pl.Box(0.38, 0.38), { density: 0.7, friction: 0.8, restitution: 0.02, userData: 'cargo' });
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
  S.zone = lv.zone || null;
  S.cabLP = pl.Vec2(m.cab[0] + 0.5, m.cab[1] + 0.5);
  S.cabPos = () => S.cab.getWorldPoint(S.cabLP);
  S.startX = S.cabPos().x;
  S.best = S.startX;
  return S;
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
  let gad = false;
  if (S.state === 'run') {
    if (S.mode === 'auto') {
      if (!S.zoneOn && (!S.zone || (cx >= S.zone[0] && cx <= S.zone[1]))) { S.zoneOn = true; if (S.rockets.length) S.events.push('zone'); }
      gad = S.zoneOn;
    } else gad = !!inp.gad;
  }
  for (const w of S.wheels) {
    if (!w.motor || !w.joint) continue;
    w.joint.enableMotor(gas !== 0);
    w.joint.setMotorSpeed(gas > 0 ? -w.P.speed : gas < 0 ? w.P.speed * 0.6 : 0);
  }
  for (const r of S.rockets) {
    r.on = gad && r.fuel > 0;
    if (!r.on) continue;
    r.fuel = Math.max(0, r.fuel - DT);
    const f = r.body.getWorldVector(r.dir);
    r.body.applyForce(pl.Vec2(f.x * PHYS.rocketF, f.y * PHYS.rocketF), r.body.getWorldPoint(r.lp), true);
  }
  for (const b of S.balloons) if (b.body) b.body.applyForce(pl.Vec2(0, PHYS.balloonF), b.body.getWorldPoint(b.lp), true);
  for (const w of S.wings) {
    const p = w.body.getWorldPoint(w.lp), v = w.body.getLinearVelocityFromWorldPoint(p);
    const ax = w.body.getWorldVector(pl.Vec2(1, 0)), up = w.body.getWorldVector(pl.Vec2(0, 1));
    const fwd = v.x * ax.x + v.y * ax.y;
    const lift = fwd > 0 ? PHYS.wingK * fwd * fwd * clamp(1 - Math.abs(v.x * up.x + v.y * up.y) / (Math.abs(fwd) + 1), 0, 1) : 0;
    const sp = Math.hypot(v.x, v.y), drag = PHYS.wingDrag * sp;
    w.body.applyForce(pl.Vec2(up.x * lift - v.x * drag, up.y * lift - v.y * drag), p, true);
  }
  if (S.braking) for (const body of S.bodies.map((b) => b.body).concat(S.trl ? S.trl.secs.map((x) => x.body) : [])) {   // после финиша: в воздухе тоже гасим скорость вперёд (шары, крылья)
    const v = body.getLinearVelocity();
    body.applyForceToCenter(pl.Vec2(-v.x * body.getMass() * PHYS.brakeAir, 0), true);
  }
  S.world.step(DT, 8, 3);
  S.t += DT;

  // звёздочка
  if (S.star && !S.picked && S.state !== 'fail' && simTouchesStar(S)) { S.picked = true; S.events.push('star'); }

  const c = S.cabPos();
  // стекло на прицепе бьётся от тряски платформы: скачки её вертикальной скорости за 3 шага в сумме больше PHYS.trailer.jolt.
  // Колёса прицепа на пружинах тряску гасят (так стекло считается по платформе, а не по случайным подскокам самого стекла)
  if (S.trl && S.lv.load === 'glass') for (const sec of S.trl.secs) {
    if (!sec.glass) continue;
    const vy = sec.body.getLinearVelocity().y;
    sec.jh = (sec.jh || []).concat(sec.jv == null ? 0 : Math.abs(vy - sec.jv)).slice(-3); sec.jv = vy;
    const j = sec.jh[0] + (sec.jh[1] || 0) + (sec.jh[2] || 0);
    if (S.state === 'run') { S.joltMax = Math.max(S.joltMax || 0, j); if (j > PHYS.trailer.jolt && !S.broke) { S.broke = true; S.brokeAt = sec.glass.getPosition().clone(); } }
  }
  if (S.state === 'run') {
    if (c.x > S.best + 0.25) { S.best = c.x; S.bestT = S.t; }
    const lv = S.lv;
    let win = false;
    if (lv.task === 'cargo') win = S.crates.length > 0 && S.crates.every((b) => b.getPosition().x >= S.flagX);
    else if (lv.task === 'target') win = S.targets.length > 0 && S.targets.every(targetDown);
    else if (lv.task === 'tow') win = !!S.trl && S.trl.joint && trailerRear(S) >= S.flagX && S.crates.every((b) => b.getPosition().x >= S.flagX);
    else win = c.x >= S.flagX;
    if (lv.time && S.t > lv.time) win = false;
    if (win) { S.state = 'win'; S.endT = S.t; S.events.push('win'); simBrake(S); }
    else if (c.y < S.tr.killY) fail(S, 'Машинка упала');
    else if (S.broke) fail(S, 'Стекло разбилось');
    else if (S.cargoHit) fail(S, lv.load === 'ball' ? 'Мяч упал на землю' : lv.load === 'glass' ? 'Стекло упало на землю' : 'Груз упал на землю');
    else if (lv.time && S.t > lv.time) fail(S, 'Не успели');
    else if (S.trl && S.trl.secs.some((x) => Math.abs(x.body.getAngle()) > 1.6)) fail(S, 'Прицеп перевернулся');
    else if (lv.task === 'tow' && S.trl && !S.trl.joint && c.x > S.flagX) fail(S, 'Прицеп остался на старте — нужна сцепка');
    else if (S.mode === 'auto' && S.t - S.bestT > STUCK_T) fail(S, 'Машинка застряла');
    else if (S.mode === 'auto' && S.t > AUTO_LIMIT) fail(S, 'Время вышло');
  } else if ((S.state === 'win' || S.state === 'fail') && S.t - S.endT > 1.6) S.state = S.state === 'win' ? 'won' : 'failed';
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
function fail(S, why) { S.state = 'fail'; S.why = why; S.endT = S.t; S.events.push('fail'); }

// Итог заезда: какие звёзды заработаны
function simStars(S) {
  const won = S.state === 'win' || S.state === 'won';
  return { goal: won, budget: won && mCount(S.m) <= S.lv.lim, pick: won && (!S.lv.star || S.picked) };
}

// Прогнать заезд целиком (для проверок): ctl(S) → ввод
function simRun(lv, m, mode, ctl, maxT) {
  const S = simCreate(lv, m, mode);
  const lim = maxT || 90;
  while (S.state === 'run' && S.t < lim) simStep(S, ctl ? ctl(S) : { gas: 1 });
  return S;
}
