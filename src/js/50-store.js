// ===================== Хранение (только на этом устройстве) =====================
// Ключи btk:… (на github.io у всех приложений владельца один адрес — ключи не должны пересекаться).
//   btk:prog            — звёзды: { drive: { 1: [1,1,0], … }, auto: {…} }
//   btk:m:<режим>:<N>   — машинка, собранная на уровне
//   btk:seen            — уровни, где подсказку уже закрыли
//   btk:sbx             — песочница: { machines: [{ id, name, m }], tracks: [{ id, name, h }], cur: { m, track, id } }
//   btk:theme, btk:sound
const KEY = 'btk:';
const store = {
  get(k, def) { try { const v = localStorage.getItem(KEY + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* нет хранилища */ } },
  del(k) { try { localStorage.removeItem(KEY + k); } catch (e) { /* нет хранилища */ } }
};

function progGet() { const p = store.get('prog', null); return p && p.drive && p.auto ? p : { drive: {}, auto: {} }; }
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
