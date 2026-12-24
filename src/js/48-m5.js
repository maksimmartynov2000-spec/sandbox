// Эталонные машинки пятого мира «Лаборатория» (уровни — в 49-levels5.js).
// Запись — mkM (38-mk.js): M — магнит, B — батарея, K — клешня, T — поршень (от основания к концу), m i j 1 — обратный мотор,
// e i j d — датчик (d: 0 стена, 1 обрыв, 2 полёт, 3 метка), a i j d — серво.
const M5 = (() => {
  const CARS = 'b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 0 0; m 3 0', BIGS = 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0';
  const SHORT = 'b 0 0 1 0; w 0 0; w 2 0; m 0 0; m 2 0';
  // по потолку: короб с колёсами внизу и обратными моторами наверху, магнит в середине верхней балки (кабина в 1 0)
  const BOXW = 'b 0 0 1 0; b 0 0 0 2; b 2 0 2 2; b 0 2 2 2; w 0 0; w 2 0; m 0 0; m 2 0; w 0 2; w 2 2; m 0 2 1; m 2 2 1';
  const c = (s) => mkM([1, 0], s);
  return {
    CAR: c(CARS), BIG: c(BIGS), SHORT: c(SHORT),
    // на стальную стену: магниты в узлах колёс
    CLIMB3: c(SHORT + '; M 0 0; M 2 0; B 1 1; B 2 2'),   // батареи лесенкой
    CLIMB1: c(SHORT + '; M 2 0; B 1 1'), CLIMB: c(SHORT + '; M 0 0; M 2 0; B 1 1'), CLIMB2: c(SHORT + '; M 0 0; M 2 0; B 1 1; B 2 1'),
    CLIMBB: c(BIGS + '; M 0 0; M 3 0; B 2 1'), CLIMBB2: c(BIGS + '; M 0 0; M 3 0; B 1 1; B 2 1'),
    // по потолку
    HANG: c(BOXW + '; M 1 2; B 1 1'), HANG2: c(BOXW + '; M 1 2; B 1 1; B 2 1'), HANGM: c(BOXW + '; M 0 2; M 2 2; B 1 1; B 2 1'),
    HANGFL: c(BOXW + '; M 1 2; M 0 0; M 2 0; B 1 1; B 2 1'), LIFTK: c(CARS + '; b 3 0 4 1; K 4 1; T 2 1 2 2'), JUMPK: c(CARS + '; T 1 1 1 0; b 3 0 4 1; K 4 1'),
    HANGF: c(BOXW.replace('; m 0 2 1; m 2 2 1', '') + '; M 1 2; B 1 1'),   // верхние колёса без моторов: в гору по потолку не едет
    // в магнитном поле
    FLOAT: c(CARS + '; M 1 1; B 2 1'), FLOAT2: c(CARS + '; M 0 0; M 3 0; B 1 1; B 2 1'), FLOATB: c(BIGS + '; M 1 1; B 2 1'),
    // поршни: вверх — к кнопке ворот, вниз — прыжок
    LIFT: c(CARS + '; T 2 1 2 2'), LIFTB: c(BIGS + '; T 2 1 2 2'), JUMP: c(CARS + '; T 1 1 1 0'), JUMPB: c(BIGS + '; T 1 1 1 0'),
    JUMPC: c(SHORT + '; M 0 0; M 2 0; B 1 1; T 1 1 1 0'),
    // клешня на передней стойке (над землёй)
    CLAW: c(CARS + '; b 3 0 4 1; K 4 1'), CLAWB: c(BIGS + '; b 3 0 4 1; K 4 1'), CLAWC: c(SHORT + '; M 0 0; M 2 0; B 1 1; K 2 1'), CLAWX: c(SHORT + '; M 0 0; M 2 0; B 1 1; b 2 0 3 1; K 3 1'),
    CLAWL: c(CARS + '; b 3 0 4 0; K 4 0'), CLAW2: c(CARS + '; b 3 0 4 1; K 4 1; b 3 0 3 1; K 3 1'), CLAW3: c(CARS + '; b 3 0 4 1; K 4 1; b 3 0 3 1; K 3 1; b 3 0 4 0; K 4 0'),
    CLAW2L: c(CARS + '; b 3 0 4 1; K 4 1; b 3 0 3 1; K 3 1; T 2 1 2 2'), CLAWC2: c(SHORT + '; M 0 0; M 2 0; B 1 1; B 1 0; K 2 1'), CLAWF2: c(CARS + '; M 0 0; M 3 0; B 1 1; B 2 1; b 3 0 4 1; K 4 1'),
    // сочетания
    LIFTC: c(SHORT + '; M 0 0; M 2 0; B 1 1; T 2 1 2 2'), LJ: c(CARS + '; T 2 1 2 2; T 1 1 1 0'),
    HANGL: c(BOXW + '; M 1 2; B 1 1; T 2 2 3 2'), CLAWH: c(BOXW + '; M 1 2; B 1 1; b 2 0 3 1; K 3 1'),
    // прицеп (сцепка сзади)
    CARH: c(CARS + '; c 0 0'), BIGH: c(BIGS + '; c 0 0'), LIFTH: c(CARS + '; T 2 1 2 2; c 0 0'), LIFTBH: c(BIGS + '; T 2 1 2 2; c 0 0'), FLOATH: c(BIGS + '; M 1 1; B 2 1; c 0 0'),
    LIFTHM: c(CARS + '; T 2 1 2 2; c 0 0; e 3 0 3'), LIFTBHM: c(BIGS + '; T 2 1 2 2; c 0 0; e 3 0 3'),
    // автопилот: датчики (метка — поршень вверх, обрыв — прыжок, метка — клешня отпускает)
    LIFTM: c(CARS + '; T 2 1 2 2; e 3 0 3'), LIFTBM: c(BIGS + '; T 2 1 2 2; e 3 0 3'), LIFTCM: c(SHORT + '; M 0 0; M 2 0; B 1 1; T 2 1 2 2; e 2 1 3'),
    // образцы понадёжнее: один мотор — ровнее прыжок; поршень ворот стоит наклонно
    JUMPM1: c('b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 0 0; T 1 1 1 0; b 3 0 3 1; e 3 1 1'), LJM2: c(CARS + '; T 3 1 2 2; T 1 1 1 0; b 3 0 3 1; e 3 1 1; e 3 0 3'),
    JUMPM: c(CARS + '; T 1 1 1 0; b 3 0 3 1; e 3 1 1'), JUMPCM: c(SHORT + '; M 0 0; M 2 0; B 1 1; T 1 1 1 0; e 2 1 1'), LJM: c(CARS + '; T 2 1 2 2; T 1 1 1 0; b 3 0 3 1; e 3 1 1; e 3 0 3'), JUMPBM: c(BIGS + '; T 1 1 1 0; b 3 0 3 1; e 3 1 1'),
    CLAWCM: c(SHORT + '; M 0 0; M 2 0; B 1 1; K 2 1; b 0 0 0 1; e 0 1 3'), CLAW3M: c(CARS + '; b 3 0 4 1; K 4 1; b 3 0 3 1; K 3 1; b 3 0 4 0; K 4 0; e 1 0 3'),
    LIFTKM: c(CARS + '; b 3 0 4 1; K 4 1; T 2 1 2 2; e 1 0 3'), JUMPKM: c(CARS + '; T 1 1 1 0; b 3 0 4 1; K 4 1; b 3 0 3 1; e 3 1 1'),
    HANGLM: c(BOXW + '; M 1 2; B 1 1; T 2 2 3 2; e 1 0 3'),
    LIFTF: c(CARS + '; M 0 0; M 3 0; B 1 1; T 2 1 2 2'), LIFTFM: c(CARS + '; M 0 0; M 3 0; B 1 1; T 2 1 2 2; e 1 0 3'), JUMPFM: c(CARS + '; M 0 0; M 3 0; B 1 1; T 1 1 1 0; b 3 0 3 1; e 3 1 1'),
    JUMPAM: c(SHORT + '; M 0 0; M 2 0; B 1 1; T 1 1 1 0; e 1 0 1'),
    CLAWM: c(CARS + '; b 3 0 4 1; K 4 1; e 3 0 3'), CLAW2M: c(CARS + '; b 3 0 4 1; K 4 1; b 3 0 3 1; K 3 1; e 2 0 3'), CLAWBM: c(BIGS + '; b 3 0 4 1; K 4 1; e 3 0 3')
  };
})();
