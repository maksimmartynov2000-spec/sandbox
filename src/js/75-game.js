// ===================== Игра: мастерская и заезд =====================
// G — текущая игра: { mode, lv, grid, m, undo, tool, phase: 'build'|'run', S, cam, … }
const BUILD_Y = 1.1;    // где стоит сетка мастерской над землёй (метры)
let G = null;

// G.mode — режим ('drive' | 'auto'), G.wk — ряд уровней (режим или режим + '2' во втором мире)
function machineKey(G) { return 'm:' + G.wk + ':' + G.lv.i; }
const seenKey = (lv) => (lv.trial ? lv.key + ':' + lv.i : lv.w > 1 ? lv.key + ':' + lv.i : lv.mode + lv.i);

function openLevel(key, i) {
  const lv = LEVELS[key][i - 1], prev = lv.trial ? LEVELS.trial.find((x) => x.w === lv.w && x.no === lv.no - 1) : LEVELS[key][i - 2];
  store.set('last', { k: key, i, t: nowS() });
  const grid = levelGrid(lv);
  // своя машинка уровня; её нет — берём машинку прошлого уровня (лишнее отпадёт при подгонке)
  const own = store.get('m:' + key + ':' + i, null), saved = own || (prev ? store.get('m:' + key + ':' + prev.i, null) : null);
  // своя машинка могла быть собрана, когда деталей на уровне было больше, — её детали остаются доступны
  const parts = own ? lv.all.filter((t) => lv.parts.includes(t) || own.parts.some((q) => q.t === t)) : lv.parts;
  const m = saved ? fitMachine(saved, grid, parts) : newMachine(grid);
  gameStart({ mode: lv.mode, wk: key, lv, grid, m, parts });
  if (!own && saved && m.parts.length < saved.parts.length) toast('Машинка с прошлого уровня. Деталей, которых здесь нет, на ней не осталось', 3600);
}

// бесконечная трасса мира w: своя машинка, а если её ещё нет — машинка с последнего испытания этого мира
const newSeed = () => Math.floor(Math.random() * 1e9);
function openEndless(w) {
  const lv = endlessLv(w, newSeed()), grid = levelGrid(lv);
  let saved = store.get('m:endless:' + w, null);
  for (const t of LEVELS.trial.filter((x) => x.w === w).reverse()) if (!saved) { const m = store.get('m:trial:' + t.i, null); if (m && m.parts.length) saved = m; }
  gameStart({ mode: 'drive', wk: 'endless', lv, grid, m: saved ? fitMachine(saved, grid, lv.parts) : newMachine(grid), parts: lv.parts });
}

