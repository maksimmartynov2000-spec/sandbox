// Проверка ядра: правила сборки, трассы и все уровни (у каждого есть эталонная машинка — она должна пройти на три звезды).
// node tests/levels.js            — всё
// node tests/levels.js drive 14   — один уровень
const { load } = require('./load.js');
const G = load();

let fails = 0, oks = 0;
function ok(cond, msg) { if (cond) oks++; else { fails++; console.log('  ✗ ' + msg); } }

const only = process.argv.slice(2);

if (!only.length) {
  console.log('Правила сборки');
  const grid = { W: 8, H: 4, cab: [3, 1] };
  const m = G.newMachine(grid);
  ok(G.placePart(m, { t: 'beam', a: [0, 0], b: [3, 0] }, grid).ok, 'балка на 3 клетки ставится');
  ok(!G.placePart(m, { t: 'beam', a: [0, 0], b: [4, 0] }, grid).ok, 'балка на 4 клетки не ставится');
  ok(!G.placePart(m, { t: 'beam', a: [3, 0], b: [0, 0] }, grid).ok, 'вторая балка на том же месте не ставится');
  ok(!G.placePart(m, { t: 'beam', a: [8, 0], b: [9, 0] }, grid).ok, 'за сеткой не ставится');
  ok(!G.placePart(m, { t: 'motor', p: [0, 0] }, grid).ok, 'мотор без колеса не ставится');
  ok(G.placePart(m, { t: 'wheel', p: [0, 0] }, grid).ok, 'колесо ставится');
  ok(!G.placePart(m, { t: 'big', p: [0, 0] }, grid).ok, 'два колеса в одном узле — нельзя');
  ok(G.placePart(m, { t: 'motor', p: [0, 0] }, grid).ok, 'мотор на колесо ставится');
  ok(!G.placePart(m, { t: 'motor', p: [0, 0] }, grid).ok, 'второй мотор — нельзя');
  ok(!G.placePart(m, { t: 'plate', c: [3, 1] }, grid).ok, 'пластина на кабину — нельзя');
  ok(G.placePart(m, { t: 'rocket', p: [1, 1], d: 1 }, grid).ok, 'ракета ставится');
  ok(!G.placePart(m, { t: 'balloon', p: [1, 1] }, grid).ok, 'шар в узел с ракетой — нельзя');
  const w = m.parts.find((q) => q.t === 'wheel');
  G.removePart(m, w);
  ok(!m.parts.some((q) => q.t === 'motor'), 'с колесом снимается и мотор');
  const big = G.mkM([1, 0], 'b 0 0 7 0; w 0 0; m 0 0; o 1 1');
  const fit = G.fitMachine(big, { W: 8, H: 4, cab: [3, 1] }, ['beam', 'wheel', 'motor']);
  ok(fit.parts.length === 2, 'подгонка под уровень убирает лишнее (длинную балку, шар)');

  console.log('Трассы');
  for (const t of G.TRACKS) {
    const tr = G.buildTrack(t.tr);
    ok(tr.endX > 40 && tr.segs.length >= 1, 'трасса песочницы ' + t.n);
  }
  const h = G.flatHeights(); for (let k = 30; k < 33; k++) h[k] = null; for (let k = 50; k < 60; k++) h[k] = 2;
  const own = G.buildTrack(G.heightsToTrack(h));
  ok(own.segs.length === 2 && G.groundAt(own, 12 + 31) === null && G.groundAt(own, 12 + 55) === 2, 'своя трасса: яма и подъём');
  const tr = G.buildTrack([['f', 5], ['g', 3, 1], ['f', 5]]);
  ok(G.groundAt(tr, 18.5) === null && Math.abs(G.groundAt(tr, 21) - 1) < 1e-9, 'яма: земли нет, за ней выше на 1');
}

