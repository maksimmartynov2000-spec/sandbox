// ===================== Игра: мастерская и заезд =====================
// G — текущая игра: { mode, lv, grid, m, undo, tool, phase: 'build'|'run', S, cam, … }
const BUILD_Y = 1.1;    // где стоит сетка мастерской над землёй (метры)
let G = null;

// G.mode — режим ('drive' | 'auto'), G.wk — ряд уровней (режим или режим + '2' во втором мире)
function machineKey(G) { return G.sbx ? null : 'm:' + G.wk + ':' + G.lv.i; }
const seenKey = (lv) => (lv.trial ? lv.key + ':' + lv.i : lv.w > 1 ? lv.key + ':' + lv.i : lv.mode + lv.i);

function openLevel(key, i) {
  const lv = LEVELS[key][i - 1], prev = lv.trial ? LEVELS.trial.find((x) => x.w === lv.w && x.no === lv.no - 1) : LEVELS[key][i - 2];
  store.set('last', { k: key, i });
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
  if (G.sbx || G.lv.endless) return;
  const f = store.get('fails', {}); f[failKey()] = (f[failKey()] || 0) + 1; store.set('fails', f);
  if (f[failKey()] === HINT_AFTER && !G.resShown) toast('Открылась подсказка — кнопка «i» в мастерской', 3600);
}
function clearFails() { const f = store.get('fails', {}); if (f[failKey()]) { delete f[failKey()]; store.set('fails', f); } }
// бросили заезд на полпути (в «Водителе» застрявшая машинка сама не проигрывает) — тоже неудача
function quitRun() { if (G.phase === 'run' && G.S && G.S.state === 'run' && G.S.t > 4) addFail(); }
const hintOpen = () => !G.sbx && failsOf() >= HINT_AFTER;
function hintParts() {
  const lv = G.lv, ids = lv.all.filter((t) => lv.ref.m.parts.some((q) => q.t === t));
  const pads = lv.mode === 'drive' ? PADS.filter((p) => ids.some((t) => p.t.includes(t)) && (p.k !== 'pop' || lv.w === 2)) : [];
  return `<h4>Что пригодится</h4><div class="hintp">${ids.map((t) => `<span><canvas width="150" height="150" data-ico="${t}"></canvas>${PARTS[t].name}</span>`).join('')}</div>
    <p class="muted">Из этих деталей уровень проходится на три звезды${pads.length ? '. По дороге жмите: ' + pads.map((p) => `«${p.n}»`).join(', ') : ''}. Как их соединить — решать вам.</p>`;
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
const whyTip = (S) => (S.mode === 'auto' && WHY_AUTO[S.why]) || WHY_TIP[S.why] || '';

function gameStart(o) {
  G = Object.assign({ undo: [], tool: o.parts[0], phase: 'build', S: null, pend: null, drag: null, preview: false, inp: { gas: 0, gad: false, fan: false, drop: false, pop: false }, acc: 0, last: 0, raf: 0, dirty: true, t0: performance.now() }, o);
  show('game');
  buildPalette();
  setPhase('build');
  const seen = store.get('seen', {});
  const sk = G.sbx ? null : seenKey(G.lv);
  hideNote();
  resize();
  // облёт трассы от финиша к старту; подсказка уровня — после него
  const flying = flyStart();
  if (sk && !seen[sk] && (G.lv.hint || G.lv.nw)) { if (flying) G.noteAfter = true; else showNote(); }
  loop();
}
function gameStop() { if (G) { cancelAnimationFrame(G.raf); G = null; sndStop(); } themeFor(1); }

// ---------- шапка, палитра, подвал ----------
function partsLine() {
  if (G.sbx) return 'Деталей: ' + mCount(G.m);
  return taskTxt(G.lv);
}
// счётчик деталей для второй звезды: «6 из 7», звезда гаснет, если деталей больше
function updCount() {
  const el = $('#gCount'); if (!el || G.sbx) return;
  const n = mCount(G.m), ok = n <= G.lv.lim;
  el.classList.toggle('over', !ok);
  el.innerHTML = `${starSvg(ok)}<span><b>${n}</b> из ${G.lv.lim}<small>${ok ? 'деталей — звезда ваша' : 'много деталей — без звезды'}</small></span>`;
  el.setAttribute('aria-label', `Деталей ${n} из ${G.lv.lim}`);
}
function setPhase(ph) {
  if (ph !== 'build' && G.fly) { G.noteAfter = false; flyEnd(); }
  G.phase = ph;
  const build = ph === 'build';
  $('#game').dataset.phase = ph;
  $('#gTitle').textContent = G.sbx ? 'Песочница · ' + G.trackName : G.lv.endless ? `${G.lv.n} · ${WORLDS[G.lv.w - 1].name}` : `${G.lv.no || G.lv.i}. ${G.lv.n}`;
  $('#gTask').textContent = partsLine();
  const tools = build
    ? `${!G.sbx && G.lv.endless ? '' : '<button type="button" class="ib" data-g="preview" aria-label="Вся трасса" title="Вся трасса">' + ICO.eye + '</button>'}
       <button type="button" class="ib" data-g="undo" aria-label="Отменить" title="Отменить">${ICO.undo}</button>
       <button type="button" class="ib" data-g="clear" aria-label="Очистить" title="Очистить">${ICO.trash}</button>
       ${G.sbx ? `<button type="button" class="ib" data-g="save" aria-label="Сохранить машинку" title="Сохранить машинку">${ICO.save}</button>` : `<button type="button" class="ib" data-g="info" aria-label="Задание и детали" title="Задание и детали">${ICO.info}</button>`}`
    : `${!G.sbx && G.lv.cps && !G.lv.endless ? `<button type="button" class="ib" data-g="cp" id="gCp" aria-label="К последнему флажку" title="К последнему флажку"${G.S && G.S.cp >= 0 ? '' : ' hidden'}>${ICO.flag}</button>` : ''}<button type="button" class="ib" data-g="again" aria-label="Заново" title="Заново">${ICO.redo}</button>`;
  $('#gTools').innerHTML = tools;
  $('#gBack').setAttribute('aria-label', build ? 'Назад' : 'В мастерскую');
  $('#gBack').innerHTML = build ? ICO.back : ICO.wrench;
  $('#pal').hidden = !build;
  const foot = $('#gFoot');
  if (build) { foot.innerHTML = `${G.sbx || G.lv.trial ? '' : '<div class="pcount" id="gCount" role="status"></div>'}<button type="button" class="go" data-g="go">${ICO.play}<span>Пуск</span></button>`; updCount(); }
  else if (G.mode === 'auto') foot.innerHTML = '<div class="autolbl">Автопилот</div>';
  else {
    // кнопки штучек — только для тех, что есть на машинке
    const has = (...t) => G.m.parts.some((q) => t.includes(q.t));
    const pads = PADS.filter((p) => has(...p.t) && (p.k !== 'pop' || G.sbx || G.lv.w === 2));
    foot.innerHTML = `<div class="ctl l"><button type="button" class="pad" data-pad="back" aria-label="Назад"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button></div>
      <div class="ctl r">${pads.length ? `<div class="gads n${pads.length}">${pads.map((p) => `<button type="button" class="pad gp ${p.k}" data-pad="${p.k}" aria-label="${p.n}" title="${p.n}"><svg viewBox="0 0 24 24">${p.svg}</svg></button>`).join('')}</div>` : ''}
      <button type="button" class="pad gas" data-pad="gas" aria-label="Газ"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>`;
    bindPads();
  }
  $('#gRes').hidden = true;
  if (!build) hideNote();
  G.dirty = true;
}
function buildPalette() {
  const ids = G.parts.slice();
  const items = ids.map((t) => ({ t, n: PARTS[t].name }));
  items.push({ t: 'cab', n: 'Кабина' }, { t: 'erase', n: 'Ластик' });
  $('#pal').innerHTML = items.map((it) => `<button type="button" class="pi${G.tool === it.t ? ' on' : ''}${G.lv && G.lv.nw === it.t ? ' new' : ''}" data-tool="${it.t}"><canvas width="150" height="150" data-ico="${it.t}"></canvas><span>${it.n}</span></button>`).join('');
  $('#pal').querySelectorAll('canvas[data-ico]').forEach(drawIcon);
}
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
  else if (t === 'cab') { c.save(); c.scale(1.75, 1.75); drawCab(c, -0.52, -0.5); c.restore(); }
  else if (t === 'erase') {
    c.save(); c.rotate(-0.6);
    rrect(c, -0.55, -0.25, 1.1, 0.5, 0.1); c.fillStyle = '#E8A0A0'; c.fill(); c.strokeStyle = '#B46A6A'; c.lineWidth = 0.05; c.stroke();
    rrect(c, -0.55, -0.25, 0.45, 0.5, 0.1); c.fillStyle = '#5FA8D3'; c.fill(); c.stroke();
    c.restore();
  }
}
function selectTool(t) {
  G.tool = t; G.pend = null;
  $('#pal').querySelectorAll('.pi').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
  const about = t === 'cab' ? 'Нажмите на клетку — кабина переедет туда.' : t === 'erase' ? 'Нажмите на деталь (или ведите пальцем) — она исчезнет.' : PARTS[t].about;
  toast(about, 2600);
  G.dirty = true;
}
$('#pal').addEventListener('click', (e) => { const b = e.target.closest('[data-tool]'); if (b) { sndUnlock(); selectTool(b.dataset.tool); } });

