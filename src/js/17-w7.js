// ===================== Седьмой мир «Вулкан»: физика =====================
// Тяжесть обычная. Детали: охладитель (вода превращает лаву впереди в камень), каменное колесо (не горит в потоке лавы), бур (проходит скалу).
// Участки:
//   ['lava', L, dh]        лавовое озеро: без корки — проигрыш; дальний берег выше на dh
//   ['flow', L]            поток лавы поперёк дороги (мелкий): обычные колёса в нём сгорают за FLOW_T секунд, каменные — нет; вода его тоже остужает
//   ['mass', T, h]         скала на дороге длиной T и высотой h: только буром
//   ['fount', P, s, H]     лавовый фонтан: раз в P с (сдвиг s) бьёт вверх на H м, первые FOUNT_T секунд периода
//   ['spr', dx]            источник: коснулись — вода в охладителях снова полная
// Общие участки здесь: ['M'] — вулканические бомбы, ['V'] — лава сзади, ['z'] — каменные плиты над лавой, ['k'] — тонкая корка, ['n'] — пепел, ['G'] — гейзер.
Object.assign(PHYS, {
  stonew: { d: 1.35, fr: 1.15, torque: 40, speed: 8.6 },     // каменное колесо: тяжелее обычного, тянет сильнее
  coolT: 2.5, coolL: 3.6, crustT: 7,             // охладитель: секунд воды, на сколько метров достаёт; сколько секунд держится корка
  flowBurn: 0.4,                               // сколько секунд обычное колесо выдерживает в потоке
  drillR: 2.1, drillL: 0.75, drillT: 0.16     // бур: радиус прохода, вылет, секунд на один камень
});
const LAVA_C = 0.5, LAVA_D = 2.6, LAVA_Y = 0.3, FOUNT_T = 1.3, MASS_C = 0.6;   // клетка корки; глубина озера; уровень лавы ниже дороги; фонтан; камень скалы
xPart('cooler', 'co', { name: 'Охладитель', kind: 'node', slot: 'gad', x: { hb: [0.34, 0.24], d: 1.1, ord: 4 }, about: 'Пока держите «Вода», остужает лаву впереди на 3 метра: она становится камнем на 7 секунд. Воды — на две с половиной секунды (два охладителя — вдвое дольше), источник наполняет снова; вдали от лавы она не тратится.' });
xPart('drill', 'dr', { name: 'Бур', kind: 'node', slot: 'gad', x: { hb: [0.46, 0.24], d: 1.6, ord: 4 }, about: 'Пока держите «Бур», крошит скалу перед собой — на два метра вверх и вниз.' });
xPart('stonew', 'sw', { name: 'Каменное колесо', kind: 'node', slot: 'wheel', wheel: true, r: 0.8, x: { ord: 6 }, about: 'Не горит в потоке лавы и тянет сильнее обычного. Тяжёлое.' });
xOp('lava', 'lavas', (p, [, L, dh]) => { const x = p.r3(p.x), y = p.r3(p.y); p.add('lavas', [x, p.r3(x + L), y]); p.pt(p.x, p.y - LAVA_D); p.pt(p.x + L, p.y); p.pt(p.x, y + (dh || 0)); });
xOp('flow', 'flows', (p, [, L]) => { p.add('flows', [p.r3(p.x), p.r3(p.x + L), p.r3(p.y)]); p.pt(p.x + L, p.y); });
xOp('mass', 'masses', (p, [, T, h]) => { p.add('masses', [p.r3(p.x), p.r3(p.x + T), p.r3(p.y), h]); p.pt(p.x + T, p.y); });
xOp('fount', 'founts', (p, [, P, s, H]) => p.add('founts', [p.r3(p.x), p.r3(p.y), P, s || 0, H || 5]));
xOp('spr', 'springs', (p, [, dx]) => p.add('springs', [p.r3(p.x + (dx || 0)), 0.5, p.y]));
XPOST.push((tr, xl) => { for (const b of xl.springs) { b[1] = xUp(tr, b[0], b[1], b[2]); b.length = 2; } });
XHOLD.push('cool', 'drill');
XPH.fount = (S, j) => S.tr.founts[j] && [S.tr.founts[j][2], S.tr.founts[j][3]];
XCNT.fount = (tr) => tr.founts.length;
const fountOn = (F, t) => phaseOf(t, F[2], F[3]) < FOUNT_T;
WX[7] = {
  name: 'Вулкан', sub: 'Охладитель, каменные колёса, бур, лавовые озёра, фонтаны и бомбы',
  base: ['beam', 'wheel', 'motor', 'big', 'spring', 'hinge', 'plate', 'weight', 'rocket'],
  unlock: { drive: [[1, ['cooler']], [6, ['stonew']], [11, ['drill']], [66, ['hitch']]], auto: [[1, ['cooler', 'sensor']], [6, ['stonew']], [11, ['drill']], [66, ['hitch']]] },
  create(S) {
    const pl = planck, tr = S.tr, W = S.world;
    S.water = S.waterMax = S.xp.cooler.length * PHYS.coolT; S.heat = 0;
    // клетки лавы: остывшая — твёрдая корка (до until), остальное время сквозь неё проваливаются
    const cells = (x0, x1, y, h) => { const out = [], n = Math.round((x1 - x0) / LAVA_C), w = (x1 - x0) / n; for (let k = 0; k < n; k++) out.push({ x: x0 + (k + 0.5) * w, w, y, h, until: -1, f: null }); return out; };
    S.lava = tr.lavas.map(([x0, x1, y]) => ({ x0, x1, y, cells: cells(x0, x1, y, 0.5) }));
    S.flow = tr.flows.map(([x0, x1, y]) => ({ x0, x1, y, cells: cells(x0, x1, y, 0) }));
    for (const L of S.lava) {
      L.body = W.createBody({ position: pl.Vec2(0, 0) });
      for (const q of L.cells) { q.f = L.body.createFixture(pl.Box(q.w / 2 + 0.01, 0.2, pl.Vec2(q.x, L.y - 0.2), 0), { friction: PHYS.groundFr, userData: 'crust', filterMaskBits: 0 }); }
    }
    S.masses = tr.masses.map(([x0, x1, y, h]) => {
      const nx = Math.max(1, Math.round((x1 - x0) / MASS_C)), ny = Math.max(1, Math.round(h / MASS_C)), w = (x1 - x0) / nx, u = h / ny, body = W.createBody({ position: pl.Vec2(0, 0) }), list = [];
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + (i + 0.5) * w, yy = y + (j + 0.5) * u; list.push({ x, y: yy, w, h: u, hp: PHYS.drillT, f: body.createFixture(pl.Box(w / 2, u / 2, pl.Vec2(x, yy), 0), { friction: 0.2, userData: 'mass' }) }); }
      return { x0, x1, y, h, body, list };
    });
    S.dust7 = [];
  },
  ctl: (S, inp, auto, sense) => (auto ? { cool: sense, drill: sense } : { cool: !!inp.cool, drill: !!inp.drill }),
  step(S) {
    const xi = S.xi;
    // вода: всё, что впереди охладителя в пределах coolL, застывает
    const near = S.lava.concat(S.flow), reach = (q) => { const p = q.body.getWorldPoint(q.lp); return near.some((L) => p.x < L.x1 + 0.6 && p.x > L.x0 - PHYS.coolL && Math.abs(p.y - L.y) < 4); };
    const wet = !!xi.cool && S.water > 0 && S.xp.cooler.some(reach);   // без лавы рядом вода не тратится
    for (const q of S.xp.cooler) q.on = wet;
    if (wet) {
      S.water = Math.max(0, S.water - DT);
      for (const q of S.xp.cooler) {
        const p = q.body.getWorldPoint(q.lp);
        for (const L of near) {
          if (p.x > L.x1 + 1 || p.x < L.x0 - PHYS.coolL - 1 || Math.abs(p.y - L.y) > 4) continue;
          for (const c of L.cells) if (c.x > p.x - 0.6 && c.x < p.x + PHYS.coolL) { if (c.until < S.t && Math.abs(c.x - S.cabPos().x) < 20 && !S.hiss) { S.events.push('hiss'); S.hiss = 20; } c.until = S.t + PHYS.crustT; }
        }
      }
    }
    if (S.hiss) S.hiss--;
    for (const L of S.lava) for (const c of L.cells) { const hard = c.until > S.t; if (hard !== !!c.hard) { c.hard = hard; c.f.setFilterData({ groupIndex: 0, categoryBits: 1, maskBits: hard ? 0xFFFF : 0 }); } }
    // бур
    for (const q of S.xp.drill) {
      q.on = !!xi.drill; q.bite = false; if (!q.on) continue;
      const d = q.body.getWorldVector(q.dir), p = q.body.getWorldPoint(q.lp), tx = p.x + d.x * PHYS.drillL, ty = p.y + d.y * PHYS.drillL;
      for (const M of S.masses) {
        if (tx < M.x0 - 2 || tx > M.x1 + 2) continue;
        for (const c of M.list) if (c.f && c.x - tx < 1 && c.x - tx > -1.6 && Math.abs(c.y - ty) < PHYS.drillR) {
          c.hp -= DT; q.bite = true;
          if (c.hp <= 0) { M.body.destroyFixture(c.f); c.f = null; S.dust7.push({ x: c.x, y: c.y, t: S.t }); if (!(S.crunch > S.t)) { S.crunch = S.t + 0.12; S.events.push('crunch'); } }
        }
      }
    }
    for (const F of S.tr.founts) if (Math.abs(F[0] - S.cabPos().x) < 25 && phaseOf(S.t, F[2], F[3]) < DT * 1.5) S.events.push('fount');
  },
  after(S) {
    S.dust7 = S.dust7.filter((q) => S.t - q.t < 0.6);
    if (S.state !== 'run') return;
    const near = S.wheels.concat(S.trl ? S.trl.wheels.map((body) => ({ body, r: TRL.r })) : []), cell = (L, x) => L.cells[clamp(Math.floor((x - L.x0) / (L.x1 - L.x0) * L.cells.length), 0, L.cells.length - 1)];
    // озеро: что-то опустилось ниже поверхности лавы
    const c = S.cabPos();
    for (const L of S.lava) {
      if (c.x < L.x0 - 8 || c.x > L.x1 + 14) continue;
      const low = (p, r) => p.x > L.x0 && p.x < L.x1 && p.y - r < L.y - LAVA_Y - 0.35 && p.y > L.y - LAVA_D - 1;
      if (near.some((w) => low(w.body.getPosition(), w.r || TRL.r)) || low(c, 0.45)) { S.burnt = true; break; }
    }
    // поток: обычное колесо стоит в лаве
    let hot = false;
    for (const L of S.flow) if (c.x > L.x0 - 8 && c.x < L.x1 + 14) for (const w of near) {
      if (w.q && w.q.t === 'stonew') continue;
      const p = w.body.getPosition(); if (p.x > L.x0 && p.x < L.x1 && p.y - (w.r || TRL.r) < L.y + 0.12 && cell(L, p.x).until < S.t) hot = true;
    }
    S.heat = hot ? S.heat + DT : Math.max(0, S.heat - DT * 0.5);
    if (S.heat > PHYS.flowBurn) S.burnW = true;
    for (const F of S.tr.founts) if (fountOn(F, S.t) && Math.abs(F[0] - c.x) < 8) for (let h = 0.4; h < F[4] - 0.3; h += 0.8) if (touchesDisc(S, F[0], F[1] + h, 0.35, ['cargo'])) { S.fountHit = true; break; }
    for (const [x, y] of S.tr.springs) if (S.water < S.waterMax - 0.2 && touchesPoint(S, x, y)) { S.water = S.waterMax; S.events.push('fill'); }
  },
  fail: (S) => (S.burnt ? 'Машинка сгорела в лаве' : S.burnW ? 'Колёса сгорели в лаве' : S.fountHit ? 'Лавовый фонтан обжёг машинку' : null),
  hud: (S) => [S.waterMax ? `Вода ${S.water.toFixed(1)} с` : ''],
  refill(S) { S.water = S.waterMax; },
  whyMap: { 'Метеорит попал в кабину': 'Вулканическая бомба попала в кабину', 'Лавина догнала': 'Лава догнала', 'Машинка упала': 'Машинка упала в лаву', 'Собраны не все образцы': 'Собраны не все рубины' },
  ico: '<path d="M2.5 20.5L9 9.5h6l6.5 11z"/><path d="M9 9.5c1 2.2 1 3.8 0 5.5M13 9.5c-.6 2.6 1.4 3.6.8 6.5"/><path d="M12 6.5V3M8.5 6L7 3.8M15.5 6L17 3.8"/>',
  words: { collect: ['Взять рубин', 'Собрать рубины'], gems: 'Рубины', items: 'колбы' },
  pads: [
    { k: 'cool', t: ['cooler'], n: 'Вода', keys: ['ArrowUp', 'w', 'ц', ' '], svg: '<path d="M12 3c3.6 4.6 5.6 7.6 5.6 10.4a5.6 5.6 0 0 1-11.2 0C6.4 10.6 8.4 7.6 12 3z"/><path d="M9.3 13.8a2.8 2.8 0 0 0 2.4 2.8"/>' },
    { k: 'drill', t: ['drill'], n: 'Бур', keys: ['e', 'у'], svg: '<path d="M3 8h6v8H3z"/><path d="M9 7.5L21 12 9 16.5z"/><path d="M12 8.8l1.5 6M15.5 10.1l1 3.8"/>' }
  ],
  why: {
    'Машинка сгорела в лаве': 'Держите «Вода» чуть раньше берега и до самого конца озера. Застывший камень держится 7 секунд.',
    'Колёса сгорели в лаве': 'Обычные колёса в потоке сгорают. Поставьте каменные, остудите поток водой или перепрыгните.',
    'Лавовый фонтан обжёг машинку': 'Фонтан бьёт раз в несколько секунд: дождитесь, пока он стихнет, и сразу проезжайте.',
    'Вулканическая бомба попала в кабину': 'Пластина над кабиной защитит от бомб.',
    'Лава догнала': 'Нужна машинка быстрее: большие колёса, ракеты, меньше лишнего веса.',
    'Машинка упала в лаву': 'По плитам и тонкой корке — быстро и налегке, через пропасть — с разгона.',
    'Собраны не все рубины': 'Рубины висят и над дорогой: до некоторых машинка должна дотянуться.'
  },
  whyAuto: {
    'Машинка сгорела в лаве': 'Датчик «обрыв» у переднего колеса включает воду у самого берега. Воды хватает на две с половиной секунды — на длинное озеро нужны два.',
    'Лавовый фонтан обжёг машинку': 'Автопилот не ждёт: измените скорость машинки — другие колёса, гиря, ракета.'
  },
  autoTxt(parts) {
    let t = 'Автопилот: моторы крутят вперёд без остановки.';
    if (parts.includes('sensor')) t += ' Охладитель, бур и ракеты слушаются датчиков: пока датчик сработал — работают. «Обрыв» видит и край лавового озера, «стена» — скалу впереди, «метка» — жёлтую полосу, «полёт» — что машинка в воздухе.';
    return t;
  }
};
