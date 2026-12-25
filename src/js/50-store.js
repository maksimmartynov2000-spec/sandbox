// ===================== Хранение (на этом устройстве; копия в облаке — 57-cloud.js) =====================
// Ключи btk:… (на github.io у всех приложений владельца один адрес — ключи не должны пересекаться).
//   btk:prog            — звёзды: { drive: { 1: [1,1,0], … }, auto: {…}, drive2: {…}, auto2: {…} } (…2 — второй мир, …3 — третий, …4 — четвёртый, …5 — пятый)
//   btk:m:<ряд>:<N>     — машинка, собранная на уровне: { cab, parts, t — когда менялась (с), r: 1 — пришла из облака и здесь не менялась } (ряд — drive, auto, drive2, auto2, drive3, auto3, drive4, auto4, drive5, auto5)
//   btk:seen            — уровни, где подсказку уже закрыли: drive5 (первый мир), drive2:5 (со второго мира)
//   btk:g:<ряд>:<N>     — призрак лучшего заезда уровня (76-ghost.js), btk:gidx — список уровней с призраками, btk:ghost — показывать ли
//   btk:fails           — неудачные заезды подряд на уровне: { 'drive2:5': 3 } (после трёх — подсказка)
//   btk:skip            — пропущенные уровни: { 'drive6:12': 1 }
//   btk:last            — последний открытый уровень: { k: 'drive3', i: 38 } (кнопка «Продолжить»)
//   btk:saved           — когда последний раз сохраняли файл прогресса (78-save.js); btk:savedN — сколько звёзд тогда было
//   btk:endless         — рекорды бесконечных трасс, метры: { 1: 342, … } (номер мира); машинка — btk:m:endless:<мир>, испытаний — btk:m:trial:<N>
//   btk:garage          — свои машинки: [{ id, n, m, w, at }] (73-garage.js)
//   btk:skin            — выбранные раскраска и наряд водителя: { p, h }; btk:stat — счётчики заездов, btk:ach — достижения, btk:rwSeen — что из наград уже видели (72-rewards.js)
//   btk:tut             — обучение на первом уровне пройдено или пропущено (74-tutor.js)
//   btk:theme, btk:sound, btk:music
//   btk:cloud           — личный код и состояние облака, btk:dev — номер устройства для сервера (57-cloud.js); btk:garDel — машинки, удалённые из «Гаража»: { запись: когда, с }
const KEY = 'btk:';
let storeWatch = null;   // облако следит, что поменялось (78a-cloud-own.js)
const store = {
  get(k, def) { try { const v = localStorage.getItem(KEY + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); if (storeWatch) storeWatch(k); return true; } catch (e) { return false; /* нет хранилища или места */ } },
  del(k) { try { localStorage.removeItem(KEY + k); } catch (e) { /* нет хранилища */ } }
};

const PROG_KEYS = ['drive', 'auto', 'drive2', 'auto2', 'drive3', 'auto3', 'drive4', 'auto4', 'drive5', 'auto5', 'trial', 'drive6', 'auto6', 'drive7', 'auto7', 'drive8', 'auto8', 'drive9', 'auto9', 'drive10', 'auto10'];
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
// рекорд бесконечной трассы: метры; saveRun — записать, вернуть прежний рекорд, если его побили, иначе null
const runBest = (w) => { const v = (store.get('endless', {}) || {})[w]; return Number.isInteger(v) && v > 0 ? v : 0; };
function saveRun(w, m) { const old = runBest(w); if (m <= old) return null; const d = store.get('endless', {}) || {}; d[w] = m; store.set('endless', d); return old; }
function starTotal(mode) { const p = progGet()[mode]; let n = 0; for (const k in p) n += p[k].reduce((a, b) => a + b, 0); return n; }
const allStars = () => { const p = progGet(); let n = 0; for (const r of PROG_KEYS) for (const i in p[r]) for (const v of p[r][i]) n += v; return n; };
function levelOpen(mode, i) { return i === 1 || mode === 'trial' || starsOf(mode, i - 1)[0] === 1 || isSkip(mode, i - 1); }

// номер уровня на экране: у испытаний — внутри мира (no); у обычных уровней no — это список деталей, которых нет
const lvNo = (lv) => (lv.trial ? lv.no : lv.i);

// ---------- пропуск уровня ----------
// btk:skip — уровни, которые пропустили после SKIP_AFTER неудач подряд: звёзд за них нет, но следующий открыт. Прошли — отметка снимается.
// Экзамены (25, 50, 75, 100) пропускать нельзя.
const SKIP_AFTER = 5;
const isExam = (i) => i % 25 === 0;
function skipGet() { const s = store.get('skip', null); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; }
const isSkip = (key, i) => !!skipGet()[key + ':' + i] && !starsOf(key, i)[0];
function skipSet(key, i, on) { const s = skipGet(), k = key + ':' + i; if (!!s[k] === on) return; if (on) s[k] = 1; else delete s[k]; store.set('skip', s); }

