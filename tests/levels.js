// Проверка ядра: правила сборки, трассы и все уровни (у каждого есть эталонная машинка — она должна пройти на три звезды).
// node tests/levels.js            — всё
// node tests/levels.js drive 14   — один уровень
const { load } = require('./load.js');
const G = load(), O = load(true);   // O — та же игра с «другой математикой» (load.js): как в другом браузере

let fails = 0, oks = 0;
function ok(cond, msg) { if (cond) oks++; else { fails++; console.log('  ✗ ' + msg); } }

// node tests/levels.js x          — всё, кроме уровней и испытаний (правила, физика, заставка)
const only = process.argv.slice(2), base = !only.length || only[0] === 'x';

if (base) {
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

  console.log('Перенос деталей и «Гараж»');
  {
    const g8 = { W: 8, H: 4, cab: [3, 1] }, a = G.mkM([1, 0], 'b 0 0 1 0; w 0 0; m 0 0; r 1 1 2; p 2 0');
    const wh = a.parts[1], r1 = G.movePart(a, wh, 3, 1, g8);
    ok(r1.ok && r1.m.parts.length === 5 && ['wheel', 'motor'].every((t) => r1.m.parts.some((q) => q.t === t && q.p[0] === 3 && q.p[1] === 1)), 'колесо переносится вместе с мотором');
    ok(a.parts.length === 5 && wh.p[0] === 0, 'прежняя машинка при переносе не меняется');
    ok(!G.movePart(a, wh, -1, 0, g8).ok && !G.movePart(a, a.parts[0], 8, 0, g8).ok, 'за сетку деталь не переносится');
    const r2 = G.movePart(a, a.parts[3], 1, 1, g8);
    ok(r2.ok && r2.m.parts[3].d === 2, 'ракета переносится со своим поворотом и остаётся на своём месте в списке');
    ok(G.movePart(a, a.parts[0], 0, 0, g8).ok, 'деталь можно вернуть на то же место');
    ok(!G.movePart(a, 'cab', 1, 0, g8).ok && G.movePart(a, 'cab', 2, 1, g8).ok, 'кабина не встаёт на пластину, на пустую клетку — встаёт');
    const b = G.mkM([1, 0], 'w 0 0; w 1 0; m 0 0');
    ok(!G.movePart(b, b.parts[0], 1, 0, g8).ok, 'на занятый узел колесо не переносится');
    const far = G.mkM([7, 4], 'b 6 4 7 4; w 6 4; m 6 4; b 8 4 9 4; w 9 4; f 8 5 0'), br = G.bringMachine(far, g8, ['beam', 'wheel', 'motor']);
    ok(br.m.parts.length === 5 && br.miss.fan === 1 && Object.keys(br.miss).length === 1 && br.m.cab[0] === 6, 'машинка из «Гаража» сдвигается на меньшую сетку, лишняя деталь отпадает и названа');
    const sm = G.bringMachine(a, { W: 10, H: 5, cab: [3, 1] }, G.PART_IDS);
    ok(JSON.stringify(sm.m) === JSON.stringify(a) && !Object.keys(sm.miss).length, 'если место есть, машинка встаёт как была');
  }

  console.log('Трассы');
  const tr = G.buildTrack([['f', 5], ['g', 3, 1], ['f', 5]]);
  ok(G.groundAt(tr, 18.5) === null && Math.abs(G.groundAt(tr, 21) - 1) < 1e-9, 'яма: земли нет, за ней выше на 1');
}

