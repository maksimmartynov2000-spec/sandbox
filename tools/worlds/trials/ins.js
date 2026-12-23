// ins.js [мир]: собрать строки T(...) и E(...) из pick/<мир>.json, names/<мир>.json и endl/<мир>.json → $OUT/trials/new-trials.txt
//   с номером мира — только он (T и E), их дописывают в конец списка в src/js/4z-trials.js; без номера — все миры, как в версии 23 (дальше insert.js)
const { DATA, CACHE, G, fs, HK } = require('./lib.js'), one = +process.argv[2] || 0; const out = [], all = new Set(G.LEVELS.trial.filter((x) => (one ? x.w !== one : x.i <= 25)).map((x) => x.n)); let bad = 0;
const lit = (o) => JSON.stringify(o).replace(/"([a-zA-Z]+)":/g, '$1: ').replace(/"/g, "'").replace(/,/g, ', ');
for (let w = one || 1; w <= (one || 10); w++) { const P = JSON.parse(fs.readFileSync(`${DATA}/pick/${w}.json`)), N = JSON.parse(fs.readFileSync(`${DATA}/names/${w}.json`)); if (N.length !== P.length) { console.log(`мир ${w}: названий ${N.length}, составов ${P.length}`); bad++; continue; }
  out.push(`// мир ${w}`); P.forEach((c, k) => { if (all.has(N[k])) { console.log('повтор', N[k]); bad++; } all.add(N[k]); if (N[k].length > 24) { console.log('длинно', N[k]); bad++; }
    const st = c.st.map((i) => (HK[w + ':' + i] ? [i, HK[w + ':' + i]] : i)); out.push(`T(${w}, { n: '${N[k]}', m: ${c.m}, st: ${lit(st)}, time: ${Math.ceil(c.t * 1.12)} });`); }); }
if (one) { const j = JSON.parse(fs.readFileSync(`${DATA}/endl/${one}.json`)); out.push(`E(${one}, { m: ${j.m}, st: ${lit(j.st.map(([i, t]) => (HK[one + ':' + i] ? [i, t, HK[one + ':' + i]] : [i, t])))} });`); }
fs.writeFileSync(CACHE + '/new-trials.txt', out.join('\n') + '\n'); console.log('строк', out.length, 'ошибок', bad, '→', CACHE + '/new-trials.txt');