// ---------- неудачи и подсказка ----------
// btk:fails — неудачные заезды подряд на уровне: { 'drive2:5': 3 }; после HINT_AFTER — подсказка, какие детали пригодятся
const HINT_AFTER = 3;
const failKey = () => G.wk + ':' + G.lv.i;
const failsOf = () => store.get('fails', {})[failKey()] || 0;
function addFail() {
  if (G.lv.endless) return;
  const f = store.get('fails', {}); f[failKey()] = (f[failKey()] || 0) + 1; store.set('fails', f);
  if (G.resShown) return;
  if (f[failKey()] === HINT_AFTER) toast('Открылась подсказка — кнопка «i» в мастерской', 3600);
  else if (f[failKey()] === SKIP_AFTER && canSkip()) toast('Уровень можно пропустить — кнопка «i» в мастерской', 3600);
}
function clearFails() { const f = store.get('fails', {}); if (f[failKey()]) { delete f[failKey()]; store.set('fails', f); } }
// бросили заезд на полпути (в «Водителе» застрявшая машинка сама не проигрывает) — тоже неудача
function quitRun() {
  if (G.phase !== 'run' || !G.S || G.S.state !== 'run' || G.S.left0) return;
  G.S.left0 = true; statRun(G.S, false); if (G.S.t > 4) addFail();
}
// счётчики наград: заезд кончился (победа, проигрыш или вышли сами)
function statRun(S, won) { return statAdd({ runs: 1, wins: won ? 1 : 0, m: S.best - S.startX }); }
const hintOpen = () => failsOf() >= HINT_AFTER;
function hintParts() {
  const lv = G.lv, ids = lv.all.filter((t) => lv.ref.m.parts.some((q) => q.t === t));
  const pads = lv.mode === 'drive' ? PADS.filter((p) => ids.some((t) => p.t.includes(t)) && (p.k !== 'pop' || lv.w === 2)) : [];
  return `<h4>Что пригодится</h4><div class="hintp">${ids.map((t) => `<span><canvas width="150" height="150" data-ico="${t}"></canvas>${PARTS[t].name}</span>`).join('')}</div>
    <p class="muted">Из этих деталей уровень проходится на три звезды${pads.length ? '. По дороге жмите: ' + pads.map((p) => `«${p.n}»`).join(', ') : ''}. Как их соединить — решать вам.</p>`;
}
// пропустить уровень: после SKIP_AFTER неудач подряд, если он ещё не пройден; экзамены — нельзя
const canSkip = () => !G.lv.trial && !G.lv.endless && !isExam(G.lv.i) && !!LEVELS[G.wk][G.lv.i] && failsOf() >= SKIP_AFTER && !starsOf(G.wk, G.lv.i)[0] && !isSkip(G.wk, G.lv.i);
function skipLevel() {
  if (!G || !canSkip()) return;
  const i = G.lv.i; skipSet(G.wk, i, true); closeSheet(); openLevel(G.wk, i + 1);
  toast(`Уровень ${i} пропущен. Вернуться к нему можно из списка`, 3600);
}
// «Где не хватает звёзд»: каких именно на открытом уровне
function lackTxt() {
  const s = starsOf(G.wk, G.lv.i);
  if (!s[0]) return 'Этот уровень вы пропустили: звёзд пока нет';
  const no = [s[1] ? '' : `не больше ${G.lv.lim} деталей`, s[2] ? '' : 'звёздочка на трассе'].filter(Boolean);
  return no.length ? (no.length > 1 ? 'Звёзды не взяты: ' : 'Звезда не взята: ') + no.join(' и ') : '';
}
function showHint() {
  sheet(`<h3>Подсказка</h3>${G.lv.hint ? `<p>${esc(G.lv.hint)}</p>` : ''}${hintParts()}<div class="sh-btns"><button type="button" class="btn" data-act="close">Понятно</button></div>`);
  $('#sheet').querySelectorAll('canvas[data-ico]').forEach(drawIcon);
}
// что сделать после проигрыша — одной строкой под причиной
const WHY_TIP = {
  'Машинка упала': 'Не хватило скорости или высоты — либо машинку перевернуло на приземлении.',
  'Машинка застряла': 'Шесть секунд на месте. Помогут колёса побольше, ещё один мотор или рама повыше.',
  'Время вышло': 'Машинка едет слишком долго. Проверьте, что моторы стоят на колёсах, которые касаются дороги.',
  'Не успели': 'Большие колёса едут быстрее, лишний вес тормозит.',
  'Груз упал на землю': 'Поставьте под груз пластину, а по бокам — стойки из балок.',
  'Мяч упал на землю': 'Мяч катится: нужен ковш — пластина и стойки с двух сторон.',
  'Стекло разбилось': 'Толчок был слишком сильным. Поставьте колёса на пружины или езжайте мягче.',
  'Стекло упало на землю': 'Поставьте под стекло пластину, а по бокам — стойки из балок.',
  'Прицеп перевернулся': 'Прицеп раскачало. Тише на кочках и спусках.',
  'Слишком жёсткий удар — машинка разбилась': 'Смягчат пружины у колёс, а в полёте — двигатели вверх.',
  'Машинка утонула': 'Кабина ушла под воду. Поставьте поплавки низко, у колёс.',
  'Камень попал в кабину': 'Закройте кабину пластиной сверху или проскочите между камнями.',
  'Метеорит попал в кабину': 'Закройте кабину пластиной сверху.',
  'Лавина догнала': 'Нужна машинка быстрее: в снегу — на лыжах, на твёрдом — на больших колёсах.',
  'Нужен крюк с ящиком': 'Ящик в корзину сбрасывает крюк — поставьте его повыше.',
  'Груз не попал в бункер': 'Груз должен оказаться над решёткой, когда вы его отпускаете.',
  'Груз упал мимо бункера': 'Груз должен оказаться над решёткой, когда вы его отпускаете.',
  'Ящик упал мимо бункера': 'На ходу ящик летит вперёд — отпускайте чуть раньше решётки.',
  'Колба упала мимо бункера': 'На ходу колба летит вперёд — отпускайте чуть раньше решётки.',
  'Ящик не попал в корзину': 'На ходу ящик летит вперёд — отпускайте чуть раньше корзины.',
  'Не в каждом бункере есть ящик': 'На каждый бункер нужен свой груз.',
  'Колба осталась позади': 'Клешня должна проехать близко над колбой — не дальше метра.',
  'Колба упала в пропасть': 'Клешня держит колбу, пока вы не нажали «Сброс».',
  'Собраны не все образцы': 'Образец берётся, когда машинка его касается.',
  'Пролетели площадку': 'Сбросьте скорость заранее.',
  'Пролетели флаг — надо приземлиться': 'Опуститесь на землю у флага.',
  'Лазер задел груз': 'Проезжайте, когда луч погас, — вместе с грузом.',
  'Лазер задел машинку': 'Луч горит половину времени: проезжайте, когда он погас.',
  'Пресс опустился на машинку': 'Проезжайте сразу, как пресс пошёл вверх.',
  'Шлюз закрылся': 'Проезжайте сразу, как дверь поднялась.',
  'Машинка провалилась в шахту подъёмника': 'Дождитесь, пока площадка встанет внизу.'
};
// в «Автопилоте» машинка не ждёт и не тормозит — совет другой
const WHY_AUTO = {
  'Груз не попал в бункер': 'Груз отпускает датчик: проверьте, где он стоит и что видит.',
  'Груз упал мимо бункера': 'Груз отпускает датчик: проверьте, где он стоит и что видит.',
  'Ящик упал мимо бункера': 'Чем быстрее машинка, тем дальше летит ящик.',
  'Колба упала мимо бункера': 'Чем быстрее машинка, тем дальше летит колба.',
  'Ящик не попал в корзину': 'Чем быстрее машинка, тем дальше летит ящик.',
  'Колба упала в пропасть': 'Клешню разжимает датчик: проверьте, что он видит.',
  'Прицеп перевернулся': 'Прицеп раскачало. Поможет машинка помедленнее.',
  'Стекло разбилось': 'Толчок был слишком сильным. Поставьте колёса на пружины.',
  'Камень попал в кабину': 'Закройте кабину пластиной сверху.',
  'Пролетели площадку': 'Нужна машинка помедленнее.',
  'Пролетели флаг — надо приземлиться': 'Машинка летит слишком далеко: уберите часть того, что её поднимает.',
  'Лазер задел груз': 'Автопилот не ждёт: измените скорость — другие колёса или вес.',
  'Лазер задел машинку': 'Автопилот не ждёт: измените скорость — другие колёса или вес.',
  'Пресс опустился на машинку': 'Автопилот не ждёт: измените скорость — другие колёса или вес.',
  'Шлюз закрылся': 'Нужна машинка побыстрее или покороче.',
  'Машинка провалилась в шахту подъёмника': 'На площадке должны уместиться все колёса.'
};
// у миров с шестого советы свои; чего там нет — общие
const whyTip = (S) => { const X = WX[S.lv.w] || {}, y = S.why; return (S.mode === 'auto' && ((X.whyAuto || {})[y] || WHY_AUTO[y])) || (X.why || {})[y] || WHY_TIP[y] || ''; };

function gameStart(o) {
  if (G) cancelAnimationFrame(G.raf);   // «Дальше» открывает уровень поверх прежнего: без этого кадр рисовался бы дважды, трижды…
  G = Object.assign({ undo: [], redo: [], paused: false, tut: null, tool: o.parts[0], phase: 'build', S: null, pend: null, drag: null, preview: false, inp: { gas: 0, gad: false, fan: false, drop: false, pop: false }, acc: 0, last: 0, raf: 0, dirty: true, t0: performance.now() }, o);
  show('game');
  buildPalette();
  setPhase('build');
  const seen = store.get('seen', {});
  const sk = seenKey(G.lv);
  hideNote();
  musWorld(G.lv.w, false);
  if (tutNeed()) G.tut = { gas: 0 };
  resize();
  // облёт трассы от финиша к старту; подсказка уровня — после него
  const flying = flyStart();
  if (G.tut) { if (flying) G.noteAfter = true; else showNote(); }
  else if (!seen[sk] && (G.lv.hint || G.lv.nw)) { if (flying) G.noteAfter = true; else showNote(); }
  loop();
}
function gameStop() { if (G) { cancelAnimationFrame(G.raf); G = null; sndStop(); } themeFor(1); musWorld(1, false); }

