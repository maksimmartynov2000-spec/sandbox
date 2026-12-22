// ===================== Хранение (только на этом устройстве) =====================
// Ключи btk:… (на github.io у всех приложений владельца один адрес — ключи не должны пересекаться).
//   btk:prog            — звёзды: { drive: { 1: [1,1,0], … }, auto: {…}, drive2: {…}, auto2: {…} } (…2 — второй мир, …3 — третий, …4 — четвёртый, …5 — пятый)
//   btk:m:<ряд>:<N>     — машинка, собранная на уровне (ряд — drive, auto, drive2, auto2, drive3, auto3, drive4, auto4, drive5, auto5)
//   btk:seen            — уровни, где подсказку уже закрыли: drive5 (первый мир), drive2:5 (со второго мира)
//   btk:sbx             — песочница: { machines: [{ id, name, m }], tracks: [{ id, name, h }], cur: { m, track, id } }
//   btk:g:<ряд>:<N>     — призрак лучшего заезда уровня (76-ghost.js), btk:gidx — список уровней с призраками, btk:ghost — показывать ли
//   btk:fails           — неудачные заезды подряд на уровне: { 'drive2:5': 3 } (после трёх — подсказка)
//   btk:theme, btk:sound
const KEY = 'btk:';
const store = {
  get(k, def) { try { const v = localStorage.getItem(KEY + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* нет хранилища */ } },
  del(k) { try { localStorage.removeItem(KEY + k); } catch (e) { /* нет хранилища */ } }
};

const PROG_KEYS = ['drive', 'auto', 'drive2', 'auto2', 'drive3', 'auto3', 'drive4', 'auto4', 'drive5', 'auto5'];
function progGet() { const p = store.get('prog', null) || {}; for (const k of PROG_KEYS) if (!p[k] || typeof p[k] !== 'object') p[k] = {}; return p; }
function starsOf(mode, i) { return progGet()[mode][i] || [0, 0, 0]; }
// записать звёзды заезда (объединяя с прежними); вернуть, какие звёзды новые
function saveStars(mode, i, st) {
  const p = progGet(), old = p[mode][i] || [0, 0, 0];
  const now = [st.goal ? 1 : 0, st.budget ? 1 : 0, st.pick ? 1 : 0];
  const merged = old.map((v, k) => (v || now[k] ? 1 : 0));
  p[mode][i] = merged;
  store.set('prog', p);
  return now.map((v, k) => v && !old[k]);
}
function starTotal(mode) { const p = progGet()[mode]; let n = 0; for (const k in p) n += p[k].reduce((a, b) => a + b, 0); return n; }
function levelOpen(mode, i) { return i === 1 || starsOf(mode, i - 1)[0] === 1; }
