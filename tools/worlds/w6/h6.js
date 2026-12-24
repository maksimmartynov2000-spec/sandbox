const { d, a } = require('../gen/dsl')({ scr: 1 });
const G = (g, dy, L) => ['g', g, dy || 0, { up: [-4, 2, L || [4, 6, 8, 10, 12]] }], W = (h, L) => ['w', h, { up: [-13, -3, L || [4, 5, 6, 8, 10]] }], Mi = (h, L) => ['mine', h || 0.9, { up: [-9, -3, L || [4, 5, 6, 8]] }];
const cur = (L, u, P, s) => ['cur', L, u].concat(P ? [P, s || 0] : []), tide = (L, u, P, s, b) => ['cur', L, u, P, s || 0, { hold: ['tide', b || 12] }], bell = ['bell', 0], rub = (h) => ['rub', h || 3, { torp: [-14, -4, 1] }], clam = (P, s) => ['clam', P, s || 0, { hold: ['clam', 13] }];
const K = (L) => ['kelp', L, { up: [-6, 0, [Math.round(L * 0.5), Math.round(L * 0.7), Math.round(L * 0.9)]] }], mt = (h, dx) => ['mine', h, dx || 0];
const reef = (L, h) => ['c', L, h, h, 0, 500];   // грот в скале до самой поверхности: поверху не проплыть
module.exports = { reef, d, a, G, W, Mi, cur, tide, bell, rub, clam, K, mt };