// подсказка уровня / новая деталь
function showNote() {
  const lv = G.lv, el = $('#gNote');
  const nw = lv.nw ? `<p><b>Новая деталь — ${PARTS[lv.nw].name}.</b> ${PARTS[lv.nw].about}</p>` : '';
  el.innerHTML = `${nw}${lv.hint ? `<p>${esc(lv.hint)}</p>` : ''}<button type="button" class="btn sm" data-g="note">Понятно</button>`;
  el.hidden = false;
}
function hideNote() { $('#gNote').hidden = true; }

// ---------- действия ----------
function remember() { G.undo.push(JSON.stringify(G.m)); if (G.undo.length > 60) G.undo.shift(); }
function saved() {
  const k = machineKey(G);
  if (k) store.set(k, G.m); else sandboxSaveCur();
  $('#gTask').textContent = partsLine();
  updCount();
  G.dirty = true;
}
$('#game').addEventListener('click', (e) => {
  const b = e.target.closest('[data-g]'); if (!b || !G) return;
  sndUnlock();
  const a = b.dataset.g;
  if (a === 'go') runStart();
  else if (a === 'again') { quitRun(); runStart(); }
  else if (a === 'cp') { if (G.S && G.S.cp >= 0 && G.S.state !== 'win' && G.S.state !== 'won') runStart(G.S.cp); }
  else if (a === 'hint') showHint();
  else if (a === 'build') setPhase('build');
  else if (a === 'next') { const i = G.lv.i + 1, tn = G.lv.trial && trialNext(G.lv); if (tn) openLevel('trial', tn.i); else if (G.lv.trial) renderTrials(['trial', G.lv.i]); else if (LEVELS[G.wk][i - 1]) openLevel(G.wk, i); else { const k = G.wk; renderWorlds(keyMode(k)); toast(`Мир «${WORLDS[keyWorld(k) - 1].name}» пройден!`, 3000); } }
  else if (a === 'note') { const seen = store.get('seen', {}); seen[seenKey(G.lv)] = 1; store.set('seen', seen); hideNote(); }
  else if (a === 'preview') { flyEnd(); G.preview = !G.preview; b.classList.toggle('on', G.preview); if (G.preview && longTrack()) { G.pvx = null; toast('Ведите пальцем, чтобы посмотреть трассу', 2200); } G.dirty = true; }
  else if (a === 'undo') { if (!G.undo.length) { toast('Отменять нечего'); return; } G.m = JSON.parse(G.undo.pop()); sfx('del'); saved(); }
  else if (a === 'clear') {
    if (!G.m.parts.length) { toast('Сетка и так пустая'); return; }
    if (b.dataset.armed) { remember(); G.m.parts = []; sfx('del'); saved(); delete b.dataset.armed; b.classList.remove('warn'); toast('Очищено — «Отменить» вернёт'); }
    else { b.dataset.armed = '1'; b.classList.add('warn'); toast('Нажмите ещё раз, чтобы убрать все детали'); setTimeout(() => { delete b.dataset.armed; b.classList.remove('warn'); }, 2500); }
  }
  else if (a === 'info') showInfo();
  else if (a === 'save') sandboxSaveDialog();
});
$('#gBack').addEventListener('click', () => {
  if (!G) return;
  if (G.phase === 'run') { quitRun(); setPhase('build'); return; }
  if (G.sbx) renderSandbox(); else if (G.lv.trial) renderTrials([G.lv.key, G.lv.i]); else renderLevels(G.wk, G.lv.i);
});
function showInfo() {
  const lv = G.lv;
  const rows = lv.endless ? [`<li>${ICO.road} Проехать как можно дальше</li>`] : lv.trial ? [`<li>${starSvg(true)} ${taskTxt(lv)}</li>`, `<li>${starSvg(true)} Без продолжения с флажков</li>`, `<li>${starSvg(true)} Быстрее ${lv.limT} с</li>`] : [`<li>${starSvg(true)} ${taskTxt(lv)}</li>`, `<li>${starSvg(true)} Не больше ${lv.lim} деталей (кабина не считается)</li>`, `<li>${starSvg(true)} Собрать звёздочку на трассе</li>`];
  sheet(`<h3>${lv.endless ? '' : (lv.no || lv.i) + '. '}${esc(lv.n)}</h3>
    <p class="muted">${G.mode === 'auto' ? autoTxt(lv) : 'Водитель: «Газ» — вперёд, стрелка влево — назад, молния — ракеты.' + (lv.w === 2 ? ' У вентиляторов, крюков, шаров и лебёдки — свои кнопки: вентиляторы и винты работают, пока держите, «Сброс» отпускает один ящик, «Шары» лопают один шар, «Лебёдка» тянет к якорю, пока держите.' : lv.w === 3 ? ' У двигателей, крюков и лебёдки — свои кнопки: двигатели работают, пока держите и есть топливо, «Сброс» отпускает один ящик, «Лебёдка» тянет к якорю, пока держите. На Луне жёсткий удар разбивает машинку — нужна подвеска.' : lv.w === 4 ? ' «Серво» поворачивает стрелу или кузов, пока держите, отпустили — возвращает. «Сброс» отпускает ящик с крюка. Датчики работают сами: пока датчик сработал, включены серво и ракеты.' : lv.w === 5 ? ' «Магнит» — пока держите, магниты липнут к синей стали (заряд — от батарей), «Поршни» выдвигаются, пока держите, «Сброс» открывает клешню. Колёса, которые едут по потолку, крутите обратным мотором (нажмите на мотор ещё раз).' : '')}</p>
    <ul class="goals">${rows.join('')}</ul>
    ${lv.trial ? `<p class="muted">${lv.endless ? 'Время даётся на каждый участок, и чем дальше, тем его меньше.' : 'Проиграли — можно продолжить с последнего флажка. Часы при этом идут дальше.'} У флажка ракеты, баки и батареи снова полные.</p>` : ''}
    ${lv.hint ? `<p>${esc(lv.hint)}</p>` : ''}${hintOpen() ? hintParts() : ''}
    <h4>Детали</h4><ul class="plist">${G.parts.map((t) => `<li><b>${PARTS[t].name}.</b> ${PARTS[t].about}</li>`).join('')}</ul>
    <div class="sh-btns"><button type="button" class="btn" data-act="close">Понятно</button></div>`);
  $('#sheet').querySelectorAll('canvas[data-ico]').forEach(drawIcon);
}

