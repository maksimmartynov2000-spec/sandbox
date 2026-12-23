const { d, a } = require('../gen/dsl')({});
const J = (o) => ({ jump: [-7, -1, 1] });
const Sp = (w) => ['spik', w, { jump: [-7, -1, 1] }], sp = (w) => ['spik', w], Gj = (n, dy) => ['g', n, dy || 0, { jump: [-7, -0.5, 1] }], g = (n, dy) => ['g', n, dy || 0], Wj = (h) => ['w', h, { jump: [-7, -1.5, 1] }], w = (h) => ['w', h];
const Rl = (L, v, s) => ['roll', L, v, s || 0], Fj = (L, a, b) => ['f', L, { jump: [a == null ? L * 0.2 : a, b == null ? L * 0.75 : b, 1] }], rl = (L, v, s) => ['roll', L, v, s || 0];
const Rg = (h, n, dx) => ['ring', h, dx == null ? n / 2 : dx, { grap: [-4, 0, [n / 2 + 3, n / 2 + 4.5, n / 2 + 6]] }], rg = (h, n, dx) => ['ring', h, dx == null ? n / 2 : dx];
const sw = (L) => ['swamp', L], mo = (L, dh) => ['moss', L, dh], tt = (P, s, h) => ['totem', P, s || 0, h || 1.4], br = (L, T) => ['vbr', L, T || 0], V = (L, v, b) => ['V', L, v, b || 8], m = (L, dx) => ['m', L, dx || 0], dn = (L, h) => ['s', L, -h], hl = (L, h) => ['h', L, h];
const pf = (L) => ['p', L, { slow: [-6, -1, [L + 1, L + 3, L + 5]] }], pa = (L) => ['p', L], Mk = (h) => ['monk', h || 6];
const box = { load: 'box', cargo: [2] }, gls = { load: 'glass', cargo: [2] }, ball = { load: 'ball', cargo: [2] }, idol = { task: 'collect' }, tow = (o) => ({ task: 'tow', trailer: o || {} });
// два кольца над одной пропастью: первое у края, второе дальше
const R2 = (h, n, x1, x2) => [['ring', h, x1, { grap: [-3, 0, [x1 + 1.5, x1 + 2.5, x1 + 3.5, x1 + 4.5], 1, 'pair'] }], ['ring', h, x2, { grap: [x1 + 2, x1 + 6, [x2 - x1 - 3, x2 - x1 - 1, x2 - x1 + 1, x2 - x1 + 3]] }], ['g', n, 0]], r2 = (h, n, x1, x2) => [['ring', h, x1], ['ring', h, x2], ['g', n, 0]];
module.exports = { R2, r2, T1: { tm: 1.1 }, d, a, Sp, sp, Gj, g, Wj, w, Rl, Fj, rl, Rg, rg, sw, mo, tt, br, V, m, dn, hl, pf, pa, Mk, box, gls, ball, idol, tow };
