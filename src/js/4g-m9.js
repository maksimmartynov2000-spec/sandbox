// ===================== Эталонные машинки девятого мира «Джунгли» =====================
const M9 = (() => {
  const F2 = 'b 0 0 1 0; b 2 0 3 0; ', S = F2 + 'w 0 0; w 3 0; m 0 0; m 3 0', B = F2 + 'W 0 0; W 3 0; m 0 0; m 3 0', K = F2 + 'pw 0 0; pw 3 0; m 0 0; m 3 0';
  const P = '; p 2 0; b 2 1 2 2; b 3 1 3 2', D = '; b 3 0 4 0; p 4 0', H = '; b 3 0 3 1', J2 = '; jm 0 0; jm 1 0', c = [1, 0], q = (s, cab) => mkM(cab || c, s);   // P — кузов, D — щит спереди, H — стойка впереди
  const U = 'b 0 1 3 1; s 0 0 0 1; s 3 0 3 1; W 0 0; W 3 0; m 0 0; m 3 0', V = U.replace(/W /g, 'pw '), G = '; p 2 1; b 2 2 2 3; b 3 2 3 3', u = [1, 1];   // подвеска
  return {
    CAR: q(S), BIG: q(B), SUS: q(U, u), PAW: q(K), PSUS: q(V, u),
    // прыгун
    JM: q(S + '; jm 1 0'), JMB: q(B + '; jm 1 0'), JMB2: q(B + '; jm 1 0; jm 2 0'), JPW: q(K + '; jm 1 0; jm 2 0'), JSUS: q(U + '; jm 1 1; jm 2 1', u),
    // щит
    SH: q(B + D), SHP: q(K + D), JSH: q(B + D + '; jm 1 0; jm 2 0'), JSHP: q(K + D + '; jm 1 0; jm 2 0'),
    // кошка
    GR: q(S + '; gp 2 1'), GRB: q(B + '; gp 2 1'), GRP: q(K + '; gp 2 1'), GRL: q(B + '; gp 1 0'), JGR: q(B + '; jm 1 0; jm 2 0; gp 2 1'), JGP: q(K + '; jm 1 0; jm 2 0; gp 2 1'), GSH: q(B + D + '; gp 2 1'), GSHP: q(K + D + '; gp 2 1'), JGSH: q(B + D + '; jm 1 0; jm 2 0; gp 2 1'), JGSP: q(K + D + '; jm 1 0; jm 2 0; gp 2 1'),
    NUT: q(B + '; p 1 1'), JNUT: q(B + '; p 1 1; jm 1 0; jm 2 0'), NUTP: q(K + '; p 1 1'), JNP: q(K + '; p 1 1; jm 1 0; jm 2 0'), GNUT: q(B + '; p 1 1; gp 2 1'), GNP: q(K + '; p 1 1; gp 2 1'), JGN: q(B + '; p 1 1; jm 1 0; jm 2 0; gp 2 1'), AJN: q(B + '; p 1 1; jm 1 0; jm 2 0; e 3 0 3'), AJNP: q(K + '; p 1 1; jm 1 0; jm 2 0; e 3 0 3'), AGN: q(B + '; p 1 1; gp 2 1; e 3 0 1'), AGNP: q(K + '; p 1 1; gp 2 1; e 3 0 1'),
    // груз
    BOX: q(S + P), BOXB: q(B + P), BOXP: q(K + P), BOXJ: q(B + P + '; jm 1 0; jm 2 0'), BOXPJ: q(K + P + '; jm 1 0; jm 2 0'), BOXG: q(B + P + '; gp 1 1'), BOXPG: q(K + P + '; gp 1 1'), BOXJG: q(B + P + '; jm 1 0; jm 2 0; gp 1 1'), BOXS: q(B + P + D), BOXPS: q(K + P + D),
    GLS: q(U + G, u), GLSP: q(V + G, u), GLSJ: q(U + G + '; jm 1 1; jm 2 1', u), GLSPJ: q(V + G + '; jm 1 1; jm 2 1', u), GLSG: q(U + G + '; gp 0 1', u), GLSPG: q(V + G + '; gp 0 1', u),
    // прицеп
    TOW: q(B + '; c 0 0'), TOWP: q(K + '; c 0 0'), TOWJ: q(B + '; c 0 0; jm 1 0; jm 2 0'), TOWPJ: q(K + '; c 0 0; jm 1 0; jm 2 0'), TOWS: q(B + '; c 0 0; S 0; S 1'), TOWSH: q(B + D + '; c 0 0'), TOWPS: q(K + D + '; c 0 0'), TOWG: q(B + '; c 0 0; gp 2 1'),
    TOWN: q(B + '; c 0 0; p 1 1'), TOWGP: q(K + '; c 0 0; gp 2 1'), TOWJG: q(B + '; c 0 0; jm 1 0; jm 2 0; gp 2 1'), TOWJS: q(B + D + '; c 0 0; jm 1 0; jm 2 0'), TOWGS: q(B + D + '; c 0 0; gp 2 1'), TOWPG: q(K + D + '; c 0 0; gp 2 1'),
    BOXSJ: q(B + P + D + '; jm 1 0; jm 2 0'), BOXSG: q(B + P + D + '; gp 1 1'), JNSH: q(B + D + '; p 1 1; jm 1 0; jm 2 0'), JNSP: q(K + D + '; p 1 1; jm 1 0; jm 2 0'), JGNS: q(B + D + '; p 1 1; jm 1 0; jm 2 0; gp 2 1'), JGNP: q(K + '; p 1 1; jm 1 0; jm 2 0; gp 2 1'), JGPN: q(K + D + '; p 1 1; jm 1 0; jm 2 0; gp 2 1'), NSH: q(B + D + '; p 1 1'),
    // «Автопилот»: e … 3 — метка, 1 — обрыв, 0 — стена
    AJM: q(S + '; jm 1 0; e 3 0 3'), AJB: q(B + '; jm 1 0; jm 2 0; e 3 0 3'), AJP: q(K + '; jm 1 0; jm 2 0; e 3 0 3'), AJW: q(B + '; jm 1 0; jm 2 0; e 3 0 0'), AJPW: q(K + '; jm 1 0; jm 2 0; e 3 0 0'), AJWM: q(B + J2 + '; e 2 0 3; e 3 0 0'), AJPM: q(K + J2 + '; e 2 0 3; e 3 0 0'),
    AJGC: q(B + J2 + '; gp 2 1; e 2 0 3; e 3 0 1'), AJPC: q(K + J2 + '; gp 2 1; e 2 0 3; e 3 0 1'), AJGW: q(B + J2 + '; gp 2 1; e 2 0 0; e 3 0 1'), AJPX: q(K + J2 + '; gp 2 1; e 2 0 0; e 3 0 1'),
    AJS: q(U + '; jm 1 1; jm 2 1; e 3 1 3', u), AJSH: q(B + D + '; jm 1 0; jm 2 0; e 3 0 3'), AJSP: q(K + D + '; jm 1 0; jm 2 0; e 3 0 3'),
    AGR: q(S + '; gp 2 1; e 3 0 1'), AGB: q(B + '; gp 2 1; e 3 0 1'), AGP: q(K + '; gp 2 1; e 3 0 1'), AGM: q(B + '; gp 2 1; e 3 0 3'), AGMP: q(K + '; gp 2 1; e 3 0 3'), AJG: q(B + '; jm 1 0; jm 2 0; gp 2 1; e 3 0 3'), AJGP: q(K + '; jm 1 0; jm 2 0; gp 2 1; e 3 0 3'), AGSH: q(B + D + '; gp 2 1; e 3 0 3'), AJGS: q(B + D + J2 + '; gp 2 1; e 2 0 3; e 3 0 1'),
    ABJ: q(B + P + '; jm 1 0; jm 2 0; e 3 0 3'), ABPJ: q(K + P + '; jm 1 0; jm 2 0; e 3 0 3'), ABG: q(B + P + '; gp 1 1; e 3 0 3'), ABPG: q(K + P + '; gp 1 1; e 3 0 3'), ABGC: q(B + P + '; gp 1 1; e 3 0 1'), ABPC: q(K + P + '; gp 1 1; e 3 0 1'), AGSC: q(B + D + '; gp 2 1; e 3 0 1'), AGPS: q(K + D + '; gp 2 1; e 3 0 1'), AJPS: q(K + D + J2 + '; gp 2 1; e 2 0 3; e 3 0 1'), AGLG: q(U + G + '; gp 0 1; e 3 1 1', u), AGLPG: q(V + G + '; gp 0 1; e 3 1 1', u), ABJW: q(B + P + '; jm 1 0; jm 2 0; e 3 0 0'), AJNW: q(B + '; p 1 1; jm 1 0; jm 2 0; e 3 0 0'), ABSJ: q(B + P + D + '; jm 1 0; jm 2 0; e 3 0 3'), ABSG: q(B + P + D + '; gp 1 1; e 3 0 1'), AJPR: q(K + '; p 1 1' + J2 + '; gp 2 1; e 2 0 0; e 3 0 1'), AGLJ: q(U + G + '; jm 1 1; jm 2 1; e 3 1 3', u), AGLP: q(V + G + '; jm 1 1; jm 2 1; e 3 1 3', u),
    AJNS: q(B + D + '; p 1 1; jm 1 0; jm 2 0; e 3 0 3'), AJNX: q(K + D + '; p 1 1; jm 1 0; jm 2 0; e 3 0 3'), AJGN: q(B + D + '; p 1 1' + J2 + '; gp 2 1; e 2 0 3; e 3 0 1'), AJPN: q(K + D + '; p 1 1' + J2 + '; gp 2 1; e 2 0 3; e 3 0 1'), ATGC: q(B + '; c 0 0; gp 2 1; e 3 0 1'), ATGP: q(K + '; c 0 0; gp 2 1; e 3 0 1'), ATJG: q(B + '; c 0 0' + J2 + '; gp 2 1; e 2 0 3; e 3 0 1'), ATWS: q(B + D + '; c 0 0; jm 1 0; jm 2 0; e 3 0 3'), ATGS: q(B + D + '; c 0 0; gp 2 1; e 3 0 1'),
    ATWJ: q(B + '; c 0 0; jm 1 0; jm 2 0; e 3 0 3'), ATWP: q(K + '; c 0 0; jm 1 0; jm 2 0; e 3 0 3'), ATWG: q(B + '; c 0 0; gp 2 1; e 3 0 3')
  };
})();
