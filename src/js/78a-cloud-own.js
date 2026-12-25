// ===================== Облако Sandbox: что хранить и как объединять (общее — 57-cloud.js) =====================
// В облаке то же, что в файле прогресса, кроме призраков (и времени рекордов: оно живёт в призраке). Запись — JSON, v: 1:
//   p: { drive: '7730…' }   звёзды, цифра на уровень: 1 — задание, 2 — детали, 4 — звёздочка          → объединяются
//   k: { 'drive6:12': 1 }   пропущенные уровни                                                       → объединяются, пройденные убираются
//   m: { 'drive:5': 't.машинка' }  машинки уровней, испытаний и бесконечных трасс; t — когда менялась → остаётся та, что менялась последней
//   g: { машинка: [название, мир, когда сохранена, когда названа] }  «Гараж»; x: { машинка: когда удалена } → объединяются; удалённая сама не возвращается
//   e: { мир: метры }, s: { счётчики }                                                               → большее
//   a: [достижения], n: [закрытые подсказки]                                                          → объединяются
//   c: [раскраска, наряд, t], l: [ряд, уровень, t]                                                   → последнее
// Время t — в секундах. Чего эта версия не знает (новые ряды, детали, поля), остаётся в записи как было.
// На устройстве своя машинка (и раскраска) не заменяется. Пришедшая из облака и ни разу не тронутая здесь (r: 1) обновляется вслед за облаком.
const CL_V = 1, CL_GAR = 80, CL_DEL = 60;
const nowS = () => Math.floor(Date.now() / 1000);
const KM = Object.fromEntries(Object.entries(MK).map(([c, t]) => [t, c]));
// машинка ↔ короткая строка: '21,b0020,w00,r101'; координата — один знак, '0' + число (10 — ':', 11 — ';', 12 — '<'), S — пружина на колесе прицепа
const cc = (n) => String.fromCharCode(48 + n);
function machCode(m) {
  try {
    const s = [m.cab.map(cc).join('')].concat(m.parts.map((q) => (q.tw !== undefined ? 'S' + cc(q.tw) : KM[q.t] + (q.a ? q.a.concat(q.b) : q.c || q.p).map(cc).join('') + (q.d !== undefined ? cc(q.d) : '')))).join(',');
    return /^[0-@]{2}(,[A-Za-z]{1,2}[0-@]+)*$/.test(s) ? s : '';
  } catch (e) { return ''; }   // испорченная машинка: в облако не идёт
}
function machRead(s) {
  const nums = (t) => Array.from(t, (c) => c.charCodeAt(0) - 48), [cab, ...list] = String(s).split(','), parts = [];
  for (const x of list) {
    const y = /^([A-Za-z]{1,2})([0-@]+)$/.exec(x); if (!y) continue;
    const v = nums(y[2]), t = MK[y[1]]; if (y[1] === 'S') { parts.push({ t: 'spring', tw: v[0] }); continue; } if (!t) continue;
    const kind = PARTS[t].kind, q = kind === 'edge' ? { t, a: v.slice(0, 2), b: v.slice(2, 4) } : kind === 'cell' ? { t, c: v.slice(0, 2) } : { t, p: v.slice(0, 2) }, z = kind === 'edge' ? 4 : 2;
    if (v.length > z) q.d = v[z];
    parts.push(q);
  }
  return { cab: nums(cab), parts };
}
// машинка уровня на устройстве: { cab, parts, t, r }. Не поменялась — время прежнее
function machPut(k, m) {
  const old = store.get(k, null); if (old && same([old.cab, old.parts], [m.cab, m.parts])) return;
  store.set(k, { cab: m.cab, parts: m.parts, t: Math.max(nowS(), ((old && old.t) || 0) + 1) });
}
const machGet = (k) => { const m = store.get(k, null); return m && Array.isArray(m.parts) ? { cab: m.cab, parts: m.parts } : null; };
const machAt = (s) => { const k = s.indexOf('.'); return [parseInt(s.slice(0, k), 36) || 0, s.slice(k + 1)]; };   // запись машинки → [время, машинка]
const machId = (id) => { const [k, i] = id.split(':'); return k === 'endless' ? !!WORLDS[i - 1] : PROG_KEYS.includes(k) && !!LEVELS[k][i - 1]; };
const machGrid = (id) => { const [k, i] = id.split(':'); return levelGrid(k === 'endless' ? trialGrid(+i) : LEVELS[k][i - 1]); };
// все машинки устройства: [[уровень, { cab, parts, t, r }]]
function machAll() {
  const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(KEY + 'm:') && machId(k.slice(KEY.length + 2))) out.push(k.slice(KEY.length + 2)); } } catch (e) { return []; }
  return out.sort().map((id) => [id, store.get('m:' + id, null)]).filter(([, m]) => m && isPt(m.cab) && Array.isArray(m.parts));
}