console.log('Тоннель, лёд, груз');
if (!only.length) {
  const tr = G.buildTrack([['f', 4], ['c', 6, 2], ['i', 5, 1], ['f', 4]]);
  ok(tr.roofs.length === 1 && tr.roofs[0][0] === 16 && tr.roofs[0][1] === 22 && tr.roofs[0][2] === 2, 'тоннель: потолок на 16…22 м, на высоте 2');
  ok(G.onIce(tr, 24) && !G.onIce(tr, 21) && Math.abs(G.groundAt(tr, 27) - 1) < 1e-9, 'лёд: 22…27 м, подъём на 1');
  ok(G.topAt(G.mkM([1, 0], 'p 2 0; b 2 1 2 2; b 3 1 3 2; w 0 0; w 3 0; m 0 0; b 0 0 1 0'), 2) === 1, 'груз встаёт в коробку между стойками, а не на них');
  // на льду колёса буксуют: на земляную горку машинка заезжает, на такую же ледяную — нет
  const car = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 0 0; m 3 0');
  const lvN = { task: 'flag', tr: [['f', 2], ['s', 10, 3], ['f', 4]], W: 8, H: 4, cab: [1, 0], lim: 99 };
  const lvI = Object.assign({}, lvN, { tr: [['f', 2], ['i', 10, 3], ['f', 4]] });
  const Sn = G.simRun(lvN, car, 'drive', () => ({ gas: 1 }), 20), Si = G.simRun(lvI, car, 'drive', () => ({ gas: 1 }), 20);
  ok(Sn.state === 'win' && Si.state === 'run', `лёд: на земляную горку заехала (${Sn.state}), на ледяную — нет (${Si.state}, x=${Si.cabPos().x.toFixed(1)})`);
  const lvT = { task: 'time', time: 1, tr: [['f', 30]], W: 8, H: 4, cab: [1, 0], lim: 99 };
  const St = G.simRun(lvT, car, 'drive', () => ({ gas: 1 }), 5);
  ok(St.state === 'fail' && St.why === 'Не успели', 'на время: не успели — проигрыш');
  const lvM = { task: 'target', target: [20, 26], tr: [['f', 30]], W: 8, H: 4, cab: [1, 0], lim: 99 };
  const Sm = G.simCreate(lvM, car, 'drive');
  Sm.targets[0].body.setTransform(Sm.targets[0].body.getPosition(), 1.2);
  G.simStep(Sm, { gas: 0 });
  ok(Sm.state === 'run', 'две мишени: одной сбитой мало');
}

