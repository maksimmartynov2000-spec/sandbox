// ===================== Эталонные машинки восьмого мира «Парк» =====================
const M8 = (() => {
  const F2 = 'b 0 0 1 0; b 2 0 3 0; ', S = F2 + 'w 0 0; w 3 0; m 0 0; m 3 0', B = F2 + 'W 0 0; W 3 0; m 0 0; m 3 0';
  const P = '; p 2 0; b 2 1 2 2; b 3 1 3 2', c = [1, 0], q = (s, cab) => mkM(cab || c, s);
  const U = 'b 0 1 3 1; s 0 0 0 1; s 3 0 3 1; W 0 0; W 3 0; m 0 0; m 3 0', u = [1, 1], G = '; p 2 1; b 2 2 2 3; b 3 2 3 3', N = '; b 3 0 3 1';   // N — стойка впереди
  return {
    CAR: q(S), BIG: q(B), SUS: q(U, u),
    TU: q(S + '; tu 1 0'), TU2: q(S + '; tu 1 0; tu 2 0'), TUB: q(B + '; tu 1 0'), TUB2: q(B + '; tu 1 0; tu 2 0'),
    GY: q(S + '; gy 1 0'), GYB: q(B + '; gy 1 0'), TG: q(S + '; tu 1 0; gy 2 0'), TGB: q(B + '; tu 1 0; gy 2 0'), TGB2: q(B + '; tu 1 0; tu 2 0; gy 0 0'),
    GN: q(S + '; gn 2 0 0'), GNU: q(S + '; gn 2 0 1'), GNB: q(B + '; gn 2 0 0'), GNBU: q(B + '; gn 2 0 1'), GNH: q(B + N + '; gn 3 1 0'), GN2: q(B + '; gn 2 0 0; gn 1 0 1'),
    TN: q(S + '; tu 1 0; gn 2 0 0'), TN2: q(B + '; tu 1 0; gn 2 0 0; b 1 0 1 1; gn 1 1 1'), TNB: q(B + '; tu 1 0; gn 2 0 0'), TNBU: q(B + '; tu 1 0; gn 2 0 1'), GGB: q(B + '; gy 1 0; gn 2 0 0'), GGBU: q(B + '; gy 1 0; gn 2 0 1'), TGG: q(B + '; tu 1 0; gy 0 0; gn 2 0 0'), TGGU: q(B + '; tu 1 0; gy 0 0; gn 2 0 1'),
    BOX: q(S + P), BOXB: q(B + P), BOXT: q(B + P + '; tu 1 0'), BOXT2: q(B + P + '; tu 1 0; tu 2 0'), BOXG: q(B + P + '; gy 1 0'), BOXTG: q(B + P + '; tu 1 0; gy 0 0'), BOXN: q(B + P + '; gn 1 0 1'),
    SUSG: q(U + '; gy 1 1', u), SUST: q(U + '; tu 1 1', u), SUSTG: q(U + '; tu 1 1; gy 2 1', u),
    GLS: q(U + G, u), GLSG: q(U + G + '; gy 1 1', u), GLST: q(U + G + '; tu 1 1', u), GLSTG: q(U + G + '; tu 1 1; gy 0 1', u),
    TOW: q(B + '; c 0 0'), TOWT: q(B + '; c 0 0; tu 1 0'), TOWT2: q(B + '; c 0 0; tu 1 0; tu 2 0'), TOWG: q(B + '; c 0 0; gy 1 0'), TOWTG: q(B + '; c 0 0; tu 1 0; gy 2 0'), TOWS: q(B + '; c 0 0; S 0; S 1'), TOWN: q(B + '; c 0 0; gn 2 0 0'), TOWGN: q(B + '; c 0 0; gy 1 0; gn 2 0 0'), TOWGS: q(B + '; c 0 0; gy 1 0; S 0; S 1'),
    // «Автопилот»: e … 3 — метка, 2 — полёт, 0 — стена, 1 — обрыв
    // образцы понадёжнее: та же машинка с одним передним мотором или на другом месте сетки (старт чуть позже)
    ATUF: q('b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 3 0; tu 1 0; e 3 0 3'), ATU3: q('b 2 0 3 0; b 4 0 5 0; w 2 0; w 5 0; m 2 0; m 5 0; tu 3 0; e 5 0 3', [3, 0]),
    ATGB1: q('b 1 0 2 0; b 3 0 4 0; W 1 0; W 4 0; m 1 0; m 4 0; tu 2 0; gy 3 0; e 4 0 3; e 1 0 2', [2, 0]), ATGB2: q('b 2 0 3 0; b 4 0 5 0; W 2 0; W 5 0; m 2 0; m 5 0; tu 3 0; gy 4 0; e 5 0 3; e 2 0 2', [3, 0]),
    ATU: q(S + '; tu 1 0; e 3 0 3'), ATU2: q(S + '; tu 1 0; tu 2 0; e 3 0 3'), ATUB: q(B + '; tu 1 0; e 3 0 3'), ATUB2: q(B + '; tu 1 0; tu 2 0; e 3 0 3'),
    AGY: q(S + '; gy 1 0; e 2 0 2'), AGYB: q(B + '; gy 1 0; e 2 0 2'), ATG: q(S + '; tu 1 0; gy 2 0; e 3 0 3; e 0 0 2'), ATGB: q(B + '; tu 1 0; gy 2 0; e 3 0 3; e 0 0 2'), ATGC: q(B + '; tu 1 0; gy 2 0; e 3 0 3; e 0 0 1'),
    AGN: q(S + '; gn 2 0 0; e 3 0 3'), AGNU: q(S + '; gn 2 0 1; e 3 0 3'), AGNB: q(B + '; gn 2 0 0; e 3 0 3'), AGNBU: q(B + '; gn 2 0 1; e 3 0 3'), AGC: q(B + N + '; gn 2 0 0; e 3 1 0'), AGCU: q(B + N + '; gn 2 0 1; e 3 1 0'), AGN2: q(B + '; gn 2 0 0; gn 1 0 1; e 3 0 3'),
    ATN: q(B + '; tu 1 0; gn 2 0 0; e 3 0 3'), ATNU: q(B + '; tu 1 0; gn 2 0 1; e 3 0 3'), AGG: q(B + '; gy 1 0; gn 2 0 0; e 3 0 3; e 0 0 2'), AGGU: q(B + '; gy 1 0; gn 2 0 1; e 3 0 3; e 0 0 2'),
    ABT: q(B + P + '; tu 1 0; e 3 0 3'), ABT2: q(B + P + '; tu 1 0; tu 2 0; e 3 0 3'), ABG: q(B + P + '; gy 1 0; e 3 0 2'), ABTG: q(B + P + '; tu 1 0; gy 0 0; e 3 0 3; e 2 0 2'), AGLG: q(U + G + '; gy 1 1; e 3 1 2', u), AGLT: q(U + G + '; tu 1 1; e 3 1 3', u),
    ATWT: q(B + '; c 0 0; tu 1 0; e 3 0 3'), ATWG: q(B + '; c 0 0; gy 1 0; e 2 0 2'), ATWTG: q(B + '; c 0 0; tu 1 0; gy 2 0; e 3 0 3; e 3 1 2' + N), ATWN: q(B + '; c 0 0; gn 2 0 0; e 3 0 3'), ATWGN: q(B + '; c 0 0; gy 1 0; gn 2 0 0; e 3 0 3; e 2 1 2; b 2 0 2 1'), ATNC: q(B + N + '; tu 1 0; gn 2 0 0; e 3 1 0; e 3 0 3'), ATWGS: q(B + '; c 0 0; gy 1 0; e 2 0 2; S 0; S 1')
  };
})();
