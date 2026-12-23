// ===================== Восьмой мир «Парк»: физика =====================
// Тяжесть обычная. Детали: турбо (рывок по нажатию, потом заряжается), гироскоп (держит ровно в воздухе), мячемёт (стреляет мячами по мишеням).
// Правило парка: перевернулись и задели землю кабиной или кузовом — проигрыш («Приземлились на крышу»).
// Участки:
//   ['loop', R, k]         мёртвая петля радиуса R (k = 1 — гладкая: моторы не помогают, нужен разгон): заезжают снизу, объезжают по кругу и выезжают дальше; лента — четыре четверти,
//                          нижние включаются по очереди (правая — на въезд, левая — на выезд)
//   ['tramp', v, w]        батут (2,4 м): подбрасывает машинку вверх со скоростью v м/с и закручивает на w рад/с
//   ['kat', v, a, w]       катапульта (5 м): ловит машинку, через KAT_T с бросает её со скоростью v м/с под углом a градусов, закрутив на w рад/с
//   ['see', L, h]          качели-балансир: доска длиной L на опоре высотой h, левый край на земле; машинка переезжает середину — доска перекидывается
//   ['drum', n, v, sp]     n вертящихся барабанов над ямой (через sp м), верх едет со скоростью v м/с (меньше 0 — навстречу)
//   ['pend', P, s]         маятник: качается над дорогой, полный ход туда-обратно за P с (сдвиг s); задел — проигрыш
//   ['fw', R, T]           колесо обозрения над пропастью: кабинки (длиной FW_C) везут по кругу радиуса R, четверть оборота — T с (едет FW_M с,
//                          остальное стоит; пока в дверях кто-то есть — не едет)
//   ['tgt', h, dx, A, P, s] мишень на высоте h (через dx м), с A и P ходит вверх-вниз; сбивают мячом
//   ['gate8', h]           ворота-клоун: закрыты, пока мяч не попадёт в нос на высоте h
Object.assign(PHYS, {
  turboF: 95, turboT: 0.8, turboR: 3.5,      // турбо: сила (Н), сколько длится рывок, сколько потом заряжается (с)
  gyroK: 6,                                  // гироскоп: как быстро выравнивает
  gunV: 15, gunN: 4, gunR: 0.17, gunD: 1.2,  // мячемёт: скорость мяча, запас, радиус и плотность мяча
  loopFr: 0.03,                              // гладкая петля
  seeD: 0.9, seeT: 26                        // балансир: плотность доски, пружина, возвращающая левый край вниз (Н·м)
});
const KAT_L = 5, KAT_T = 0.7, TRAMP_L = 2.4, DRUM_R = 1.15, PEND_H = 6.6, PEND_L = 5.5, PEND_R = 0.75, PEND_A = 1.05, FW_C = 5.8, FW_M = 2.4, TGT_R = 0.55, GATE8_H = 4.2;
const GUN_A = [0.12, 0.78];   // куда стреляет мячемёт: вперёд или вверх-вперёд
xPart('turbo', 'tu', { name: 'Турбо', kind: 'node', slot: 'gad', x: { hb: [0.4, 0.2], d: 1.1, ord: 4 }, about: 'Нажмите «Турбо» — рывок вперёд почти на секунду. Потом заряжается 3,5 секунды и снова готово.' });
xPart('gyro', 'gy', { name: 'Гироскоп', kind: 'node', slot: 'gad', x: { r: 0.3, d: 2.2, ord: 3 }, about: 'Тяжёлый маховик: пока держите «Гироскоп», выравнивает машинку в воздухе.' });
xPart('gun', 'gn', { name: 'Мячемёт', kind: 'node', slot: 'gad', dir: true, dirs: 2, x: { hb: [0.38, 0.22], d: 1, ord: 4 }, about: 'Стреляет мячами по мишеням: одно нажатие — один мяч, в запасе четыре. Нажмите ещё раз на поставленный — будет целиться вверх.' });
xOp('loop', 'loops', (p, [, R, k]) => p.add('loops', [p.r3(p.x), p.r3(p.y), R, k || 0]));
xOp('tramp', 'tramps', (p, [, v, w]) => { p.add('tramps', [p.r3(p.x), p.r3(p.y), v, w || 0]); p.pt(p.x + TRAMP_L, p.y); });
xOp('kat', 'kats', (p, [, v, a, w]) => { p.add('kats', [p.r3(p.x), p.r3(p.y), v, a, w || 0]); p.pt(p.x + KAT_L, p.y); });
xOp('see', 'sees', (p, [, L, h]) => { p.add('sees', [p.r3(p.x), p.r3(p.x + L), p.r3(p.y), h]); p.pt(p.x + L, p.y); });
xOp('drum', 'drums', (p, [, n, v, sp]) => { const s = sp || 2.6; p.add('drums', [p.r3(p.x), p.r3(p.x + n * s), p.r3(p.y), n, v]); p.gap(n * s, 0); });
xOp('pend', 'pends', (p, [, P, s]) => p.add('pends', [p.r3(p.x), p.r3(p.y), P, s || 0]));
xOp('fw', 'fws', (p, [, R, T]) => { p.add('fws', [p.r3(p.x), p.r3(p.y), R, T || 4.2]); p.gap(2 * R + FW_C + 0.3, 0); });
xOp('tgt', 'tgts', (p, [, h, dx, A, P, s]) => p.add('tgts', [p.r3(p.x + (dx || 0)), h, A || 0, P || 0, s || 0, p.y]));
xOp('gate8', 'gates8', (p, [, h]) => p.add('gates8', [p.r3(p.x), p.r3(p.y), h]));
XPOST.push((tr, xl) => { for (const m of xl.tgts) { m[1] = xUp(tr, m[0], m[1], m[5]); m.length = 5; } });
XHOLD.push('gyro'); XPRESS.push('turbo', 'fire');
XPH.pend = (S, j) => S.tr.pends[j] && [S.tr.pends[j][2], S.tr.pends[j][3]]; XCNT.pend = (tr) => tr.pends.length;
XPH.tgt = (S, j) => { const c = S.tr.tgts.filter((q) => q[3])[j]; return c && [c[3], c[4]]; }; XCNT.tgt = (tr) => tr.tgts.filter((q) => q[3]).length;
const tgtY = (m, t) => m[1] + (m[3] ? m[2] * Math.sin(2 * Math.PI * (t - m[4]) / m[3]) : 0);
// маятник: угол от вертикали; в фазе 0 — справа вверху
const pendA = (q, t) => PEND_A * Math.cos(2 * Math.PI * phaseOf(t, q[2], q[3]) / q[2]);
const pendAt = (q, t) => { const a = pendA(q, t); return [q[0] + PEND_L * Math.sin(a), q[1] + PEND_H - PEND_L * Math.cos(a)]; };
// колесо обозрения: сколько четвертей прошло (стоит T − FW_M, потом едет FW_M с)
const fwTurn = (T, t) => { const n = Math.floor(t / T), u = clamp((t - n * T - (T - FW_M)) / FW_M, 0, 1); return n + u * u * (3 - 2 * u); };
const fwStay = (T, t) => (T - FW_M) - (t - Math.floor(t / T) * T);     // сколько ещё стоит (меньше 0 — едет)
WX[8] = {
  name: 'Парк', sub: 'Мёртвые петли, батуты, катапульты, турбо, гироскоп и тир',
  brake: true,
  base: ['beam', 'wheel', 'motor', 'big', 'spring', 'hinge', 'plate', 'weight'],
  unlock: { drive: [[1, ['turbo']], [6, ['gyro']], [16, ['gun']], [66, ['hitch']]], auto: [[1, ['turbo', 'sensor']], [6, ['gyro']], [16, ['gun']], [66, ['hitch']]] },
  create(S) {
    const pl = planck, tr = S.tr, W = S.world, st = (x, y) => W.createBody({ position: pl.Vec2(x, y) }), kin = (x, y) => W.createBody({ type: 'kinematic', position: pl.Vec2(x, y) });
    const mask = (f, on) => f.setFilterData({ groupIndex: 0, categoryBits: 1, maskBits: on ? 0xFFFF : 0 });
    S.mask8 = mask;
    // петля: четверти 0 — правая нижняя, 1 — правая верхняя, 2 — левая верхняя, 3 — левая нижняя
    S.loops = tr.loops.map(([x, y, R, slick]) => {
      const b = st(x, y + R), q = [0, 1, 2, 3].map((k) => { const v = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + (k + i / 14) * Math.PI / 2; v.push(pl.Vec2(R * Math.cos(a), R * Math.sin(a))); } return b.createFixture(pl.Chain(v), { friction: slick ? PHYS.loopFr : PHYS.groundFr, userData: 'loop' }); });
      mask(q[3], false); return { x, y, R, slick, q, st: 0 };
    });
    S.tramps = tr.tramps.map(([x, y, v, w]) => ({ x, y, v, w, t: -9 }));
    S.kats = tr.kats.map(([x, y, v, a, w]) => ({ x, y, v, a: a * Math.PI / 180, w, t: -9, on: -1 }));
    S.sees = tr.sees.map(([x0, x1, y, h]) => {
      const L = x1 - x0, a = Math.asin(Math.min(0.9, 2 * (h - 0.12) / L)), c = pl.Vec2((x0 + x1) / 2, y + h), base = st(c.x, c.y);
      const b = W.createDynamicBody({ position: c, angle: a, angularDamping: 1.2 }); b.createFixture(pl.Box(L / 2, 0.1), { density: PHYS.seeD, friction: PHYS.groundFr, userData: 'see' });
      const j = W.createJoint(pl.RevoluteJoint({ enableLimit: true, lowerAngle: -2 * a, upperAngle: 0, enableMotor: true, motorSpeed: 1.2, maxMotorTorque: PHYS.seeT }, base, b, c));
      return { body: b, L, h, a, j, x: c.x, y };
    });
    S.drums = [];
    for (const [x0, x1, y, n, v] of tr.drums) { const s = (x1 - x0) / n; for (let k = 0; k < n; k++) { const b = kin(x0 + (k + 0.5) * s, y - DRUM_R); b.createFixture(pl.Circle(DRUM_R), { friction: 1, userData: 'drum' }); b.setAngularVelocity(-v / DRUM_R); S.drums.push({ body: b, v }); } }
    S.fws = tr.fws.map(([x, y, R, T]) => {
      const cx = x + 0.15 + FW_C / 2 + R, bar = (bx) => { const b = st(bx, y); return b.createFixture(pl.Box(0.08, 0.8, pl.Vec2(0, 0.8), 0), { friction: 0, userData: 'bar' }); };
      const cabs = [0, 1, 2, 3].map((k) => { const b = kin(0, 0), F = { b, k };
        b.createFixture(pl.Box(FW_C / 2, 0.12, pl.Vec2(0, -0.12), 0), { friction: PHYS.groundFr, userData: 'fw' });
        F.l = b.createFixture(pl.Box(0.07, 0.8, pl.Vec2(-FW_C / 2 + 0.07, 0.8), 0), { friction: 0, userData: 'fw' }); F.r = b.createFixture(pl.Box(0.07, 0.8, pl.Vec2(FW_C / 2 - 0.07, 0.8), 0), { friction: 0, userData: 'fw' }); return F; });
      const F = { x, y, R, T, cx, cabs, bar: bar(x - 0.1), barOn: null, t: 0 }; fwSet(F, 0, true); return F;
    });
    S.tgts = tr.tgts.map((m) => ({ m, x: m[0], hit: false }));
    S.gates8 = tr.gates8.map(([x, y, h]) => { const b = kin(x + 0.25, y + GATE8_H / 2); b.createFixture(pl.Box(0.25, GATE8_H / 2), { friction: 0, userData: 'gate' }); return { x, y, h, body: b, open: false, rise: 0 }; });
    S.shots = []; S.pops8 = [];
    S.ammo = S.ammoMax = S.xp.gun.length * PHYS.gunN;
    for (const g of S.xp.gun) { g.n = PHYS.gunN; g.t = -9; }
    S.turboAt = -9;
  },
  ctl(S, inp, auto, sense, senseUp) {
    const tu = pressed(S, inp, 'turbo'), fi = pressed(S, inp, 'fire');
    return auto ? { turbo: sense, gyro: sense, fire: senseUp } : { turbo: tu, gyro: !!inp.gyro, fire: fi };
  },
  step(S) {
    const pl = planck, xi = S.xi, c = S.cabPos(), all = () => carBodies(S).concat(S.crates, S.trl ? S.trl.secs.map((x) => x.body).concat(S.trl.wheels) : []);
    // турбо
    if (xi.turbo && S.xp.turbo.length && S.t - S.turboAt > PHYS.turboT + PHYS.turboR) { S.turboAt = S.t; S.events.push('turbo'); }
    const tb = S.t - S.turboAt < PHYS.turboT;
    for (const q of S.xp.turbo) { q.on = tb; if (tb) { const d = q.body.getWorldVector(pl.Vec2(1, 0)); q.body.applyForce(pl.Vec2(d.x * PHYS.turboF, d.y * PHYS.turboF), q.body.getWorldPoint(q.lp), true); } }
    // гироскоп выравнивает только в воздухе
    const gy = !!xi.gyro && S.xp.gyro.length > 0; for (const q of S.xp.gyro) q.on = gy;
    if (gy && !wheelsOn(S)) levelCar(S, PHYS.gyroK);
    if (xi.fire) for (const g of S.xp.gun) if (g.n > 0) {
      const a = GUN_A[g.q.d ? 1 : 0], d = g.body.getWorldVector(pl.Vec2(Math.cos(a), Math.sin(a))), p = g.body.getWorldPoint(pl.Vec2(g.lp.x + 0.45 * Math.cos(a), g.lp.y + 0.45 * Math.sin(a))), v = g.body.getLinearVelocity();
      const b = S.world.createDynamicBody({ position: p, bullet: true }); b.createFixture(pl.Circle(PHYS.gunR), { density: PHYS.gunD, friction: 0.4, restitution: 0.55, filterGroupIndex: -1, userData: 'debris' });
      b.setLinearVelocity(pl.Vec2(v.x + d.x * PHYS.gunV, v.y + d.y * PHYS.gunV)); g.n--; g.t = S.t; S.ammo--; S.shots.push({ body: b, t: S.t }); S.events.push('shot');
    }
    // петли: какая нижняя четверть твёрдая
    for (const L of S.loops) {
      const dx = c.x - L.x, dy = c.y - L.y - L.R, inR = Math.hypot(dx, dy) < L.R, s0 = L.st;
      if (L.st === 0 && inR && dy > 0 && dx > 0) L.st = 1;
      else if (L.st === 1 && inR && dy > 0 && dx < 0) L.st = 2;
      else if (L.st === 1 && dy < -0.3 * L.R) L.st = 0;
      else if (L.st === 2 && c.x > L.x + L.R + 3) L.st = 3;
      else if (L.st === 2 && dy > 0 && dx > 0 && inR) L.st = 1;
      if (L.st !== s0) { S.mask8(L.q[0], L.st < 2); S.mask8(L.q[3], L.st === 1 || L.st === 2); if (L.st === 2) S.events.push('loop'); }
    }
    // батут и катапульта
    const fling = (vx, vy, w) => { for (const b of all()) { const p = b.getWorldCenter(), v = b.getLinearVelocity(); b.setLinearVelocity(pl.Vec2((vx === null ? v.x : vx) - w * (p.y - c.y), vy + w * (p.x - c.x))); b.setAngularVelocity(b.isFixedRotation && b.isFixedRotation() ? 0 : w); } };
    for (const T of S.tramps) if (c.x > T.x && c.x < T.x + TRAMP_L && S.t - T.t > 0.6 && c.y - T.y < 2.6 && wheelsOn(S)) { T.t = S.t; fling(null, T.v, T.w); S.events.push('tramp'); }
    for (const K of S.kats) {
      if (K.on < 0 && S.t - K.t > 3 && c.x > K.x + KAT_L / 2 && c.x < K.x + KAT_L && c.y - K.y < 2.6) { K.on = S.t; S.events.push('katin'); }
      if (K.on >= 0) {
        if (S.t - K.on < KAT_T) for (const b of all()) { const v = b.getLinearVelocity(); b.setLinearVelocity(pl.Vec2(v.x * 0.8, Math.min(v.y, 0))); b.setAngularVelocity(b.getAngularVelocity() * 0.8); }
        else { K.on = -1; K.t = S.t; fling(K.v * Math.cos(K.a), K.v * Math.sin(K.a), K.w); S.events.push('kat'); }
      }
    }
    for (const F of S.fws) {   // кабинки не трогаются, пока в дверях кто-то есть
      const st = fwStay(F.T, F.t);
      if (!(st > 0 && st <= DT * 1.5 && Math.abs(c.x - F.cx) < F.R + 7 && (fwBusy(S, F.x, F.y) || fwBusy(S, F.x + 2 * F.R + FW_C + 0.3, F.y)))) F.t += DT;
      fwSet(F, F.t, false, S);
    }
    for (const g of S.gates8) { const go = g.open && g.rise < GATE8_H + 0.1; g.body.setLinearVelocity(pl.Vec2(0, go ? 9 : 0)); if (go) g.rise += 9 * DT; }
    for (const q of S.tr.pends) if (Math.abs(q[0] - c.x) < 20) { const a = pendA(q, S.t), b = pendA(q, S.t - DT); if (a * b < 0) S.events.push('whoosh'); }
  },
  after(S) {
    S.pops8 = S.pops8.filter((q) => S.t - q.t < 0.9);
    S.shots = S.shots.filter((T) => {
      const p = T.body.getPosition(); let end = S.t - T.t > 6 || p.y < S.tr.killY;
      for (const m of S.tgts) if (!m.hit && Math.hypot(m.x - p.x, tgtY(m.m, S.t) - p.y) < TGT_R + PHYS.gunR) { m.hit = true; S.pops8.push({ x: m.x, y: tgtY(m.m, S.t), t: S.t }); S.events.push('ding'); end = true; break; }
      for (const g of S.gates8) if (!g.open && Math.abs(p.x - g.x) < 0.5 && Math.abs(p.y - g.y - g.h) < 0.75) { g.open = true; S.pops8.push({ x: g.x - 0.2, y: g.y + g.h, t: S.t }); S.events.push('ding'); S.events.push('gate'); end = true; break; }
      if (end) S.world.destroyBody(T.body);
      return !end;
    });
    if (S.state !== 'run') return;
    const c = S.cabPos(), a = S.cab.getAngle();
    if (Math.cos(a) < -0.15) for (let e = S.cab.getContactList(); e; e = e.next) if (e.contact.isTouching() && !e.contact.getFixtureA().isSensor() && !e.contact.getFixtureB().isSensor()) { S.roofHit = true; break; }   // колёсами вверх
    for (const q of S.tr.pends) if (Math.abs(q[0] - c.x) < 12) { const [x, y] = pendAt(q, S.t); if (touchesDisc(S, x, y, PEND_R, ['cargo'])) { S.pendHit = true; break; } }
  },
  // автопилот в кабинке (и перед закрытым бортом) ждёт, а не бьётся в борт
  wait: (S, cx) => S.fws.some((F) => cx > F.x - 4 && cx < F.x + 2 * F.R + FW_C + 1 && ((F.barOn && cx < F.x && cx > F.x - 3.2) || F.cabs.some((Q) => Q.at !== 2 && Math.abs(Q.b.getPosition().x - cx) < 1.6 && Math.abs(Q.b.getPosition().y - S.cabPos().y) < 3 && cx > F.x + FW_C / 2 - 0.3))),
  goal: { shoot: (S) => S.tgts.every((m) => m.hit) },
  fail(S, c) {
    if (S.pendHit) return 'Маятник сбил машинку';
    if (S.roofHit) return 'Приземлились на крышу';
    if (S.lv.task === 'shoot' && c.x > S.flagX + 1 && !S.tgts.every((m) => m.hit)) return 'Сбиты не все мишени';
    return null;
  },
  hud: (S) => [S.xp.turbo.length ? (S.t - S.turboAt < PHYS.turboT ? 'Турбо!' : S.t - S.turboAt < PHYS.turboT + PHYS.turboR ? `Турбо через ${(PHYS.turboT + PHYS.turboR - S.t + S.turboAt).toFixed(1)} с` : 'Турбо готово') : '', S.xp.gun.length ? `Мячи ${S.ammo}` : ''],
  refill(S) { for (const g of S.xp.gun) g.n = PHYS.gunN; S.ammo = S.ammoMax; S.turboAt = -9; },
  whyMap: { 'Собраны не все образцы': 'Собраны не все призы' },
  ico: '<circle cx="12" cy="10.5" r="7"/><circle cx="12" cy="10.5" r="1.4" class="f"/><path d="M12 3.5v14M5 10.5h14M7 5.5l10 10M17 5.5l-10 10"/><path d="M12 10.5L7.5 21.5M12 10.5l4.5 11"/>',
  words: { shoot: 'Сбить все мишени и доехать до флага', collect: ['Взять приз', 'Собрать призы'], gems: 'Призы', items: 'колбы' },
  pads: [
    { k: 'turbo', t: ['turbo'], n: 'Турбо', keys: ['ArrowUp', 'w', 'ц', ' '], svg: '<path d="M13.5 2.5L5 13.5h6L9.5 21.5 19 10h-6.2z"/>' },
    { k: 'gyro', t: ['gyro'], n: 'Гироскоп', keys: ['f', 'а'], svg: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="8.5" ry="3.2"/><path d="M12 1.8v20.4"/><circle cx="12" cy="12" r="1.8" class="f"/>' },
    { k: 'fire', t: ['gun'], n: 'Мяч', keys: ['e', 'у'], svg: '<circle cx="17" cy="7.5" r="3.5"/><path d="M3 20l3.5-7.5 6 3L10 21z"/><path d="M8.5 10.5l1.8-2M12.7 13l2.3-1"/>' }
  ],
  why: {
    'Приземлились на крышу': 'В воздухе держите «Гироскоп» — он выровняет машинку. А в петлю въезжайте быстрее: «Турбо» прямо перед ней.',
    'Маятник сбил машинку': 'Маятник ходит туда-сюда: проезжайте сразу, как только он прошёл над дорогой.',
    'Сбиты не все мишени': 'У мячемёта четыре мяча, целится он вперёд или вверх-вперёд — смотря как поставлен. Стреляйте, когда мишень на линии.',
    'Собраны не все призы': 'Призы висят в петлях и над батутами: до некоторых долетают только с разгона.',
    'Машинка упала': 'Нужен разгон побольше — «Турбо» перед самым краем или в полёте. В воздухе машинку держит гироскоп.'
  },
  whyAuto: {
    'Приземлились на крышу': 'Датчик «полёт» включит гироскоп, как только машинка оторвётся от земли. Перед петлёй нужен датчик «метка» и турбо.',
    'Маятник сбил машинку': 'Автопилот не ждёт: измените скорость машинки — другие колёса, гиря, турбо.',
    'Сбиты не все мишени': 'Мячемёт стреляет, когда сработал датчик: поставьте датчик «метка» и подберите высоту и наклон мячемёта.',
    'Машинка упала': 'Датчик «метка» перед трамплином включит турбо, «полёт» — гироскоп в воздухе.'
  },
  autoTxt(parts) {
    let t = 'Автопилот: моторы крутят вперёд без остановки.';
    if (parts.includes('sensor')) t += ' Турбо, гироскоп и мячемёт слушаются датчиков: пока датчик сработал, турбо включается, как только зарядится, гироскоп держит машинку ровно, а мячемёт на каждое срабатывание стреляет один раз. «Метка» видит жёлтую полосу, «полёт» — что машинка в воздухе, «стена» — ворота впереди, «обрыв» — край.';
    return t;
  }
};
// есть ли кто-то в дверях кабинки (x — край берега): машинка с прицепом от заднего колеса до переднего
function fwBusy(S, x, y) {
  if (Math.abs(S.cabPos().y - y) > 4) return false;
  let a = Infinity, b = -Infinity; for (const w of S.wheels.map((q) => [q.body, q.r]).concat(S.trl ? S.trl.wheels.map((q) => [q, TRL.r]) : [])) { const p = w[0].getPosition().x; a = Math.min(a, p - w[1]); b = Math.max(b, p + w[1]); }
  return a < x + 0.12 && b > x - 0.12;
}
// кабинки колеса обозрения — на свои места к моменту t; борт у берега открыт, пока кабинка стоит
function fwSet(F, t, first, S) {
  const pl = planck, n = fwTurn(F.T, t), stay = fwStay(F.T, t), g = Math.round(n);
  for (const Q of F.cabs) {
    const a = Math.PI + Math.PI / 2 * Q.k - n * Math.PI / 2, x = F.cx + F.R * Math.cos(a), y = F.y + F.R * Math.sin(a);   // по часовой: слева — вверх — вправо
    if (first) Q.b.setPosition(pl.Vec2(x, y)); else { const p = Q.b.getPosition(); Q.b.setLinearVelocity(pl.Vec2((x - p.x) / DT, (y - p.y) / DT)); }
    const at = stay > 0 ? ((g - Q.k) % 4 + 4) % 4 : -1;     // где стоит: 0 — слева, 1 — вверху, 2 — справа, 3 — внизу
    const l = !(at === 0), r = !(at === 2);
    const set = (f, on) => f.setFilterData({ groupIndex: 0, categoryBits: 1, maskBits: on ? 0xFFFF : 0 });
    if (Q.lo !== l) { Q.lo = l; set(Q.l, l); } if (Q.ro !== r) { Q.ro = r; set(Q.r, r); }
    Q.at = at;
  }
  const on = !(stay > 0.7 || (S && F.barOn === false && fwBusy(S, F.x - 0.1, F.y)));
  if (on !== F.barOn) { F.barOn = on; F.bar.setFilterData({ groupIndex: 0, categoryBits: 1, maskBits: on ? 0xFFFF : 0 }); }
}
