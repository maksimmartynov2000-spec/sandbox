// ===================== Интерфейс =====================
const $ = (s, el) => (el || document).querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const UI = { view: 'home', mode: null, lv: null, g: null, sheet: false, touchAt: 0 };

const ICO = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" class="f"/></svg>',
  wrench: '<svg viewBox="0 0 24 24"><path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5"/><path d="M14.5 6.5L17 4l3 3-2.5 2.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  flag: '<svg viewBox="0 0 24 24"><path d="M6 21V4"/><path d="M6 4h12l-3 4 3 4H6z" class="f"/></svg>',
  road: '<svg viewBox="0 0 24 24"><path d="M12 12c-2-3-3.6-4.2-5.5-4.2a4.2 4.2 0 0 0 0 8.4C8.4 16.2 10 15 12 12s3.6-4.2 5.5-4.2a4.2 4.2 0 0 1 0 8.4C15.6 16.2 14 15 12 12z"/></svg>',
  pencil: '<svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg>'
};
const starSvg = (on) => `<svg class="st${on ? ' on' : ''}" viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>`;
const MODES = {
  drive: { name: 'Водитель' },
  auto: { name: 'Автопилот' },
  trial: { name: 'Испытания' }
};
const TASK_TXT = { flag: 'Доехать до флага', cargo: 'Довезти груз за флаг', target: 'Сбить мишень', time: 'Доехать до флага', tow: 'Довезти прицеп за флаг', dump: 'Высыпать груз в бункер', bring: 'Довезти колбу за флаг' };
const LOAD_TXT = { glass: 'Довезти стекло за флаг', ball: 'Довезти мяч за флаг' };
function taskTxt(lv) {
  if (lv.endless) return 'Проехать как можно дальше';
  if (lv.task === 'tow') {
    const n = (lv.trailer && lv.trailer.cargo) || 0, what = { glass: 'стеклом', ball: 'мячом' }[lv.load] || (n > 1 ? 'ящиками' : 'ящиком');
    return (lv.trailer && lv.trailer.heavy ? 'Довезти тяжёлый прицеп' : 'Довезти прицеп') + (n ? (what === 'стеклом' ? ' со ' : ' с ') + what : '') + ' за флаг' + (lv.time ? ` за ${lv.time} с` : '');
  }
  if (lv.task === 'dump') { const n = (lv.cargo || []).length, b = buildTrack(lv.tr).hoppers.length; return lv.fill ? 'Сбросить по ящику в каждый бункер' + (lv.time ? ` за ${lv.time} с` : '') : (n > 1 ? `Высыпать ${n === 2 ? 'оба' : 'все'} ящика` : 'Высыпать груз') + (b > 1 ? ' в бункеры' : ' в бункер') + (lv.time ? ` за ${lv.time} с` : ''); }
  if (lv.task === 'drop') return (lv.drops > 1 ? `Сбросить ящики в корзину (${lv.drops})` : 'Сбросить ящик в корзину');
  if (lv.task === 'land') return 'Сесть на площадку';
  if (lv.task === 'collect') { const n = buildTrack(lv.tr).gems.length; const X = WX[lv.w], q = X ? X.words.collect : ['Взять образец', 'Собрать образцы']; return (n > 1 ? `${q[1]} (${n})` : q[0]) + ' и доехать до флага' + (lv.time ? ` за ${lv.time} с` : ''); }
  if (lv.time && WX[lv.w] && WX[lv.w].words[lv.task]) return `${WX[lv.w].words[lv.task]} за ${lv.time} с`;
  if (lv.task === 'time') return `Доехать до флага за ${lv.time} с`;
  if (lv.task === 'bring') { const n = buildTrack(lv.tr).items.length; return (n > 1 ? `Довезти все ${WX[lv.w] ? WX[lv.w].words.items : 'колбы'} (${n}) за флаг` : (WX[lv.w] && WX[lv.w].words.bring) || TASK_TXT.bring) + (lv.time ? ` за ${lv.time} с` : ''); }
  if (lv.task === 'cargo') return (LOAD_TXT[lv.load] || TASK_TXT.cargo) + (lv.cargo && lv.cargo.length > 1 ? ' (все)' : '');
  if (lv.task === 'target' && Array.isArray(lv.target) && lv.target.length > 1) return `Сбить все мишени (${lv.target.length})`;
  return (WX[lv.w] && WX[lv.w].words[lv.task]) || TASK_TXT[lv.task];
}

