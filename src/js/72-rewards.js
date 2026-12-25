// ===================== Награды: раскраски, водитель, достижения (версия 24) =====================
// Раскраски и наряды водителя открываются за звёзды (need — сколько всего звёзд), на физику не влияют.
// Достижения считаются по прогрессу (progGet, рекорды) и по счётчикам btk:stat; btk:ach — уже полученные, btk:rwSeen — что игрок видел.
// btk:skin — что выбрано: { p: раскраска, h: наряд }. Звёзды сбросили — закрытое само заменяется на обычное.
const PAINTS = [
  { id: 'std', n: 'Классика', need: 0, c: {} },
  { id: 'mint', n: 'Мята', need: 10, c: { beam: '#2FA58C', beamE: '#1B6656', cab: '#F6E3B8', cabE: '#9A7F45', plate: '#2C5F73', plateE: '#1A3B48', hub: '#F6E3B8', hubE: '#9A7F45', hubH: '#6B5A34' } },
  { id: 'sky', n: 'Небо', need: 30, c: { beam: '#3E8FD0', beamE: '#235A86', cab: '#F4F6F8', cabE: '#7D8894', plate: '#2B4E86', plateE: '#1B3358', hub: '#F4F6F8', hubE: '#7D8894', hubH: '#5A636E' } },
  { id: 'peach', n: 'Апельсин', need: 60, c: { beam: '#F08A3E', beamE: '#A3521A', cab: '#FFE08A', cabE: '#B08420', plate: '#7A4B9C', plateE: '#4C2D63', hub: '#FFE08A', hubE: '#B08420', hubH: '#7A5A12' } },
  { id: 'lilac', n: 'Лаванда', need: 100, c: { beam: '#8C6BD1', beamE: '#553B8C', cab: '#F3C6E0', cabE: '#A8648A', plate: '#4F3F8F', plateE: '#30265A', hub: '#F3C6E0', hubE: '#A8648A', hubH: '#7A4564' } },
  { id: 'taxi', n: 'Такси', need: 160, c: { beam: '#2F3237', beamE: '#121315', cab: '#F7C52D', cabE: '#8F6A08', plate: '#F7C52D', plateE: '#8F6A08', hub: '#F4F6F8', hubE: '#7D8894', hubH: '#3A3D42', pat: 'dots', pc: '#F7C52D' } },
  { id: 'wood', n: 'Лесник', need: 240, c: { beam: '#3E8E4C', beamE: '#22552C', cab: '#D2A56B', cabE: '#7F5A2A', plate: '#6E8B3D', plateE: '#435722', hub: '#D2A56B', hubE: '#7F5A2A', hubH: '#55391A' } },
  { id: 'cherry', n: 'Вишня', need: 340, c: { beam: '#B3264A', beamE: '#6C1229', cab: '#FFD9DF', cabE: '#B56A78', plate: '#5C1A2C', plateE: '#360D18', hub: '#FFD9DF', hubE: '#B56A78', hubH: '#7A3B47' } },
  { id: 'coral', n: 'Коралл', need: 460, c: { beam: '#17758F', beamE: '#0C4353', cab: '#FF9F6B', cabE: '#B4572A', plate: '#1F9E9A', plateE: '#0F5C5A', hub: '#FFD9A8', hubE: '#B4803A', hubH: '#7A5320' } },
  { id: 'candy', n: 'Леденец', need: 620, c: { beam: '#F7F8FA', beamE: '#8E96A1', cab: '#E94B5A', cabE: '#8F1F2B', plate: '#F7F8FA', plateE: '#8E96A1', hub: '#E94B5A', hubE: '#8F1F2B', hubH: '#5E121B', pat: 'cut', pc: '#E94B5A' } },
  { id: 'lava', n: 'Лава', need: 820, c: { beam: '#3A2B2B', beamE: '#170F0F', cab: '#F0562B', cabE: '#8A2408', plate: '#4A2F2C', plateE: '#241412', hub: '#FFB02E', hubE: '#9A5A08', hubH: '#5C2A08', pat: 'line', pc: '#FF8A2A' } },
  { id: 'space', n: 'Космос', need: 1100, c: { beam: '#3B3F78', beamE: '#1D2045', cab: '#A9C8FF', cabE: '#4F6CA6', plate: '#23264F', plateE: '#101230', hub: '#A9C8FF', hubE: '#4F6CA6', hubH: '#2B3E68', pat: 'dots', pc: '#FFE9A8' } },
  { id: 'neon', n: 'Неон', need: 1500, c: { beam: '#1D2230', beamE: '#0B0E16', cab: '#22D3C5', cabE: '#0B736B', plate: '#2A1F47', plateE: '#130C26', hub: '#FF5FA8', hubE: '#9A2460', hubH: '#4F0E30', pat: 'line', pc: '#3CF0E0' } },
  { id: 'silver', n: 'Серебро', need: 2100, c: { beam: '#C9CED6', beamE: '#5E6671', cab: '#E9EDF1', cabE: '#717A86', plate: '#A4ABB5', plateE: '#555D68', hub: '#E9EDF1', hubE: '#717A86', hubH: '#4A515B' } },
  { id: 'gold', n: 'Золото', need: 3000, c: { beam: '#E0A526', beamE: '#7F5806', cab: '#FFF0B8', cabE: '#A37C1C', plate: '#C48A14', plateE: '#6E4A04', hub: '#FFF0B8', hubE: '#A37C1C', hubH: '#6E4A04' } },
  { id: 'rain', n: 'Радуга', need: 4500, c: { cab: '#F7F8FA', cabE: '#717A86', plate: '#8C6BD1', plateE: '#553B8C', hub: '#F7F8FA', hubE: '#717A86', hubH: '#4A515B', pat: 'rain' } }
];
const OUTFITS = [
  { id: '', n: 'Болтик', need: 0 }, { id: 'cap', n: 'Кепка', need: 5 }, { id: 'specs', n: 'Очки', need: 20 }, { id: 'mous', n: 'Усы', need: 45 },
  { id: 'helm', n: 'Гонщик', need: 80 }, { id: 'bow', n: 'Бантик', need: 130 }, { id: 'shade', n: 'Крутой', need: 200 }, { id: 'phones', n: 'Диджей', need: 290 },
  { id: 'chef', n: 'Повар', need: 400 }, { id: 'pirate', n: 'Пират', need: 540 }, { id: 'cat', n: 'Кот', need: 720 }, { id: 'astro', n: 'Космонавт', need: 950 },
  { id: 'viking', n: 'Викинг', need: 1300 }, { id: 'wizard', n: 'Волшебник', need: 1800 }, { id: 'robot', n: 'Робот', need: 2500 }, { id: 'crown', n: 'Король', need: 3800 }
];
const SKIN_STD = Object.assign({}, SKIN);
const pick = (list, id) => list.find((x) => x.id === id) || list[0];
// выбранное, но только открытое
function skinGet() { const s = store.get('skin', null) || {}, n = allStars(), ok = (x) => (x.need <= n ? x : null); return { p: ok(pick(PAINTS, s.p)) || PAINTS[0], h: ok(pick(OUTFITS, s.h)) || OUTFITS[0] }; }
function skinPut(p, h) { Object.assign(SKIN, SKIN_STD, p.c, { hat: h.id }); }
function skinApply() { const s = skinGet(); skinPut(s.p, s.h); if (G) G.dirty = true; }
// нарисовать что-то в другой раскраске (карточки наград), потом вернуть выбранную
function withSkin(p, h, fn) { const was = Object.assign({}, SKIN); skinPut(p, h); try { fn(); } finally { Object.assign(SKIN, was); } }

