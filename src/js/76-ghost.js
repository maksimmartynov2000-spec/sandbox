// ===================== Призрак лучшего заезда =====================
// Лучший по времени выигранный заезд уровня хранится на устройстве: btk:g:<ряд>:<N> = { t, m, o, f, h }:
//   t — время до финиша, m — машинка, o — где была кабина на старте [x, y] (в координатах мира),
//   f — положение кабины 5 раз в секунду: [x, y, угол, x, y, угол, …] (по два знака после запятой), h — подпись трассы.
// Во время следующих заездов машинка-призрак (полупрозрачная, без вращения колёс) едет рядом.
// Призраки хранятся только для GHOST_MAX последних уровней (btk:gidx), чтобы не переполнить хранилище.
const GHOST_DT = 0.2, GHOST_MAX = 40;
function ghostOn() { return store.get('ghost', true) !== false; }
function ghostKey(wk, i) { return 'g:' + wk + ':' + i; }
// трасса уровня могла измениться в новой версии — призрак со старой трассы не показывается и рекордом не считается
function ghostSig(lv) { const s = JSON.stringify(lv.tr); let h = 7; for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 1000000007; return h; }
// уровни, где трасса поменялась после версии 16: записи без подписи (до версии 18) на них — со старой трассы
const TR_CHANGED = {
  drive: [28, 29, 32, 33, 39, 40, 41, 53, 55, 56, 60, 65, 70, 71, 93, 95, 99],
  auto: [20, 26, 27, 31, 34, 36, 37, 38, 43, 45, 53, 56, 59, 60, 65, 70, 71, 93, 95, 99],
  drive2: [9, 16, 19, 89],
  auto2: [8, 9, 16, 19, 52, 54],
  drive3: [9, 18, 21, 22, 25, 34, 37, 38, 39, 40, 45, 50, 52, 62, 64, 65, 72, 77, 79, 82, 83, 84, 85, 93, 97],
  auto3: [34, 37, 38, 39, 40, 52, 57, 58, 59, 60, 62, 64, 72, 77, 79, 85, 88, 93],
  drive4: [8, 29, 39, 58],
  drive5: [10, 22, 43, 52, 64, 72],
  auto5: [8, 10, 52]
};
const ghostFits = (g, wk, i) => (g.h != null ? g.h === ghostSig(LEVELS[wk][i - 1]) : !(TR_CHANGED[wk] || []).includes(i));
function ghostGet(wk, i) { const g = store.get(ghostKey(wk, i), null); return g && Array.isArray(g.f) && g.f.length >= 6 && g.m && g.m.parts && ghostFits(g, wk, i) ? g : null; }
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
    store.set(ghostKey(wk, i), { t, m, o: S.gh.o, f: S.gh.f, h: ghostSig(S.lv) });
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
  const fade = end ? Math.max(0, 1 - ago(S, g.t) / 1.2) : 1;
  if (fade <= 0) return;
  c.save();
  c.globalAlpha = 0.33 * fade;
  c.translate(x, y); c.rotate(ang);
  c.translate(S.X0 - g.o[0], S.Y0 - g.o[1]);
  drawMachine(c, g.m, {});
  c.restore();
}
