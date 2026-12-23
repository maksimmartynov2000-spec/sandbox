// pick.js <мир> <сколько>: выбрать составы: разные машинки, участки повторяются как можно меньше → pick/<мир>.json
const { DATA, CACHE, G, fs } = require('./lib.js'); const [w, N] = process.argv.slice(2).map(Number); fs.mkdirSync(DATA + '/pick', { recursive: true });
const C = []; for (const f of fs.readdirSync(CACHE + '/tr').filter((x) => x.startsWith(w + '-'))) { const j = JSON.parse(fs.readFileSync(CACHE + '/tr/' + f)); j.out.forEach((o) => C.push({ mi: j.mi, m: j.from[0], d: o[0], st: o[1], len: o[2], t: o[3] })); }
const L = G.LEVELS['drive' + (w > 1 ? w : '')], used = {}, um = {}; for (const lv of G.LEVELS.trial.filter((x) => x.w === w)) for (const s of lv.stages) used[s.i] = (used[s.i] || 0) + 1;
// лучший из многих случайных жадных наборов
let best = null, s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
for (let q = 0; q < 3000; q++) { const u = Object.assign({}, used), mm = {}, out = [], pool = C.slice(); let cost = 0;
  while (out.length < N && pool.length) { let bi = 0, bc = 1e9; pool.forEach((c, k) => { const v = c.st.reduce((a, i) => a + (u[i] || 0) ** 2, 0) + 1.6 * (mm[c.mi] || 0) ** 1.5 - 0.25 * c.d + rnd() * 1.5; if (v < bc) { bc = v; bi = k; } }); const c = pool.splice(bi, 1)[0]; c.st.forEach((i) => u[i] = (u[i] || 0) + 1); mm[c.mi] = (mm[c.mi] || 0) + 1; out.push(c); }
  cost = Object.values(u).reduce((a, x) => a + x * x, 0) + Object.values(mm).reduce((a, x) => a + 1.5 * x * x, 0) + (N - out.length) * 1000; if (!best || cost < best.cost) best = { cost, out, u, mm }; }
best.out.sort((a, b) => a.d - b.d); fs.writeFileSync(`${DATA}/pick/${w}.json`, JSON.stringify(best.out));
console.log(`мир ${w}: из ${C.length} выбрано ${best.out.length}; машинок ${Object.keys(best.mm).length}, участок не чаще ${Math.max(...Object.values(best.u))} раз`);
best.out.forEach((c, k) => console.log(k + 1, `м${c.m}`, c.len + ' м', c.t + ' с', 'd' + c.d, c.st.map((i) => L[i - 1].n).join(' · ')));
