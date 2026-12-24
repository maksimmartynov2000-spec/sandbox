// Эталонные машинки третьего мира «Луна» (уровни — в 42-levels3.js).
// Запись — mkM (38-mk.js): j x y d — двигатель (d: 0 вперёд, 1 вверх, 2 назад, 3 вниз), t x y — бак, l x y — посадочная нога.
const M3 = (() => {
  const CARS = 'b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 0 0; m 3 0', BIGS = 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0';
  const SUS = 'b 0 1 3 1; s 0 0 0 1; s 3 0 3 1; w 0 0; w 3 0; m 0 0; m 3 0';           // подвеска, кабина в (1, 1)
  const SUSL = 'b 0 1 3 1; b 3 1 4 1; s 0 0 0 1; s 4 0 4 1; w 0 0; w 4 0; m 0 0; m 4 0';          // подвеска, длинная база
  const SUSB = 'b 0 1 3 1; b 3 1 4 1; s 0 0 0 1; s 4 0 4 1; W 0 0; W 4 0; m 0 0; m 4 0';          // подвеска, большие колёса
  const LEGS = '; b 1 1 1 0; b 3 1 3 0; l 1 0; l 3 0';                                   // две посадочные ноги снизу
  const UP = '; b 1 1 1 2; b 3 1 3 2; j 1 2 1; j 3 2 1; t 2 1';                            // два двигателя вверх и бак (к SUSL)
  return {
    CAR: mkM([1, 0], CARS),
    BIG: mkM([1, 0], BIGS),
    SUS: mkM([1, 1], SUS),
    SUSL: mkM([1, 1], SUSL),
    SUSB: mkM([1, 1], SUSB), SUSB1: mkM([1, 1], SUSB.replace('; m 4 0', '')),   // SUSB1 — один мотор: не встаёт на дыбы
    SUSB2: mkM([3, 2], 'b 2 2 5 2; b 5 2 6 2; s 2 1 2 2; s 6 1 6 2; W 2 1; W 6 1; m 2 1; m 6 1'),   // та же, но дальше от края сетки: старт позже
    HEAVY: mkM([1, 1], SUSL + '; g 2 1; g 3 1'),
    ROOF: mkM([1, 1], SUSL + '; b 0 1 0 2; b 4 1 4 2; b 0 2 3 2; b 3 2 4 2; p 1 2'),
    ROOFB: mkM([1, 1], SUSB + '; b 0 1 0 2; b 4 1 4 2; b 0 2 3 2; b 3 2 4 2; p 1 2'),
    JETF: mkM([1, 1], SUSL + '; j 0 1 0; t 4 1'),
    JETF2: mkM([1, 1], SUSL + '; j 0 1 0; t 4 1; t 3 1'),
    JETU: mkM([1, 1], SUSL + UP),
    JETS: mkM([1, 1], SUS + '; b 0 1 0 2; b 3 1 3 2; j 0 2 1; j 3 2 1; t 2 1'),   // короткая, с двигателями вверх — помещается на платформу
    JETU2: mkM([1, 1], SUSL + UP + '; t 0 1'),
    JETUF: mkM([1, 1], SUSL + UP + '; j 0 1 0'),
    // образцы понадёжнее: задний двигатель выше и бак ниже; кабина ниже и опора двигателя наклонена
    LANDH: mkM([2, 2], 'b 1 2 4 2; b 4 2 5 2; s 1 1 1 2; s 5 1 5 2; w 1 1; w 5 1; m 1 1; m 5 1; b 2 2 2 3; b 4 2 4 3; j 2 3 1; j 4 3 1; t 3 2; b 2 2 1 0; b 4 2 4 1; l 2 1; l 4 1'),   // посадка на ногах, ноги чуть выше
    JETUH: mkM([1, 1], SUSL + '; b 1 1 1 2; b 3 1 3 3; j 1 2 1; j 3 3 1; t 1 0'), JETUFL: mkM([1, 0], SUSL + '; b 1 1 2 2; b 3 1 3 2; j 2 2 1; j 3 2 1; t 2 1; j 0 1 0'),
    JETUF2: mkM([1, 1], SUSL + UP + '; j 0 1 0; t 4 1'),
    JETUR: mkM([1, 1], SUSL + UP + '; j 4 1 2'),
    JETUFR: mkM([1, 1], SUSL + UP + '; j 0 1 0; j 4 1 2'),
    RIGU: mkM([1, 0], 'b 0 0 1 0; b 2 0 4 0; w 0 0; w 4 0; m 0 0; m 4 0; b 1 0 1 1; b 3 0 3 1; j 1 1 1; j 3 1 1; t 2 0'),
    LEG: mkM([1, 1], SUSL + LEGS),
    LEGB: mkM([1, 1], SUSB + LEGS),
    LEGU: mkM([1, 1], SUSL + UP + LEGS + ''),
    LEGUF: mkM([1, 1], SUSL + UP + LEGS + '; j 0 1 0'),
    LEGUFR: mkM([1, 1], SUSL + UP + LEGS + '; j 0 1 0; j 4 1 2'),
    LEGU2: mkM([1, 1], SUSL + UP + LEGS + '; t 0 1'),
    ROCK: mkM([1, 1], SUSL + '; r 0 1 0'),
    ROCKB: mkM([1, 1], SUSB + '; r 0 1 0'),
    WIN: mkM([1, 1], SUSL + '; X 4 1'),
    WINB: mkM([1, 1], SUSB + '; X 4 1'),
    HOOK: mkM([1, 1], SUSL + '; b 4 1 4 2; q 4 2'),
    BOX: mkM([1, 1], SUSL + '; p 2 1; b 2 2 2 3; b 3 2 3 3'),
    BOXB: mkM([1, 1], SUSB + '; p 2 1; b 2 2 2 3; b 3 2 3 3'),
    TOW: mkM([2, 1], 'b 0 1 3 1; b 3 1 4 1; s 0 0 0 1; s 4 0 4 1; w 0 0; w 4 0; m 0 0; m 4 0; c 0 1'),
    TOWB: mkM([2, 1], 'b 0 1 3 1; b 3 1 4 1; s 0 0 0 1; s 4 0 4 1; W 0 0; W 4 0; m 0 0; m 4 0; c 0 1'),
    TOWU: mkM([2, 1], 'b 0 1 3 1; b 3 1 4 1; s 0 0 0 1; s 4 0 4 1; w 0 0; w 4 0; m 0 0; m 4 0; c 0 1; b 1 1 1 2; b 3 1 3 2; j 1 2 1; j 3 2 1; t 4 1'),
    TOWF: mkM([2, 1], 'b 0 1 3 1; b 3 1 4 1; s 0 0 0 1; s 4 0 4 1; w 0 0; w 4 0; m 0 0; m 4 0; c 0 1; j 1 1 0; t 3 1'),
  };
})();