// ---------- счётчики и достижения ----------
const STAT_KEYS = ['runs', 'wins', 'm', 'lean', 'rec', 'stub', 'gar'];   // заезды, победы, метры, победы с запасом деталей, побитые рекорды, победы после пяти неудач, машинки в гараже
const statGet = () => { const s = store.get('stat', null) || {}, o = {}; for (const k of STAT_KEYS) o[k] = Number.isFinite(s[k]) && s[k] > 0 ? Math.floor(s[k]) : 0; return o; };
function statAdd(d) { const s = statGet(); for (const k in d) s[k] += Math.max(0, Math.round(d[k])); store.set('stat', s); return s; }
function achData() {
  const p = progGet(), D = Object.assign(statGet(), { lv: 0, three: 0, exam: 0, rows: 0, worlds: 0, tr: 0, clean: 0, far: 0 }), seen = new Set();
  for (const k of PROG_KEYS) {
    if (k === 'trial') { for (const i in p.trial) { D.tr += p.trial[i][0]; D.clean += p.trial[i][1]; } continue; }
    let n = 0;
    for (const i in p[k]) { const s = p[k][i]; if (!s[0]) continue; n++; if (s[1] && s[2]) D.three++; if (i % 25 === 0) D.exam++; }
    D.lv += n; if (n) seen.add(keyWorld(k)); if (n >= LEVELS[k].length) D.rows++;
  }
  D.worlds = seen.size;
  for (const W of WORLDS) D.far = Math.max(D.far, runBest(W.w));
  return D;
}
const ACHS = [
  ['f1', 'Первый финиш', 'Пройти уровень', 'lv', 1], ['l25', 'Разогрев', 'Пройти 25 уровней', 'lv', 25], ['l100', 'Сотня', 'Пройти 100 уровней', 'lv', 100],
  ['l500', 'Дальнобойщик', 'Пройти 500 уровней', 'lv', 500], ['l1000', 'Тысяча дорог', 'Пройти 1000 уровней', 'lv', 1000], ['l2000', 'Все дороги', 'Пройти все 2000 уровней', 'lv', 2000],
  ['t10', 'Чистая работа', '10 уровней на три звезды', 'three', 10], ['t100', 'Отличник', '100 уровней на три звезды', 'three', 100], ['t500', 'Мастер', '500 уровней на три звезды', 'three', 500],
  ['e1', 'Первый экзамен', 'Сдать экзамен — 25, 50, 75 или 100-й уровень', 'exam', 1], ['e20', 'Без пересдач', 'Сдать 20 экзаменов', 'exam', 20], ['e80', 'Красный диплом', 'Сдать все 80 экзаменов', 'exam', 80],
  ['w10', 'Путешественник', 'Пройти по уровню в каждом из десяти миров', 'worlds', 10], ['m1', 'Хозяин мира', 'Пройти все 100 уровней мира в одном режиме', 'rows', 1], ['m20', 'Весь свет', 'Пройти все миры в обоих режимах', 'rows', 20],
  ['r1', 'Дальняя дорога', 'Пройти испытание', 'tr', 1], ['r50', 'Испытатель', 'Пройти 50 испытаний', 'tr', 50], ['r200', 'Железный характер', 'Пройти все 200 испытаний', 'tr', 200],
  ['c10', 'Без остановок', '10 испытаний без продолжения с флажков', 'clean', 10], ['d500', 'Полкилометра', '500 м на бесконечной трассе', 'far', 500], ['d1500', 'Марафон', '1500 м на бесконечной трассе', 'far', 1500],
  ['a1', 'Минималист', 'Пройти уровень и поставить меньше деталей, чем в лимите', 'lean', 1], ['a25', 'Инженер', '25 побед с деталями в запасе', 'lean', 25],
  ['b10', 'Рекордсмен', 'Побить свой рекорд 10 раз', 'rec', 10], ['s1', 'Упорство', 'Победить после пяти неудач подряд', 'stub', 1],
  ['g1', 'Свой гараж', 'Сохранить машинку в «Гараж»', 'gar', 1], ['n100', 'Сто заездов', 'Нажать «Пуск» 100 раз', 'runs', 100], ['k10', 'Десять километров', 'Проехать 10 км за всё время', 'm', 10000], ['k100', 'Сто километров', 'Проехать 100 км за всё время', 'm', 100000]
].map(([id, n, d, k, need]) => ({ id, n, d, k, need }));
// новые достижения: записать и вернуть список
function achCheck() {
  const had = store.get('ach', null) || {}, D = achData(), got = ACHS.filter((a) => !had[a.id] && D[a.k] >= a.need);
  if (got.length) { for (const a of got) had[a.id] = 1; store.set('ach', had); }
  return got;
}
const achGot = () => { const h = store.get('ach', null) || {}; return ACHS.filter((a) => h[a.id]).length; };

