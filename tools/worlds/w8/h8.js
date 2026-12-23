const { d, a } = require('../gen/dsl')({});
const Lp = (R, back) => ['loop', R, 1, { turbo: [-(back || 12), -1, 1] }], lp = (R, k) => ['loop', R, k == null ? 1 : k], tr = (v, w) => ['tramp', v, w || 0], kt = (v, al, w) => ['kat', v, al, w || 0];
const T = { turbo: [-12, 1, 1] };
const G = (n, dy, o) => ['g', n, dy || 0, Object.assign({ gyro: [-3, 1, [n + 2, n + 4, n + 6, n + 9]] }, o)], W = (h) => ['w', h, { gyro: [-7, -2, [6, 8, 10, 13]] }], Gt = (n, dy) => ['g', n, dy || 0, { turbo: [-14, 2, 1] }];
const g = (n, dy) => ['g', n, dy || 0], w = (h) => ['w', h], see = (L, h) => ['see', L, h], dr = (n, v, sp) => ['drum', n, v].concat(sp ? [sp] : []), Pn = (P, s, b) => ['pend', P, s || 0, { hold: ['pend', b || 11] }], pn = (P, s) => ['pend', P, s || 0], fw = (R, Tq) => ['fw', R].concat(Tq ? [Tq] : []);
const Tg = (h, dx, A, P, s) => ['tgt', h, dx || 0].concat(P ? [A, P, s || 0] : [], [{ fire: [-15, -3, 1] }]), tg = (h, dx, A, P, s) => ['tgt', h, dx || 0].concat(P ? [A, P, s || 0] : []), Cl = (h) => ['gate8', h, { fire: [-15, -2.5, 1] }], cl = (h) => ['gate8', h], m = (L, dx) => ['m', L, dx || 0], RH = ['r', 6, 2.2], RP = ['r', 6, 1.6];
module.exports = { d, a, Lp, lp, tr, kt, G, Gt, W, g, w, see, dr, Pn, pn, fw, Tg, tg, Cl, cl, m, RH, RP, T };
