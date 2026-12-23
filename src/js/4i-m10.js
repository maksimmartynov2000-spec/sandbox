// ===================== Эталонные машинки десятого мира «Будущее» =====================
const M10 = (() => {
  const F2 = 'b 0 0 1 0; b 2 0 3 0; ', S = F2 + 'w 0 0; w 3 0; m 0 0; m 3 0', B = F2 + 'W 0 0; W 3 0; m 0 0; m 3 0', L = 'b 0 0 1 0; b 2 0 4 0; W 0 0; W 4 0; m 0 0; m 4 0';   // L — длинная; H — кузов повыше: для потолка
  const P = '; p 2 0; b 2 1 2 2; b 3 1 3 2', H = P + '; b 2 2 2 3; b 3 2 3 3', c = [1, 0], q = (s, cab) => mkM(cab || c, s), K = '; bk 1 0', K2 = '; bk 1 0; bk 2 0', V = '; gv 2 0', T = '; ch 2 1';   // P — кузов, K — телепорт, V — гравитатор, T — замедлитель
  const U = 'b 0 1 3 1; s 0 0 0 1; s 3 0 3 1; W 0 0; W 3 0; m 0 0; m 3 0', G = '; p 2 1; b 2 2 2 3; b 3 2 3 3', u = [1, 1];   // подвеска
  return {
    CAR: q(S), BIG: q(B), SUS: q(U, u), LONG: q(L), LONGK: q(L + K),
    BK: q(S + K), BKB: q(B + K), BK2: q(S + K2), BKB2: q(B + K2), BKS: q(U + '; bk 1 1', u),
    GV: q(S + V), GVB: q(B + V), GVS: q(U + '; gv 2 1', u), GK: q(S + K + V), GKB: q(B + K + V),
    CH: q(S + T), CHB: q(B + T), CHB2: q(B + T + '; ch 1 1'), CK: q(S + K + T), CKB: q(B + K + T), CG: q(S + V + T), CGB: q(B + V + T), ALL: q(B + K + V + T), ALLS: q(S + K + V + T), K2C: q(B + K2 + T), K2G: q(B + K2 + '; gv 1 1'), K2GC: q(B + K2 + '; gv 1 1; ch 2 1'), GC2: q(B + V + T + '; ch 1 1'),
    BOX: q(S + P), BOXB: q(B + P), BOXK: q(B + P + K), BOXKS: q(S + P + K), BOXK2: q(B + P + K2), BOXG: q(B + H + '; gv 1 1'), BOXGK: q(B + H + K + '; gv 1 1'), BOXGC: q(B + H + '; gv 1 1; ch 1 0'), BOXC: q(B + P + '; ch 1 1'), BOXCK: q(B + P + K + '; ch 1 1'),
    GLS: q(U + G, u), GLSK: q(U + G + '; bk 1 1', u), GLSC: q(U + G + '; ch 0 1', u), GLSCK: q(U + G + '; bk 1 1; ch 0 1', u), GLSG: q(U + G + '; gv 1 1', u),
    TOW: q(B + '; c 0 0'), TOWK: q(B + '; c 0 0' + K), TOWK2: q(B + '; c 0 0' + K2), TOWC: q(B + '; c 0 0' + T), TOWCK: q(B + '; c 0 0' + K + T), TOWCK2: q(B + '; c 0 0' + K2 + T), TOWS: q(B + '; c 0 0; S 0; S 1'), TOWSC: q(B + '; c 0 0; S 0; S 1' + T), TOWSK2: q(B + '; c 0 0; S 0; S 1' + K2),
    // «Автопилот»: e … 0 — стена, 1 — обрыв, 2 — полёт, 3 — метка
    AKW: q(S + K + '; e 3 0 0'), AKWB: q(B + K + '; e 3 0 0'), AKC: q(S + K + '; e 0 0 1'), AKCB: q(B + K + '; e 0 0 1'), AKM: q(S + K + '; e 3 0 3'), AKMB: q(B + K + '; e 3 0 3'), AK2C: q(B + K2 + '; e 0 0 1'), AK2W: q(B + K2 + '; e 3 0 0'), AK2M: q(B + K2 + '; e 3 0 3'),
    AGC: q(S + V + '; e 3 0 1'), AGCB: q(B + V + '; e 3 0 1'), AGM: q(S + V + '; e 3 0 3'), AGMB: q(B + V + '; e 3 0 3'), AGW: q(B + V + '; e 3 0 0'),
    ACW: q(S + T + '; e 3 0 0'), ACWB: q(B + T + '; e 3 0 0'), ACM: q(S + T + '; e 3 0 3'), ACMB: q(B + T + '; e 3 0 3'),
    AKCW: q(B + K + '; e 0 0 1; e 3 0 0'), AKCWS: q(S + K + '; e 0 0 1; e 3 0 0'), AK2CW: q(B + K2 + '; e 0 0 1; e 3 0 0'), AKMW: q(B + K + '; e 0 0 3; e 3 0 0'),
    ACG: q(B + '; gv 1 0; ch 1 1; e 2 0 1; e 3 0 0'), AKG: q(B + '; bk 1 0; gv 1 1; e 0 0 1; e 3 0 0'), AKGM: q(B + '; bk 1 0; gv 1 1; e 2 0 3; e 3 0 0'), AKT: q(B + '; bk 1 0; ch 1 1; e 0 0 1; e 3 0 0'), AGT: q(B + '; gv 1 0; ch 1 1; e 2 0 3; e 3 0 0'),
    AALL: q(B + '; bk 1 0; gv 1 1; ch 2 1; e 0 0 1; e 3 0 0'), AALM: q(B + '; bk 1 0; gv 1 1; ch 2 1; e 0 0 1; e 2 0 3; e 3 0 0'),
    ABK: q(B + P + K + '; e 3 0 0'), ABKC: q(B + P + K + '; e 0 0 1'), ABKW: q(B + P + K + '; e 0 0 1; e 3 0 0'), ABG: q(B + H + '; gv 1 1; e 3 0 1'), ABGM: q(B + H + '; gv 1 1; e 3 0 3'), ABC: q(B + P + '; ch 1 1; e 3 0 0'), ABCK: q(B + P + K + '; ch 1 1; e 0 0 1; e 3 0 0'),
    AGLK: q(U + G + '; bk 1 1; e 3 1 0', u), AGLG: q(U + G + '; gv 1 1; e 3 1 1', u), AGLC: q(U + G + '; ch 0 1; e 3 1 0', u), AGLKC: q(U + G + '; bk 1 1; e 0 1 1; e 3 1 0', u),
    ATK: q(B + '; c 0 0' + K2 + '; e 3 0 0'), ATKC: q(B + '; c 0 0' + K2 + '; e 1 1 1'), ATKW: q(B + '; c 0 0' + K2 + '; e 1 1 1; e 3 0 0'), ATC: q(B + '; c 0 0' + T + '; e 3 0 0'), ATCK: q(B + '; c 0 0' + K2 + T + '; e 1 1 1; e 3 0 0'), ATKS: q(B + '; c 0 0; S 0; S 1' + K2 + '; e 3 0 0')
  };
})();
