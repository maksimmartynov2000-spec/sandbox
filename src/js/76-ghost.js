// ===================== Призрак лучшего заезда =====================
// Лучший по времени выигранный заезд уровня хранится на устройстве: btk:g:<ряд>:<N> = { t, m, o, f }:
//   t — время до финиша, m — машинка, o — где была кабина на старте [x, y] (в координатах мира),
//   f — положение кабины 5 раз в секунду: [x, y, угол, x, y, угол, …] (по два знака после запятой).
// Во время следующих заездов машинка-призрак (полупрозрачная, без вращения колёс) едет рядом.
// Призраки хранятся только для GHOST_MAX последних уровней (btk:gidx), чтобы не переполнить хранилище.
const GHOST_DT = 0.2, GHOST_MAX = 40;
function ghostOn() { return store.get('ghost', true) !== false; }
function ghostKey(wk, i) { return 'g:' + wk + ':' + i; }
function ghostGet(wk, i) { const g = store.get(ghostKey(wk, i), null); return g && Array.isArray(g.f) && g.m && g.m.parts ? g : null; }
// начать запись заезда
function ghostRecStart(S) {
  const p = S.cab.getPosition();
  S.gh = { o: [+p.x.toFixed(3), +p.y.toFixed(3)], f: [], next: 0 };
}
// записать кадр (после каждого шага физики): пока едет, и последний кадр — на финише
function ghostRec(S) {
  const R = S.gh;
  if (!R || R.done) return;
  if (S.state !== 'run') { R.done = true; if (S.state !== 'win') return; }
  else if (S.t + 1e-6 < R.next) return;
  const p = S.cab.getPosition();
  R.f.push(+p.x.toFixed(2), +p.y.toFixed(2), +S.cab.getAngle().toFixed(3));
  R.next += GHOST_DT;
}
// после выигранного заезда: новый рекорд — сохранить; вернуть { best, prev, rec }
function ghostSave(wk, i, S, m) {
  const old = ghostGet(wk, i), t = +S.endT.toFixed(2);
  if (old && old.t <= t) return { best: old.t, prev: old.t, rec: false };
  if (S.gh && S.gh.f.length >= 6) {
    store.set(ghostKey(wk, i), { t, m, o: S.gh.o, f: S.gh.f });
    const idx = (store.get('gidx', []) || []).filter((k) => k !== wk + ':' + i);
    idx.push(wk + ':' + i);
    while (idx.length > GHOST_MAX) { const k = idx.shift(); store.del('g:' + k); }
    store.set('gidx', idx);
  }
  return { best: t, prev: old ? old.t : null, rec: true };
}
function ghostClearAll() { for (const k of store.get('gidx', []) || []) store.del('g:' + k); store.del('gidx'); }
// положение призрака в момент t (между кадрами — плавно)
function ghostPose(g, t) {
  const n = g.f.length / 3, u = t / GHOST_DT, k = Math.min(n - 1, Math.floor(u)), k2 = Math.min(n - 1, k + 1), a = Math.min(1, u - k);
  const F = g.f;
  let da = F[k2 * 3 + 2] - F[k * 3 + 2];
  return [F[k * 3] + (F[k2 * 3] - F[k * 3]) * a, F[k * 3 + 1] + (F[k2 * 3 + 1] - F[k * 3 + 1]) * a, F[k * 3 + 2] + da * a, u >= n - 1];
}
// нарисовать призрака: машинка из записи, сдвинутая и повёрнутая как кабина
function drawGhost(c, S, g) {
  if (!g || !S) return;
  const [x, y, ang, end] = ghostPose(g, S.t);
  const fade = end ? Math.max(0, 1 - (S.t - g.t) / 1.2) : 1;
  if (fade <= 0) return;
  c.save();
  c.globalAlpha = 0.33 * fade;
  c.translate(x, y); c.rotate(ang);
  c.translate(S.X0 - g.o[0], S.Y0 - g.o[1]);
  drawMachine(c, g.m, {});
  c.restore();
}