// ---------- что открылось ----------
const rwOpen = (n) => PAINTS.concat(OUTFITS).filter((x) => x.need > 0 && x.need <= n);
const rwId = (x) => (PAINTS.includes(x) ? 'p:' : 'h:') + x.id;
// сколько нового на экране наград: открытое, но ещё не показанное
function rwNew() {
  const s = new Set(store.get('rwSeen', []) || []), h = store.get('ach', null) || {};
  const n = allStars(), cnt = (l) => l.filter((x) => x.need && x.need <= n && !s.has(rwId(x))).length;
  return { p: cnt(PAINTS), h: cnt(OUTFITS), a: ACHS.filter((a) => h[a.id] && !s.has('a:' + a.id)).length };
}
function rwMark(tab) {
  const s = new Set(store.get('rwSeen', []) || []), h = store.get('ach', null) || {}, n = allStars(), z = s.size;
  if (tab === 'a') ACHS.forEach((a) => h[a.id] && s.add('a:' + a.id)); else (tab === 'p' ? PAINTS : OUTFITS).forEach((x) => x.need && x.need <= n && s.add(rwId(x)));
  if (s.size !== z) store.set('rwSeen', [...s]);
}
const rwNext = (n) => PAINTS.concat(OUTFITS).filter((x) => x.need > n).sort((a, b) => a.need - b.need)[0] || null;
const rwKind = (x) => (PAINTS.includes(x) ? 'раскраска' : 'водитель');
// строки в итог заезда: что открылось и сколько осталось до следующего. n0 — звёзд до заезда
function rwResult(n0, achs) {
  const n1 = allStars(), nw = rwOpen(n1).filter((x) => x.need > n0), nx = rwNext(n1);
  const li = nw.map((x) => `<button type="button" class="rw-l" data-g="rewards" data-tab="${PAINTS.includes(x) ? 'p' : 'h'}"><canvas width="132" height="96" data-rw="${rwId(x)}"></canvas><span><small>Новая награда · ${rwKind(x)}</small><b>${x.n}</b></span></button>`)
    .concat(achs.map((a) => `<button type="button" class="rw-l" data-g="rewards" data-tab="a"><i class="medal">${ICO.medal}</i><span><small>Достижение</small><b>${a.n}</b></span></button>`));
  if (li.length) sfx('prize');
  if (!li.length && nx && n1 > n0) { const pv = Math.max(0, ...PAINTS.concat(OUTFITS).map((x) => x.need).filter((v) => v <= n1)); li.push(`<div class="rw-n"><span>До награды «${nx.n}»</span><b>${starSvg(true)}${nx.need - n1}</b><i style="--p:${Math.round((n1 - pv) / (nx.need - pv) * 100)}%"></i></div>`); }
  return li.length ? `<div class="rw-r">${li.slice(0, 3).join('')}</div>` : '';
}