// ---------- где не хватает звёзд ----------
// номера уровней ряда, пройденных не на три звезды, и пропущенных
function lacking(key) { const p = progGet()[key], s = skipGet(); return LEVELS[key].map((lv) => lv.i).filter((i) => { const q = p[i]; return q && q[0] ? !(q[1] && q[2]) : !!s[key + ':' + i]; }); }
// следующий такой после последнего открытого уровня этого ряда; дальше нет — с начала
function nextLack(key) { const L = lacking(key), l = store.get('last', null), z = l && l.k === key ? l.i : 0; return L.find((i) => i > z) || L[0] || null; }

// ---------- «Продолжить» ----------
// первый непройденный уровень ряда (начиная с i), пропущенные — в последнюю очередь; всё пройдено — null
function firstOpen(key, i) {
  const p = progGet()[key], s = skipGet(); let z = null;
  for (let k = i || 1; k <= LEVELS[key].length; k++) if (!(p[k] && p[k][0])) { if (!s[key + ':' + k]) return k; if (z === null) z = k; }
  return z;
}
// куда ведёт «Продолжить»: последний открытый уровень, а если он уже пройден — первый непройденный после него
function resumeAt() {
  let l = store.get('last', null);
  if (!l || !LEVELS[l.k] || !LEVELS[l.k][l.i - 1]) {
    // уровень ещё не запоминали (прогресс из прежней версии) — ряд, где пройдено больше всего
    let n = 0; const p = progGet(); l = null;
    for (const k of PROG_KEYS) { const c = Object.values(p[k]).filter((v) => v[0]).length; if (c > n && firstOpen(k)) { n = c; l = { k, i: 1 }; } }
    if (!l) return null;
  }
  let i = l.i;
  if (starsOf(l.k, i)[0]) i = firstOpen(l.k, i) || firstOpen(l.k);
  if (!i && l.k === 'trial') return null;
  // весь мир пройден — следующий мир того же режима
  if (!i) { const m = keyMode(l.k), k = WORLDS.map((W) => wkey(m, W.w)).find((q) => firstOpen(q)); if (!k) return null; l = { k }; i = firstOpen(k); }
  while (i > 1 && !levelOpen(l.k, i)) i--;   // звёзды сбросили — ближайший открытый
  return { k: l.k, i };
}

// ---------- копия прогресса ----------
// Код SBX1.<звёзды>.<сумма>: по 3 бита на уровень (задание, детали, звёздочка), ряды — в порядке PROG_KEYS (список только дописывается).
// Машинки и призраки в код не входят. Загрузка только добавляет звёзды, ничего не стирает.
const CODE_N = 100;
const CODE_ROWS = PROG_KEYS.map((k) => [k, 0]).concat([['trial', 100]]);   // ряд — 100 номеров; [ряд уровней, сколько номеров пропустить]: испытания 101–200 — отдельным рядом. Новые ряды — только в конец
const codeSum = (s) => { let h = 7; for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 46656; return h.toString(36).padStart(3, '0'); };
function progCode() {
  const p = progGet(), by = new Uint8Array(Math.ceil(CODE_ROWS.length * CODE_N * 3 / 8));
  CODE_ROWS.forEach(([k, z], r) => { for (let i = 1; i <= CODE_N; i++) (p[k][z + i] || []).forEach((v, j) => { const b = (r * CODE_N + i - 1) * 3 + j; if (v && j < 3) by[b >> 3] |= 1 << (b & 7); }); });
  let n = by.length; while (n > 1 && !by[n - 1]) n--;   // пустой хвост не пишем
  const s = btoa(String.fromCharCode(...by.subarray(0, n))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `SBX1.${s}.${codeSum(s)}`;
}
// прочитать код: { prog, add } — что получится после объединения и сколько звёзд добавится; не код — null
function progRead(text) {
  const m = String(text).replace(/\s+/g, '').match(/SBX1\.([\w-]+)\.([0-9a-z]{3})/);
  if (!m || codeSum(m[1]) !== m[2]) return null;
  let raw; try { raw = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')); } catch (e) { return null; }
  const p = progGet(); let add = 0;
  CODE_ROWS.forEach(([k, z], r) => {
    for (let i = 1; i <= CODE_N; i++) {
      const old = p[k][z + i] || [0, 0, 0];
      const now = old.map((v, j) => { const b = (r * CODE_N + i - 1) * 3 + j, on = b >> 3 < raw.length && raw.charCodeAt(b >> 3) >> (b & 7) & 1; if (on && !v) add++; return v || on ? 1 : 0; });
      if (now.some(Boolean)) p[k][z + i] = now;
    }
  });
  return { prog: p, add };
}
