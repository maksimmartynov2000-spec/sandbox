// chain.js <мир> <k> <n>: составы испытаний для каждой машинки → tr/<мир>-<машинка>.json: [трудность, участки, длина, время]
const { CACHE, G, fs, src, machines, st, lvOf, run, won } = require('./lib.js'); const [w, k, n] = process.argv.slice(2).map(Number); fs.mkdirSync(CACHE + '/tr', { recursive: true });
const MS = machines(w), g = MS.map((_, mi) => { try { return JSON.parse(fs.readFileSync(`${CACHE}/g/${w}-${mi}.json`)).good; } catch (e) { return []; } }), use = g.filter((x) => x.length >= 6), cnt = {}, tm = {};
for (const x of use) for (const [i] of x) cnt[i] = (cnt[i] || 0) + 1 / use.length;
const CART = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; w 0 0; w 3 0; m 0 0; m 3 0'), CARTB = G.mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; W 0 0; W 3 0; m 0 0; m 3 0');
const KS = ['gad', 'fan', 'winch', 'jet', 'servo', 'pist', 'mag', ...G.XHOLD];
const shift = (r, d) => Object.assign({}, r, ...KS.filter((q) => Array.isArray(r[q])).map((q) => ({ [q]: r[q].map(([a, b]) => [a + d, b + d]) })), ...['pop', ...G.XPRESS].filter((q) => r[q]).map((q) => ({ [q]: r[q].map((x) => x + d) })));
MS.forEach((M, mi) => { const f = `${CACHE}/tr/${w}-${mi}.json`; if (mi % n !== k || fs.existsSync(f) || g[mi].length < 5) return;
  let s = (w * 1000 + mi) * 7919 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let q = 0; q < 5; q++) rnd();
  const P = g[mi].filter((q) => q[1] >= 4), len = Object.fromEntries(P.map((q) => [q[0], q[2]])), bad = {}, out = [], seen = new Set(), T0 = Date.now(), SEC = +(process.env.SEC || 40); let tries = 0;
  while (Date.now() - T0 < SEC * 1000 && out.length < 10 && seen.size < 3000) {
    const L = [], want = w === 1 ? 5 + Math.floor(rnd() * 3) : 4 + Math.floor(rnd() * 2); let sum = 0;
    while (L.length < want) { const pool = P.map((q) => q[0]).filter((i) => !L.includes(i)); if (!pool.length) break; const wt = pool.map((i) => (0.04 + (1 - cnt[i]) ** 3) / (1 + 3 * (bad[i] || 0)) / (1 + out.filter((o) => o[1].includes(i)).length)); let r = rnd() * wt.reduce((a, b) => a + b, 0), q = 0; while (q < wt.length - 1 && (r -= wt[q]) > 0) q++; L.push(pool[q]); sum += len[pool[q]]; if (sum > 640) break; }
    if (sum > 640 || sum < 300) { seen.add('x' + seen.size); continue; }
    L.sort((a, b) => cnt[b] - cnt[a]); const key = L.join(); if (seen.has(key)) continue; seen.add(key); tries++;
    const lv = lvOf(w, L.map((i) => st(w, i)), M.m), blame = (S) => { const x = S.cabPos().x, z = lv.stages.find((q) => x < q.x1) || lv.stages[lv.stages.length - 1]; bad[z.i] = (bad[z.i] || 0) + 1; };
    let t = 0, ok = true; for (const idle of [0, 40, 80, 20, 60, 100, 120, 10]) { const S = run(lv, M.m, { idle }); if (!won(S)) { blame(S); ok = false; break; } if (!idle) t = S.endT; }
    if (!ok) continue;
    if (![-0.5, 0.5].every((d) => { const S = run(lv, M.m, { ref: shift(lv.ref, d) }); if (!won(S)) blame(S); return won(S); })) continue;
    if (!lv.cps.every((_, cp) => won(run(lv, M.m, { cp })))) continue;
    if ([CART, CARTB].some((c) => won(run(lv, c)))) continue;
    out.push([+L.reduce((a, i) => a + 1 - cnt[i], 0).toFixed(2), L, Math.round(sum), +t.toFixed(1)]); }
  fs.writeFileSync(f, JSON.stringify({ w, mi, from: M.from, parts: M.m.parts.length, tries, bad, out })); console.log(w, mi, 'ур', M.from.slice(0, 4).join(), 'надёжных', P.length, 'проб', tries, 'вышло', out.length); });
