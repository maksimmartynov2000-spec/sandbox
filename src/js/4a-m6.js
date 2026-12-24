// ===================== Эталонные машинки шестого мира «Океан» =====================
const M6 = (() => {
  const S = 'b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 0 0; m 3 0', B = 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0';
  const F = '; b 0 0 0 1; b 3 0 3 1', P = '; p 2 0; b 2 1 2 2; b 3 1 3 2', c = [1, 0], q = (s, cab) => mkM(cab || c, s);
  const U = 'b 0 1 3 1; s 0 0 0 1; s 3 0 3 1; W 0 0; W 3 0; m 0 0; m 3 0', u = [1, 1];
  return {
    CAR: q(S), BIG: q(B),
    SC1: q(S + '; sc 1 0 0'), SC2: q(S + '; sc 1 0 0; sc 2 0 0'), SCB: q(B + '; sc 1 0 0; sc 2 0 0'), SC3: q(S + '; sc 1 0 0; sc 2 0 0; sc 1 1 0'), SCW: q(S + '; sc 1 0 0; g 2 0'),
    WGT: q(S + '; g 1 0; g 2 0'),
    BA2: q(S + '; ba 1 1; ba 2 1'), BA2B: q(B + '; ba 1 1; ba 2 1'), BA3B: q(B + F + '; ba 0 1; ba 3 1; ba 1 1'), BA1: q(S + '; ba 1 1'),
    SUB: q(S + '; ba 1 1; ba 2 1; sc 1 0 0'), SUB2: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0'), SUBB: q(B + '; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0'), SUB4: q(S + F + '; ba 0 1; ba 3 1; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0'),
    TOR: q(B + '; to 2 0'), TOR2: q(B + '; to 2 0; to 1 0'), TOR3: q(B + '; to 2 0; to 1 0; to 1 1'), TORS: q(S + '; to 2 0; sc 1 0 0'), TORHI: q(B + '; b 3 0 3 2; b 2 0 3 2; to 3 2; to 3 1'), SUBT: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; to 2 0'), SUBT2: q(S + F + '; ba 0 1; ba 3 1; sc 1 0 0; to 2 0; to 1 1'),
    BOX: q(S + P), BOXS: q(S + P + '; sc 1 0 0; sc 2 0 0'), BOXU: q(S + P + '; b 0 0 0 1; b 3 1 4 1; ba 0 1; ba 1 1; ba 4 1; sc 1 0 0'), BOXB: q(B + P),
    GLS: q(U + '; p 2 1; b 2 2 2 3; b 3 2 3 3', u), GLSS: q(U + '; p 2 1; b 2 2 2 3; b 3 2 3 3; sc 1 1 0; sc 0 1 0', u),
    CLW: q(S + '; b 2 1 4 1; b 3 0 4 1; K 4 1'), CLWS: q(S + '; b 2 1 4 1; b 3 0 4 1; K 4 1; sc 1 0 0'), CLWU: q(S + '; b 2 1 4 1; b 3 0 4 1; K 4 1; ba 1 1; ba 2 1; ba 3 1; sc 1 0 0'), CLW2U: q(S + '; b 2 1 4 1; b 3 0 4 1; K 4 1; K 3 1; b 0 0 0 1; ba 0 1; ba 1 1; ba 2 1; sc 1 0 0'), CLW2: q(S + '; b 2 1 4 1; b 3 0 4 1; K 4 1; K 3 1; sc 1 0 0'),
    TOW: q(B + '; c 0 0'), TOWS: q(S + '; c 0 0; sc 1 0 0; sc 2 0 0'), TOWU: q(S + F + '; c 0 0; ba 0 1; ba 3 1; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0'), TOWT: q(B + '; c 0 0; to 2 0; sc 1 0 0'), TOWP: q(B + '; c 0 0; S 0; S 1'),
    FLT: q(S + '; P 1 1; P 2 1'), FLTS: q(S + '; P 1 1; P 2 1; sc 1 0 0'),
    // версия 28: четыре винта, тяжёлая с винтами, мачта из балок, стекло на балласте, торпеды с балластом, клешня с торпедой
    SC4: q(S + '; sc 1 0 0; sc 2 0 0; sc 0 0 0; sc 3 0 0'), SUB3: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0; sc 0 0 0; sc 3 0 0'), WSC: q(S + '; g 1 0; g 2 0; sc 1 1 0; sc 2 1 0'),
    MAST: q(S + '; b 2 1 2 3; b 1 1 2 3; b 2 3 2 5'), MASTB: q(B + '; b 2 1 2 3; b 1 1 2 3; b 2 3 2 5'),
    GLSU: q(U + '; p 2 1; b 2 2 2 3; b 3 2 3 3; ba 0 1; ba 1 2; ba 3 1; sc 1 1 0', u),
    TORB: q(B + '; to 2 0; sc 1 0 0; ba 1 1; ba 2 1'), TORU2: q(B + '; to 2 0; to 1 0; ba 1 1; ba 2 1; sc 0 0 0'), TORU3: q(S + F + '; to 2 0; to 1 0; to 3 1; ba 1 1; ba 2 1; sc 0 1 0'),
    CLWT: q(S + '; b 2 1 4 1; b 3 0 4 1; K 4 1; ba 1 1; ba 2 1; ba 3 1; sc 1 0 0; to 2 0'),
    // «Автопилот»: датчики
    ACL: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; e 3 0 1'), ACL2: q(S + F + '; ba 0 1; ba 3 1; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0; e 3 0 1'), AWL: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; e 3 0 0'), AMK: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; e 3 0 3'), AMK2: q(S + F + '; ba 0 1; ba 3 1; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0; e 3 0 3'),
    AMT: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; e 3 0 3; b 3 0 3 1; to 2 0; e 3 1 0'), ABA: q(S + '; ba 1 1; ba 2 1; e 3 0 1'), ACL3: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0; e 3 0 1'), AMC: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; e 3 0 3; b 3 0 3 1; e 3 1 1'), AWC: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; e 3 0 0; b 3 0 3 1; e 3 1 1'),
    ATO: q(B + '; to 2 0; e 3 0 0'), ATO2: q(B + '; to 2 0; to 1 0; e 3 0 0'), ATO3: q(B + '; to 2 0; to 1 0; to 1 1; e 3 0 0'), ATM: q(B + '; to 2 0; e 3 0 3'), ATM2: q(B + '; to 2 0; to 1 0; e 3 0 3'), ATO3B: q(B + '; to 2 0; to 1 1; to 1 0; e 3 0 0'), ATS: q(S + '; to 2 0; sc 1 0 0; e 3 0 0'), AMK3: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0; e 3 0 3'),
    CLWA: q(S + '; b 2 1 4 1; b 3 0 4 1; K 4 1; ba 1 1; ba 2 1; ba 3 1; sc 1 0 0; e 3 0 1'), CLWM: q(S + '; b 2 1 4 1; b 3 0 4 1; K 4 1; ba 1 1; ba 2 1; ba 3 1; sc 1 0 0; e 3 0 3'),
    TOWA: q(S + F + '; c 0 0; ba 0 1; ba 3 1; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0; e 3 0 1'), TOWM: q(S + F + '; c 0 0; ba 0 1; ba 3 1; ba 1 1; ba 2 1; sc 1 0 0; sc 2 0 0; e 3 0 3'), TOWTA: q(B + '; c 0 0; to 2 0; sc 1 0 0; e 3 0 0'),
    BOXA: q(S + P + '; b 0 0 0 1; b 3 1 4 1; ba 0 1; ba 1 1; ba 4 1; sc 1 0 0; e 3 0 1'), BOXM: q(S + P + '; b 0 0 0 1; b 3 1 4 1; ba 0 1; ba 1 1; ba 4 1; sc 1 0 0; e 3 0 3'),
    ATU: q(S + '; ba 1 1; ba 2 1; sc 1 0 0; to 2 0; e 3 0 0; e 0 0 1')
  };
})();