console.log('Тоннель, лёд, груз');
if (base) {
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
if (base) {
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
}

if (base) {
  console.log('Второй мир: механизмы и рельеф');
  const CARS = 'b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 0 0; m 3 0', BIGS = 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0';
  const M = (s, cab) => G.mkM(cab || [1, 0], s);
  const lv2 = (o) => Object.assign({ w: 2, task: 'flag', lim: 99, W: 10, H: 5, cab: [3, 1] }, o);
  const run = (lv, m, ctl, T) => G.simRun(lv, m, lv.mode || 'drive', ctl ? G.refCtl(ctl) : null, T || 40);
  const tg = { W: 10, H: 5, cab: [3, 1] };
  ok(G.placePart(M(CARS), { t: 'fan', p: [1, 1], d: 0 }, tg).ok && G.placePart(M(CARS), { t: 'prop', p: [1, 1] }, tg).ok && G.placePart(M(CARS), { t: 'umbrella', p: [1, 1] }, tg).ok, 'вентилятор, винт и зонт ставятся в узел');
  ok(G.placePart(M(CARS), { t: 'hook', p: [1, 1] }, tg).ok, 'крюк ставится в узел');
  // вентилятор: ледяная горка
  const ice = lv2({ tr: [['f', 6], ['i', 14, 3.5], ['f', 10]] });
  ok(run(ice, M(CARS + '; f 1 1 0'), { fan: [[0, 99]] }).state === 'win' && run(ice, M(CARS)).state !== 'win', 'вентилятор дотолкает по ледяной горке, без него — буксует');
  ok(run(ice, M(CARS + '; f 1 1 0')).state !== 'win', 'вентилятор не работает, пока не нажата кнопка');
  ok(run(Object.assign({}, ice, { mode: 'auto' }), M(CARS + '; f 1 1 0'), null, 40).state === 'win', 'в автопилоте без зон вентилятор работает всю дорогу');
  // встречный ветер давит на большие колёса сильнее
  const wind = lv2({ tr: [['f', 6], ['~', 30, -12], ['f', 10]] });
  ok(run(wind, M(CARS + '; f 1 1 0'), { fan: [[0, 99]] }).state === 'win' && run(wind, M(BIGS)).state !== 'win', 'встречный ветер: с вентилятором проезжает, большие колёса — нет');
  ok(G.windAt(G.buildTrack(wind.tr), 20, 30)[0] === 0 && G.windAt(G.buildTrack(wind.tr), 20, 1)[0] < 0, 'ветер дует только у земли (до 12 м)');
  // винты поднимают на стенку
  const wall = lv2({ tr: [['f', 10], ['w', 3.5], ['f', 16]] });
  const P2 = M(CARS + '; v 1 1; v 2 1; f 0 0 0');
  ok(run(wall, P2, { fan: [[18, 24]] }).state === 'win' && run(wall, M(CARS)).state !== 'win', 'винты поднимают машинку на стенку');
  // пещера: высокая машинка не пролезает
  const cave = lv2({ tr: [['f', 8], ['c', 14, 1.8], ['f', 10]] });
  ok(run(cave, M(CARS)).state === 'win' && run(cave, M(BIGS)).state !== 'win', 'в низкую пещеру пролезает только низкая машинка');
  // доски ломаются от тяжёлой машинки
  const wood = lv2({ tr: [['f', 16], ['x', 2], ['f', 12]] });
  const Sw = run(wood, M(BIGS + '; g 1 0; g 2 0'));
  ok(Sw.state === 'win' && Sw.walls.every((w) => w.broke) && run(wood, M(CARS)).state !== 'win', 'доски пробивает тяжёлая машинка с разгона, лёгкая — нет');
  // крюк: ящик падает в корзину
  const drop = lv2({ task: 'drop', basket: 46, tr: [['f', 10], ['h', 10, 1], ['f', 40], ['h', 8, 1], ['f', 12]] });
  const HK = M(CARS + '; b 3 0 4 1; q 4 1');
  ok(run(drop, HK, { drop: [43] }).state === 'win', 'крюк: ящик, сброшенный вовремя, ложится в корзину');
  const Sd = run(drop, HK, { drop: [20] });
  ok(Sd.state === 'fail' && /корзин/.test(Sd.why), 'сброшенный мимо — проигрыш (' + Sd.why + ')');
  ok(/Нужен крюк/.test(run(drop, M(CARS)).why), 'без крюка уровень со сбросом не пройти');
  // зонт смягчает падение: стекло в кузове доезжает
  const cliff = lv2({ task: 'cargo', load: 'glass', cargo: [2], tr: [['f', 12], ['w', -4], ['f', 16]] });
  const BOX = 'b 0 0 1 0; p 2 0; b 2 1 2 2; b 3 1 3 2; w 0 0; w 3 0; m 0 0; m 3 0';
  const Su = run(cliff, M(BOX + '; u 1 1')), Sg = run(cliff, M(BOX));
  ok(Su.state === 'win' && Sg.state === 'fail', `зонт: с ним стекло цело (удар ${(Su.glassMax || 0).toFixed(2)}), без него разбивается`);
  // шары: лопаются кнопкой (только во втором мире), во втором мире не улетают в небо
  const bal = lv2({ tr: [['f', 40]] });
  const B4 = M(CARS + '; o 1 1; o 2 1; o 0 0; o 3 0');
  const Sp = G.simCreate(bal, B4, 'drive'), cp = G.refCtl({ pop: [0, 0] });
  for (let k = 0; k < 120; k++) G.simStep(Sp, cp(Sp));
  ok(Sp.balloons.filter((b) => b.popped).length === 2, 'каждое нажатие «Шары» лопает один шар');
  const S1 = G.simCreate(Object.assign({}, bal, { w: 1 }), B4, 'drive'), c1 = G.refCtl({ pop: [0, 0] });
  for (let k = 0; k < 120; k++) G.simStep(S1, c1(S1));
  ok(!S1.balloons.some((b) => b.popped), 'в первом мире шары не лопаются');
  const Sh = G.simCreate(bal, B4, 'drive'); let top = 0;
  for (let k = 0; k < 600; k++) { G.simStep(Sh, { gas: 0 }); top = Math.max(top, Sh.cabPos().y); }
  ok(top < 11, `во втором мире шары не уносят машинку выше 10 м (${top.toFixed(1)})`);
  // сосулька лопает шар
  const sp = lv2({ tr: [['f', 6], ['t', 4, 2.6, 1.2], ['f', 14]] });
  const Ss = G.simRun(sp, M(CARS + '; o 1 1; o 2 1'), 'drive', null, 10);
  ok(Ss.balloons.some((b) => b.popped), 'сосулька в пещере лопает шар');
  // восходящий поток поднимает зонт
  const up = lv2({ tr: [['f', 10], ['^', 8, 9, 9], ['w', 5], ['f', 14]] });
  ok(run(up, M(CARS + '; u 1 1; f 2 0 0'), { fan: [[0, 99]] }).state === 'win' && run(up, M(CARS + '; f 2 0 0'), { fan: [[0, 99]] }).state !== 'win', 'восходящий поток поднимает машинку с зонтом на скалу');
  // во втором мире надо приземлиться у флага
  const hi = lv2({ tr: [['f', 10], ['w', 5], ['f', 20]] });
  const Sf = run(hi, M(CARS + '; o 1 1; o 2 1; o 0 0; o 3 0; b 3 0 3 1; f 3 1 0'), { fan: [[0, 99]] }, 30);
  ok(Sf.state !== 'win' || G.groundAt(G.buildTrack(hi.tr), Sf.cabPos().x) !== null, 'финиш во втором мире — у земли, а не в небе над флагом');
  // третий мир «Луна»: жёсткий удар, двигатели, тяжёлая аномалия, шлюзы, лунотрясение
  {
    const lv3 = (o) => Object.assign({ w: 3, task: 'flag', lim: 99, W: 12, H: 6, cab: [1, 1] }, o), M3 = G.M3;
    const drop = lv3({ tr: [['f', 16], ['w', -12], ['f', 30]] });
    const Sc = run(drop, M3.CAR);
    ok(Sc.state === 'fail' && /жёсткий/.test(Sc.why) && run(drop, M3.SUSL).state === 'win', 'Луна: без подвески с обрыва — жёсткий удар, с подвеской — доезжает');
    const pit = lv3({ tr: [['f', 16], ['w', -20], ['f', 30]] }), xj = G.buildTrack(pit.tr.slice(0, 1)).endX;
    ok(run(pit, M3.JETU, { jet: [[xj + 2, xj + 8]] }).state === 'win' && run(pit, M3.JETU).state !== 'win', 'Луна: в глубокий кратер — только на двигателях вверх');
    const hg = lv3({ tr: [['f', 14], ['r', 4, 1.5], ['H', 12, 2.5], ['g', 8, -1.5], ['f', 30]] }), ng = lv3({ tr: [['f', 14], ['r', 4, 1.5], ['g', 8, -1.5], ['f', 30]] });
    ok(run(ng, M3.SUS).state === 'win' && run(hg, M3.SUS).state !== 'win' && run(hg, M3.SUSB).state === 'win', 'Луна: в тяжёлой аномалии прыжок короче — большие колёса долетают');
    const dr = (T, h) => lv3({ mode: 'auto', tr: [['f', 16], ['D', T, h], ['f', 30]] });
    const Sd = run(dr(1.5), M3.SUS);
    ok(run(dr(3), M3.SUS).state === 'win' && Sd.state === 'fail' && /Шлюз/.test(Sd.why) && run(dr(3, 3), M3.ROOF).state !== 'win', 'Луна: шлюз открывается с площадки, закрывается через T секунд; в низкую дверь высокая машинка не проходит');
    const qk = lv3({ tr: [['f', 16], ['Q', 10, 6, 4], ['f', 30]] }), xq = G.buildTrack(qk.tr.slice(0, 1)).endX;
    ok(run(qk, M3.SUS, { hold: [[xq - 8, xq - 1, 'q', 0, 2.4, 2.8]] }).state === 'win' && run(qk, M3.SUS).state !== 'win', 'Луна: на трясущемся мосту — дождаться, пока толчки стихнут');
  }
  // с 26-го уровня: тонкий лёд, порывы, ворота с кнопкой, снег
  const thin = lv2({ tr: [['f', 10], ['k', 10, 5], ['f', 14]] });
  const St1 = run(thin, M(CARS)), St2 = run(thin, M(BIGS));
  ok(St1.state === 'win' && !St1.thin[0].broke && St2.state !== 'win' && St2.thin[0].broke, `тонкий лёд держит лёгкую машинку (${(St1.thinMax || 0).toFixed(2)}), под тяжёлой ломается`);
  ok(G.gustK(10, 0, 1) === 1 && G.gustK(10, 0, 7) === 0 && G.gustK(0, 0, 7) === 1 && G.gustK(10, 0, 5.1) < 1, 'порыв: полпериода дует, полпериода тихо, переход плавный');
  const gt = G.buildTrack([['f', 6], ['W', 20, -8, 10, 0], ['f', 20]]), gx = gt.winds[0][0] + 2;
  ok(G.windAt(gt, gx, 1, 1)[0] < 0 && G.windAt(gt, gx, 1, 7)[0] === 0 && gt.winds[0][1] - gt.winds[0][0] === 20, 'порывистый ветер дует в порыв и стихает в затишье');
  const gate = lv2({ tr: [['f', 10], ['c', 10, 3], ['o'], ['c', 6, 3], ['d'], ['c', 10, 3], ['f', 10]] });
  const bx = G.simCreate(gate, HK, 'drive').buttons[0].x;
  let gwin = null;
  for (let x = bx - 6; x <= bx + 1 && !gwin; x += 0.5) { const S = run(gate, HK, { drop: [x] }); if (S.state === 'win') gwin = S; }
  const Sng = run(gate, HK);
  ok(gwin && gwin.buttons[0].on && Sng.state !== 'win' && !Sng.buttons[0].on, 'ящик на кнопке открывает ворота, без него ворота закрыты');
  const snow = lv2({ tr: [['f', 10], ['n', 16], ['f', 14]] });
  ok(G.onSnow(G.buildTrack(snow.tr), G.buildTrack(snow.tr).snow[0][0] + 1) && run(snow, M(BIGS)).state === 'win' && run(snow, M(CARS)).state !== 'win', 'в глубоком снегу маленькие колёса вязнут, большие проезжают');
  const gl = G.LEVELS.drive2.find((l) => l.n === 'Порывы');
  ok(gl && G.simRun(gl, gl.ref.m, 'drive', G.refCtl(gl.ref), 70).state === 'win' && G.simRun(gl, gl.ref.m, 'drive', G.refCtl({ m: gl.ref.m }), 70).state !== 'win', '«Порывы»: эталон, который ждёт затишья, проходит, без ожидания — нет');
  // с 51-го уровня: подъёмники, осыпь, лыжи, канатная дорога, озеро и поплавки
  ok(G.placePart(M(CARS), { t: 'ski', p: [1, 1] }, tg).ok && G.placePart(M(CARS), { t: 'float', p: [1, 1] }, tg).ok, 'лыжа и поплавок ставятся в узел');
  const sk = M('b 0 0 1 0; b 2 0 3 0; L 0 0; L 3 0');
  ok(!G.placePart(sk, { t: 'motor', p: [0, 0] }, tg).ok, 'мотор на лыжу не ставится');
  const LP = [0, 6, 1, 4, 10, 0];
  ok(G.liftY(LP, 1) === 1 && G.liftY(LP, 6) === 4 && G.liftY(LP, 11) === 1 && G.liftY(LP, 4) > 1 && G.liftY(LP, 4) < 4 && G.liftY([0, 6, 1, 4, 0, 0], 6) === 1,
    'подъёмник по кругу: внизу, подъём, наверху, спуск; без периода стоит внизу');
  const call = lv2({ mode: 'auto', tr: [['f', 14], ['e', 6, 3], ['f', 16]] });
  const Sc = run(call, M(CARS));
  ok(Sc.state === 'win' && Sc.lifts[0].st === 'down', 'подъёмник по вызову поднимает заехавшую машинку и возвращается вниз');
  const lf = G.LEVELS.drive2.find((l) => l.n === 'Подъёмник');
  const Sl = G.simRun(lf, lf.ref.m, 'drive', G.refCtl({ m: lf.ref.m }), 70);
  ok(Sl.state === 'fail' && /шахт/.test(Sl.why) && G.simRun(lf, lf.ref.m, 'drive', G.refCtl(lf.ref), 70).state === 'win', '«Подъёмник»: не дождался площадки — в шахту, дождался — проехал');
  const scr = lv2({ tr: [['f', 16], ['z', 10, 0.45, 6], ['f', 12]] });
  const Sz1 = run(scr, M(BIGS)), Sz2 = run(scr, M(CARS));
  ok(Sz1.state === 'win' && Sz1.scree.some((x) => x.fall) && Sz2.state !== 'win', 'осыпь рушится под колёсами: быстрая машинка проскакивает, медленная падает');
  const snw = lv2({ tr: [['f', 10], ['n', 14], ['n', 12, 4], ['n', 14], ['n', 10, -3], ['n', 10, 4], ['n', 10], ['f', 12]] });
  const SLED = M('b 0 0 1 0; b 2 0 3 0; L 0 0; L 3 0; f 1 1 0');
  const Sk1 = run(snw, SLED, { fan: [[0, 99]] }, 70), Sk2 = run(snw, M(BIGS + '; f 1 1 0'), { fan: [[0, 99]] }, 70);
  ok(Sk1.state === 'win' && Sk2.state === 'win' && Sk1.endT < Sk2.endT * 0.8, `по глубокому снегу сани на лыжах быстрее колёс (${Sk1.endT.toFixed(1)} с против ${Sk2.endT.toFixed(1)} с)`);
  const lake = lv2({ tr: [['f', 14], ['a', 20, 3], ['f', 14]] });
  const Sa1 = run(lake, M(CARS + '; P 0 0; P 3 0')), Sa2 = run(lake, M(CARS)), Sa3 = run(lake, M(CARS + '; b 0 0 0 1; b 3 0 3 1; P 0 1; P 3 1'));
  ok(Sa1.state === 'win' && Sa2.state === 'fail' && /утонул/.test(Sa2.why) && Sa3.state !== 'win', 'озеро: на низких поплавках машинка плывёт и гребёт колёсами, без них и с высокими — тонет');
  const cab = lv2({ tr: [['f', 16], ['q', 14, -2, 3.5], ['f', 16]] });
  const Sq1 = run(cab, M(CARS + '; b 3 0 3 2; q 3 2')), Sq2 = run(cab, M(CARS + '; b 3 0 4 1; q 4 1')), Sq3 = run(cab, M(CARS));
  ok(Sq1.state === 'win' && Sq1.cables[0].done && Sq2.state !== 'win' && Sq3.state !== 'win', 'канатная дорога: высокий крюк цепляется и везёт, низкий не достаёт, без крюка — в пропасть');
  // с 76-го уровня: горная река, камнепад, гейзер, лавина, лебёдка
  ok(G.placePart(M(CARS), { t: 'winch', p: [3, 0] }, tg).ok && !G.partsFor2(86).includes('winch') && G.partsFor2(87).includes('winch'), 'лебёдка ставится в узел и открывается на 87-м уровне');
  const riv = lv2({ tr: [['f', 14], ['a', 24, 3, -2.5], ['f', 14]] }), rt = G.buildTrack(riv.tr);
  const Sr1 = run(riv, M(CARS + '; P 0 0; P 3 0'), {}, 60), Sr2 = run(riv, M(CARS + '; P 0 0; P 3 0; f 1 1 0'), { fan: [[0, 99]] }, 60);
  ok(G.currentAt(rt, rt.lakes[0][0] + 2) === -2.5 && G.currentAt(rt, 2) === 0 && Sr1.state !== 'win' && Sr2.state === 'win', 'река течёт навстречу: на одних поплавках сносит, с вентилятором — проплывает');
  const rk = lv2({ mode: 'auto', tr: [['f', 14], ['F', 2, 1, 9], ['f', 3], ['F', 2, 0, 9], ['f', 14]] });
  const Sk3 = run(rk, M(CARS)), Sk4 = run(rk, M(CARS + '; p 1 1'));
  ok(Sk3.state === 'fail' && /Камень/.test(Sk3.why) && Sk4.state === 'win', 'камнепад: камень в кабину — проигрыш, пластина над кабиной защищает');
  ok(G.geyserOn([0, 0, 4, 0, 6], 0.5) && !G.geyserOn([0, 0, 4, 0, 6], 2) && G.geyserOn([0, 0, 4, 1, 6], 0) === false, 'гейзер бьёт в начале своего периода');
  const gz = lv2({ mode: 'auto', tr: [['f', 14], ['G', 3.6, 0, 6.5], ['w', 3], ['f', 16]] }), gw = lv2({ mode: 'auto', tr: [['f', 14], ['w', 3], ['f', 16]] });
  ok(run(gz, M(CARS + '; u 1 1')).state === 'win' && run(gw, M(CARS + '; u 1 1')).state !== 'win', 'гейзер подбрасывает машинку на стенку, без гейзера она стоит');
  const av = lv2({ mode: 'auto', tr: [['f', 10], ['V', 40, 7.5, 6], ['s', 40, -6], ['f', 14]] });
  const Sv1 = run(av, M(BIGS)), Sv2 = run(av, M(CARS));
  ok(Sv1.state === 'win' && Sv2.state === 'fail' && /Лавина/.test(Sv2.why), 'лавина: быстрая машинка уходит, медленную догоняет');
  const wn = lv2({ tr: [['f', 14], ['w', 5], ['f', 3], ['A'], ['f', 14]] }), WN = M(CARS + '; X 3 0');
  const Sw1 = run(wn, WN, { winch: [[0, 99]] }), Sw2 = run(wn, WN, {}), Sw3 = run(Object.assign({}, wn, { mode: 'auto' }), WN);
  ok(Sw1.state === 'win' && Sw2.state !== 'win' && Sw3.state === 'win', 'лебёдка вытягивает на скалу: «Водитель» — кнопкой, в автопилоте — сама');
}
// четвёртый мир «Завод»: конвейеры, прессы, ворота с кнопкой, бункеры, лазеры, серво и датчики
{
  const lv4 = (o) => Object.assign({ w: 4, task: 'flag', lim: 99, W: 10, H: 5, cab: [3, 1] }, o), M4 = G.M4;
  const run = (lv, m, ctl, T) => G.simRun(lv, m, lv.mode || 'drive', ctl ? G.refCtl(ctl) : null, T || 40);
  const x0 = (tr, k) => G.buildTrack(tr.slice(0, k)).endX;
  // лента навстречу: маленькие колёса не едут, большие едут; попутная — быстрее
  const belt = (v) => lv4({ tr: [['f', 10], ['C', 24, v], ['f', 20]] });
  ok(run(belt(-5), M4.CAR).t > 2 * run(belt(-5), M4.BIG).t, 'встречная лента: маленькие колёса еле ползут, большие едут');
  ok(run(belt(3), M4.CAR).t < run(belt(0), M4.CAR).t - 1, 'попутная лента везёт быстрее');
  // пресс: без ожидания бьёт, с ожиданием — проезд
  const pr = lv4({ tr: [['f', 10], ['f', 16], ['X', 5, 0.6], ['f', 30]] }), xp = x0(pr.tr, 2);
  const Sp = run(pr, M4.CAR);
  ok(Sp.state === 'fail' && /Пресс/.test(Sp.why) && run(pr, M4.CAR, { hold: [[xp - 5, xp - 1.5, 'x', 0, 1.6, 2.1]] }).state === 'win', 'пресс бьёт по машинке, а дождавшись его подъёма, она проезжает');
  ok(G.pressH([0, 0, 5, 0, 3.6], 1) < 0.01 && G.pressH([0, 0, 5, 0, 3.6], 4) > 3.4, 'пресс опускается до земли и поднимается');
  // лазер: горит первую половину периода
  const lz = lv4({ tr: [['f', 10], ['f', 16], ['Z', 4, 0], ['f', 30]] }), xl = x0(lz.tr, 2);
  const Sl = run(lz, M4.CAR, { hold: [[xl - 7, xl - 3, 'z', 0, 2, 2.4]] });
  ok(Sl.state === 'win' && G.laserOn(G.buildTrack(lz.tr).lasers[0], 1) && !G.laserOn(G.buildTrack(lz.tr).lasers[0], 3), 'лазер горит полпериода; дождавшись, машинка проезжает');
  // ворота с кнопкой: стрела на серво достаёт, без серво — стоит, высокая мачта не лезет в низкий проезд
  const gt = lv4({ tr: [['f', 10], ['f', 20], ['B', 2.6], ['f', 12], ['c', 8, 2.3], ['f', 20]] }), xg = x0(gt.tr, 2);
  const Sg1 = run(gt, M4.ARM, { servo: [[xg - 12, xg - 4]] }), Sg2 = run(gt, M4.ARM), Sg3 = run(gt, M4.MAST);
  ok(Sg1.state === 'win' && Sg2.state !== 'win' && Sg3.state !== 'win', 'ворота открывает кнопка: стрела на серво дотягивается, без серво — нет, высокая мачта не проходит под балками');
  // бункер: самосвал опрокидывает кузов над решёткой; крюк сбрасывает ящик
  const hp = lv4({ task: 'dump', cargo: [1], tr: [['f', 10], ['f', 22], ['J', 3], ['f', 40]] }), xh = x0(hp.tr, 2);
  const cab = [3, 1], DM = G.mkM(cab, 'b 0 0 3 0; b 3 0 4 0; w 0 0; w 4 0; m 0 0; m 4 0; b 0 0 0 1; b 4 0 4 1; p 0 1; p 1 1; a 0 1 0');
  ok(run(hp, DM, { servo: [[xh + 2, xh + 6]] }).state === 'win' && run(hp, DM).state !== 'win', 'самосвал: кузов на серво высыпает ящик в бункер');
  const hk = lv4({ task: 'dump', tr: hp.tr });
  let hwin = false;
  for (let d = xh - 5; d <= xh + 1 && !hwin; d += 1) hwin = run(hk, M4.HOOK, { drop: [d] }).state === 'win';
  ok(hwin && run(hk, M4.HOOK).state !== 'win', 'крюк: сброшенный ящик проваливается сквозь решётку бункера');
  // по ящику в каждый бункер (fill)
  const two = lv4({ task: 'dump', fill: 1, mode: 'auto', tr: [['f', 10], ['f', 13], ['m', 2], ['f', 3], ['J', 3], ['f', 20], ['m', 2, 1], ['J', 3], ['f', 40]] });
  const Sf1 = run(two, M4.HOOKM);
  ok(Sf1.state === 'fail' && /каждом бункере/.test(Sf1.why) && run(two, M4.HOOK2M).state === 'win', 'два бункера: по ящику в каждый — один ящик на оба не годится');
  // датчики в автопилоте
  const au = (tr, o) => lv4(Object.assign({ mode: 'auto', tr }, o));
  ok(run(au(hp.tr, { task: 'dump', cargo: [1] }), M4.DUMPC).state === 'win' && run(au(hp.tr, { task: 'dump', cargo: [1] }), M4.DUMP).state !== 'win', 'датчик обрыва над бункером опрокидывает кузов');
  const gm = au([['f', 10], ['f', 10], ['m', 6], ['f', 10], ['B', 2.6], ['f', 30]]);
  ok(run(gm, M4.ARMM).state === 'win' && run(gm, M4.ARM).state !== 'win', 'датчик метки поднимает стрелу');
  const gp = au([['f', 10], ['f', 20], ['g', 5, 0], ['f', 30]]);
  ok(run(gp, M4.ROCKUC).state === 'win' && run(gp, M4.ROCKU).state !== 'win', 'датчик обрыва впереди включает ракеты над ямой');
  const jp = au([['f', 10], ['f', 20], ['r', 4, 1.5], ['g', 10, -1.5], ['f', 36]]);
  ok(run(jp, M4.ROCKFA).state === 'win' && run(jp, M4.ROCKF).state !== 'win', 'датчик полёта включает ракету вперёд');
}

// пятый мир «Лаборатория»: магниты и сталь, батарея, поле, поршни, клешни, обратный мотор
{
  const lv5 = (o) => Object.assign({ w: 5, task: 'flag', lim: 99, W: 10, H: 5, cab: [3, 1] }, o), M5 = G.M5;
  const run = (lv, m, ctl, T) => G.simRun(lv, m, lv.mode || 'drive', ctl ? G.refCtl(ctl) : null, T || 40);
  const MG = { mag: 1 }, x0 = (tr, k) => G.buildTrack(tr.slice(0, k)).endX;
  const SL = (g, dh) => [['S', g + 12, 3.1, 0, dh], ['f', 6], ['g', g], ['w', +(dh * (g + 6) / (g + 12) - 0.4).toFixed(1)]];
  // стальная стена: с магнитами (и пока держат «Магнит») заезжает, без них — нет; заряд тратится
  const wall = lv5({ tr: [['f', 10], ['f', 16], ['T', 3], ['f', 50]] });
  const Sw = run(wall, M5.CLIMB, MG);
  ok(Sw.state === 'win' && Sw.charge < Sw.chargeMax && run(wall, M5.CLIMB).state !== 'win' && run(wall, M5.CAR, MG).state !== 'win', 'стальная стена: магниты держат, пока включены, и тратят заряд батареи');
  // потолок: короб едет вверх ногами; в гору — только с обратными моторами наверху
  const ceil = lv5({ tr: [['f', 10], ['f', 14], ['S', 22, 3.1, 0], ['f', 6], ['g', 10], ['f', 56]] }), up = lv5({ tr: [['f', 10], ['f', 14], ...SL(12, 2), ['f', 56]] });
  ok(run(ceil, M5.HANG, MG).state === 'win' && run(ceil, M5.CLIMB, MG).state !== 'win', 'стальной потолок: короб с магнитом наверху переезжает пропасть');
  ok(run(up, M5.HANG, MG).state === 'win' && run(up, M5.HANGF, MG).state !== 'win', 'потолок в гору: верхние колёса крутят назад (обратный мотор)');
  // батарея: две длинные переправы без зарядки — не хватает, с зарядкой — хватает
  const two = (E) => lv5({ tr: [['f', 10], ['f', 8], ['S', 28, 3.1, 0], ['f', 6], ['g', 16], ['f', 8], ...(E ? [['E', 2]] : []), ['f', 8], ['S', 28, 3.1, 0], ['f', 6], ['g', 16], ['f', 34]] });
  ok(run(two(1), M5.HANG, MG).state === 'win' && run(two(0), M5.HANG, MG).state !== 'win', 'зарядка заряжает батарею: без неё на две длинные переправы заряда не хватает');
  // магнитное поле поднимает машинку над пропастью
  const fld = lv5({ tr: [['f', 10], ['f', 20], ['U', 12, 3.5], ['f', 2], ['g', 8], ['f', 60]] });
  ok(run(fld, M5.FLOAT, MG).state === 'win' && run(fld, M5.FLOAT).state !== 'win' && run(fld, M5.CAR, MG).state !== 'win', 'магнитное поле поднимает магниты над пропастью');
  // поршень вверх нажимает кнопку ворот, вниз — подбрасывает через яму
  const gate = lv5({ tr: [['f', 10], ['f', 20], ['B', 3.9], ['f', 60]] });
  ok(run(gate, M5.LIFT, { pist: [[0, 99]] }).state === 'win' && run(gate, M5.LIFT).state !== 'win', 'поршень вверх достаёт до кнопки ворот, втянутый — нет');
  const pit = lv5({ tr: [['f', 10], ['f', 20], ['g', 3.5], ['f', 60]] }), px = x0(pit.tr, 2);
  let jwin = false;
  for (let d = px - 6; d <= px && !jwin; d += 0.5) jwin = run(pit, M5.JUMP, { pist: [[d, d + 2]] }).state === 'win';
  ok(jwin && run(pit, M5.JUMP).state !== 'win', 'поршень вниз подбрасывает машинку через яму');
  // клешня: хватает колбу и везёт; «Сброс» над бункером — колба проваливается сквозь решётку
  const br = lv5({ task: 'bring', tr: [['f', 10], ['f', 20], ['O', 0], ['f', 20], ['f', 40]] });
  const Sb = run(br, M5.CAR);
  ok(run(br, M5.CLAW).state === 'win' && Sb.state !== 'win', 'клешня хватает колбу и довозит до флага');
  const dp = lv5({ task: 'dump', tr: [['f', 10], ['f', 20], ['O', 0], ['f', 20], ['J', 3], ['f', 46]] }), hx = G.buildTrack(dp.tr).hoppers[0][0];
  let dwin = false;
  for (let d = hx - 5; d <= hx + 1 && !dwin; d += 0.5) dwin = run(dp, M5.CLAW, { drop: [d] }).state === 'win';
  ok(dwin && run(dp, M5.CLAW).state !== 'win', 'клешня отпускает колбу над бункером');
  ok(run(lv5({ tr: [['f', 10], ['f', 16], ['O', 0], ['f', 14], ['T', 2.5], ['f', 50]], task: 'bring' }), M5.CLAWC, MG).state === 'win', 'колба в клешне не цепляет стену');
  // автопилот: магниты включены всегда, датчик метки выдвигает поршень
  const ag = lv5({ mode: 'auto', tr: [['f', 10], ['f', 16], ['m', 4], ['f', 6], ['B', 3.9], ['f', 60]] });
  ok(run(ag, M5.LIFTM).state === 'win' && run(ag, M5.LIFT).state !== 'win', 'автопилот: датчик метки выдвигает поршень к кнопке');
  ok(run(lv5({ mode: 'auto', tr: wall.tr }), M5.CLIMB).state === 'win', 'автопилот: магниты включены всегда');
}

if (base) {
  // миры с шестого: правила, которые не видны на самих уровнях (каждую новинку проверяют эталон и «плохие» машинки её первых уровней)
  console.log('Миры 6–10');
  const lvx = (w, tr, o) => Object.assign({ w, task: 'flag', lim: 99, W: 10, H: 5, cab: [3, 1], tr }, o), run = (lv, m, ctl, T) => G.simRun(lv, m, lv.mode || 'drive', G.refCtl(ctl || {}), T || 40);
  const at = (lv, m, ctl, x, T) => { const S = G.simCreate(lv, m, 'drive'), c = G.refCtl(ctl || {}); while (S.state === 'run' && S.t < (T || 40) && S.cabPos().x < x) G.simStep(S, c(S)); return S; };
  const { M6, M7, M8, M9, M10 } = G;
  for (const { w } of G.WORLDS) if (w > 5) ok(G.WX[w].pads.every((p) => p.t.every((t) => G.PARTS[t] && G.PARTS[t].x) && (G.XHOLD.includes(p.k) || G.XPRESS.includes(p.k)) && p.keys.length), `мир ${w}: у каждой кнопки есть деталь, управление и клавиши`);
  // океан: в водорослях винты не крутятся, балласт кончается
  const bal = at(lvx(6, [['f', 80]]), M6.SUB4, { scr: 1, up: [[5, 999]] }, 30, 25);
  ok(bal.cabPos().y > 3, `океан: с балластом машинка всплывает (${bal.cabPos().y.toFixed(1)} м)`);
  // испытания: у флажка запасы снова полные — воздух, торпеды, вода, мячи, заряд замедлителя
  const cpt = (w, m, ctl, get) => { const lv = lvx(w, w === 7 ? [['f', 18], ['lava', 6, 0], ['f', 70]] : [['f', 90]], { cps: [42], trial: 1 }), S = at(lv, m, ctl, 40), a = get(S), c = G.refCtl(ctl); while (S.state === 'run' && S.cp < 0) G.simStep(S, c(S)); return [a, get(S), S.cp]; };
  for (const [w, m, ctl, get, full, what] of [[6, M6.SUB, { scr: 1, up: [[20, 24]] }, (S) => S.air, (S) => S.airMax, 'воздух'], [6, M6.TOR, { scr: 1, torp: [20] }, (S) => S.torpQ.length, (S) => S.xp.torpedo.length, 'торпеды'], [7, M7.CO, { cool: [[25, 36]] }, (S) => S.water, (S) => S.waterMax, 'вода'],
    [8, M8.GNB, { fire: [18, 24] }, (S) => S.ammo, (S) => S.ammoMax, 'мячи'], [10, M10.CHB, { chron: [[16, 38]] }, (S) => S.chg, () => G.PHYS.chronT, 'заряд']]) {
    const f = full(at(lvx(w, [['f', 60]]), m, {}, 15)), [a, b, cp] = cpt(w, m, ctl, get);
    ok(cp === 0 && a < f && b === f, `мир ${w}: у флажка снова полный запас — ${what} (было ${a.toFixed(1)}, стало ${b.toFixed(1)} из ${f})`);
  }
  // вулкан: вода в охладителе кончается, источник её возвращает
  const lake = (spr) => lvx(7, [['f', 26], ['lava', 14, 0], ['f', 12], ...(spr ? [['spr', 0]] : []), ['f', 6], ['lava', 14, 0], ['f', 40]]), wet = { cool: [[34, 48], [66, 80]] };
  ok(run(lake(1), M7.COB, wet).state === 'win' && run(lake(0), M7.COB, wet).state !== 'win', 'вулкан: воды на второе озеро хватает только после источника');
  // парк: приземлились на крышу — проигрыш
  const Sr = run(lvx(8, [['f', 22], ['kat', 14, 45, 1], ['g', 16, 0], ['f', 48]]), M8.GYB, {});
  ok(Sr.state === 'fail', `парк: без гироскопа с катапульты — неудачная посадка (${Sr.why})`);
  // джунгли: прыгун отдыхает между прыжками
  const sp = (n) => lvx(9, [['f', 28], ['spik', 2.5], ['f', n], ['spik', 2.5], ['f', 40]]), js = (n) => ({ jump: [35, 35 + 2.5 + n] });
  ok(run(sp(16), M9.JMB2, js(16)).state === 'win' && run(sp(5), M9.JMB2, js(5)).state !== 'win', 'джунгли: два прыжка подряд — только если между ними прыгун отдохнул');
  // будущее
  const wall = lvx(10, [['f', 30], ['bar', 3], ['f', 50]]), Sb = at(wall, M10.BKB, { blink: [37] }, 46);
  ok(Sb.blinks.length === 1 && Math.abs(Sb.blinks[0].x1 - Sb.blinks[0].x - G.PHYS.blinkD) < 1e-6, 'будущее: скачок — ровно на свою длину');
  ok(run(wall, M10.LONGK, { blink: [37] }).state !== 'win' && run(wall, M10.BKB, { blink: [25] }).state !== 'win', 'будущее: длинная машинка в стену не помещается, далеко от стены скачок не поможет');
  const two = lvx(10, [['f', 26], ['bar', 3], ['f', 7], ['bar', 3], ['f', 50]]);
  ok(run(two, M10.BKB, { blink: [33, 40] }, 14).state !== 'win', 'будущее: телепорт заряжается две секунды — вторая стена сразу за первой не пускает с ходу');
  const Sy = run(lvx(10, [['f', 90]]), M10.GVB, { grav: [[20, 90]] });
  ok(Sy.state === 'fail' && /небо/.test(Sy.why), 'будущее: гравитация без магистрали уносит в небо');
  const Sc = at(lvx(10, [['f', 90]]), M10.CHB, { chron: [[16, 90]] }, 90, 9);
  ok(Sc.chg < 2 && Sc.wt < Sc.t - 3, `будущее: замедлитель тратит заряд, часы мира отстают (${Sc.wt.toFixed(1)} из ${Sc.t.toFixed(1)} с)`);
  const pr = lvx(10, [['f', 26], ['port', 14, 0], ['f', 50]]), v0 = at(pr, M10.BIG, {}, 34).cab.getLinearVelocity().x, Sp = at(pr, M10.BIG, {}, 54);
  ok(Sp.ports[0].t > 0 && Sp.cab.getLinearVelocity().x > v0 * 0.85, 'будущее: портал скорость не отнимает');
}

console.log('Уровни');
const SHIFTS = process.env.SHIFTS ? Array.from({ length: +process.env.SHIFTS }, (_, k) => k + 1) : [1, 2, 3];   // SHIFTS=60 node tests/levels.js auto8 99 — проверить один образец строже
for (const key of G.WORLDS.flatMap((W) => [G.wkey('drive', W.w), G.wkey('auto', W.w)])) {
  if (only[0] && only[0] !== key) continue;
  const list = G.LEVELS[key], mode = key.replace(/\d+$/, ''), total = 100;
  if (!only[1]) ok(list.length === total, `${key}: ${total} уровней (сейчас ${list.length})`);
  const names = new Set();
  for (const lv of list) {
    if (only[1] && +only[1] !== lv.i) continue;
    const tag = `${key} #${lv.i} «${lv.n}»`;
    ok(!names.has(lv.n), tag + ': название не повторяется'); names.add(lv.n);
    ok(lv.ref && lv.ref.m, tag + ': есть эталон');
    if (!lv.ref) continue;
    const m = lv.ref.m, grid = G.levelGrid(lv);
    ok(m.parts.every((q) => lv.parts.includes(q.t)), tag + ': эталон только из доступных деталей');
    // набор деталей (версия 17): на экзаменах — все открытые, на остальных — нужные и немного лишних, лишние без пары не бывают
    if (lv.i % 25 === 0) ok(lv.parts.length === lv.all.length, tag + ': на экзамене — все открытые детали');
    else {
      const kinds = new Set(['beam', 'wheel', 'motor'].concat(m.parts.map((q) => q.t))).size;
      ok(lv.parts.length <= Math.max(11, kinds + 3), tag + `: деталей немного (${lv.parts.length})`);
      ok(lv.parts.length >= Math.min(lv.all.length, kinds + 1) || lv.all.length - lv.parts.length <= 3, tag + `: есть из чего выбирать (${lv.parts.length}, в эталоне ${kinds})`);
    }
    ok(!(lv.parts.includes('tank') && !lv.parts.includes('jet')) && !(lv.parts.includes('battery') && !lv.parts.includes('magnet')) && !(lv.parts.includes('hitch') && !lv.trailer && lv.i % 25), tag + ': лишние детали не бесполезны');
    const fit = G.fitMachine(m, grid, lv.parts);
    ok(fit.parts.length === m.parts.length, tag + ': эталон помещается в сетку');
    if (lv.load === 'glass') {
      // стекло эталон везёт с запасом: удары и тряска прицепа не ближе 80 % к порогу (иначе мелочи физики на устройстве его разобьют)
      const Sg = G.simRun(lv, m, mode, G.refCtl(lv.ref), 70);
      ok((Sg.glassMax || 0) <= 0.8 * G.PHYS.glassDv && (Sg.joltMax || 0) <= 0.8 * G.PHYS.trailer.jolt, `${tag}: эталон везёт стекло с запасом (удар ${(Sg.glassMax || 0).toFixed(2)} из ${G.PHYS.glassDv}, тряска прицепа ${(Sg.joltMax || 0).toFixed(2)} из ${G.PHYS.trailer.jolt})`);
    }
    ok(G.mCount(m) <= lv.lim, tag + `: эталон не больше ${lv.lim} деталей`);
    if (lv.cargo) ok(lv.cargo.every((c) => c >= 0 && c < lv.W), tag + ': груз над сеткой');
    if (lv.nw) ok(lv.parts.includes(lv.nw), tag + ': новая деталь доступна');
    if (lv.target != null) for (const x of [].concat(lv.target)) ok(G.groundAt(G.buildTrack(lv.tr), x) !== null, tag + ': мишень стоит на земле');
    if ((lv.w === 7 ? /на скал/i : /скал/i).test(lv.hint || '') && (lv.target != null || lv.basket != null)) ok([].concat(lv.target != null ? lv.target : lv.basket).every((x) => G.groundAt(G.buildTrack(lv.tr), x) > 1.5), tag + ': цель и правда на скале');
    const S = G.simRun(lv, m, mode, G.refCtl(lv.ref), 70);   // эталон жмёт кнопки там, где сказано в lv.ref (gad, fan — отрезки, drop, pop — точки)
    const st = G.simStars(S), t1 = S.t, x1 = S.cabPos().x;
    for (let k = 0; k < 400; k++) G.simStep(S, { gas: 1 });
    ok(S.state === 'won', tag + `: после финиша итог не меняется (${S.state})`);
    if (S.state === 'won') ok(S.cabPos().x - x1 < 8, tag + `: после финиша машинка тормозит и встаёт недалеко (${(S.cabPos().x - x1).toFixed(1)} м)`);
    ok(st.goal, tag + `: эталон проходит (${S.state} ${S.why || ''} x=${S.cabPos().x.toFixed(1)})`);
    ok(st.budget && st.pick, tag + `: эталон берёт все три звезды (${+st.goal}${+st.budget}${+st.pick})`);
    // тот же запуск даёт тот же результат
    const S2 = G.simRun(lv, m, mode, G.refCtl(lv.ref), 70);
    ok(S2.t === t1 && S2.cabPos().x === x1, tag + ': повторяется один в один');
    // последний знак синусов и косинусов у каждого браузера свой: образец обязан проходить и так
    const lo = O.LEVELS[key][lv.i - 1], miss = [];
    for (const s of SHIFTS) { O.shift(s * 31 + lv.i); const So = O.simRun(lo, lo.ref.m, mode, O.refCtl(lo.ref), 70); O.shift(0); if (!Object.values(O.simStars(So)).every(Boolean)) miss.push(So.why || So.state); }
    ok(!miss.length, tag + `: эталон не зависит от последнего знака (не прошёл ${miss.length} из ${SHIFTS.length}: ${miss.join(', ')})`);
    // машинки, которые не должны пройти: новинка уровня (тоннель, лёд, мяч, стекло, время) требует своей машинки
    for (const b of lv.bad || []) {
      ok(G.fitMachine(b.m, grid, lv.parts).parts.length === b.m.parts.length, tag + ': «плохая» машинка помещается в сетку');
      const Sb = G.simRun(lv, b.m, mode, G.refCtl(b), 70);
      ok(Sb.state !== 'won' && Sb.state !== 'win', tag + `: «плохая» машинка не проходит (${Sb.state} ${Sb.why || ''})`);
    }
    // мишени стоят сами: машинка на месте, 8 секунд
    if (lv.w >= 2) {
      const L = G.buildTrack(lv.tr).endX - 12;
      ok(L >= 80 && L <= 150, tag + `: трасса 80–150 м (${L.toFixed(0)})`);
      if (lv.mode === 'auto') ok(!['gad', 'fan', 'drop', 'pop', 'wait', 'lift', 'rock', 'winch', 'jet', 'slow', 'stop', 'hold', 'servo', 'pist', ...G.XHOLD, ...G.XPRESS].some((k) => lv.ref[k]), tag + ': в автопилоте эталон ничего не жмёт — всё делают зоны');
    }
    if (lv.task === 'target') {
      const S3 = G.simCreate(lv, m, 'drive');
      while (S3.t < 8 && S3.state === 'run') G.simStep(S3, { gas: 0 });
      ok(S3.state === 'run', tag + ': мишени не падают сами');
    }
  }
}

// ---------- испытания: node tests/levels.js trial [мир] ----------
// Океан, «Водитель»: машинку приходится придумывать — одна и та же не больше чем на 15 уровнях и не больше двух подряд; лодка-универсал на переделанных не проходит
if (!only.length || only[0] === 'drive6') {
  const key = (i) => JSON.stringify(G.LEVELS.drive6[i - 1].ref.m), cnt = {}, { tries } = require('../tools/worlds/gen/press.js');
  for (let i = 1; i <= 100; i++) { cnt[key(i)] = (cnt[key(i)] || 0) + 1; if (i > 2) ok(key(i) !== key(i - 1) || key(i) !== key(i - 2), `drive6 ${i}: одна машинка три уровня подряд`); }
  ok(Math.max(...Object.values(cnt)) <= 15, `drive6: на одну машинку не больше 15 уровней (${Math.max(...Object.values(cnt))})`);
  for (const i of [4, 8, 10, 12, 15, 17, 18, 19, 23, 24, 31, 33, 34, 41, 42, 44, 45, 48, 49, 55, 74, 78, 79, 84, 93, 94, 96]) if (!only[1] || +only[1] === i) { const lv = G.LEVELS.drive6[i - 1]; for (const n of ['SUB', 'SUB2']) { const r = tries(G, lv, G.M6[n], 12, i + 100, 1); ok(!r.ok, `drive6 ${i} «${lv.n}»: проходит и лодка ${n} ${JSON.stringify(r.ex)}`); } }
  // скала до поверхности: по стене не вскарабкаться
  const lv = G.LEVELS.drive6[30], m = G.fitMachine(G.M6.SUB2, G.levelGrid(lv), lv.parts), S = G.simRun(lv, m, 'drive', () => ({ gas: 1, scr: 1, up: 1 }), 90); ok(S.state !== 'win' && S.state !== 'won' && S.cabPos().x < 42, `drive6 31: поверх скалы не переплыть (x=${S.cabPos().x.toFixed(0)} y=${S.cabPos().y.toFixed(0)})`);
}

if (!only.length || only[0] === 'trial') {
  console.log('Испытания');
  const CART = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 0 0; m 3 0'), CARTB = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0');
  const won = (S) => S.state === 'won' || S.state === 'win', KS = ['gad', 'fan', 'winch', 'jet', 'servo', 'pist', 'mag', ...G.XHOLD];
  // эталон, у которого все нажатия сдвинуты на d метров
  const shift = (ref, d) => Object.assign({}, ref, Object.fromEntries(KS.filter((k) => Array.isArray(ref[k])).map((k) => [k, ref[k].map(([a, b]) => [a + d, b + d])])), ...['pop', ...G.XPRESS].filter((k) => ref[k]).map((k) => ({ [k]: ref[k].map((x) => x + d) })));
  // opt.idle — сколько кадров машинка стоит на старте, прежде чем нажали «Газ» (игрок не обязан стартовать сразу)
  const run = (lv, m, ref, opt) => { const S = G.simCreate(lv, m, 'drive', opt), ctl = G.refCtl(ref); for (let k = 0; opt && k < (opt.idle || 0); k++) G.simStep(S, { gas: 0 }); while (S.state === 'run' && S.t < (lv.endless ? 600 : 300)) G.simStep(S, ctl(S)); while (S.state === 'win') G.simStep(S, ctl(S)); return S; };
  const names = new Set();
  for (const lv of G.LEVELS.trial) {
    if (only[1] && +only[1] !== lv.w) continue;
    const tag = `испытание #${lv.i} «${lv.n}»`, m = lv.ref.m;
    ok(!names.has(lv.n), tag + ': название не повторяется'); names.add(lv.n);
    ok(m.parts.every((q) => lv.parts.includes(q.t)) && G.fitMachine(m, G.levelGrid(lv), lv.parts).parts.length === m.parts.length, tag + ': эталон помещается в сетку');
    ok(lv.len >= 300 && lv.len <= 700, tag + `: длина 300–700 м (${lv.len})`);
    ok(lv.stages.length >= 3 && new Set(lv.stages.map((s) => s.i)).size === lv.stages.length, tag + ': участки не повторяются');
    ok(lv.cps.length >= 2 && lv.cps.every((x) => G.groundAt(G.buildTrack(lv.tr), x) !== null), tag + `: чекпойнты стоят на земле (${lv.cps.length})`);
    const S = run(lv, m, lv.ref), st = G.simStars(S), t = S.endT;
    ok(st.goal && st.budget && st.pick, tag + `: эталон берёт все три звезды (${S.state} ${S.why || ''} x=${S.cabPos().x.toFixed(0)}, ${t.toFixed(1)} с из ${lv.limT})`);
    ok(t <= lv.limT * 0.95 && t >= lv.limT * 0.7, tag + ': время третьей звезды — с запасом, но не слишком большим');
    ok(run(lv, m, lv.ref).endT === t, tag + ': повторяется один в один');
    for (const d of [-0.5, 0.5]) ok(won(run(lv, m, shift(lv.ref, d))), tag + `: нажатия на полметра ${d < 0 ? 'раньше' : 'позже'} — тоже проходит`);
    for (const idle of [40, 80]) { const I = run(lv, m, lv.ref, { idle }); ok(won(I), tag + `: постояли на старте ${(idle / 60).toFixed(1)} с — тоже проходит (${I.state} ${I.why || ''} x=${I.cabPos().x.toFixed(0)})`); }
    lv.cps.forEach((x, cp) => {
      const C = run(lv, m, lv.ref, { cp }), sc = G.simStars(C);
      ok(sc.goal && !sc.budget, tag + `: с чекпойнта ${cp + 1} доезжает, звезда «без чекпойнтов» не даётся (${C.state} ${C.why || ''} x=${C.cabPos().x.toFixed(0)})`);
    });
    for (const [n, c] of [['маленьких', CART], ['больших', CARTB]]) ok(!won(run(lv, c, lv.ref)), tag + `: простая тележка на ${n} колёсах не проходит`);
  }
  for (const { w } of G.WORLDS) {
    if (only[1] && +only[1] !== w) continue;
    const E = G.ENDLESS[w], tag = `бесконечная трасса, мир ${w}`;
    ok(E.st.length >= 10 && new Set(E.st.map((q) => q[0])).size === E.st.length, tag + `: участков достаточно (${E.st.length})`);
    ok(G.fitMachine(E.m, G.levelGrid(G.endlessLv(w, 1)), G.endlessLv(w, 1).parts).parts.length === E.m.parts.length, tag + ': эталон помещается в сетку');
    const a = JSON.stringify(G.endlessLv(w, 5).st || G.endlessLv(w, 5).tr); ok(a === JSON.stringify(G.endlessLv(w, 5).tr) && a !== JSON.stringify(G.endlessLv(w, 6).tr), tag + ': одинаковое зерно — та же трасса, другое — другая');
    const got = [];
    for (const seed of [3, 77, 1234]) {
      const lv = G.endlessLv(w, seed), S = run(lv, E.m, lv.ref);
      got.push(Math.floor(S.best - S.startX));
      ok(lv.allow.length === lv.stages.length && /^fail/.test(S.state), tag + `: рано или поздно заканчивается (${S.state} ${S.why || ''}, ${got[got.length - 1]} м)`);
    }
    ok(Math.min(...got) >= 600, tag + `: эталон проезжает не меньше 600 м (${got.join(', ')})`);
  }
}

if (base) {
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