// ---------- рисунки карточек ----------
const RW_CAR = mkM([1, 0], 'b 0 0 1 0; b 2 0 3 0; p 2 0; b 1 1 0 0; w 0 0; w 3 0; m 0 0; m 3 0');
function drawRw(cv) {
  const [k, id] = cv.dataset.rw.split(':'), c = cv.getContext('2d'), w = cv.width, h = cv.height, now = skinGet();
  const p = k === 'p' ? pick(PAINTS, id) : now.p, o = k === 'h' ? pick(OUTFITS, id) : now.h;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
  c.lineCap = 'round'; c.lineJoin = 'round';
  withSkin(p, o, () => {
    if (k === 'h') { const s = Math.min(w, h) * 0.92; c.setTransform(s, 0, 0, -s, w / 2 - s * 0.02, h / 2); drawCab(c, -0.5, -0.5); }
    else { const s = Math.min(w / 4.3, h / 2.1); c.setTransform(s, 0, 0, -s, w / 2 - 1.5 * s, h / 2 + 0.28 * s); drawMachine(c, RW_CAR); }
  });
}
const drawRws = (root) => root.querySelectorAll('canvas[data-rw]').forEach(drawRw);

// ---------- экран «Награды» ----------
const nBadge = (n) => (n ? `<em class="nb">${n}</em>` : '');
function renderRewards(tab, from) {
  tab = tab || UI.rwTab || 'p'; UI.rwTab = tab; if (from !== undefined) UI.rwFrom = from;
  achCheck();
  show('rewards'); UI.rwTab = tab; UI.nav = ['rewards', tab, UI.rwFrom];
  const n = allStars(), nw = rwNew(), sel = skinGet(), nx = rwNext(n), D = achData(), had = store.get('ach', null) || {};
  const tabs = [['p', 'Раскраски'], ['h', 'Водитель'], ['a', 'Достижения']].map(([k, t]) => `<button type="button" data-act="rwtab" data-t="${k}" aria-pressed="${k === tab}">${t}${k === tab ? '' : nBadge(nw[k])}</button>`).join('');
  const seen = new Set(store.get('rwSeen', []) || []);
  const item = (x, k) => { const on = x.need <= n, cur = (k === 'p' ? sel.p : sel.h) === x; return `<button type="button" class="rwi${on ? '' : ' off'}${cur ? ' on' : ''}" data-act="rwpick" data-k="${k}" data-id="${x.id}" aria-pressed="${cur}" aria-label="${x.n}${on ? '' : `, откроется за ${x.need} ${plural(x.need, 'звезду', 'звезды', 'звёзд')}`}">
      ${on && x.need && !seen.has(rwId(x)) ? '<em class="nw">новое</em>' : ''}<canvas width="198" height="144" data-rw="${rwId(x)}"></canvas><b>${x.n}</b>${on ? `<small>${cur ? 'Выбрано' : '&nbsp;'}</small>` : `<small>${starSvg(true)}${x.need}</small>`}</button>`; };
  const num = (v) => (v < 10000 ? String(v) : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' '));
  const body = tab === 'a'
    ? `<ul class="achs">${ACHS.map((a) => { const v = Math.min(D[a.k], a.need), g = !!had[a.id]; return `<li class="${g ? 'ok' : ''}"><i class="medal">${ICO.medal}</i><span><b>${a.n}</b><small>${a.d}</small>${g ? '' : `<i class="bar" style="--p:${Math.round(v / a.need * 100)}%"></i>`}</span>${g ? '' : `<small class="av">${a.k === 'm' ? `${Math.floor(v / 1000)} из ${a.need / 1000} км` : `${num(v)} из ${num(a.need)}`}</small>`}</li>`; }).join('')}</ul>
       <div class="card stat"><h3>Всего</h3><dl><div><dt>Заездов</dt><dd>${num(D.runs)}</dd></div><div><dt>Побед</dt><dd>${num(D.wins)}</dd></div><div><dt>Проехали</dt><dd>${D.m >= 1000 ? (D.m / 1000).toFixed(1).replace('.', ',') + ' км' : D.m + ' м'}</dd></div><div><dt>Рекордов побито</dt><dd>${num(D.rec)}</dd></div></dl></div>`
    : `<div class="rwg">${(tab === 'p' ? PAINTS : OUTFITS).map((x) => item(x, tab)).join('')}</div>`;
  $('#app').innerHTML = `<div class="levels rewards">
    <header class="hbar"><button type="button" class="ib" data-act="rwback" aria-label="Назад">${ICO.back}</button><h2>Награды</h2><span class="hs">${starSvg(true)} ${n}</span></header>
    <div class="seg rwt">${tabs}</div>
    ${tab === 'a' ? `<p class="muted rwp">Получено ${achGot()} из ${ACHS.length}</p>` : nx ? `<p class="muted rwp">Дальше — «${nx.n}», ещё ${nx.need - n} ${plural(nx.need - n, 'звезда', 'звезды', 'звёзд')}</p>` : '<p class="muted rwp">Все награды открыты!</p>'}
    ${body}</div>`;
  drawRws($('#app')); rwMark(tab);
}
function rwPick(k, id) {
  const list = k === 'p' ? PAINTS : OUTFITS, x = pick(list, id), n = allStars();
  if (x.need > n) { sfx('no'); toast(`«${x.n}» откроется за ${x.need} ${plural(x.need, 'звезду', 'звезды', 'звёзд')} — осталось ${x.need - n}`, 2600); return; }
  const s = skinGet(); store.set('skin', { p: k === 'p' ? x.id : s.p.id, h: k === 'h' ? x.id : s.h.id, t: nowS() });
  skinApply(); sfx('put');
  const y = window.scrollY; renderRewards(k); window.scrollTo(0, y);
}
// первый запуск версии с наградами: за прежние звёзды всё открывается сразу, без окон — на главном экране загорится метка
function rwBoot() { if (store.get('ach', null) === null) { achCheck(); if (store.get('ach', null) === null) store.set('ach', {}); } }