console.log('Прицеп');
if (!only.length) {
  const grid = { W: 8, H: 4, cab: [3, 1] };
  const m = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0');
  ok(G.placePart(m, { t: 'hitch', p: [0, 0] }, grid).ok, 'сцепка ставится');
  ok(!G.placePart(m, { t: 'hitch', p: [3, 0] }, grid).ok, 'вторая сцепка — нельзя');
  ok(G.hitchOf(m).ok, 'сцепка на конце балки держится');
  const lv = { task: 'tow', trailer: { cargo: 1 }, tr: [['f', 20]], W: 8, H: 4, cab: [1, 0], lim: 99 };
  const S1 = G.simRun(lv, m, 'drive', () => ({ gas: 1 }), 30);
  ok(S1.state === 'win' && S1.crates.length === 1, `со сцепкой прицеп с ящиком доезжает (${S1.state} ${S1.why})`);
  const g = G.trailerAt(m, {})[0];
  ok(Math.abs(g.hx) < 1e-9 && g.x1 < g.hx && g.wheels.length === 2, 'прицеп стоит позади сцепки');
  const no = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0');
  const S2 = G.simRun(lv, no, 'drive', () => ({ gas: 1 }), 30);
  ok(S2.state === 'fail' && /сцепка/.test(S2.why), `без сцепки прицеп остаётся на старте (${S2.why})`);
  const air = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0; c 0 3');
  ok(!G.hitchOf(air).ok && !G.simCreate(lv, air, 'drive').trl.joint, 'сцепка в пустом узле прицеп не держит');
  const hill = { task: 'tow', trailer: { heavy: 1 }, tr: [['f', 6], ['s', 10, 4], ['f', 10]], W: 8, H: 4, cab: [1, 0], lim: 99 };
  const car = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 0 0; m 3 0; c 0 0');
  const S3 = G.simRun(hill, car, 'drive', () => ({ gas: 1 }), 30), S4 = G.simRun(Object.assign({}, hill, { trailer: {} }), car, 'drive', () => ({ gas: 1 }), 30);
  ok(S3.state === 'run' && S4.state === 'win', `тяжёлый прицеп маленькие колёса в горку не тянут, обычный — тянут (${S3.state}, ${S4.state})`);
  // длина прицепа, две секции, пружины на колёсах прицепа
  const gN = G.trailerAt(m, {})[0], gS = G.trailerAt(m, { len: 'short' })[0], gL = G.trailerAt(m, { len: 'long' })[0];
  ok(gS.len < gN.len && gN.len < gL.len && Math.abs(gN.len - 2.4) < 1e-9, `прицепы трёх длин (${gS.len}, ${gN.len}, ${gL.len})`);
  const two = G.trailerAt(m, { n: 2 });
  ok(two.length === 2 && two[1].hx < two[0].x0 && two[1].x1 < two[0].x0, 'двойной прицеп: вторая секция позади первой');
  ok(Math.abs(G.trailerSpan({ n: 2 }) - (two[0].hx - two[1].x0)) < 0.2, 'место под двойной прицеп в мастерской');
  const tg = G.levelGrid({ trailer: { n: 2 }, W: 8, H: 4, cab: [3, 1] });
  ok(tg.trl === 4, 'у двойного прицепа четыре колеса под пружины');
  const ms = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0; c 0 0');
  ok(G.canPlace(ms, { t: 'spring', tw: 0 }, tg).ok && G.canPlace(ms, { t: 'spring', tw: 3 }, tg).ok, 'пружина ставится на колесо прицепа');
  ok(!G.canPlace(ms, { t: 'spring', tw: 4 }, tg).ok && !G.canPlace(ms, { t: 'spring', tw: 0 }, grid).ok, 'пружина — только на колёса, которые есть');
  ok(!G.canPlace(G.mkM([1, 0], 'b 0 0 1 0; c 0 0; S 0'), { t: 'spring', tw: 0 }, tg).ok, 'вторая пружина на то же колесо — нельзя');
  ok(!G.canPlace(ms, { t: 'motor', tw: 0 }, tg).ok, 'на колесо прицепа — только пружина');
  const glass = { task: 'tow', load: 'glass', trailer: { cargo: 1 }, tr: [['f', 6], ['b', 12, 0.4, 4], ['f', 8]], W: 8, H: 4, cab: [1, 0], lim: 99 };
  const big = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0; c 0 0');
  const Sg1 = G.simRun(glass, big, 'drive', () => ({ gas: 1 }), 30), Sg2 = G.simRun(glass, G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0; c 0 0; S 0; S 1'), 'drive', () => ({ gas: 1 }), 30);
  ok(Sg1.state === 'fail' && /Стекло/.test(Sg1.why) && Sg2.state === 'win', `стекло на прицепе: без пружин бьётся на кочках, с пружинами — доезжает (${Sg1.why}, ${Sg2.state})`);
  ok(G.mCount(G.mkM([1, 0], 'b 0 0 1 0; c 0 0; S 0; S 1')) === 4, 'пружины прицепа считаются деталями');
  const Ss = G.simCreate({ sbx: true, task: 'flag', tr: [['f', 20]], lim: 999 }, m, 'drive');
  ok(!!Ss.trl && !!Ss.trl.joint && !G.simCreate({ sbx: true, task: 'flag', tr: [['f', 20]], lim: 999 }, no, 'drive').trl, 'в песочнице прицеп появляется, если есть сцепка');
}

console.log('Уровни');
for (const mode of ['drive', 'auto']) {
  if (only[0] && only[0] !== mode) continue;
  const list = G.LEVELS[mode];
  if (!only.length) ok(list.length === 100, `${mode}: 100 уровней (сейчас ${list.length})`);
  const names = new Set();
  for (const lv of list) {
    if (only[1] && +only[1] !== lv.i) continue;
    const tag = `${mode} #${lv.i} «${lv.n}»`;
    ok(!names.has(lv.n), tag + ': название не повторяется'); names.add(lv.n);
    ok(lv.ref && lv.ref.m, tag + ': есть эталон');
    if (!lv.ref) continue;
    const m = lv.ref.m, grid = G.levelGrid(lv);
    ok(m.parts.every((q) => lv.parts.includes(q.t)), tag + ': эталон только из доступных деталей');
    const fit = G.fitMachine(m, grid, lv.parts);
    ok(fit.parts.length === m.parts.length, tag + ': эталон помещается в сетку');
    if (lv.load === 'glass') {
      // стекло эталон везёт с запасом: удары и тряска прицепа не ближе 80 % к порогу (иначе мелочи физики на устройстве его разобьют)
      const Sg = G.simRun(lv, m, mode, (S) => { const x = S.cabPos().x; return { gas: 1, gad: !!(lv.ref.gad && lv.ref.gad.some(([a, b]) => x >= a && x <= b)) }; }, 70);
      ok((Sg.glassMax || 0) <= 0.8 * G.PHYS.glassDv && (Sg.joltMax || 0) <= 0.8 * G.PHYS.trailer.jolt, `${tag}: эталон везёт стекло с запасом (удар ${(Sg.glassMax || 0).toFixed(2)} из ${G.PHYS.glassDv}, тряска прицепа ${(Sg.joltMax || 0).toFixed(2)} из ${G.PHYS.trailer.jolt})`);
    }
    ok(G.mCount(m) <= lv.lim, tag + `: эталон не больше ${lv.lim} деталей`);
    if (lv.cargo) ok(lv.cargo.every((c) => c >= 0 && c < lv.W), tag + ': груз над сеткой');
    if (lv.nw) ok(lv.parts.includes(lv.nw), tag + ': новая деталь доступна');
    const gad = lv.ref.gad;
    const S = G.simRun(lv, m, mode, (S) => { const x = S.cabPos().x; return { gas: 1, gad: !!(gad && gad.some(([a, b]) => x >= a && x <= b)) }; }, 70);
    const st = G.simStars(S), t1 = S.t, x1 = S.cabPos().x;
    for (let k = 0; k < 400; k++) G.simStep(S, { gas: 1 });
    ok(S.state === 'won', tag + `: после финиша итог не меняется (${S.state})`);
    if (S.state === 'won') ok(S.cabPos().x - x1 < 8, tag + `: после финиша машинка тормозит и встаёт недалеко (${(S.cabPos().x - x1).toFixed(1)} м)`);
    ok(st.goal, tag + `: эталон проходит (${S.state} ${S.why || ''} x=${S.cabPos().x.toFixed(1)})`);
    ok(st.budget && st.pick, tag + `: эталон берёт все три звезды (${+st.goal}${+st.budget}${+st.pick})`);
    // тот же запуск даёт тот же результат
    const S2 = G.simRun(lv, m, mode, (S) => { const x = S.cabPos().x; return { gas: 1, gad: !!(gad && gad.some(([a, b]) => x >= a && x <= b)) }; }, 70);
    ok(S2.t === t1 && S2.cabPos().x === x1, tag + ': повторяется один в один');
    // машинки, которые не должны пройти: новинка уровня (тоннель, лёд, мяч, стекло, время) требует своей машинки
    for (const b of lv.bad || []) {
      ok(G.fitMachine(b.m, grid, lv.parts).parts.length === b.m.parts.length, tag + ': «плохая» машинка помещается в сетку');
      const Sb = G.simRun(lv, b.m, mode, (S) => { const x = S.cabPos().x; return { gas: 1, gad: !!(b.gad && b.gad.some(([a, c]) => x >= a && x <= c)) }; }, 70);
      ok(Sb.state !== 'won' && Sb.state !== 'win', tag + `: «плохая» машинка не проходит (${Sb.state} ${Sb.why || ''})`);
    }
    // мишени стоят сами: машинка на месте, 8 секунд
    if (lv.task === 'target') {
      const S3 = G.simCreate(lv, m, 'drive');
      while (S3.t < 8 && S3.state === 'run') G.simStep(S3, { gas: 0 });
      ok(S3.state === 'run', tag + ': мишени не падают сами');
    }
  }
}

if (!only.length) {
  console.log('Заставка');
  ok(G.SPLASH.length === 6, 'шесть сцен');
  for (const sc of G.SPLASH) {
    const S = G.simCreate(G.splashLevel(sc), sc.m, 'drive'), ctl = G.splashCtl(sc);
    let maxA = 0;
    for (let k = 0; k < Math.round(G.SPLASH_RUN / G.DT); k++) { G.simStep(S, ctl(S)); maxA = Math.max(maxA, Math.abs(S.cab.getAngle())); }
    const p = S.cabPos();
    ok(S.state === 'run', `сцена «${sc.name}»: машинка едет до конца заставки (${S.state} ${S.why})`);
    ok(p.x > 24 && maxA < 0.8, `сцена «${sc.name}»: проехала ${p.x.toFixed(1)} м и не перевернулась (наклон до ${maxA.toFixed(2)})`);
  }
}

console.log(fails ? `НЕ ПРОШЛО: ${fails} (прошло ${oks})` : `Всё прошло (${oks} проверок)`);
process.exit(fails ? 1 : 0);
