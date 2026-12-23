// node try.js <мир> <машинка> '<трасса json>' [ref json] [режим] [поля json] — один заезд со следом
const G = require('../paths').load();
const [, , w, m, tr, ref, mode, x] = process.argv, lv = Object.assign({ mode: mode || 'drive', key: (mode || 'drive') + w, w: +w, i: 1, task: 'flag', W: 10, H: 5, cab: [3, 1], lim: 99, tr: JSON.parse(tr).map((q) => (typeof q === 'number' ? ['f', q] : q)) }, x ? JSON.parse(x) : {});
const S = G.simCreate(lv, G['M' + w][m], lv.mode), r = ref ? JSON.parse(ref) : {}, c = G.refCtl(r), st = +(process.env.EVERY || 1); let n = 0;
while (S.state === 'run' && S.t < 45) { G.simStep(S, c(S)); if (n++ % Math.round(60 * st) === 0) { const p = S.cabPos(), v = S.cab.getLinearVelocity(); console.log(S.t.toFixed(1), 'x', p.x.toFixed(1), 'y', p.y.toFixed(2), 'v', v.x.toFixed(1), 'a', S.cab.getAngle().toFixed(2), (S.X.hud(S) || []).filter(Boolean).join(' '), S.sense ? 'датчик' : ''); } }
console.log(S.state, S.why || '', S.t.toFixed(1), 'x', S.cabPos().x.toFixed(1));
