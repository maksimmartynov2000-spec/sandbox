// ===================== Шестой мир «Океан»: физика =====================
// Всё под водой: тяжесть слабая, вода тормозит. Детали: балласт (всплывает, пока есть воздух), гребной винт (толкает вперёд или назад),
// торпеда (взрывает завалы, мины и мишени). Участки (карандаш не двигают, кроме завала-ступеньки нет):
//   ['cur', L, u, P, s]   течение вдоль дна над следующими L м, u м/с (меньше 0 — навстречу); с периодом P — прилив: половину периода туда, половину обратно
//   ['vc', L, u, H]       течение вверх (u > 0) или вниз (u < 0) над следующими L м до высоты H (по умолчанию 9)
//   ['kelp', L]           водоросли на следующих L м: до 2,2 м над дном всё вязнет, а винты не крутятся
//   ['mine', h, dx, A, P, s] мина на высоте h над дном (через dx м); с A и P ходит вверх-вниз на A м с периодом P
//   ['rub', h]            завал из камней высотой h: только торпедой
//   ['clam', P, s]        раковина: раз в P с захлопывается (сдвиг s) и стоит закрытой; ширина CLAM_W
//   ['bell', dx]          воздушный колокол: коснулись — балласт снова полон
Object.assign(PHYS, {
  seaG: 4, seaDrag: 0.35, seaSpin: 2.2,        // вода: тяжесть, сопротивление (доля скорости в секунду), гашение вращения
  curK: 1.1,                                    // течение: сила на 1 м² детали при разнице скоростей 1 м/с
  kelpA: 1.5, kelpB: 1.1, kelpH: 2.2,           // водоросли: сопротивление (м/с² и 1/с), высота
  ballF: 17, ballT: 4, ballLevel: 2.5, ballTop: 13, ballTopA: 7,           // балласт: сила вверх, секунд воздуха, держит ровно
  screwF: 13,                                   // гребной винт
  floatSea: 9,                                  // поплавок под водой тянет вверх
  torpV: 13, torpR: 1.1, mineR: 0.42, mineSee: 5            // торпеда: скорость, радиус взрыва; мина
});
const CLAM_W = 2.2, CLAM_T = 1.3;   // раковина: ширина, сколько секунд закрыта
xPart('ballast', 'ba', { name: 'Балласт', kind: 'node', slot: 'gad', x: { hb: [0.3, 0.24], d: 1.4, ord: 3 }, about: 'Камера с воздухом: пока держите «Всплыть», тянет машинку вверх. Держит машинку ровно. Воздуха — на 4 секунды, колокол на дне наполняет камеры снова.' });
xPart('screw', 'sc', { name: 'Гребной винт', kind: 'node', slot: 'gad', dir: true, dirs: 2, x: { hb: [0.34, 0.26], d: 0.8, ord: 4 }, about: 'Толкает машинку в воде, пока крутится, — и на дне, и на плаву. В водорослях не работает. Нажмите на поставленный ещё раз — развернётся.' });
xPart('torpedo', 'to', { name: 'Торпеда', kind: 'node', slot: 'gad', x: { hb: [0.42, 0.13], d: 1, ord: 4 }, about: 'Одно нажатие — одна торпеда: плывёт прямо вперёд и взрывается о завал, мину или мишень. Первой уходит передняя.' });
xOp('cur', 'curs', (p, [, L, u, P, s]) => p.add('curs', [p.r3(p.x), p.r3(p.x + L), u, P || 0, s || 0]));
xOp('vc', 'vcs', (p, [, L, u, H]) => p.add('vcs', [p.r3(p.x), p.r3(p.x + L), u, p.r3(p.y + (H || 9))]));
xOp('kelp', 'kelps', (p, [, L]) => p.add('kelps', [p.r3(p.x), p.r3(p.x + L)]));
xOp('mine', 'mines', (p, [, h, dx, A, P, s]) => p.add('mines', [p.r3(p.x + (dx || 0)), h, A || 0, P || 0, s || 0, p.y]));
xOp('rub', 'rubs', (p, [, h]) => p.add('rubs', [p.r3(p.x), p.r3(p.y), h]));
xOp('clam', 'clams', (p, [, P, s]) => p.add('clams', [p.r3(p.x), p.r3(p.y), P, s || 0]));
xOp('bell', 'bells', (p, [, dx]) => p.add('bells', [p.r3(p.x + (dx || 0)), 0.7, p.y]));
XPOST.push((tr, xl) => {
  for (const m of xl.mines) { m[1] = xUp(tr, m[0], m[1], m[5]); m.length = 5; }      // [x, y, A, P, s]
  for (const b of xl.bells) { b[1] = xUp(tr, b[0], b[1], b[2]); b.length = 2; }
});
XHOLD.push('up', 'scr'); XPRESS.push('torp');
XPH.clam = (S, j) => S.tr.clams[j] && [S.tr.clams[j][2], S.tr.clams[j][3]];
XPH.tide = (S, j) => { const c = S.tr.curs.filter((q) => q[3])[j]; return c && [c[3], c[4]]; };
XPH.mine = (S, j) => { const c = S.tr.mines.filter((q) => q[3])[j]; return c && [c[3], c[4]]; };
XCNT.clam = (tr) => tr.clams.length; XCNT.tide = (tr) => tr.curs.filter((q) => q[3]).length; XCNT.mine = (tr) => tr.mines.filter((q) => q[3]).length;
// скорость течения в точке: вдоль дна (прилив — туда-обратно) и вверх-вниз
function seaCur(tr, x, y, t) {
  let u = 0, v = 0, on = false;
  for (const [a, b, q, P, s] of tr.curs) if (x >= a && x <= b) { u += P ? q * clamp(3 * Math.sin(2 * Math.PI * (t - s) / P), -1, 1) : q; on = true; }
  let up = null; for (const [a, b, q, top] of tr.vcs) if (x >= a && x <= b) up = q * clamp((top - y) / 2, 0, 1);
  return [on ? u : null, up];
}
const mineY = (m, t) => m[1] + (m[3] ? m[2] * Math.sin(2 * Math.PI * (t - m[4]) / m[3]) : 0);
const clamShut = (c, t) => phaseOf(t, c[2], c[3]) < CLAM_T;
function seaBoom(S, x, y, R) {   // взрыв: завалы и мины рядом, мишени отлетают
  const pl = planck; S.booms.push({ x, y, t: S.t }); S.events.push('boom');
  for (const r of S.rubs) if (r.body && x > r.x - R && x < r.x + 1.2 + R && y < r.y + r.h + R) { S.world.destroyBody(r.body); r.body = null; r.t = S.t; }
  for (const m of S.mines) if (!m.gone && Math.hypot(m.x - x, mineY(m.m, S.t) - y) < R + PHYS.mineR) { m.gone = true; m.t = S.t; if (R < 3) S.boomQ.push([m.x, mineY(m.m, S.t)]); }
  for (const t of S.targets) { const p = t.body.getPosition(); if (Math.abs(p.x - x) < R + 0.3 && Math.abs(p.y - y) < R + 1.2) t.body.applyLinearImpulse(pl.Vec2(6 * t.body.getMass(), 2 * t.body.getMass()), pl.Vec2(p.x, p.y + 0.8), true); }
}
// торпеды — по очереди с передней; у флажка испытаний — снова все
function loadTorps(S) { S.torpQ = S.xp.torpedo.slice().sort((a, b) => b.q.p[0] - a.q.p[0] || b.q.p[1] - a.q.p[1]); for (const q of S.torpQ) q.gone = false; }
WX[6] = {
  name: 'Океан', sub: 'Балласт, гребные винты, течения, торпеды, мины и раковины',
  g: PHYS.seaG, tq: 0.42, brake: true,
  base: ['beam', 'wheel', 'motor', 'big', 'spring', 'hinge', 'plate', 'weight', 'float'],
  unlock: { drive: [[1, ['screw']], [6, ['ballast']], [26, ['torpedo']], [56, ['claw']], [66, ['hitch']]], auto: [[1, ['screw']], [6, ['ballast', 'sensor']], [26, ['torpedo']], [56, ['claw']], [66, ['hitch']]] },
  create(S) {
    const pl = planck, tr = S.tr;
    S.air = S.airMax = S.xp.ballast.length * PHYS.ballT;
    S.booms = []; S.boomQ = []; S.torps = [];
    loadTorps(S);
    S.rubs = tr.rubs.map(([x, y, h]) => { const b = S.world.createBody({ position: pl.Vec2(x + 0.6, y + h / 2) }); b.createFixture(pl.Box(0.6, h / 2), { friction: 0, userData: 'rub' }); return { x, y, h, body: b }; });
    S.mines = tr.mines.map((m) => ({ m, x: m[0], gone: false }));
    S.clams = tr.clams.map((c) => { const b = S.world.createBody({ position: pl.Vec2(c[0] + CLAM_W / 2, c[1]) }); const f = b.createFixture(pl.Polygon([pl.Vec2(-CLAM_W / 2, 0), pl.Vec2(-0.7, 1.1), pl.Vec2(0.7, 1.1), pl.Vec2(CLAM_W / 2, 0)]), { friction: 0.6, userData: 'clam' }); return { c, f, shut: null }; });
    S.areaOf = new Map();
    for (const b of S.bodies) S.areaOf.set(b.body, b.area);
    for (const w of S.wheels.concat(S.legs)) S.areaOf.set(w.body, w.area || 0.3);
    for (let b = S.world.getBodyList(); b; b = b.getNext()) if (b.isDynamic()) { b.setLinearDamping(PHYS.seaDrag); b.setAngularDamping(b.getAngularDamping() + PHYS.seaSpin * (S.wheels.some((w) => w.body === b) ? 0.1 : 1)); }
  },
  ctl(S, inp, auto, sense, senseUp) {
    const torp = pressed(S, inp, 'torp');
    return auto ? { up: sense, scr: true, torp: senseUp } : { up: !!inp.up, scr: !!inp.scr, torp };
  },
  step(S) {
    const pl = planck, tr = S.tr, xi = S.xi;
    // течения и водоросли
    if (tr.curs.length || tr.vcs.length || tr.kelps.length) for (let b = S.world.getBodyList(); b; b = b.getNext()) {
      if (!b.isDynamic() || b.torp) continue;
      const p = b.getWorldCenter(), v = b.getLinearVelocity(), A = S.areaOf.get(b) || b.getMass() * 0.7, [u, w] = seaCur(tr, p.x, p.y, S.t);
      let fx = 0, fy = 0;
      if (u !== null) fx += PHYS.curK * A * (u - v.x);
      if (w !== null) fy += PHYS.curK * A * (w - v.y);
      if (inSpan(tr.kelps, p.x)) { const g = groundAt(tr, p.x); if (g !== null && p.y < g + PHYS.kelpH) { const M = b.getMass(); fx -= M * (PHYS.kelpA * clamp(v.x / 0.3, -1, 1) + PHYS.kelpB * v.x); } }
      if (fx || fy) b.applyForce(pl.Vec2(fx, fy), p, true);
    }
    for (const f of S.floats) f.body.applyForce(pl.Vec2(0, PHYS.floatSea), f.body.getWorldPoint(pl.Vec2(f.q.p[0], f.q.p[1])), true);
    const up = xi.up && S.air > 0;
    // выше ballTop над дном балласт слабеет: в «Автопилоте» — раньше, иначе датчик обрыва унёс бы машинку к поверхности
    const cp = S.cabPos(), gy = groundAt(tr, cp.x); if (gy !== null) S.seaY = gy;
    const top = clamp(((S.mode === 'auto' ? PHYS.ballTopA : PHYS.ballTop) - (cp.y - (S.seaY || 0))) / 2, 0, 1);
    for (const b of S.xp.ballast) { b.on = !!up; if (up) b.body.applyForce(pl.Vec2(0, PHYS.ballF * top), b.body.getWorldPoint(b.lp), true); }
    if (up) S.air = Math.max(0, S.air - S.xp.ballast.length * DT);
    if (S.xp.ballast.length && (up || !wheelsOn(S))) levelCar(S, PHYS.ballLevel);   // камеры наверху держат машинку на плаву ровно, даже пустые
    for (const s of S.xp.screw) {
      const p = s.body.getWorldPoint(s.lp), g = groundAt(tr, p.x), stuck = inSpan(tr.kelps, p.x) && g !== null && p.y < g + PHYS.kelpH;
      s.on = !!xi.scr && !stuck; s.stuck = !!xi.scr && !!stuck;
      if (s.on) { const d = s.body.getWorldVector(s.dir); s.body.applyForce(pl.Vec2(d.x * PHYS.screwF, d.y * PHYS.screwF), p, true); }
    }
    if (xi.torp && S.torpQ.length) {
      const q = S.torpQ.shift(), p = q.body.getWorldPoint(pl.Vec2(q.lp.x + 0.3, q.lp.y)), d = q.body.getWorldVector(pl.Vec2(1, 0)), v = q.body.getLinearVelocity();
      q.gone = true;
      const b = S.world.createDynamicBody({ position: p, angle: q.body.getAngle(), bullet: true, gravityScale: 0, fixedRotation: true });
      b.createFixture(pl.Box(0.34, 0.1), { density: 0.4, friction: 0.2, filterGroupIndex: -1, userData: 'torp' });
      b.setLinearVelocity(pl.Vec2(d.x * PHYS.torpV + Math.max(0, v.x) * 0.5, d.y * PHYS.torpV)); b.torp = true;
      S.torps.push({ body: b, t: S.t }); S.events.push('torp');
    }
    for (const c of S.clams) { const sh = clamShut(c.c, S.t); if (sh !== c.solid) { c.solid = sh; c.f.setFilterData({ groupIndex: 0, categoryBits: 1, maskBits: sh ? 0xFFFF : 0 }); if (sh && S.t > 0.1 && Math.abs(S.cabPos().x - c.c[0]) < 25) S.events.push('clam'); } }
  },
  after(S) {
    const run = S.state === 'run';
    // торпеды взрываются о всё твёрдое и рядом с миной
    S.torps = S.torps.filter((T) => {
      const p = T.body.getPosition(); let hit = S.t - T.t > 2.5;
      for (let e = T.body.getContactList(); e && !hit; e = e.next) if (e.contact.isTouching() && !e.contact.getFixtureA().isSensor() && !e.contact.getFixtureB().isSensor()) hit = true;
      if (!hit) hit = S.mines.some((m) => !m.gone && Math.hypot(m.x - p.x, mineY(m.m, S.t) - p.y) < PHYS.mineR + 0.45);
      if (hit) { const q = p.clone(); S.world.destroyBody(T.body); seaBoom(S, q.x + 0.3, q.y, PHYS.torpR); }
      return !hit;
    });
    for (const [x, y] of S.boomQ.splice(0)) seaBoom(S, x, y, 1.6);
    S.booms = S.booms.filter((b) => S.t - b.t < 1);
    if (!run) return;
    for (const m of S.mines) if (!m.gone && Math.abs(m.x - S.cabPos().x) < 9 && touchesDisc(S, m.x, mineY(m.m, S.t), PHYS.mineR, ['cargo', 'item'])) { S.mineHit = true; m.gone = true; seaBoom(S, m.x, mineY(m.m, S.t), 0.5); break; }
    for (const c of S.clams) {
      const sh = clamShut(c.c, S.t);
      if (sh && c.shut === false) {   // захлопнулась: внутри — машинка?
        const [x, y] = c.c;
        if (carBodies(S).concat(S.trl ? S.trl.wheels : []).some((b) => { const p = b.getWorldCenter(); return p.x > x + 0.1 && p.x < x + CLAM_W - 0.1 && p.y < y + 2.4; }) || touchesDisc(S, x + CLAM_W / 2, y + 0.65, 0.5, ['cargo'])) S.clamHit = true;
      }
      c.shut = sh;
    }
    for (const [x, y] of S.tr.bells) if (S.air < S.airMax - 0.2 && touchesPoint(S, x, y)) { S.air = S.airMax; S.events.push('bubble'); }
  },
  fail(S) {
    if (S.mineHit) return 'Мина взорвалась';
    if (S.clamHit) return 'Раковина захлопнулась';
    return null;
  },
  keep: true,   // клешню датчики не разжимают
  see: (S, p, f) => S.mines.some((m) => { if (m.gone) return false; const dx = m.x - p.x, dy = mineY(m.m, S.t) - p.y, k = dx * f.x + dy * f.y; return k > 0 && k < PHYS.mineSee && Math.abs(dy * f.x - dx * f.y) < 0.7; }),   // датчик стены чует мину издали
  hud: (S) => [S.airMax ? `Воздух ${S.air.toFixed(1)} с` : '', S.xp.torpedo.length ? `Торпеды ${S.torpQ.length}` : ''],
  refill(S) { S.air = S.airMax; loadTorps(S); },
  whyMap: { 'Колба осталась позади': 'Сундук остался позади', 'Колба упала в пропасть': 'Сундук упал в пропасть', 'Собраны не все образцы': 'Собраны не все жемчужины' },
  ico: '<path d="M2.5 9c2.4-2 4.7-2 7.1 0s4.7 2 7.1 0 3.6-1.8 4.8-1"/><path d="M4 16.5c2.6-3.2 8.6-3.6 11.6 0-3 3.6-9 3.2-11.6 0z"/><path d="M15.6 16.5l4.4-2.6v5.2z"/><circle cx="7.6" cy="15.9" r=".7" class="f"/>',
  words: { bring: 'Довезти сундук за флаг', collect: ['Взять жемчужину', 'Собрать жемчужины'], items: 'сундуки', gems: 'Жемчужины' },
  pads: [
    { k: 'up', t: ['ballast'], n: 'Всплыть', keys: ['ArrowUp', 'w', 'ц', ' '], svg: '<path d="M5 13.5a7 7 0 0 0 14 0c0-1-.2-2-.6-2.8H5.6A7 7 0 0 0 5 13.5z"/><path d="M12 8V2.5M9 5.5l3-3 3 3"/>' },
    { k: 'scr', t: ['screw'], n: 'Гребные винты', keys: ['f', 'а'], svg: '<circle cx="12" cy="12" r="1.8" class="f"/><path d="M12 10.2c-2.6-2.4-2.6-6.8 0-7.7 2.6.9 2.6 5.3 0 7.7zM13.6 12.9c3.4-.9 7.2 1.3 6.7 4-2.1 1.8-5.9-.4-6.7-4zM10.4 12.9c-.8 3.6-4.6 5.8-6.7 4-.5-2.7 3.3-4.9 6.7-4z"/>' },
    { k: 'torp', t: ['torpedo'], n: 'Торпеда', keys: ['e', 'у'], svg: '<path d="M6 9h8.5c3.2 0 6 1.4 6 3s-2.8 3-6 3H6z"/><path d="M6 9.5L2.8 7.5v9L6 14.5" class="f"/><path d="M15.5 9.2v5.6"/>' }
  ],
  why: {
    'Мина взорвалась': 'Мину можно взорвать торпедой издалека, проплыть над ней или дождаться, пока она отойдёт.',
    'Раковина захлопнулась': 'Раковина закрывается раз в несколько секунд: дождитесь, пока откроется, и проезжайте сразу. Или проплывите сверху.',
    'Сундук остался позади': 'Клешню отпускать не нужно — сундук должен доехать до флага вместе с машинкой.',
    'Сундук упал в пропасть': 'Держите сундук клешнёй и всплывайте раньше.',
    'Собраны не все жемчужины': 'Жемчужины висят и над дном: некоторые достаются, только если всплыть.'
  },
  whyAuto: {
    'Мина взорвалась': 'Датчик «стена» замечает мину впереди и пускает торпеду. Поставьте торпеду на высоте мины.',
    'Раковина захлопнулась': 'Автопилот не ждёт: измените скорость машинки (колёса, винты) или проплывите над раковиной.'
  },
  autoTxt(parts) {
    let t = 'Автопилот: моторы и гребные винты крутят вперёд без остановки.';
    if (parts.includes('sensor')) t += ' Балласт и торпеды слушаются датчиков: пока датчик сработал, балласт поднимает машинку, а в момент срабатывания уходит одна торпеда. Датчик «стена» видит препятствие и мину впереди, «обрыв» — яму, «метка» — жёлтую полосу на дне, «полёт» — что машинка плывёт. Клешня держит сундук сама.';
    return t;
  }
};
