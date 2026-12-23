const { d, a } = require('../gen/dsl')({});
const Bl = (h) => ['bar', h || 3, { blink: [-9, -3, 0.5] }], bl = (h) => ['bar', h || 3], Gk = (n, dy) => ['g', n, dy || 0, { blink: [-2.5, 1, 0.5] }], g = (n, dy) => ['g', n, dy || 0], Wk = (h) => ['w', h, { blink: [-8, -2, 0.5] }], w = (h) => ['w', h], W0 = (h) => ['w', -h];
// по потолку над препятствием: магистраль на высоте h, под ней 12 м дороги, препятствие длиной n и ещё 12 м
const over = (ob, n, h) => [['gc', n + 24, h || 6.5, 0, { grav: [1, 6, [n + 9, n + 12, n + 15]] }], 12, ob, 12], ovr = (ob, n, h) => [['gc', n + 26, h || 6.5, 0], 12, ob, 14];
const Pl = (n, h) => over(['pl', n], n, h), Gc = (n, h, dy) => over(['g', n, dy || 0], n, h);
const Ls = (P, s, on) => ['las', P, s || 0, on, { chron: [-9, -2, [8, 10, 12, 14]] }], ls = (P, s, on) => ['las', P, s || 0, on], Lw = (P, s, on) => ['las', P, s || 0, on, { hold: ['las', 9] }];
const Cr = (P, s, o) => ['crush', P, s || 0, o, { chron: [-9, -2, [10, 12, 14, 16]] }], cr = (P, s, o) => ['crush', P, s || 0, o], Cw = (P, s, o) => ['crush', P, s || 0, o, { hold: ['crush', 9] }];
const Ho = (L, P, s, on) => ['holo', L, P, s || 0, on, { chron: [-7, -1, [L + 5, L + 7, L + 9]] }], ho = (L, P, s, on) => ['holo', L, P, s || 0, on], Hw = (L, P, s, on) => ['holo', L, P, s || 0, on, { hold: ['holo', 8] }];
const Sc = (L, P, s) => ['scan', L, P, s || 0, { chron: [-6, 1, [L + 2, L + 5, L + 8]] }], Sk = (L, P, s) => ['scan', L, P, s || 0, { blink: [-3, L - 3, 1] }], sc = (L, P, s) => ['scan', L, P, s || 0], Sw = (L, P, s) => ['scan', L, P, s || 0, { hold: ['scan', 8] }];
const pt = (L, dh, b) => ['port', L, dh || 0, b || 4.5], sh = (D, n, dh) => ['pfl', D, n, dh || 0], m = (L, dx) => ['m', L, dx || 0], dn = (L, h) => ['s', L, -h], up = (L, h) => ['s', L, h], hl = (L, h) => ['h', L, h], R = (L, v) => ['R', L, v];
const pf = (L) => ['p', L, { slow: [-6, -1, [L + 1, L + 3, L + 5]] }], pa = (L) => ['p', L];
const box = { load: 'box', cargo: [2] }, gls = { load: 'glass', cargo: [2] }, ball = { load: 'ball', cargo: [2] }, cry = { task: 'collect' }, tow = (o) => ({ task: 'tow', trailer: o || {} });
const S4 = [0, 0.4, 0.8, 1.2], S6 = [0, 0.3, 0.6, 0.9, 1.2, 1.5];
const S9 = [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4];
module.exports = { S9, d, a, Bl, bl, Gk, g, Wk, w, W0, over, ovr, Pl, Gc, Ls, ls, Lw, Cr, cr, Cw, Ho, ho, Hw, Sc, Sk, sc, Sw, pt, sh, m, dn, up, hl, R, pf, pa, box, gls, ball, cry, tow, S4, S6, T1: { tm: 1.1 } };
