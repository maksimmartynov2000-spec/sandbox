// node tools/difficulty.js [drive|auto] — сложность уровней: время эталонного заезда, длина трассы, детали.
// Отмечает уровни, где время скачет: больше чем на 40 % от медианы восьми соседей (↑ дольше, ↓ быстрее).
// Экзамены (25, 50, 75, 100) и первые уровни новинок нарочно выделяются — это не ошибка.
const G = require('../tests/load.js').load();
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
for (const mode of ['drive', 'auto']) {
  if (process.argv[2] && process.argv[2] !== mode) continue;
  const R = G.LEVELS[mode].map((lv) => {
    const gad = lv.ref.gad;
    const S = G.simRun(lv, lv.ref.m, mode, (S) => { const x = S.cabPos().x; return { gas: 1, gad: !!(gad && gad.some(([a, b]) => x >= a && x <= b)) }; }, 70);
    return { i: lv.i, n: lv.n, T: S.endT, L: G.buildTrack(lv.tr).endX - 12, d: G.mCount(lv.ref.m), lim: lv.lim, intro: !!(lv.nw || lv.hint) };
  });
  console.log(`\n${mode === 'drive' ? 'Водитель' : 'Автопилот'}`);
  R.forEach((r, j) => {
    const m = med(R.slice(Math.max(0, j - 4), j + 5).filter((x) => x !== r).map((x) => x.T)), k = (r.T - m) / m;
    const f = k > 0.4 ? '  ↑' : k < -0.4 ? '  ↓' : '';
    console.log(`${String(r.i).padStart(3)}  ${r.n.padEnd(28)} ${r.T.toFixed(1).padStart(5)} с  ${r.L.toFixed(0).padStart(3)} м  ${r.d}/${r.lim} дет.${f}${f && r.intro ? ' (новинка)' : ''}${f && r.i % 25 === 0 ? ' (экзамен)' : ''}`);
  });
  for (const [a, b] of [[1, 25], [26, 50], [51, 75], [76, 100]]) {
    const t = R.filter((r) => r.i >= a && r.i <= b).map((r) => r.T);
    console.log(`  ${a}–${b}: в среднем ${(t.reduce((x, y) => x + y) / t.length).toFixed(1)} с (${Math.min(...t).toFixed(1)}–${Math.max(...t).toFixed(1)})`);
  }
}
