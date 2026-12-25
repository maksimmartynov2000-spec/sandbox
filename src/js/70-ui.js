// ===================== Интерфейс =====================
const $ = (s, el) => (el || document).querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const UI = { view: 'home', mode: null, lv: null, g: null, sheet: false, nav: ['home'], still: false };   // nav — где мы: экран и его параметры, чтобы вернуться после обновления

const ICO = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
  redo2: '<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.2" class="f"/><rect x="14" y="5" width="4" height="14" rx="1.2" class="f"/></svg>',
  garage: '<svg viewBox="0 0 24 24"><path d="M3 20V9.5L12 4l9 5.5V20"/><path d="M7 20v-7.5h10V20M7 16h10"/></svg>',
  medal: '<svg viewBox="0 0 24 24"><path d="M8 3l2.5 6M16 3l-2.5 6"/><circle cx="12" cy="15" r="6"/><path d="M12 12.2l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" class="f"/></svg>',
  vol: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  cloud: '<svg viewBox="0 0 24 24"><path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.02A4 4 0 0 1 17.5 18.5z"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" class="f"/></svg>',
  wrench: '<svg viewBox="0 0 24 24"><path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5"/><path d="M14.5 6.5L17 4l3 3-2.5 2.5"/></svg>',
  skip: '<svg viewBox="0 0 24 24"><path d="M5 6l6 6-6 6M12 6l6 6-6 6"/></svg>',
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
  if (lv.task === 'cargo' || (lv.task === 'flag' && lv.load)) return (LOAD_TXT[lv.load] || TASK_TXT.cargo) + (lv.cargo && lv.cargo.length > 1 ? ' (все)' : '');
  if (lv.task === 'target' && Array.isArray(lv.target) && lv.target.length > 1) return `Сбить все мишени (${lv.target.length})`;
  return (WX[lv.w] && WX[lv.w].words[lv.task]) || TASK_TXT[lv.task];
}

let toastTm = 0;
function toastOff() { clearTimeout(toastTm); const el = $('#toast'); el.hidden = true; el.classList.remove('on'); }
function toast(text, ms) {
  const el = $('#toast'); el.textContent = text; el.hidden = false; toastPlace(el);
  requestAnimationFrame(() => el.classList.add('on'));
  clearTimeout(toastTm); toastTm = setTimeout(() => { el.classList.remove('on'); toastTm = setTimeout(() => { el.hidden = true; }, 250); }, ms || 2000);
}
// Надпись не закрывает заголовки, вкладки и кнопки: сначала место под шапкой, потом внизу, потом — где свободно
function toastPlace(el) {
  const root = UI.sheet ? $('#sheet') : UI.view === 'game' ? $('#game') : $('#app'), H = window.innerHeight, W = window.innerWidth, cs = getComputedStyle(document.documentElement);
  const safe = (k) => parseFloat(cs.getPropertyValue(k)) || 0, head = root.querySelector('.gbar, .hbar'), hb = head ? head.getBoundingClientRect().bottom : 0;
  const all = [...root.querySelectorAll('button, a, input, h1, h2, h3, .hbar, .gbar, .pal, .gnote, .pcount, .seg, .gedit, .tabs')].map((q) => [q.getBoundingClientRect(), q.matches('h1, h2, h3, .hbar, .gbar, .pal, .gnote, .pcount, .seg, .seg button, .gedit, .tabs, .btn, .ib, .go, .pad') ? 6 : 1])
    .filter(([r]) => r.width && r.height && r.bottom > 0 && r.top < H);   // карточка списка — не беда, заголовок и кнопка важнее
  // надпись посередине полосы a…b; сколько всего она при этом закрывает
  const put = (a, b) => {
    el.style.maxWidth = b - a < W ? b - a - 16 + 'px' : ''; el.style.left = (a + b) / 2 + 'px';
    const h = el.offsetHeight, w = el.offsetWidth, x0 = (a + b - w) / 2 - 4, x1 = x0 + w + 8, busy = all.filter(([r]) => r.right > x0 && r.left < x1).map(([r, k]) => [r.top - 4, r.bottom + 4, k]);
    const lo = Math.max(hb, safe('--sat')) + 8, hi = H - h - 14 - safe('--sab'), over = (y) => busy.reduce((a, [p, q, k]) => a + k * Math.max(0, Math.min(q, y + h) - Math.max(p, y)), 0);
    const list = [lo, hi]; for (let y = lo + 8; y < hi; y += 8) list.push(y);
    let best = lo, bo = Infinity; for (const y of list) { const o = over(y); if (o < bo) { bo = o; best = y; } if (!o) break; }
    el.style.top = Math.round(Math.max(0, best)) + 'px'; return bo;
  };
  const nt = $('#gNote'), side = UI.view === 'game' && !UI.sheet && !nt.hidden ? nt.getBoundingClientRect().left : 0;
  if (put(0, W) && side > W * 0.4) put($('#pal').getBoundingClientRect().right, side);   // телефон боком, справа — подсказка: место слева от неё
}
// под надписью что-то появилось (подсказка, новое содержимое окна) — ищем ей новое место
function toastAgain() { const el = $('#toast'); if (!el.hidden && el.classList.contains('on')) toastPlace(el); }
function sheet(html, onClick) {
  const sh = $('#sheet'), veil = $('#veil'), was = UI.sheet;
  clearTimeout(shOut); sh.classList.remove('out'); veil.classList.remove('out');
  sh.innerHTML = html; sh.hidden = false; veil.hidden = false; UI.sheet = true; sh.scrollTop = 0;
  if (was) toastAgain(); else toastOff();   // окно открылось — надпись прошлого экрана на него не ложится
  sh.onclick = (e) => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'close') closeSheet(); else if (onClick) onClick(b.dataset.act, b); };
  veil.onclick = closeSheet;
}
// окно закрывается сразу (касания уже проходят к экрану под ним), а гаснет ещё 0,16 с
let shOut = 0;
function closeSheet() {
  const sh = $('#sheet'), veil = $('#veil'), was = UI.sheet; UI.sheet = false; clearTimeout(shOut);
  const end = () => { sh.hidden = veil.hidden = true; sh.classList.remove('out'); veil.classList.remove('out'); };
  if (!was || !moves()) { end(); return; }
  sh.classList.add('out'); veil.classList.add('out'); shOut = setTimeout(end, 160);
}