function autoTxt(lv) {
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
  sfx('go');
  const on = Number.isInteger(cp), was = G.S, t0 = on ? (was.t0 || 0) + (was.state === 'run' ? was.t : was.endT) : 0;
  if (!G.sbx && G.lv.endless) { G.lv = endlessLv(G.lv.w, newSeed()); G.tr = null; }   // бесконечная трасса каждый раз новая
  G.S = simCreate(G.sbx ? G.sbxLv : G.lv, G.m, G.sbx ? 'drive' : G.mode, on ? { cp } : null);
  G.S.t0 = t0;
  const gh = !G.sbx && !on && !G.lv.endless;
  G.ghost = gh && ghostOn() ? ghostGet(G.wk, G.lv.i) : null;
  if (gh) ghostRecStart(G.S);
  G.acc = 0; G.inp = { gas: 0, gad: false, fan: false, drop: false, pop: false, winch: false, jet: false, servo: false, mag: false, pist: false }; G.resShown = false;
  G.cam = null;
  setPhase('run');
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
function bindPads() {
  $('#gFoot').querySelectorAll('[data-pad]').forEach((b) => {
    const k = b.dataset.pad;
    const set = (on) => {
      b.classList.toggle('on', on);
      if (k === 'gas') G.inp.gas = on ? 1 : (G.inp.gas === 1 ? 0 : G.inp.gas);
      else if (k === 'back') G.inp.gas = on ? -1 : (G.inp.gas === -1 ? 0 : G.inp.gas);
      else G.inp[k] = on;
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
  if (G.phase !== 'run') return;
  KEYS[e.key] = 1; keyInput();
  if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
  if (e.key === 'r' || e.key === 'к') { quitRun(); runStart(); return; }
  if (e.key === 'Escape') { quitRun(); setPhase('build'); }
});
document.addEventListener('keyup', (e) => { delete KEYS[e.key]; if (G && G.phase === 'run') keyInput(); });
function keyInput() {
  if (G.mode === 'auto' && !G.sbx) return;
  const r = KEYS.ArrowRight || KEYS.d || KEYS['в'], l = KEYS.ArrowLeft || KEYS.a || KEYS['ф'];
  G.inp.gas = r ? 1 : l ? -1 : 0;
  G.inp.gad = !!(KEYS[' '] || KEYS.ArrowUp || KEYS.w || KEYS['ц']);
  G.inp.fan = !!(KEYS.f || KEYS['а']); G.inp.drop = !!(KEYS.x || KEYS['ч']); G.inp.pop = !!(KEYS.c || KEYS['с']); G.inp.winch = !!(KEYS.v || KEYS['м']); G.inp.jet = !!(KEYS.e || KEYS['у']); G.inp.servo = !!(KEYS.q || KEYS['й']); G.inp.mag = !!(KEYS.m || KEYS['ь']); G.inp.pist = !!(KEYS.g || KEYS['п']);
}
function showResult() {
  const S = G.S, won = S.state === 'won';
  G.resShown = true;
  const el = $('#gRes');
  if (G.sbx) {
    el.innerHTML = `<div class="rc"><h3>${won ? 'Финиш!' : esc(S.why)}</h3><p class="muted">${won ? 'Время: ' + S.endT.toFixed(1) + ' с' : 'Попробуйте ещё раз или переделайте машинку'}</p>
      <div class="rbtns"><button type="button" class="btn ghost" data-g="build">${ICO.wrench} Собрать</button><button type="button" class="btn" data-g="again">Ещё раз</button></div></div>`;
    el.hidden = false; return;
  }
  if (G.lv.endless) { showRun(S, el); return; }
  const st = simStars(S), tl = G.lv.trial;
  const fresh = won ? saveStars(G.wk, G.lv.i, st) : [0, 0, 0];
  const gr = won && !(tl && S.cpFrom >= 0) ? ghostSave(G.wk, G.lv.i, S, G.m) : null;
  const best = starsOf(G.wk, G.lv.i);
  if (won) clearFails(); else addFail();
  const tip = won ? '' : whyTip(S);
  const row = (ok, txt) => `<li class="${ok ? 'ok' : 'no'}">${starSvg(ok)}<span>${txt}</span></li>`;
  const n = mCount(G.m);
  const hasNext = tl ? !!trialNext(G.lv) : !!LEVELS[G.wk][G.lv.i];
  el.innerHTML = `<div class="rc">
    <h3>${won ? (tl ? 'Испытание пройдено!' : 'Уровень пройден!') : esc(S.why)}</h3>${tip ? `
    <p class="tip">${tip}</p>` : ''}
    <ul class="goals">${row(st.goal, taskTxt(G.lv))}${tl ? row(st.budget, 'Без продолжения с флажков') + row(st.pick, `Быстрее ${G.lv.limT} с${won ? ` (у вас ${(S.t0 + S.endT).toFixed(1)})` : ''}`) : row(st.budget, `Не больше ${G.lv.lim} деталей (у вас ${n})`) + row(st.pick, 'Звёздочка на трассе')}</ul>
    ${won && best.some((v, k) => v && !st[['goal', 'budget', 'pick'][k]]) ? `<p class="muted">Всего${tl ? '' : ' на уровне'}: ${best.reduce((a, b) => a + b, 0)} из 3</p>` : ''}
    ${fresh.some(Boolean) && best.every(Boolean) ? '<p class="muted">Все три звезды!</p>' : ''}
    ${gr ? `<p class="rtime">Время ${S.endT.toFixed(1)} с${gr.rec && gr.prev !== null ? ' — новый рекорд!' : !gr.rec ? ` · лучшее ${gr.best.toFixed(1)} с` : ''}</p>` : ''}
    <div class="rbtns"><button type="button" class="btn ghost" data-g="build">${ICO.wrench} Собрать</button><button type="button" class="btn ghost" data-g="again">${!won && tl ? 'Сначала' : 'Ещё раз'}</button>
    ${!won && tl && S.cp >= 0 ? '<button type="button" class="btn" data-g="cp">С флажка</button>' : ''}${won ? `<button type="button" class="btn" data-g="next">${hasNext ? 'Дальше' : tl ? 'К списку' : 'К мирам'}</button>` : hintOpen() ? '<button type="button" class="btn" data-g="hint">Подсказка</button>' : ''}</div></div>`;
  el.hidden = false;
}
// бесконечная трасса: сколько проехали и рекорд
const runMeters = (S) => Math.max(0, Math.floor(S.best - S.startX));
function showRun(S, el) {
  const m = runMeters(S), won = S.state === 'won', old = saveRun(G.lv.w, m), tip = won || S.why === 'Время вышло' ? '' : whyTip(S);
  el.innerHTML = `<div class="rc"><h3 class="rmet">${m} м</h3>
    <p>${won ? 'Вся трасса пройдена — дальше дороги нет!' : esc(S.why)}</p>${tip ? `<p class="tip">${tip}</p>` : ''}
    <p class="rtime">${old === null ? `Рекорд — ${runBest(G.lv.w)} м` : old ? `Новый рекорд! Прежний — ${old} м` : 'Первый рекорд!'}</p>
    <div class="rbtns"><button type="button" class="btn ghost" data-g="build">${ICO.wrench} Собрать</button><button type="button" class="btn" data-g="again">Ещё раз</button></div></div>`;
  el.hidden = false;
}