let toastTm = 0;
function toast(text, ms) {
  const el = $('#toast'); el.textContent = text; el.hidden = false;
  requestAnimationFrame(() => el.classList.add('on'));
  clearTimeout(toastTm); toastTm = setTimeout(() => { el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 250); }, ms || 2000);
}
function sheet(html, onClick) {
  const sh = $('#sheet'), veil = $('#veil');
  sh.innerHTML = html; sh.hidden = false; veil.hidden = false; UI.sheet = true;
  sh.onclick = (e) => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'close') closeSheet(); else if (onClick) onClick(b.dataset.act, b); };
  veil.onclick = closeSheet;
}
function closeSheet() { $('#sheet').hidden = true; $('#veil').hidden = true; UI.sheet = false; }

// ---------- экраны меню ----------
function show(view) {
  UI.view = view;
  const game = view === 'game';
  $('#game').hidden = !game; $('#app').hidden = game;
  document.body.classList.toggle('in-game', game);
  if (!game) { gameStop(); window.scrollTo(0, 0); }
}
function logoSvg() {
  return `<svg class="logo" viewBox="0 0 120 120" aria-hidden="true"><rect x="10" y="10" width="100" height="100" rx="24" fill="#F2B630" stroke="#C68E17" stroke-width="4"/>
  <path d="M60 24l31 18v36L60 96 29 78V42z" fill="#C5CAD1" stroke="#7D848E" stroke-width="3.5" stroke-linejoin="round"/>
  <circle cx="48" cy="56" r="7" fill="#fff"/><circle cx="72" cy="56" r="7" fill="#fff"/><circle cx="49.5" cy="56.5" r="4" fill="#2B2D31"/><circle cx="73.5" cy="56.5" r="4" fill="#2B2D31"/>
  <path d="M50 72q10 7 20 0" fill="none" stroke="#2B2D31" stroke-width="3.5" stroke-linecap="round"/></svg>`;
}
function renderHome() {
  show('home');
  const card = (mode) => {
    const ks = WORLDS.map((W) => wkey(mode, W.w)), n = ks.reduce((a, k) => a + LEVELS[k].length, 0), st = ks.reduce((a, k) => a + starTotal(k), 0);   // все миры
    return `<button type="button" class="mcard" data-act="mode" data-m="${mode}">
      <span class="mc-ico">${mode === 'drive' ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 14v6.5M10 12.5l-6.5 2M14 12.5l6.5 2"/></svg>' : '<svg viewBox="0 0 24 24"><rect x="5" y="8" width="14" height="10" rx="3"/><path d="M12 8V4.5M9 4.5h6"/><circle cx="9.5" cy="13" r="1.3" class="f"/><circle cx="14.5" cy="13" r="1.3" class="f"/></svg>'}</span>
      <span class="mc-t"><b>${MODES[mode].name}</b></span>
      <span class="mc-s">${starSvg(true)}<b>${st}</b><small>из ${n * 3}</small></span></button>`;
  };
  $('#app').innerHTML = `<div class="home">
    <header class="hbar"><button type="button" class="svb" data-act="save">${ICO.save}<span>${saveEmpty() ? 'Загрузить' : 'Сохранить'} прогресс</span>${saveBadge()}</button><button type="button" class="ib" data-act="settings" aria-label="Настройки">${ICO.gear}</button></header>
    <div class="hero">${logoSvg()}<h1>Sandbox</h1><p>Собери машинку из деталей — и вперёд</p></div>
    ${contBtn()}
    <div class="mcards">${card('drive')}${card('auto')}
      <button type="button" class="mcard" data-act="trials"><span class="mc-ico">${ICO.flag}</span><span class="mc-t"><b>Испытания</b></span>
        <span class="mc-s">${starSvg(true)}<b>${starTotal('trial')}</b><small>из ${LEVELS.trial.length * 3}</small></span></button>
    </div></div>`;
}
// «Продолжить» — сразу в мастерскую последнего уровня (или следующего, если он пройден)
function contBtn() {
  const r = resumeAt(); if (!r) return '';
  const lv = LEVELS[r.k][r.i - 1];
  return `<button type="button" class="mcard cont" data-act="cont"><span class="mc-ico">${ICO.play}</span>
      <span class="mc-t"><b>Продолжить</b><small>${lv.no || r.i}. ${esc(lv.n)}<br>${MODES[keyMode(r.k)].name} · ${WORLDS[lv.w - 1].name}</small></span></button>`;
}
// выбор мира после режима; у испытаний — такой же экран, со звёздами испытаний
const worldIco = (W) => (WX[W.w] ? `<svg viewBox="0 0 24 24">${WX[W.w].ico}</svg>` : W.w === 5 ? '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7.5 15h9"/></svg>' : W.w === 4 ? '<svg viewBox="0 0 24 24"><path d="M2.5 21V11l5 3V11l5 3V11l5 3V4h4v17z"/><path d="M6 17.5h2M11 17.5h2M16 17.5h2"/></svg>' : W.w === 3 ? '<svg viewBox="0 0 24 24"><path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.4A7 7 0 0 1 15.5 3.5z"/><circle cx="10" cy="14" r="1.3"/><circle cx="13.5" cy="17.5" r="0.9"/></svg>' : W.w === 2 ? '<svg viewBox="0 0 24 24"><path d="M2.5 19.5l6-10 4 6 2.5-3.5 6.5 7.5z"/><path d="M8.5 9.5l1.6 2.6 1.4-1.2"/></svg>' : ICO.wrench);
function renderWorlds(mode, from) {   // from — мир, из списка которого вернулись
  const tl = mode === 'trial';
  if (!tl) UI.base = mode;
  show('worlds');
  const card = (W) => {
    const k = wkey(mode, W.w), n = tl ? trialsOf(W.w).length : LEVELS[k].length;
    return `<button type="button" class="mcard wcard w${W.w}" data-act="${tl ? 'trialw' : 'world'}" data-${tl ? `w="${W.w}"` : `k="${k}"`}>
      <span class="mc-ico">${worldIco(W)}</span>
      <span class="mc-t"><small>Мир ${W.w}</small><b>${W.name}</b><small>${W.sub}</small></span>
      <span class="mc-s">${starSvg(true)}<b>${tl ? trialStars(W.w) : starTotal(k)}</b><small>из ${n * 3}</small></span></button>`;
  };
  $('#app').innerHTML = `<div class="levels">
    <header class="hbar"><button type="button" class="ib" data-act="home" aria-label="Назад">${ICO.back}</button><h2>${MODES[mode].name}</h2>${tl ? `<span class="hs">${starSvg(true)} ${starTotal('trial')}</span>` : '<span></span>'}</header>
    <div class="mcards">${WORLDS.map(card).join('')}</div></div>`;
  scrollIn(from && $('.wcard.w' + from));
}
// показать место в длинном списке, если оно ниже экрана
function scrollIn(el) { const r = el && el.getBoundingClientRect(); if (r && r.bottom > innerHeight - 24) window.scrollTo(0, window.scrollY + r.top - (innerHeight - r.height) / 2); }
// список уровней: четвёрка блоков по 25, в конце каждого — экзамен; at — номер уровня, с которого вернулись
function renderLevels(key, at) {
  const W = keyWorld(key), mode = keyMode(key);
  UI.mode = key; UI.base = mode;
  show('levels');
  const list = LEVELS[key];
  const cur = firstOpen(key);
  let html = '', tiles = '', got = 0;
  for (const lv of list) {
    const open = levelOpen(key, lv.i), st = starsOf(key, lv.i), exam = lv.i % 25 === 0;
    got += st.reduce((a, b) => a + b, 0);
    tiles += `<button type="button" class="lt${open ? '' : ' off'}${st[0] ? ' done' : ''}${lv.i === cur ? ' cur' : ''}" data-act="level" data-i="${lv.i}" aria-label="Уровень ${lv.i}. ${esc(lv.n)}${exam ? ', экзамен' : ''}" title="${esc(lv.n)}" ${open ? '' : 'aria-disabled="true"'}>
      ${exam ? '<svg class="lt-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4"/><path d="M6 4h12l-3 4 3 4H6z" class="f"/></svg>' : ''}<b>${lv.i}</b>${open ? `<span class="lt-s">${st.map((v) => starSvg(v)).join('')}</span>` : `<span class="lt-l">${ICO.lock}</span>`}</button>`;
    if (exam || lv.i === list.length) {
      html += `<section class="lsec"><div class="lsec-h"><span>${lv.i - (lv.i - 1) % 25}–${lv.i}</span><span>${starSvg(true)} ${got} из ${((lv.i - 1) % 25 + 1) * 3}</span></div><div class="lgrid">${tiles}</div></section>`;
      tiles = ''; got = 0;
    }
  }
  $('#app').innerHTML = `<div class="levels">
    <header class="hbar"><button type="button" class="ib" data-act="worlds" data-m="${mode}" data-w="${W}" aria-label="Назад">${ICO.back}</button><h2>${WORLDS[W - 1].name}<small>${MODES[mode].name} · Мир ${W}</small></h2><span class="hs">${starSvg(true)} ${starTotal(key)}</span></header>
    <div class="lsecs">${html}</div></div>`;
  // сразу показать нужное место: уровень, с которого вернулись, или первый непройденный
  scrollIn($(`.lt[data-i="${at || cur || 1}"]`));
}
// испытания мира: длинные трассы, все открыты сразу; в конце — бесконечная трасса с рекордом
// at — [ряд, номер], откуда вернулись
const trialsOf = (w) => LEVELS.trial.filter((lv) => lv.w === w);
const trialStars = (w) => trialsOf(w).reduce((a, lv) => a + starsOf('trial', lv.i).reduce((x, y) => x + y, 0), 0);
function renderTrials(w, at) {
  show('levels');
  const W = WORLDS[w - 1], rec = runBest(w);
  $('#app').innerHTML = `<div class="levels">
    <header class="hbar"><button type="button" class="ib" data-act="trials" data-w="${w}" aria-label="Назад">${ICO.back}</button><h2>${W.name}<small>Испытания · Мир ${w}</small></h2><span class="hs">${starSvg(true)} ${trialStars(w)}</span></header>
    <div class="lsecs"><section class="lsec"><div class="tlist">
      ${trialsOf(w).map((lv) => `<button type="button" class="tr${starsOf('trial', lv.i)[0] ? ' done' : ''}" data-act="trial" data-i="${lv.i}"><b>${lv.no}</b><span class="tr-n">${esc(lv.n)}<small>${lv.len} м</small></span><span class="lt-s">${starsOf('trial', lv.i).map((v) => starSvg(v)).join('')}</span></button>`).join('')}
      <button type="button" class="tr end" data-act="endless" data-w="${w}"><b>${ICO.road}</b><span class="tr-n">Бесконечная трасса</span>${rec ? `<span class="tr-r"><small>рекорд</small>${rec} м</span>` : ''}</button></div></section></div></div>`;
  scrollIn(at && $(at[0] === 'endless' ? '.tr.end' : `.tr[data-i="${at[1]}"]`));
}
function renderSettings() {
  const th = store.get('theme', 'auto');
  sheet(`<h3>Настройки</h3>
    <div class="set-row"><span>Тема</span><div class="seg">${[['auto', 'Как в системе'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(([k, t]) => `<button type="button" data-act="theme" data-v="${k}" aria-pressed="${th === k}">${t}</button>`).join('')}</div></div>
    <div class="set-row"><span>Звук</span><div class="seg">${[['1', 'Включён'], ['0', 'Выключен']].map(([k, t]) => `<button type="button" data-act="sound" data-v="${k}" aria-pressed="${String(SND.on ? '1' : '0') === k}">${t}</button>`).join('')}</div></div>
    <div class="set-row"><span>Призрак лучшего заезда</span><div class="seg">${[['1', 'Показывать'], ['0', 'Нет']].map(([k, t]) => `<button type="button" data-act="ghost" data-v="${k}" aria-pressed="${(ghostOn() ? '1' : '0') === k}">${t}</button>`).join('')}</div></div>
    <div class="set-row"><span>Прогресс</span><div class="set-b"><button type="button" class="btn ghost sm" data-act="save">Сохранить или загрузить</button><button type="button" class="btn ghost sm danger" data-act="reset">Сбросить звёзды</button></div></div>
    <p class="ver">Версия ${esc(VER || '—')}</p>
    <div class="sh-btns"><button type="button" class="btn" data-act="close">Готово</button></div>`, (act, b) => {
    if (act === 'theme') { store.set('theme', b.dataset.v); applyTheme(b.dataset.v); renderSettings(); }
    else if (act === 'sound') { SND.on = b.dataset.v === '1'; store.set('sound', SND.on); if (!SND.on) sndStop(); renderSettings(); }
    else if (act === 'ghost') { store.set('ghost', b.dataset.v === '1'); renderSettings(); }
    else if (act === 'save') renderSave();
    else if (act === 'reset') {
      if (b.dataset.armed) { store.set('prog', Object.fromEntries(PROG_KEYS.map((k) => [k, {}]))); store.del('endless'); ghostClearAll(); closeSheet(); toast('Звёзды сброшены'); if (UI.view === 'home') renderHome(); }
      else { b.dataset.armed = '1'; b.textContent = 'Точно? Нажмите ещё раз'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Сбросить звёзды'; } }, 3000); }
    }
  });
}

// копия прогресса: код со звёздами — скопировать и вставить на другом устройстве
function renderCode() {
  let rd = null;
  sheet(`<h3>Код со звёздами</h3>
    <p class="muted">Короткий код — только звёзды, без машинок. Его удобно хранить в «Заметках» или отправить сообщением.</p>
    <textarea class="code" id="codeOut" readonly rows="2" aria-label="Код прогресса">${progCode()}</textarea>
    <button type="button" class="btn wide" data-act="copy">Скопировать код</button>
    <h4>Загрузить</h4>
    <textarea class="code" id="codeIn" rows="2" placeholder="Вставьте код сюда" aria-label="Вставьте код" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>
    <p class="muted" id="codeMsg" role="status">Звёзды только добавятся, ничего не сотрётся.</p>
    <div class="sh-btns"><button type="button" class="btn ghost" data-act="back">Назад</button><button type="button" class="btn" data-act="load" disabled>Загрузить</button></div>`, (act) => {
    if (act === 'back') renderSave();
    else if (act === 'copy') {
      const el = $('#codeOut'), done = () => toast('Код скопирован');
      const old = () => { el.focus(); el.setSelectionRange(0, el.value.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* не вышло */ } if (ok) done(); else toast('Выделите код и скопируйте вручную'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.value).then(done, old); else old();
    }
    else if (act === 'load' && rd && rd.add) {
      const r = progRead($('#codeIn').value); if (!r) return;
      store.set('prog', r.prog); closeSheet(); toast(`Добавлено звёзд: ${r.add}`, 3000);
      if (UI.view === 'home') renderHome();
    }
  });
  $('#codeIn').addEventListener('input', (e) => {
    const v = e.target.value.trim(); rd = v ? progRead(v) : null;
    $('#codeMsg').textContent = !v ? 'Звёзды только добавятся, ничего не сотрётся.' : !rd ? 'Это не код Sandbox или он скопирован не целиком.' : rd.add ? `Добавится звёзд: ${rd.add}. Ничего не сотрётся.` : 'Все звёзды из этого кода у вас уже есть.';
    $('#sheet [data-act="load"]').disabled = !(rd && rd.add);
  });
}

$('#app').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  sndUnlock();
  const a = b.dataset.act;
  if (a === 'mode' || a === 'worlds') renderWorlds(b.dataset.m, b.dataset.w);
  else if (a === 'world') renderLevels(b.dataset.k);
  else if (a === 'cont') { const r = resumeAt(); if (r) openLevel(r.k, r.i); }
  else if (a === 'home') renderHome();
  else if (a === 'settings') renderSettings();
  else if (a === 'save') renderSave();
  else if (a === 'level') { if (b.classList.contains('off')) { toast('Сначала пройдите уровень ' + (+b.dataset.i - 1)); return; } openLevel(UI.mode, +b.dataset.i); }
  else if (a === 'trials') renderWorlds('trial', b.dataset.w);
  else if (a === 'trialw') renderTrials(+b.dataset.w);
  else if (a === 'trial') openLevel('trial', +b.dataset.i);
  else if (a === 'endless') openEndless(+b.dataset.w);
});