// ---------- шапка, палитра, подвал ----------
function partsLine() {
  return taskTxt(G.lv);
}
// счётчик деталей для второй звезды: «6 из 7», звезда гаснет, если деталей больше
function updCount() {
  const el = $('#gCount'); if (!el) return;
  const n = mCount(G.m), ok = n <= G.lv.lim;
  el.classList.toggle('over', !ok);
  el.innerHTML = `${starSvg(ok)}<span><b>${n}</b> из ${G.lv.lim}<small>${ok ? 'деталей — звезда ваша' : 'много деталей — без звезды'}</small></span>`;
  el.setAttribute('aria-label', `Деталей ${n} из ${G.lv.lim}`);
}
function setPhase(ph) {
  if (ph !== 'build' && G.fly) { G.noteAfter = false; flyEnd(); }
  const build = ph === 'build', from = build && G.phase === 'run' ? G.camR : null;
  G.phase = ph; G.vr = null;
  $('#game').dataset.phase = ph;
  $('#gTitle').textContent = G.lv.endless ? `${G.lv.n} · ${WORLDS[G.lv.w - 1].name}` : `${lvNo(G.lv)}. ${G.lv.n}`;
  $('#gTask').textContent = partsLine();
  const tools = build
    ? `${G.lv.endless ? '' : '<button type="button" class="ib" data-g="preview" aria-label="Вся трасса" title="Вся трасса">' + ICO.eye + '</button>'}
       <button type="button" class="ib" data-g="info" aria-label="Задание и детали" title="Задание и детали">${ICO.info}</button>`
    : `${G.lv.star ? `<span class="gstar" id="gStar" role="img" aria-label="Звёздочка на трассе">${starSvg(false)}</span>` : ''}${G.lv.cps && !G.lv.endless ? `<button type="button" class="ib" data-g="cp" id="gCp" aria-label="К последнему флажку" title="К последнему флажку"${G.S && G.S.cp >= 0 ? '' : ' hidden'}>${ICO.flag}</button>` : ''}<button type="button" class="ib" data-g="again" aria-label="Заново" title="Заново">${ICO.redo}</button>
      <button type="button" class="ib" data-g="pause" aria-label="Пауза" title="Пауза">${ICO.pause}</button>`;
  G.paused = false; $('#gPause').hidden = true;
  $('#gEdit').hidden = !build;
  if (build) $('#gEdit').innerHTML = `<button type="button" class="ib" data-g="undo" aria-label="Отменить" title="Отменить">${ICO.undo}</button>
    <button type="button" class="ib" data-g="redo" aria-label="Вернуть" title="Вернуть">${ICO.redo2}</button>
    <button type="button" class="ib" data-g="garage" aria-label="Гараж" title="Гараж">${ICO.garage}</button>
    <button type="button" class="ib" data-g="clear" aria-label="Очистить" title="Очистить">${ICO.trash}</button>`;
  $('#gTools').innerHTML = tools;
  $('#gBack').setAttribute('aria-label', build ? 'Назад' : 'В мастерскую');
  $('#gBack').innerHTML = build ? ICO.back : ICO.wrench;
  $('#pal').hidden = !build;
  const foot = $('#gFoot');
  if (build) { foot.innerHTML = `${G.lv.trial ? '' : '<div class="pcount" id="gCount" role="status"></div>'}<button type="button" class="go" data-g="go">${ICO.play}<span>Пуск</span></button>`; updCount(); }
  else if (G.mode === 'auto') foot.innerHTML = '<div class="autolbl">Автопилот</div>';
  else {
    // кнопки штучек — только для тех, что есть на машинке
    const has = (...t) => G.m.parts.some((q) => t.includes(q.t));
    const pads = PADS.filter((p) => has(...p.t) && (p.k !== 'pop' || G.lv.w === 2));
    foot.innerHTML = `<div class="ctl l"><button type="button" class="pad" data-pad="back" aria-label="Назад"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button></div>
      <div class="ctl r">${pads.length ? `<div class="gads n${pads.length}">${pads.map((p) => `<button type="button" class="pad gp ${p.k}" data-pad="${p.k}" aria-label="${p.n}" title="${p.n}"><svg viewBox="0 0 24 24">${p.svg}</svg>${PADQ[p.k] ? (PADQ[p.k](G.S)[0] === null ? '<i></i>' : '<u></u>') : ''}</button>`).join('')}</div>` : ''}
      <button type="button" class="pad gas" data-pad="gas" aria-label="Газ"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>`;
    bindPads();
  }
  $('#gRes').hidden = true;
  if (from) mixBack(from);
  if (!build) hideNote();
  musWorld(G.lv.w, !build);
  updUndo(); if (G.tut) tutShow();
  if (build) palFit();
  G.dirty = true;
}
// «Отменить» и «Вернуть» бледнеют, когда нечего
function updUndo() { for (const [k, a] of [['undo', G.undo], ['redo', G.redo]]) { const b = $(`#gEdit [data-g="${k}"]`); if (b) b.classList.toggle('dim', !a.length); } }
// ---------- пауза ----------
function pauseOn() {
  if (!G || G.phase !== 'run' || G.paused || !G.S || G.S.state !== 'run') return;
  G.paused = true; G.dirty = true; toastOff(); for (const k in KEYS) delete KEYS[k];
  for (const k in G.inp) G.inp[k] = k === 'gas' ? 0 : false;
  $('#gFoot').querySelectorAll('.pad.on').forEach((b) => b.classList.remove('on'));
  const el = $('#gPause'), tg = (k, on, t) => `<button type="button" class="btn ghost" data-g="${k}" aria-pressed="${on}">${on ? ICO.vol : ICO.mute} ${t}</button>`;
  el.innerHTML = `<div class="rc"><h3>Пауза</h3><p class="muted">${taskTxt(G.lv)}</p>
    <button type="button" class="btn wide big" data-g="resume">${ICO.play} Продолжить</button>
    <div class="rbtns"><button type="button" class="btn ghost" data-g="build">${ICO.wrench} В мастерскую</button><button type="button" class="btn ghost" data-g="again">${ICO.redo} Сначала</button></div>
    <div class="rbtns">${tg('tsnd', SND.on, 'Звук')}${tg('tmus', MUS.on, 'Музыка')}</div></div>`;
  el.hidden = false; musDuck(true); sndLoop(0, false, 0);
}
function pauseOff() { if (!G || !G.paused) return; G.paused = false; G.last = 0; $('#gPause').hidden = true; musDuck(false); }
function setSound(on) { SND.on = on; store.set('sound', on); if (!on) sndStop(); else sndUnlock(); }
function setMusic(on) { MUS.on = on; store.set('music', on); if (on) sndUnlock(); else musTick(); }
// свернули приложение посреди заезда — он ждёт
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseOn(); });
function buildPalette() {
  const ids = G.parts.slice();
  const items = ids.map((t) => ({ t, n: PARTS[t].name }));
  items.push({ t: 'cab', n: 'Кабина' }, { t: 'erase', n: 'Ластик' });
  $('#pal').innerHTML = items.map((it) => `<button type="button" class="pi${G.tool === it.t ? ' on' : ''}${G.lv && G.lv.nw === it.t ? ' new' : ''}" data-tool="${it.t}"><canvas width="150" height="150" data-ico="${it.t}"></canvas><span>${it.n}</span></button>`).join('');
  $('#pal').querySelectorAll('canvas[data-ico]').forEach(drawIcon);
  palFit();
}
// лента деталей: последняя видна наполовину — ясно, что дальше есть ещё; у края тень. Помещаются все — просто стоят в ряд
function palFit() {
  const el = $('#pal'); if (!G || G.phase !== 'build' || el.hidden || !el.firstChild) return;
  const land = VW > VH, cs = getComputedStyle(el), gap = 6, n = el.children.length, px = (k) => parseFloat(cs[k]) || 0;
  const room = land ? el.clientHeight - px('paddingTop') - px('paddingBottom') : el.clientWidth - px('paddingLeft') - px('paddingRight');
  const min = land ? (VH <= 430 ? 58 : 66) : 64, base = land ? (VH <= 430 ? 62 : 70) : 72, fits = n * base + (n - 1) * gap <= room;
  // сколько деталей видно целиком: такой размер, чтобы k с половиной деталей заняли всё место
  let size = base; if (!fits) for (let k = Math.floor(room / (base + gap)) + 1; k > 0; k--) { size = (room - k * gap) / (k + 0.5); if (size >= min) break; }
  el.style.setProperty('--pi', (Math.floor(size * 10) / 10) + 'px'); palEdge();
}
function palEdge() {
  const el = $('#pal'), land = VW > VH, at = land ? el.scrollTop : el.scrollLeft, max = land ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
  el.classList.toggle('more0', at > 4); el.classList.toggle('more1', at < max - 4);
}
$('#pal').addEventListener('scroll', palEdge, { passive: true });
function drawIcon(cv) {
  const t = cv.dataset.ico, c = cv.getContext('2d');
  const K = cv.width / 2;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(K, 0, 0, -K, K, K); // значок — 2×2 клетки, y вверх
  c.lineCap = 'round';
  if (t === 'beam') drawBeam(c, [-0.75, -0.55], [0.75, 0.55]);
  else if (t === 'wheel') drawWheel(c, 0, 0, 0.7, 0.3, false);
  else if (t === 'big') drawWheel(c, 0, 0, 0.96, 0.3, false);
  else if (t === 'motor') { drawWheel(c, 0, 0, 0.7, 0.3, true); }
  else if (t === 'weight') { c.save(); c.scale(2.3, 2.3); drawWeight(c, 0, -0.02); c.restore(); }
  else if (t === 'hinge') { drawBeam(c, [-0.75, -0.3], [0, 0.1]); drawBeam(c, [0, 0.1], [0.7, -0.45]); c.save(); c.scale(1.6, 1.6); drawBolt(c, 0, 0.0625, true); c.restore(); }
  else if (t === 'spring') { c.save(); c.scale(1.7, 1.7); drawSpring(c, [-0.42, -0.32], [0.42, 0.32]); c.restore(); }
  else if (t === 'rocket') { c.save(); c.scale(2, 2); drawRocket(c, -0.03, 0, 0, false, 0); c.restore(); }
  else if (t === 'plate') { c.save(); c.scale(1.6, 1.6); drawPlate(c, -0.5, -0.5); c.restore(); }
  else if (t === 'balloon') { c.save(); c.scale(1.25, 1.25); drawBalloon(c, 0, -0.78, 0, 0.27, 0); c.restore(); }
  else if (t === 'wing') { c.save(); c.scale(0.95, 1.7); drawWing(c, 0, 0); c.restore(); }
  else if (t === 'fan') { c.save(); c.scale(2.4, 2.4); drawFan(c, -0.05, 0, 0, false, 0); c.restore(); }
  else if (t === 'prop') { c.save(); c.scale(1.5, 1.5); drawBeam(c, [0, -0.5], [0, 0]); drawProp(c, 0, 0, false, 0); c.restore(); }
  else if (t === 'hook') { c.save(); c.translate(0, 0.5); drawBeam(c, [-0.7, 0.05], [0.7, 0.05]); drawDrop(c, 0, -0.6, 0); drawHook(c, 0, 0.05); c.restore(); }
  else if (t === 'umbrella') { c.save(); c.scale(0.95, 0.95); drawUmbrella(c, 0, -0.75); c.restore(); }
  else if (t === 'ski') { c.save(); c.translate(-0.17, 0.22); c.scale(0.93, 0.93); drawBeam(c, [-0.6, 0], [0.6, 0]); drawSki(c, 0, 0, 0); c.restore(); }
  else if (t === 'float') { c.save(); c.scale(2, 2); drawFloat(c, 0, 0); c.restore(); }
  else if (t === 'winch') { c.save(); c.scale(2.2, 2.2); drawWinch(c, -0.08, -0.08, false, 0); c.beginPath(); c.moveTo(0.08, 0.09); c.lineTo(0.42, 0.4); c.strokeStyle = '#A87B45'; c.lineWidth = 0.04; c.stroke(); c.restore(); }
  else if (t === 'jet') { c.save(); c.scale(1.9, 1.9); drawJet(c, 0.02, 0, 0, false, 0); c.restore(); }
  else if (t === 'tank') { c.save(); c.scale(2.3, 2.3); drawTank(c, 0, -0.04); c.restore(); }
  else if (t === 'leg') { c.save(); c.translate(0, 0.35); c.scale(1.2, 1.2); drawBeam(c, [-0.6, 0], [0.6, 0]); drawLeg(c, 0, 0, 0, 0); c.restore(); }
  else if (t === 'hitch') { drawBeam(c, [-0.8, -0.1], [0.35, -0.1]); c.save(); c.scale(1.9, 1.9); drawHitch(c, 0.18, -0.05); c.restore(); }
  else if (t === 'servo') { drawBeam(c, [-0.8, -0.35], [0, -0.35]); drawBeam(c, [0, -0.35], [0, 0.75]); c.save(); c.translate(0, -0.35); c.scale(1.7, 1.7); drawServo(c, 0, 0, 1, false); c.restore(); }
  else if (t === 'sensor') { c.save(); c.translate(-0.42, 0); c.scale(1.85, 1.85); drawSensor(c, 0, 0, 0, true); c.restore(); }
  else if (t === 'magnet') { c.save(); c.scale(2.05, 2.05); drawMagnet(c, 0, 0, true); c.restore(); }
  else if (t === 'battery') { c.save(); c.scale(2.6, 2.6); drawBattery(c, 0, -0.01, null); c.restore(); }
  else if (t === 'piston') drawPiston(c, [-0.8, -0.35], [0.78, 0.35], 1.7);
  else if (t === 'claw') { drawBeam(c, [-0.8, 0], [-0.1, 0]); c.save(); c.translate(-0.1, 0); c.scale(1.6, 1.6); drawClaw(c, 0, 0, false); c.restore(); }
  else if (PARTS[t] && PARTS[t].x) { const X = PARTS[t].x, k = X.ico || 1.9; if (X.wheel) X.wheel(c, 0, 0, 0.8, 0.3, false, false); else { c.save(); c.translate(X.icx || 0, X.icy || 0); c.scale(k, k); X.draw(c, 0, 0, { t, p: [0, 0], d: 0 }, { icon: true, t: 0 }); c.restore(); } }
  else if (t === 'cab') { c.save(); c.scale(1.75, 1.75); drawCab(c, -0.52, -0.5); c.restore(); }
  else if (t === 'erase') {
    c.save(); c.rotate(-0.6);
    rrect(c, -0.55, -0.25, 1.1, 0.5, 0.1); c.fillStyle = '#E8A0A0'; c.fill(); c.strokeStyle = '#B46A6A'; c.lineWidth = 0.05; c.stroke();
    rrect(c, -0.55, -0.25, 0.45, 0.5, 0.1); c.fillStyle = '#5FA8D3'; c.fill(); c.stroke();
    c.restore();
  }
}
// коротко о детали: в подсказках; полностью — в «Задание и детали» (PARTS[t].about)
const TIPS = {
  motor: 'Крутит колесо, на которое поставлен.',
  sensor: 'Включает серво, ракеты и крюк, когда что-то заметит. Нажмите ещё раз — сменится вид: стена, обрыв, полёт, метка.',
  servo: 'Поворачивает детали в своём узле на четверть оборота. Нажмите ещё раз — в другую сторону.',
  cooler: 'Остужает лаву впереди: на 7 секунд она становится камнем.',
  blink: 'Скачок на пять с половиной метров вперёд: сквозь стену, через яму, на уступ.',
  winch: 'Цепляет трос за якорь впереди и подтягивает машинку — даже на скалу.',
  magnet: 'Пока включён, держит машинку на стали. Работает от батареи.',
  piston: 'Выдвигается на метр и толкает то, что на конце.',
  battery: 'Заряд для магнитов: 8 секунд на один магнит.',
  spring: 'Мягкая связь. Колесо, которое держится только на пружине, — подвеска.',
  jet: 'Толкает машинку, пока включён. Нужен бак. Нажмите ещё раз — повернётся.',
  tank: 'Топливо для двигателей: 4 секунды на один двигатель.',
  chron: 'Замедляет лазеры, тиски, дроны и мосты вчетверо, а машинку — нет.',
  ski: 'Скользит по снегу и льду и не вязнет. Мотор на лыжу не ставится.',
  ballast: 'Поднимает машинку под водой, пока есть воздух, — 4 секунды.',
  claw: 'Хватает колбу или ящик ближе метра и держит под собой.',
  screw: 'Толкает машинку в воде. Нажмите ещё раз — развернётся.',
  fan: 'Толкает машинку, топлива не нужно. Нажмите ещё раз — повернётся.',
  grap: 'Цепляется за кольцо впереди и качает машинку, как на лиане.',
  gun: 'Стреляет мячами по мишеням, в запасе четыре. Нажмите ещё раз — будет целиться вверх.',
  hitch: 'Держит прицеп: ставится сзади, на узел с балкой.',
  prop: 'Пока включён, тянет машинку вверх.',
  leg: 'Мягко садится и не катится. Мотор на ногу не ставится.',
  float: 'Держит на воде. Ставьте низко, у колёс.',
  torpedo: 'Плывёт прямо и взрывается о завал, мину или мишень.',
  grav: 'Тянет машинку вверх: она переворачивается и едет по потолку.',
  rocket: 'Толкает 3 секунды. Нажмите на поставленную ещё раз — повернётся.',
  jumper: 'Подбрасывает машинку на два метра. Тяжёлой нужно два прыгуна.'
};
const partTip = (t) => (t === 'motor' && G.lv.w === 5 ? 'Крутит колесо. Нажмите на поставленный мотор ещё раз — будет крутить назад.' : TIPS[t] || PARTS[t].about);
function selectTool(t) {
  G.tool = t; G.pend = null;
  $('#pal').querySelectorAll('.pi').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
  sfx('tap');
  if (G.tut) tutShow(); else toast(t === 'cab' ? 'Нажмите на клетку — кабина переедет туда.' : t === 'erase' ? 'Нажмите на деталь или ведите пальцем — она исчезнет.' : partTip(t), 2600);
  G.dirty = true;
}
$('#pal').addEventListener('click', (e) => { const b = e.target.closest('[data-tool]'); if (b) { sndUnlock(); selectTool(b.dataset.tool); } });