// ---------- экраны меню ----------
function show(view) {
  if (UI.view !== view) toastOff();   // надпись прошлого экрана на новый не едет
  UI.view = view;
  const game = view === 'game';
  $('#game').hidden = !game; $('#app').hidden = game;
  document.body.classList.toggle('in-game', game);
  $('#app').dataset.view = view;
  homeStop();
  if (!game) { gameStop(); window.scrollTo(0, 0); }
}
// «Продолжить» — сразу в мастерскую последнего уровня (или следующего, если он пройден)
function contBtn() {
  const r = resumeAt(); if (!r) return '';
  const lv = LEVELS[r.k][r.i - 1];
  return `<button type="button" class="mcard cont" data-act="cont"><span class="mc-ico">${ICO.play}</span>
      <span class="mc-t"><b>Продолжить</b><small>${lvNo(lv)}. ${esc(lv.n)}<br>${MODES[keyMode(r.k)].name} · ${WORLDS[lv.w - 1].name}</small></span></button>`;
}
// выбор мира после режима; у испытаний — такой же экран, со звёздами испытаний
const worldIco = (W) => (WX[W.w] ? `<svg viewBox="0 0 24 24">${WX[W.w].ico}</svg>` : W.w === 5 ? '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7.5 15h9"/></svg>' : W.w === 4 ? '<svg viewBox="0 0 24 24"><path d="M2.5 21V11l5 3V11l5 3V11l5 3V4h4v17z"/><path d="M6 17.5h2M11 17.5h2M16 17.5h2"/></svg>' : W.w === 3 ? '<svg viewBox="0 0 24 24"><path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.4A7 7 0 0 1 15.5 3.5z"/><circle cx="10" cy="14" r="1.3"/><circle cx="13.5" cy="17.5" r="0.9"/></svg>' : W.w === 2 ? '<svg viewBox="0 0 24 24"><path d="M2.5 19.5l6-10 4 6 2.5-3.5 6.5 7.5z"/><path d="M8.5 9.5l1.6 2.6 1.4-1.2"/></svg>' : ICO.wrench);
function renderWorlds(mode, from) {   // from — мир, из списка которого вернулись
  const tl = mode === 'trial';
  if (!tl) UI.base = mode;
  show('worlds'); UI.nav = ['worlds', mode];
  const card = (W) => {
    const k = wkey(mode, W.w), n = tl ? trialsOf(W.w).length : LEVELS[k].length, st = tl ? trialStars(W.w) : starTotal(k);
    return `<button type="button" class="mcard wcard w${W.w}" data-act="${tl ? 'trialw' : 'world'}" data-${tl ? `w="${W.w}"` : `k="${k}"`}>
      <span class="wpic"><canvas data-wp="${W.w}" aria-hidden="true"></canvas><span class="mc-ico">${worldIco(W)}</span></span>
      <span class="mc-t"><small>Мир ${W.w}</small><b>${W.name}</b><small>${W.sub}</small>
      <span class="wst">${starSvg(true)}<b>${st}</b> из ${n * 3}</span>${bar(st, n * 3)}</span></button>`;
  };
  $('#app').innerHTML = `<div class="levels">
    <header class="hbar"><button type="button" class="ib" data-act="home" aria-label="Назад">${ICO.back}</button><h2>${MODES[mode].name}</h2>${tl ? `<span class="hs">${starSvg(true)} ${starTotal('trial')}</span>` : '<span></span>'}</header>
    <div class="mcards">${WORLDS.map(card).join('')}</div></div>`;
  scrollIn(from && $('.wcard.w' + from)); drawWpics();
}
// показать место в длинном списке, если оно ниже экрана
function scrollIn(el) { const r = el && el.getBoundingClientRect(); if (r && r.bottom > innerHeight - 24) window.scrollTo(0, window.scrollY + r.top - (innerHeight - r.height) / 2); }
// список уровней: четвёрка блоков по 25, в конце каждого — экзамен; at — номер уровня, с которого вернулись
function renderLevels(key, at) {
  const W = keyWorld(key), mode = keyMode(key);
  UI.mode = key; UI.base = mode;
  show('levels'); UI.nav = ['levels', key];
  const list = LEVELS[key];
  const cur = firstOpen(key), lack = lacking(key).length;
  let html = '', tiles = '', got = 0;
  for (const lv of list) {
    const open = levelOpen(key, lv.i), st = starsOf(key, lv.i), exam = isExam(lv.i), sk = isSkip(key, lv.i);
    got += st.reduce((a, b) => a + b, 0);
    tiles += `<button type="button" class="lt${open ? '' : ' off'}${st[0] ? ' done' : ''}${lv.i === cur ? ' cur' : ''}" data-act="level" data-i="${lv.i}" aria-label="Уровень ${lv.i}. ${esc(lv.n)}${exam ? ', экзамен' : ''}${sk ? ', пропущен' : ''}" title="${esc(lv.n)}" ${open ? '' : 'aria-disabled="true"'}>
      ${exam ? '<svg class="lt-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4"/><path d="M6 4h12l-3 4 3 4H6z" class="f"/></svg>' : ''}${sk ? `<i class="lt-k">${ICO.skip}</i>` : ''}<b>${lv.i}</b>${open ? `<span class="lt-s">${st.map((v) => starSvg(v)).join('')}</span>` : `<span class="lt-l">${ICO.lock}</span>`}</button>`;
    if (exam || lv.i === list.length) {
      html += `<section class="lsec"><div class="lsec-h"><span>${lv.i - (lv.i - 1) % 25}–${lv.i}</span><span>${starSvg(true)} ${got} из ${((lv.i - 1) % 25 + 1) * 3}</span></div><div class="lgrid">${tiles}</div></section>`;
      tiles = ''; got = 0;
    }
  }
  $('#app').innerHTML = `<div class="levels">
    <header class="hbar"><button type="button" class="ib" data-act="worlds" data-m="${mode}" data-w="${W}" aria-label="Назад">${ICO.back}</button><h2>${WORLDS[W - 1].name}<small>${MODES[mode].name} · Мир ${W}</small></h2><span class="hs">${starSvg(true)} ${starTotal(key)}</span>${lack ? `<button type="button" class="btn ghost sm lack" data-act="lack">${starSvg(false)}<span>Где не хватает звёзд</span><b>${lack}</b></button>` : ''}</header>
    <div class="lsecs">${html}</div></div>`;
  // сразу показать нужное место: уровень, с которого вернулись, или первый непройденный
  scrollIn($(`.lt[data-i="${at || cur || 1}"]`));
}
// испытания мира: длинные трассы, все открыты сразу; в конце — бесконечная трасса с рекордом
// at — [ряд, номер], откуда вернулись
const trialsOf = (w) => LEVELS.trial.filter((lv) => lv.w === w);
const trialStars = (w) => trialsOf(w).reduce((a, lv) => a + starsOf('trial', lv.i).reduce((x, y) => x + y, 0), 0);
function renderTrials(w, at) {
  show('levels'); UI.nav = ['trials', w];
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
    <div class="set-row"><span>Музыка</span><div class="seg">${[['1', 'Включена'], ['0', 'Выключена']].map(([k, t]) => `<button type="button" data-act="music" data-v="${k}" aria-pressed="${(MUS.on ? '1' : '0') === k}">${t}</button>`).join('')}</div></div>
    <div class="set-row"><span>Призрак лучшего заезда</span><div class="seg">${[['1', 'Показывать'], ['0', 'Нет']].map(([k, t]) => `<button type="button" data-act="ghost" data-v="${k}" aria-pressed="${(ghostOn() ? '1' : '0') === k}">${t}</button>`).join('')}</div></div>
    <div class="set-row"><span>Прогресс</span><div class="set-b"><button type="button" class="btn ghost sm" data-act="save">Сохранить или загрузить</button><button type="button" class="btn ghost sm danger" data-act="reset">Сбросить звёзды</button></div></div>
    <p class="ver">Версия ${esc(VER || '—')}</p>
    <div class="sh-btns"><button type="button" class="btn" data-act="close">Готово</button></div>`, (act, b) => {
    if (act === 'theme') { store.set('theme', b.dataset.v); applyTheme(b.dataset.v); renderSettings(); }
    else if (act === 'sound') { setSound(b.dataset.v === '1'); renderSettings(); }
    else if (act === 'music') { setMusic(b.dataset.v === '1'); renderSettings(); }
    else if (act === 'ghost') { store.set('ghost', b.dataset.v === '1'); renderSettings(); }
    else if (act === 'save') renderSave();
    else if (act === 'reset' && cloud.on()) toast('Звёзды есть в облаке и вернутся оттуда. Чтобы начать заново, сначала отключите личный код', 5000);
    else if (act === 'reset') {
      if (b.dataset.armed) { store.set('prog', Object.fromEntries(PROG_KEYS.map((k) => [k, {}]))); store.del('endless'); store.del('skip'); ghostClearAll(); skinApply(); closeSheet(); toast('Звёзды сброшены'); if (UI.view === 'home') renderHome(); }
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
      store.set('prog', r.prog); closeSheet(); toast(`Добавлено звёзд: ${r.add}`, 3000); cloud.save();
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
  else if (a === 'rewards') renderRewards(b.dataset.t, null);
  else if (a === 'rwtab') renderRewards(b.dataset.t);
  else if (a === 'rwpick') rwPick(b.dataset.k, b.dataset.id);
  else if (a === 'rwback') { const f = UI.rwFrom; if (!f) renderHome(); else if (f[0] === 'trial' || f[0] === 'endless') renderTrials(f[2], f); else renderLevels(f[0], f[1]); }
  else if (a === 'save') renderSave();
  else if (a === 'code') renderSave(true);
  else if (a === 'level') { if (b.classList.contains('off')) { toast('Сначала пройдите уровень ' + (+b.dataset.i - 1)); return; } openLevel(UI.mode, +b.dataset.i); }
  else if (a === 'lack') { const i = nextLack(UI.mode); if (i) { openLevel(UI.mode, i); toast(lackTxt(), 4200); } }
  else if (a === 'trials') renderWorlds('trial', b.dataset.w);
  else if (a === 'trialw') renderTrials(+b.dataset.w);
  else if (a === 'trial') openLevel('trial', +b.dataset.i);
  else if (a === 'endless') openEndless(+b.dataset.w);
});
