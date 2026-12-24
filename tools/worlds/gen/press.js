// Случайные нажатия «Водителя»: нарочно неумные заезды, чтобы найти обход, о котором генератор не догадался.
// tries(G, уровень, машинка, заездов, зерно, хватит) → { ok — сколько прошли, n, ex — пример нажатий }
const ACT = { ballast: 'up', screw: 'scr', torpedo: 'torp' };   // какие кнопки пробовать: деталь → кнопка (мир 6)
function tries(G, lv, src, N, seed, enough) {
  let q = (seed * 7919 + 13) >>> 0; const R = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
  const m = G.fitMachine(src, G.levelGrid(lv), lv.parts), on = new Set(m.parts.map((p) => ACT[p.t]).filter(Boolean)), L = G.buildTrack(lv.tr).endX;
  const spans = () => { const o = []; let x = 12 + R() * 24; while (x < L) { const w = 1 + R() * 14; o.push([+x.toFixed(1), +(x + w).toFixed(1)]); x += w + 1 + R() * 16; } return o; };
  const r = { ok: 0, n: 0, ex: null, same: JSON.stringify(m) === JSON.stringify(lv.ref && lv.ref.m) };
  while (r.n < N && r.ok < (enough || N)) {
    const ref = { m }; r.n++;
    if (on.has('scr')) ref.scr = R() < 0.8 ? 1 : spans();
    if (on.has('up')) ref.up = R() < 0.1 ? 1 : spans();
    if (on.has('torp')) { ref.torp = []; for (let x = 10 + R() * 20; x < L && ref.torp.length < 4; x += 5 + R() * 30) ref.torp.push(+x.toFixed(1)); }
    if (R() < 0.2) { const a = +(8 + R() * L * 0.7).toFixed(1); ref.stop = [[a, a + 2 + Math.round(R() * 4)]]; }
    const S = G.simRun(lv, m, 'drive', G.refCtl(ref), 60);
    if (S.state === 'win' || S.state === 'won') { r.ok++; if (!r.ex) { r.ex = Object.assign({}, ref); delete r.ex.m; } }
  }
  return r;
}
module.exports = { tries };