// подсказка уровня / новая деталь
function showNote() {
  if (G.tut) { tutShow(); return; }
  const lv = G.lv, el = $('#gNote');
  const nw = lv.nw ? `<p><b>Новая деталь — ${PARTS[lv.nw].name}.</b> ${partTip(lv.nw)}</p>` : '';
  const mv = G.m.parts.length && !store.get('seen', {}).mv ? '<p class="muted">Поставленную деталь можно передвинуть: подержите на ней палец и ведите.</p>' : '';
  el.classList.remove('step');
  el.innerHTML = `${nw}${lv.hint ? `<p>${esc(lv.hint)}</p>` : ''}${mv}<button type="button" class="btn sm" data-g="note">Понятно</button>`;
  noteMix(() => { el.hidden = false; });
}
function hideNote() { const el = $('#gNote'); if (!el.hidden) noteMix(() => { el.hidden = true; }); }
// подсказка открылась или закрылась — сетка плавно переезжает на своё место
function noteMix(fn) { const m = G && G.phase === 'build' && !G.fly && !G.mix && G.camB; fn(); $('#game').classList.toggle('noted', !$('#gNote').hidden); toastAgain(); if (m) mixStart(G.camB, boardAt, 220); if (G) G.dirty = true; }

// ---------- действия ----------
function remember() { G.undo.push(JSON.stringify(G.m)); if (G.undo.length > 60) G.undo.shift(); G.redo = []; }
// шаг назад или вперёд: from — откуда взять, to — куда положить нынешнюю машинку
function stepBack(from, to) { to.push(JSON.stringify(G.m)); G.m = JSON.parse(from.pop()); G.pend = null; sfx('turn'); saved(); }
function saved() {
  const k = machineKey(G);
  machPut(k, G.m);
  $('#gTask').textContent = partsLine();
  updCount(); updUndo();
  if (G.tut) tutShow();
  G.dirty = true;
}
$('#game').addEventListener('click', (e) => {
  const b = e.target.closest('[data-g]'); if (!b || !G) return;
  sndUnlock();
  const a = b.dataset.g;
  if (a === 'go') runStart();
  else if (a === 'again') { quitRun(); runStart(); }
  else if (a === 'cp') { if (G.S && G.S.cp >= 0 && G.S.state !== 'win' && G.S.state !== 'won') { if (G.S.state === 'run') statRun(G.S, false); runStart(G.S.cp); } }
  else if (a === 'hint') showHint();
  else if (a === 'skip') skipLevel();
  else if (a === 'build') { quitRun(); setPhase('build'); }
  else if (a === 'next') { const i = G.lv.i + 1, tn = G.lv.trial && trialNext(G.lv); if (tn) openLevel('trial', tn.i); else if (G.lv.trial) renderTrials(G.lv.w, ['trial', G.lv.i]); else if (LEVELS[G.wk][i - 1]) openLevel(G.wk, i); else { const k = G.wk; renderWorlds(keyMode(k)); toast(`Мир «${WORLDS[keyWorld(k) - 1].name}» пройден!`, 3000); } }
  else if (a === 'note') { const seen = store.get('seen', {}); seen[seenKey(G.lv)] = 1; if (G.m.parts.length) seen.mv = 1; store.set('seen', seen); hideNote(); }
  else if (a === 'preview') { flyEnd(); pvSet(!G.preview); }
  else if (a === 'undo') { if (!G.undo.length) { toast('Отменять нечего'); return; } stepBack(G.undo, G.redo); }
  else if (a === 'redo') { if (!G.redo.length) { toast('Возвращать нечего'); return; } stepBack(G.redo, G.undo); }
  else if (a === 'garage') renderGarage();
  else if (a === 'tutskip') tutEnd();
  else if (a === 'pause') pauseOn();
  else if (a === 'resume') pauseOff();
  else if (a === 'tsnd' || a === 'tmus') { if (a === 'tsnd') setSound(!SND.on); else setMusic(!MUS.on); G.paused = false; pauseOn(); }
  else if (a === 'rewards') renderRewards(b.dataset.tab, [G.wk, G.lv.i, G.lv.w]);
  else if (a === 'clear') {
    if (!G.m.parts.length) { toast('Сетка и так пустая'); return; }
    if (b.dataset.armed) { remember(); G.m.parts = []; sfx('del'); saved(); delete b.dataset.armed; b.classList.remove('warn'); toast('Очищено — «Отменить» вернёт'); }
    else { b.dataset.armed = '1'; b.classList.add('warn'); toast('Нажмите ещё раз, чтобы убрать все детали'); setTimeout(() => { delete b.dataset.armed; b.classList.remove('warn'); }, 2500); }
  }
  else if (a === 'info') showInfo();
});
$('#gBack').addEventListener('click', () => {
  if (!G) return;
  if (G.phase === 'run') { quitRun(); setPhase('build'); return; }
  if (G.lv.trial) renderTrials(G.lv.w, [G.lv.key, G.lv.i]); else renderLevels(G.wk, G.lv.i);
});
function showInfo() {
  const lv = G.lv;
  const rows = lv.endless ? [`<li>${ICO.road} Проехать как можно дальше</li>`] : lv.trial ? [`<li>${starSvg(true)} ${taskTxt(lv)}</li>`, `<li>${starSvg(true)} Без продолжения с флажков</li>`, `<li>${starSvg(true)} Быстрее ${lv.limT} с</li>`] : [`<li>${starSvg(true)} ${taskTxt(lv)}</li>`, `<li>${starSvg(true)} Не больше ${lv.lim} деталей (кабина не считается)</li>`, `<li>${starSvg(true)} Собрать звёздочку на трассе</li>`];
  sheet(`<h3>${lv.endless ? '' : lvNo(lv) + '. '}${esc(lv.n)}</h3>
    <p class="muted">${G.mode === 'auto' ? autoTxt(lv) : 'Водитель: «Газ» — вперёд, стрелка влево — назад, молния — ракеты.' + (lv.w === 2 ? ' У вентиляторов, крюков, шаров и лебёдки — свои кнопки: вентиляторы и винты работают, пока держите, «Сброс» отпускает один ящик, «Шары» лопают один шар, «Лебёдка» тянет к якорю, пока держите.' : lv.w === 3 ? ' У двигателей, крюков и лебёдки — свои кнопки: двигатели работают, пока держите и есть топливо, «Сброс» отпускает один ящик, «Лебёдка» тянет к якорю, пока держите. На Луне жёсткий удар разбивает машинку — нужна подвеска.' : lv.w === 4 ? ' «Серво» поворачивает стрелу или кузов, пока держите, отпустили — возвращает. «Сброс» отпускает ящик с крюка. Датчики работают сами: пока датчик сработал, включены серво и ракеты.' : lv.w === 5 ? ' «Магнит» — пока держите, магниты липнут к синей стали (заряд — от батарей), «Поршни» выдвигаются, пока держите, «Сброс» открывает клешню. Колёса, которые едут по потолку, крутите обратным мотором (нажмите на мотор ещё раз).' : '')}</p>
    <ul class="goals">${rows.join('')}</ul>
    ${lv.trial ? `<p class="muted">${lv.endless ? 'Время даётся на каждый участок, и чем дальше, тем его меньше.' : 'Проиграли — можно продолжить с последнего флажка. Часы при этом идут дальше.'} У флажка ракеты, баки и батареи снова полные.</p>` : ''}
    ${lv.hint ? `<p>${esc(lv.hint)}</p>` : ''}${hintOpen() ? hintParts() : ''}${canSkip() ? '<button type="button" class="btn ghost sm" data-act="skip">Пропустить уровень</button>' : ''}
    <p class="muted">Поставленную деталь можно передвинуть: подержите на ней палец и ведите. Удачную машинку сохраните в «Гараж» — она встанет на любой уровень.</p>
    <h4>Детали</h4><ul class="plist">${G.parts.map((t) => `<li><b>${PARTS[t].name}.</b> ${PARTS[t].about}</li>`).join('')}</ul>
    <div class="sh-btns"><button type="button" class="btn" data-act="close">Понятно</button></div>`, (act) => { if (act === 'skip') skipLevel(); });
  $('#sheet').querySelectorAll('canvas[data-ico]').forEach(drawIcon);
}