const clNum = (o) => { const r = {}; for (const k in o) if (Number.isFinite(o[k]) && o[k] >= 0) r[k] = o[k]; return r; };
function clParse(text) {
  const d = JSON.parse(text); if (!isObj(d) || !(d.v >= 1)) return null; if (d.v > CL_V) return 'new';
  const src = (x) => (isObj(x) ? x : {}), strs = (x, re) => Object.fromEntries(Object.entries(src(x)).filter(([, v]) => typeof v === 'string' && re.test(v)));
  d.p = strs(d.p, /^[0-7]+$/); d.m = strs(d.m, /^[0-9a-z]+\./); d.k = clNum(src(d.k)); d.e = clNum(src(d.e)); d.s = clNum(src(d.s)); d.x = clNum(src(d.x));
  d.g = Object.fromEntries(Object.entries(src(d.g)).filter(([, v]) => Array.isArray(v) && typeof v[0] === 'string' && Number.isFinite(v[2]) && Number.isFinite(v[3])));
  for (const k of ['a', 'n']) d[k] = (Array.isArray(d[k]) ? d[k] : []).filter((x) => typeof x === 'string');
  for (const k of ['c', 'l']) if (!Array.isArray(d[k]) || !Number.isFinite(d[k][2])) d[k] = null;
  return d;
}
// запись + всё, что есть на устройстве
function clJoin(was) {
  const d = was ? JSON.parse(JSON.stringify(was)) : { v: CL_V, p: {}, k: {}, m: {}, g: {}, x: {}, e: {}, s: {}, a: [], n: [], c: null, l: null };
  const p = progGet(), done = (id) => { const [k, i] = id.split(':'); return !!(+((d.p[k] || '')[i - 1] || 0) & 1); };
  for (const k of PROG_KEYS) {
    const old = d.p[k] || ''; let s = '';
    for (let i = 0; i < Math.max(old.length, LEVELS[k].length); i++) { const a = p[k][i + 1] || [0, 0, 0]; s += (+old[i] || 0) | (a[0] ? 1 : 0) | (a[1] ? 2 : 0) | (a[2] ? 4 : 0); }
    s = s.replace(/0+$/, ''); if (s) d.p[k] = s;
  }
  for (const id in skipGet()) if (!d.k[id]) d.k[id] = 1;
  for (const id in d.k) if (done(id)) delete d.k[id];
  for (const [id, m] of machAll()) {
    if (!m.parts.length) continue;   // пустая машинка чужую из облака не стирает
    const c = machCode(m), [t, old] = d.m[id] ? machAt(d.m[id]) : [-1, ''];
    if (c && old !== c && (m.t || 0) > t && !(old && m.r)) d.m[id] = (m.t || 0).toString(36) + '.' + c;
  }
  for (const x of garGet()) {
    const c = machCode(x.m), at = Math.floor((x.at || 0) / 1000), u = x.u || at, q = d.g[c]; if (!c || d.x[c] >= at) continue;   // удалили на другом устройстве
    if (!q) d.g[c] = [x.n, x.w, at, u]; else if (u > q[3]) { q[0] = x.n; q[3] = u; }
  }
  const del = store.get('garDel', null) || {};
  for (const c in del) { if (!(d.x[c] >= del[c])) d.x[c] = del[c]; if (d.g[c] && d.g[c][2] <= d.x[c]) delete d.g[c]; }
  const trim = (o, n, at) => { const ks = Object.keys(o); if (ks.length > n) for (const c of ks.sort((a, b) => at(o[b]) - at(o[a]) || (a < b ? -1 : 1)).slice(n)) delete o[c]; };
  trim(d.g, CL_GAR, (v) => v[2]); trim(d.x, CL_DEL, (v) => v);
  for (const { w } of WORLDS) if (runBest(w) > (d.e[w] || 0)) d.e[w] = runBest(w);
  const s = statGet(); for (const k of STAT_KEYS) if (s[k] > (d.s[k] || 0)) d.s[k] = s[k];
  const add = (list, ks) => { const has = new Set(list); for (const k of ks) if (!has.has(k)) list.push(k); };
  add(d.a, Object.keys(store.get('ach', null) || {})); add(d.n, Object.keys(store.get('seen', null) || {}));
  const c = store.get('skin', null), l = store.get('last', null), newer = (x, q) => x && !x.r && (!q || (x.t || 0) > q[2]);
  if (newer(c, d.c)) d.c = [c.p, c.h, c.t || 0];
  if (newer(l, d.l)) d.l = [l.k, l.i, l.t || 0];
  return d;
}
// добавить на устройство то, чего здесь нет: правила те же, что у файла (saveMerge), машинки и «Гараж» — свои
let clQuiet = false;
function clTake(d) {
  if (!d) return { any: false, full: false };
  const src = (o, f) => Object.fromEntries(Object.entries(o).map(f)), prog = src(d.p, ([k, s]) => [k, src(s, ([i, c]) => [+i + 1, [c & 1, c >> 1 & 1, c >> 2 & 1]])]);
  const r = saveMerge({ prog, skip: d.k, e: d.e, stat: d.s, ach: d.a, seen: Object.fromEntries(d.n.map((k) => [k, 1])), skin: null }, true);
  const open = UI.view === 'game' && G ? G.wk + ':' + G.lv.i : '', del = store.get('garDel', null) || {};
  for (const id in d.m) {
    if (id === open || !machId(id)) continue;   // открытый уровень под руками не меняем
    const [t, c] = machAt(d.m[id]), loc = store.get('m:' + id, null), lt = (loc && loc.t) || 0, has = loc && Array.isArray(loc.parts) && loc.parts.length;
    if (has ? !(loc.r && t > lt) : lt > t) continue;
    const m = cleanMachine(machRead(c), machGrid(id)); if (m && m.parts.length) { r.set['m:' + id] = { cab: m.cab, parts: m.parts, t, r: 1 }; r.mach++; }
  }
  const gar = garGet(), had = new Map(gar.map((x) => [machCode(x.m), x])); let gn = 0, no = 0;
  for (const c of Object.keys(d.g).sort((a, b) => d.g[b][2] - d.g[a][2])) {
    const [n, w, at, u] = d.g[c], x = had.get(c), name = n.trim().slice(0, GAR_NAME) || 'Машинка';
    if (x) { if (u > (x.u || Math.floor((x.at || 0) / 1000)) && x.n !== name) { x.n = name; x.u = u; gn++; } continue; }
    if (del[c] >= at || gar.length >= GAR_MAX) continue;
    const m = cleanMachine(machRead(c), GAR_GRID); if (!m || !m.parts.length) continue;
    const y = { id: 'c' + Date.now().toString(36) + no++, n: name, m, w: WORLDS[w - 1] ? w : 1, at: at * 1000, u }, k = gar.findIndex((q) => (q.at || 0) < y.at);
    gar.splice(k < 0 ? gar.length : k, 0, y); r.gar++; gn++;
  }
  if (gn) r.set.garage = gar;
  const last = store.get('last', null), sk = store.get('skin', null);
  if (d.c && (!sk || (sk.r && d.c[2] > sk.t)) && PAINTS.some((x) => x.id === d.c[0]) && OUTFITS.some((x) => x.id === d.c[1])) r.set.skin = { p: d.c[0], h: d.c[1], t: d.c[2], r: 1 };
  if (d.l && UI.view !== 'game' && PROG_KEYS.includes(d.l[0]) && LEVELS[d.l[0]][d.l[1] - 1] && (!last || d.l[2] > (last.t || 0))) r.set.last = { k: d.l[0], i: d.l[1], t: d.l[2] };
  const any = Object.keys(r.set).length > 0; let ok = true;
  if (any) { clQuiet = true; try { ok = saveApply(r); } finally { clQuiet = false; } }
  return { any: any && ok, full: !ok, stars: r.stars, mach: r.mach, gar: r.gar };
}
// не помещается: сначала остаются машинки уровней, где ещё не все звёзды, потом — те, что менялись позже
function clLess(d, n) {
  const full = (id) => { const [k, i] = id.split(':'); return (d.p[k] || '')[i - 1] === '7' ? 1 : 0; }, at = {}; for (const id in d.m) at[id] = machAt(d.m[id])[0];
  const keep = new Set(Object.keys(d.m).sort((a, b) => full(a) - full(b) || at[b] - at[a] || (a < b ? -1 : 1)).slice(0, n));
  return Object.assign({}, d, { m: Object.fromEntries(Object.entries(d.m).filter(([id]) => keep.has(id))) });
}
// перерисовать экран, где видны звёзды; палец на экране — после касания, чтобы кнопка из-под него не ушла
let clDown = false, clLate = false;
for (const [ev, on] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) document.addEventListener(ev, () => { clDown = on; if (!on && clLate) setTimeout(clFresh, 80); }, true);
function clFresh() {
  if (clDown) { clLate = true; return; } clLate = false; skinApply();
  if (UI.view && UI.view !== 'game') { const y = window.scrollY, [to, ...a] = UI.nav; NAV[to](...a); window.scrollTo(0, y); }
}
const cloud = cloudMake({
  app: 'btk', get: (k, def) => store.get(k, def), set: (k, v) => store.set(k, v), del: (k) => store.del(k),
  parse: clParse, text: (d) => JSON.stringify(d), join: clJoin, take: clTake, count: (d) => Object.keys(d.m).length, less: clLess,
  busy: () => !!G && UI.view === 'game' && G.phase === 'run' && !G.resShown && !G.paused, empty: saveEmpty, fresh: clFresh
});
// всё, что есть в записи: поменялось — в облаке ещё не то
const CL_KEYS = /^(prog|skip|garage|garDel|endless|stat|ach|seen|skin|last|m:.+)$/;
storeWatch = (k) => { if (!clQuiet && CL_KEYS.test(k)) cloud.touch(); };
