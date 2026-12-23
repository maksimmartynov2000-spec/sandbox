// good.js <мир> <k> <n>: какие участки надёжно проходит каждая машинка → g/<мир>-<машинка>.json (дописывает, уже посчитанное пропускает)
const { CACHE, G, fs, src, machines, st, lvOf, run, won } = require('./lib.js'); const [w, k, n] = process.argv.slice(2).map(Number); fs.mkdirSync(CACHE + '/g', { recursive: true });
const T0 = Date.now(), LIM = +(process.env.SEC || 100) * 1000, L = src(w);
machines(w).forEach((M, mi) => { const f = `${CACHE}/g/${w}-${mi}.json`; if (mi % n !== k || fs.existsSync(f) || Date.now() - T0 > LIM) return;
  const out = []; for (const l of L) { let lv; try { lv = lvOf(w, [st(w, l.i), st(w, l.i)], M.m); } catch (e) { console.log(w, l.i, e.message); continue; }
    let t = 0, ok = true; for (const idle of [0, 40, 75]) { const S = run(lv, M.m, { idle, T: 90 }); if (!won(S)) { ok = false; break; } t = Math.max(t, S.endT - idle / 60); } if (ok) out.push([l.i, +(t / 2).toFixed(1), Math.round(lv.stages[1].x0)]); }
  fs.writeFileSync(f, JSON.stringify({ w, mi, from: M.from, good: out })); });