function autoTxt(lv) {
  if (WX[lv.w]) return WX[lv.w].autoTxt(G.parts || []);
  const Z = lv.zones || {};
  let t = 'Автопилот: моторы крутят вперёд без остановки.' + (lv.zone ? ' Ракеты загораются в жёлтой зоне с молнией.' : ' Ракеты загораются сразу.');
  if (lv.w === 2) {
    t += Z.fan ? ' Вентиляторы и винты работают в голубых зонах.' : ' Вентиляторы и винты работают всё время.';
    if (Z.drop) t += ' В коричневой зоне крюк сбрасывает ящик (в каждой зоне — по одному).';
    if (Z.pop) t += ' В розовой зоне лопается шар (в каждой — по одному).';
    if (G.parts && G.parts.includes('winch')) t += ' Лебёдка цепляется сама, как только якорь впереди ближе 10 м.';
  }
  if (lv.w === 5) {
    t = 'Автопилот: моторы крутят вперёд без остановки, магниты включены всё время (пока есть заряд).';
    if (G.parts && G.parts.includes('sensor')) t += ' Серво, поршни, ракеты и клешни слушаются датчиков — как на Заводе.';
    return t;
  }
  if (lv.w === 4) {
    t = 'Автопилот: моторы крутят вперёд без остановки. Серво, ракеты и крюк слушаются датчиков: пока датчик сработал, серво повёрнуто и ракеты горят, при каждом срабатывании крюк сбрасывает ящик. Датчик «стена» видит препятствие впереди, «обрыв» — край пола, «полёт» — что колёса в воздухе, «метка» — жёлтую полосу на полу.';
    if (!G.parts || !G.parts.includes('sensor')) t = 'Автопилот: моторы крутят вперёд без остановки.';
    return t;
  }
  if (lv.w === 3) {
    t += Z.jet ? ' Двигатели работают в оранжевых зонах, пока есть топливо.' : ' Двигатели работают всё время, пока есть топливо.';
    if (Z.drop) t += ' В коричневой зоне крюк сбрасывает ящик.';
    if (G.parts && G.parts.includes('winch')) t += ' Лебёдка цепляется сама, как только якорь впереди ближе 10 м.';
    if (lv.task === 'land') t += ' Над посадочной площадкой моторы выключаются.';
  }
  return t;
}
// ---------- заезд ----------
// cp — в испытании: продолжить с этого чекпойнта (часы идут дальше: t0 — сколько секунд уже прошло)
function runStart(cp) {
  sfx('go'); toastOff();
  const on = Number.isInteger(cp), was = G.S, t0 = on ? (was.t0 || 0) + (was.state === 'run' ? was.t : was.endT) : 0;
  if (G.lv.endless) { G.lv = endlessLv(G.lv.w, newSeed()); G.tr = null; }   // бесконечная трасса каждый раз новая
  G.S = simCreate(G.lv, G.m, G.mode, on ? { cp } : null);
  G.S.t0 = t0;
  const gh = !on && !G.lv.endless;
  G.ghost = gh && ghostOn() ? ghostGet(G.wk, G.lv.i) : null;
  if (gh) ghostRecStart(G.S);
  G.acc = 0; G.inp = { gas: 0, gad: false, fan: false, drop: false, pop: false, winch: false, jet: false, servo: false, mag: false, pist: false }; G.resShown = false;
  G.cam = G.shk = G.sparks = null; G.fdt = 0;
  const from = G.phase === 'build' ? G.camB : null, S = G.S;
  setPhase('run');
  mixStart(from, () => { const p = S.cabPos(); return [p.x, p.y]; }, 320, -1);   // камера едет от мастерской к заезду, машинка не прыгает
}
// кнопки «Водителя»: ракеты и вентиляторы — пока держат, сброс и шары — по нажатию
const PADS = [
  { k: 'gad', t: ['rocket'], n: 'Ракеты', svg: '<path d="M13 2.5L5.5 13.5h5L9.5 21.5l9-12h-5.5z" class="f"/>' },
  { k: 'fan', t: ['fan', 'prop'], n: 'Вентиляторы', svg: '<circle cx="12" cy="12" r="2"/><path d="M12 10c-1-4 0-7 2.5-7S16 7 12 10zM13.7 13c3.5 1.6 5.3 4.2 4 6.3S13.6 18.3 13.7 13zM10.3 13c-2.6 2.9-5.6 3.7-6.9 1.6S5.9 11 10.3 13z"/>' },
  { k: 'drop', t: ['hook', 'claw'], n: 'Сброс', svg: '<rect x="6" y="11" width="12" height="10" rx="1.5"/><path d="M12 2.5v6M9 6l3 3 3-3"/>' },
  { k: 'pop', t: ['balloon'], n: 'Шары', svg: '<ellipse cx="12" cy="9" rx="5" ry="6"/><path d="M12 15v6M4 4l2 2M20 4l-2 2M3 11h2M21 11h-2"/>' },
  { k: 'jet', t: ['jet'], n: 'Двигатели', svg: '<path d="M7 9h8a3 3 0 0 1 0 6H7z"/><path d="M7 10.5L3 9v6l4-1.5" class="f"/><path d="M18 12h3"/>' },
  { k: 'servo', t: ['servo'], n: 'Серво', svg: '<circle cx="9" cy="15" r="3.2"/><path d="M9 15l9-9"/><path d="M14 18.5a6.5 6.5 0 0 0 1.5-9"/><path d="M13 5.5l2 2.5-3 .6"/>' },
  { k: 'mag', t: ['magnet'], n: 'Магнит', svg: '<path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4z"/><path d="M6 7.5h4M14 7.5h4"/>' },
  { k: 'pist', t: ['piston'], n: 'Поршни', svg: '<rect x="3" y="9" width="9" height="6" rx="1.5"/><path d="M12 12h6M18 7.5v9"/>' },
  { k: 'winch', t: ['winch'], n: 'Лебёдка', svg: '<circle cx="8" cy="14" r="5"/><circle cx="8" cy="14" r="1.6" class="f"/><path d="M8 9L20 4M18 2.5l2 1.5-1.5 2"/>' }
];
for (const w in WX) PADS.push(...WX[w].pads.filter((p) => !PADS.some((q) => q.k === p.k)));   // миры с шестого; keys — клавиши
// запас на кнопке: [кольцо 0…1 — сколько осталось или насколько зарядилось, число — сколько штук]. Нет запаса — кнопка обычная
const part1 = (a, b) => (b > 0 ? clamp(a / b, 0, 1) : 0);
const PADQ = {
  gad: (S) => [part1(S.rockets.reduce((a, r) => a + r.fuel, 0), S.rockets.length * PHYS.rocketFuel)],
  jet: (S) => [part1(S.fuel, Math.max(S.fuel0, S.fuel))],
  mag: (S) => [part1(S.charge, S.chargeMax)],
  drop: (S) => [null, S.hooks.filter((h) => h.joint).length + S.claws.filter((h) => h.joint).length],
  pop: (S) => [null, S.balloons.filter((b) => b.body && !b.popped).length],
  up: (S) => [part1(S.air, S.airMax)],
  torp: (S) => [null, S.torpQ.length],
  cool: (S) => [part1(S.water, S.waterMax)],
  turbo: (S) => { const t = S.t - S.turboAt; return [t < PHYS.turboT ? 1 - t / PHYS.turboT : part1(t - PHYS.turboT, PHYS.turboR)]; },
  fire: (S) => [null, S.ammo],
  jump: (S) => [part1(S.t - S.jumpAt, PHYS.jumpR)],
  blink: (S) => [part1(S.t - S.blinkAt, PHYS.blinkR)],
  chron: (S) => [part1(S.chg, PHYS.chronT)]
};
function padGauge(S) {
  for (const b of G.pq || []) {
    const [q, n] = PADQ[b.k](S), v = q === null ? n : Math.ceil(q * 48) / 48;
    if (v === b.v) continue;   // на странице меняем, только когда есть что
    b.v = v; b.el.classList.toggle('low', !v);
    if (q === null) b.n.textContent = n; else b.el.style.setProperty('--q', v);
  }
}
function bindPads() {
  G.pq = [...$('#gFoot').querySelectorAll('.pad.gp')].filter((b) => PADQ[b.dataset.pad]).map((el) => ({ el, k: el.dataset.pad, v: null, n: el.querySelector('i') }));
  padGauge(G.S);
  $('#gFoot').querySelectorAll('[data-pad]').forEach((b) => {
    const k = b.dataset.pad;
    const set = (on) => {
      b.classList.toggle('on', on);
      if (k === 'gas') G.inp.gas = on ? 1 : (G.inp.gas === 1 ? 0 : G.inp.gas);
      else if (k === 'back') G.inp.gas = on ? -1 : (G.inp.gas === -1 ? 0 : G.inp.gas);
      else G.inp[k] = on;
      if (on && k === 'gas' && G.tut && !G.tut.gas) { G.tut.gas = 1; tutShow(); }
    };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); sndUnlock(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* нет захвата */ } set(true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => set(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
}
const KEYS = {};
document.addEventListener('keydown', (e) => {
  if (!G || UI.sheet) return;
  if (G.phase === 'build' && (e.key === ' ' || e.key === 'Enter') && e.target === document.body) { e.preventDefault(); runStart(); return; }
  if (G.phase === 'build' && (e.ctrlKey || e.metaKey) && ['z', 'Z', 'я', 'Я', 'y', 'н'].includes(e.key)) { e.preventDefault(); const r = e.shiftKey || e.key === 'y' || e.key === 'н'; $(`#gEdit [data-g="${r ? 'redo' : 'undo'}"]`).click(); return; }
  if (G.phase !== 'run' || e.ctrlKey || e.metaKey) return;
  if (e.key === 'p' || e.key === 'з') { if (G.paused) pauseOff(); else pauseOn(); return; }
  if (G.paused) { if (e.key === 'Escape') pauseOff(); return; }
  KEYS[e.key] = 1; keyInput();
  if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
  if (e.key === 'r' || e.key === 'к') { quitRun(); runStart(); return; }
  if (e.key === 'Escape') { quitRun(); setPhase('build'); }
});
document.addEventListener('keyup', (e) => { delete KEYS[e.key]; if (G && G.phase === 'run') keyInput(); });
function keyInput() {
  if (G.mode === 'auto' || G.paused) return;
  const r = KEYS.ArrowRight || KEYS.d || KEYS['в'], l = KEYS.ArrowLeft || KEYS.a || KEYS['ф'];
  G.inp.gas = r ? 1 : l ? -1 : 0;
  G.inp.gad = !!(KEYS[' '] || KEYS.ArrowUp || KEYS.w || KEYS['ц']);
  for (const p of PADS) if (p.keys) G.inp[p.k] = p.keys.some((k) => KEYS[k]);
  G.inp.fan = !!(KEYS.f || KEYS['а']); G.inp.drop = !!(KEYS.x || KEYS['ч']); G.inp.pop = !!(KEYS.c || KEYS['с']); G.inp.winch = !!(KEYS.v || KEYS['м']); G.inp.jet = !!(KEYS.e || KEYS['у']); G.inp.servo = !!(KEYS.q || KEYS['й']); G.inp.mag = !!(KEYS.m || KEYS['ь']); G.inp.pist = !!(KEYS.g || KEYS['п']);
}
function showResult() {
  const S = G.S, won = S.state === 'won';
  G.resShown = true; toastOff();
  const el = $('#gRes');
  if (G.lv.endless) { showRun(S, el); return; }
  const st = simStars(S), tl = G.lv.trial;
  const n0 = allStars(), tough = won && !tl && failsOf() >= 5;
  const fresh = won ? saveStars(G.wk, G.lv.i, st) : [0, 0, 0];
  const gr = won && !(tl && S.cpFrom >= 0) ? ghostSave(G.wk, G.lv.i, S, G.m) : null;
  const best = starsOf(G.wk, G.lv.i);
  if (won) { clearFails(); skipSet(G.wk, G.lv.i, false); } else addFail();
  statRun(S, won); if (won) statAdd({ lean: !tl && mCount(G.m) < G.lv.lim ? 1 : 0, rec: gr && gr.rec && gr.prev !== null ? 1 : 0, stub: tough ? 1 : 0 });
  const prize = rwResult(n0, achCheck());
  if (won && G.tut) tutEnd();
  const tip = won ? '' : whyTip(S);
  const row = (ok, txt) => `<li class="${ok ? 'ok' : 'no'}">${starSvg(ok)}<span>${txt}</span></li>`;
  const n = mCount(G.m);
  const hasNext = tl ? !!trialNext(G.lv) : !!LEVELS[G.wk][G.lv.i];
  const three = [st.goal, st.budget, st.pick].filter(Boolean).length, skip = !won && canSkip();
  el.innerHTML = `<div class="rc res${won ? ' won' : ''}${skip ? ' can' : ''}"><div class="rc-a">
    ${won ? `<div class="r3" role="img" aria-label="Звёзд: ${three} из 3">${[0, 1, 2].map((k) => `<span class="${k < three ? 'on' : ''}" style="--d:${k}">${starSvg(k < three)}</span>`).join('')}</div>` : ''}
    <h3>${won ? (tl ? 'Испытание пройдено!' : three === 3 ? 'Отлично!' : 'Уровень пройден!') : esc(S.why)}</h3>${tip ? `
    <p class="tip">${tip}</p>` : ''}
    ${gr ? `<p class="rtime">Время ${S.endT.toFixed(1)} с${gr.rec && gr.prev !== null ? ' — новый рекорд!' : !gr.rec ? ` · лучшее ${gr.best.toFixed(1)} с` : ''}</p>` : ''}</div><div class="rc-b">
    <ul class="goals">${row(st.goal, taskTxt(G.lv))}${tl ? row(st.budget, 'Без продолжения с флажков') + row(st.pick, `Быстрее ${G.lv.limT} с${won ? ` (у вас ${(S.t0 + S.endT).toFixed(1)})` : ''}`) : row(st.budget, `Не больше ${G.lv.lim} деталей (у вас ${n})`) + row(st.pick, 'Звёздочка на трассе')}</ul>
    ${won && best.some((v, k) => v && !st[['goal', 'budget', 'pick'][k]]) ? `<p class="muted">Всего${tl ? '' : ' на уровне'}: ${best.reduce((a, b) => a + b, 0)} из 3</p>` : ''}
    ${three < 3 && fresh.some(Boolean) && best.every(Boolean) ? '<p class="muted">Все три звезды!</p>' : ''}
    ${prize}</div>
    <div class="rbtns"><button type="button" class="btn ghost" data-g="build">${ICO.wrench} Собрать</button><button type="button" class="btn ghost" data-g="again">${!won && tl ? 'Сначала' : 'Ещё раз'}</button>
    ${!won && tl && S.cp >= 0 ? '<button type="button" class="btn" data-g="cp">С флажка</button>' : ''}${won ? `<button type="button" class="btn" data-g="next">${hasNext ? 'Дальше' : tl ? 'К списку' : 'К мирам'}</button>` : hintOpen() ? '<button type="button" class="btn" data-g="hint">Подсказка</button>' : ''}</div>${skip ? '<button type="button" class="btn ghost sm rskip" data-g="skip">Пропустить уровень</button>' : ''}</div>`;
  el.hidden = false; drawRws(el);
  if (won) cloud.save();
  if (won) for (let k = 0; k < three; k++) setTimeout(() => { if (!el.hidden && G && G.S === S) sfx('pop' + (k + 1)); }, 180 + k * 220);
}
// бесконечная трасса: сколько проехали и рекорд
const runMeters = (S) => Math.max(0, Math.floor(S.best - S.startX));
function showRun(S, el) {
  const m = runMeters(S), won = S.state === 'won', old = saveRun(G.lv.w, m), prize = (statRun(S, won), rwResult(allStars(), achCheck())), tip = won || S.why === 'Время вышло' ? '' : whyTip(S);
  el.innerHTML = `<div class="rc"><h3 class="rmet">${m} м</h3>
    <p>${won ? 'Вся трасса пройдена — дальше дороги нет!' : esc(S.why)}</p>${tip ? `<p class="tip">${tip}</p>` : ''}
    <p class="rtime">${old === null ? `Рекорд — ${runBest(G.lv.w)} м` : old ? `Новый рекорд! Прежний — ${old} м` : 'Первый рекорд!'}</p>${prize}
    <div class="rbtns"><button type="button" class="btn ghost" data-g="build">${ICO.wrench} Собрать</button><button type="button" class="btn" data-g="again">Ещё раз</button></div></div>`;
  el.hidden = false; if (won || old !== null) cloud.save();
}
