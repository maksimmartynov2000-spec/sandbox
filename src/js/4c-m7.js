// ===================== Эталонные машинки седьмого мира «Вулкан» =====================
const M7 = (() => {
  const F2 = 'b 0 0 1 0; b 2 0 3 0; ', S = F2 + 'w 0 0; w 3 0; m 0 0; m 3 0', B = F2 + 'W 0 0; W 3 0; m 0 0; m 3 0', K = F2 + 'sw 0 0; sw 3 0; m 0 0; m 3 0';
  const P = '; p 2 0; b 2 1 2 2; b 3 1 3 2', T = '; p 1 1', c = [1, 0], q = (s, cab) => mkM(cab || c, s);
  const U = 'b 0 1 3 1; s 0 0 0 1; s 3 0 3 1; W 0 0; W 3 0; m 0 0; m 3 0', UK = 'b 0 1 3 1; s 0 0 0 1; s 3 0 3 1; sw 0 0; sw 3 0; m 0 0; m 3 0', u = [1, 1];
  const G = '; p 2 1; b 2 2 2 3; b 3 2 3 3', N = '; b 3 0 3 1';   // N — стойка впереди для датчика
  return {
    CAR: q(S), BIG: q(B), KW: q(K), KW1: q(F2 + 'w 0 0; sw 3 0; m 0 0; m 3 0'),
    CO: q(S + '; co 2 0'), CO2: q(S + '; co 2 0; co 1 0'), COB: q(B + '; co 2 0'), COB2: q(B + '; co 2 0; co 1 0'), COK: q(K + '; co 2 0'), COK2: q(K + '; co 2 0; co 1 0'),
    DR: q(S + '; dr 3 0'), DRB: q(B + '; dr 3 0'), DRK: q(K + '; dr 3 0'), DRC: q(S + '; dr 3 0; co 2 0'), DRKC: q(K + '; dr 3 0; co 2 0'), DRC2: q(S + '; dr 3 0; co 2 0; co 1 0'), DRKC2: q(K + '; dr 3 0; co 2 0; co 1 0'),
    RF: q(S + T), RFB: q(B + T), RFK: q(K + T), RFC: q(S + T + '; co 2 0'), RFC2: q(S + T + '; co 2 0; co 1 0'), RFKC: q(K + T + '; co 2 0'), RFKC2: q(K + T + '; co 2 0; co 1 0'), RFD: q(S + T + '; dr 3 0'), RFDK: q(K + T + '; dr 3 0'), RFDC: q(K + T + '; dr 3 0; co 2 0'), RFDC2: q(K + T + '; dr 3 0; co 2 0; co 1 0'),
    ROC: q(S + '; r 1 0 0'), ROCB: q(B + '; r 1 0 0; r 2 0 0'), ROCC: q(S + '; r 1 0 0; co 2 0'), ROCK: q(K + '; r 1 0 0; r 2 0 0'), RUP: q(S + '; r 1 1 1; r 2 1 1'), ROCKC: q(K + '; r 1 0 0; co 2 0'), RBC: q(B + '; r 1 0 0; r 2 1 0; co 2 0'),
    SUS: q(U, u), SUSK: q(UK, u), SUSC: q(U + '; co 2 1', u), SUSKC: q(UK + '; co 2 1', u),
    BOX: q(S + P), BOXB: q(B + P), BOXK: q(K + P), BOXC: q(S + P + '; co 2 0'), BOXC2: q(S + P + '; co 2 0; co 1 0'), BOXKC: q(K + P + '; co 2 0'), BOXD: q(K + P + '; dr 3 0; b 3 1 3 0'),
    GLS: q(U + G, u), GLSK: q(UK + G, u), GLSC: q(U + G + '; co 2 1', u), GLSKC: q(UK + G + '; co 2 1', u),
    TOW: q(B + '; c 0 0'), TOWK: q(K + '; c 0 0'), TOWC: q(K + '; c 0 0; co 2 0'), TOWC2: q(K + '; c 0 0; co 2 0; co 1 0'), TOWD: q(K + '; c 0 0; dr 3 0'), TOWS: q(B + '; c 0 0; S 0; S 1'),
    // «Автопилот»
    ACO: q(S + '; co 2 0; e 3 0 1'), ACO2: q(S + '; co 2 0; co 1 0; e 3 0 1'), ACOB: q(B + '; co 2 0; e 3 0 1'), ACOK: q(K + '; co 2 0; e 3 0 1'), ACOK2: q(K + '; co 2 0; co 1 0; e 3 0 1'),
    ADR: q(S + N + '; dr 3 0; e 3 1 0'), ADRK: q(K + N + '; dr 3 0; e 3 1 0'), ADRB: q(B + N + '; dr 3 0; e 3 1 0'), ADC: q(S + N + '; dr 3 0; e 3 1 0; co 2 0; b 3 1 4 1; e 4 1 1'), ADKC: q(K + N + '; dr 3 0; e 3 1 0; co 2 0; b 3 1 4 1; e 4 1 1'),
    ABXC: q(S + P + '; co 2 0; e 3 0 1'), ABXK: q(K + P + '; co 2 0; e 3 0 1'), ABXD: q(K + P + '; dr 3 0; b 3 1 3 0; e 3 1 0'), AGLC: q(U + G + '; co 2 1; e 3 1 1', u), AGLK: q(UK + G + '; co 2 1; e 3 1 1', u),
    ATWC: q(K + '; c 0 0; co 2 0; e 3 0 1'), ATWC2: q(K + '; c 0 0; co 2 0; co 1 0; e 3 0 1'), ATWD: q(K + N + '; c 0 0; dr 3 0; e 3 1 0'),
    ARFC: q(S + T + '; co 2 0; e 3 0 1'), ARFB: q(B + T + '; co 2 0; e 3 0 1'), ARFK: q(K + T + '; co 2 0; e 3 0 1'), ARFD: q(K + T + N + '; dr 3 0; e 3 1 0'),
    ARM: q(S + '; r 1 0 0; e 3 0 3'), ARMB: q(B + '; r 1 0 0; r 2 0 0; e 3 0 3'), ARMK: q(K + '; r 1 0 0; r 2 0 0; e 3 0 3'), ARMC: q(K + '; r 1 0 0; co 2 0; e 3 0 1'), ARBC: q(B + '; r 1 0 0; r 2 0 0; co 2 1; e 3 0 1; e 0 0 3'), ARU: q(S + '; r 1 1 1; r 2 1 1; e 3 0 1')
  };
})();
