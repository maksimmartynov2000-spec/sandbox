// общие помощники подбора испытаний; DATA — данные рядом с этим файлом (в git), CACHE — подсчитанное ($OUT/trials, в git не попадает)
const fs = require('fs'), { GAME, OUT, load } = require('../paths'), G = load(), DATA = __dirname, CACHE = OUT + '/trials'; fs.mkdirSync(CACHE, { recursive: true });
const HK = (() => { try { return JSON.parse(fs.readFileSync(DATA + '/hold.json')); } catch (e) { return {}; } })();   // hold.json: { 'мир:уровень': { поля эталона вместо своих } }
const key = (w) => 'drive' + (w > 1 ? w : ''), levels = (w) => G.LEVELS[key(w)];
const src = (w) => levels(w).filter((l) => !['drop', 'target'].includes(l.task) && !l.tr.some((o) => o[0] === 'o' || o[0] === 'd'));
function machines(w) { const m = new Map(); for (const l of levels(w)) { const r = l.ref.m; if (r.parts.some((q) => q.t === 'hitch' || q.tw != null)) continue; const k = JSON.stringify(r); if (!m.has(k)) m.set(k, { m: r, from: [] }); m.get(k).from.push(l.i); } return [...m.values()]; }
const st = (w, i) => (HK[w + ':' + i] ? [i, HK[w + ':' + i]] : i);
function lvOf(w, list, m) { const g = G.glueStages(w, list), lv = Object.assign(({ W: w > 1 ? 10 : 8, H: w > 1 ? 5 : 4, cab: [3, 1] }), { mode: 'drive', key: 'trial', trial: 1, w, i: 999, no: 999, n: 'x', task: 'flag', lim: 99, limT: 999, tr: g.tr, cps: g.cps, stages: g.stages, ref: Object.assign({ m }, g.ref), bad: [] }); return lv; }
function run(lv, m, o) { o = o || {}; const S = G.simCreate(lv, m, 'drive', o.cp != null ? { cp: o.cp } : undefined), c = G.refCtl(o.ref || lv.ref); let bx = -99, bt = 0; for (let k = 0; k < (o.idle || 0); k++) G.simStep(S, { gas: 0 });
  while (S.state === 'run' && S.t < (o.T || 300)) { G.simStep(S, c(S)); const x = S.cabPos().x; if (x > bx + 0.3) { bx = x; bt = S.t; } if (S.t - bt > 14 || (o.stopX && x > o.stopX)) break; } return S; }
const won = (S) => S.state === 'win' || S.state === 'won';
module.exports = { GAME, DATA, CACHE, G, fs, src, machines, levels, key, st, lvOf, run, won, HK };
