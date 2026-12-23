// hold.js <k> <n> (часть k = 0…n−1 из n): мир 10 — ожидание нужной фазы у лазеров, тисков, мостов и дронов, чтобы участок проходился с любого момента → hold-<k>-<n>.json; готовы все части — дописывает hold.json
const { DATA, CACHE, HK, G, fs, src, lvOf, run, won } = require('./lib.js'); const [k, n] = process.argv.slice(2).map(Number), out = {};
src(10).filter((l) => l.ref.chron && !l.ref.m.parts.some((q) => q.t === 'hitch')).forEach((l, li) => { if (li % n !== k) return;
  const T = G.stageOf(10, l.i), tr = G.buildTrack(T.ops), hz = [];
  tr.lases.forEach((q, j) => hz.push(['las', j, q[0], q[0], q[2]])); tr.crushes.forEach((q, j) => hz.push(['crush', j, q[0], q[0] + 1.4, q[2]])); tr.holos.forEach((q, j) => hz.push(['holo', j, q[0], q[1], q[3]])); tr.scans.forEach((q, j) => hz.push(['scan', j, q[0], q[1], q[3]]));
  hz.sort((a, b) => a[2] - b[2]); const o = { hold: [], chron: [] }; let ok = true;
  for (const [kd, j, x0, x1, P] of hz) { let best = null; const lens = kd === 'scan' ? [x1 + 1, x1 + 4] : [x1 + 3.5];
    for (const [back, cs] of [[6.5, 0], [9, 5.5], [12, 6], [8, 0], [11, 4.5]]) { const lv0 = lvOf(10, [[l.i, { hold: o.hold.concat([[x0 - back, x0 - 1.5, kd, j, 99, 99]]), chron: o.chron }]], l.ref.m), S0 = G.simCreate(lv0, l.ref.m, 'drive'), c0 = G.refCtl(lv0.ref); let q0 = 0; while (S0.state === 'run' && S0.t < 60 && q0 < 40) { G.simStep(S0, c0(S0)); if (S0.cabPos().x > x0 - back && Math.abs(S0.cab.getLinearVelocity().x) < 0.05) q0++; } if (S0.state !== 'run' || q0 < 40) continue; const sx = +Math.max(S0.cabPos().x + 0.12, cs ? x0 - cs : -99).toFixed(2);
      for (const xe of lens) { const good = [];
        for (let f = 0; f < P - 0.01; f += 0.05) { const o2 = { hold: o.hold.concat([[x0 - back, x0 - 1.5, kd, j, +f.toFixed(2), +(f + 0.05).toFixed(2)]]), chron: o.chron.concat([[sx, xe]]) }; let g = true;
          for (const idle of [0, 25, 57]) { const lv = lvOf(10, [[l.i, o2]], l.ref.m), S = run(lv, l.ref.m, { idle, T: 70, stopX: x1 + 5 }); if (!(won(S) || S.cabPos().x > x1 + 4.5)) { g = false; break; } } good.push(g ? f : null); if (g) good.last = o2; }
        // середина самого длинного промежутка удачных фаз
        let a = -1, bl = 0, bs = 0; good.forEach((g, q) => { if (g !== null) { if (a < 0) a = q; if (q - a + 1 > bl) { bl = q - a + 1; bs = a; } } else a = -1; });
        if (bl && (!best || bl > best.bl)) best = { bl, lo: bs * 0.05, hi: (bs + bl - 1) * 0.05 + 0.05, back, xe, sx }; }
      if (best && best.bl >= 6) break; }
    if (!best || best.bl < 2) { ok = false; console.log(l.i, l.n, 'не вышло', kd, j, best && best.bl); break; }
    const cut = best.bl > 4 ? 0.05 : 0; o.hold.push([+(x0 - best.back).toFixed(1), +(x0 - 1.5).toFixed(1), kd, j, +(best.lo + cut).toFixed(2), +(best.hi - cut).toFixed(2)]); o.chron.push([best.sx, +best.xe.toFixed(1)]); }
  if (ok) { out['10:' + l.i] = o; console.log(l.i, l.n, 'ok', JSON.stringify(o)); } });
fs.writeFileSync(`${CACHE}/hold-${k}-${n}.json`, JSON.stringify(out));
const parts = [...Array(n).keys()].map((q) => `${CACHE}/hold-${q}-${n}.json`);
if (parts.every((f) => fs.existsSync(f))) fs.writeFileSync(DATA + '/hold.json', JSON.stringify(Object.assign({}, HK, ...parts.map((f) => JSON.parse(fs.readFileSync(f))))));
