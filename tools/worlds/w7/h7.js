const { d, a } = require('../gen/dsl')({});
const La = (L, dh) => ['lava', L, dh || 0, { cool: [-7, 0, [L - 2, L, L + 2, L + 4].filter((x) => x > 1)] }], Fl = (L) => ['flow', L, { cool: [-7, 0, [2, 3, 4, 6]] }], fl = (L) => ['flow', L];
const Ms = (T, h) => ['mass', T, h || 3, { drill: [-6, -2, [T + 3, T + 5, T + 7, T + 10, T + 14]] }], Fo = (P, s, H, b) => ['fount', P, s || 0, H || 5, { hold: ['fount', b || 8] }], fo = (P, s, H) => ['fount', P, s || 0, H || 5], spr = ['spr', 0];
const M = (L, P, s) => ['M', L, P || 0.6, s || 0], V = (L, v, dist) => ['V', L, v, dist || 6], m = (L, dx) => ['m', L, dx || 0];
module.exports = { d, a, La, Fl, fl, Ms, Fo, fo, spr, M, V, m };
