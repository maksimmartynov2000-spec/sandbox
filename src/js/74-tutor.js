// ===================== Обучение на первом уровне (версия 24) =====================
// Новый игрок на первом уровне Мастерской собирает машинку по шагам: балки, колёса, моторы, «Пуск», «Газ». Подсвечивается,
// куда нажать: кнопка палитры — рамкой, узлы — на холсте. Шаг считается по самой машинке (tutStep), поэтому собирать можно и по-своему.
// Прошёл уровень, нажал «Пропустить» или уже есть звёзды — обучения больше нет (btk:tut).
const tutNeed = () => !window.__noTut && G.lv.w === 1 && G.lv.i === 1 && !G.lv.trial && !G.lv.endless && !store.get('tut', 0) && !allStars() && !G.m.parts.length;
function tutEnd() { store.set('tut', 1); if (G) { G.tut = null; G.dirty = true; } document.querySelectorAll('.tut').forEach((el) => el.classList.remove('tut')); hideNote(); }
function tutStep() {
  const P = G.m.parts, n = (f) => P.filter(f).length, [cx, cy] = G.m.cab, W = G.grid.W;
  const x0 = cx - 1, x1 = cx + 2, fits = x0 >= 0 && x1 <= W;
  if (G.phase === 'run') return G.mode === 'drive' && !G.tut.gas ? { k: 'gas', no: 5 } : null;
  if (n((q) => q.t === 'beam') < 2) {
    const free = (a, b) => canPlace(G.m, { t: 'beam', a, b }, G.grid).ok, L = fits ? [[[cx, cy], [x0, cy]], [[cx + 1, cy], [x1, cy]]].filter(([a, b]) => free(a, b)) : [];
    return { k: 'beam', no: 1, tool: 'beam', line: L[0] || null };
  }
  const ends = fits ? [[x0, cy], [x1, cy]] : [];
  if (n((q) => isWheelT(q.t)) < 2) return { k: 'wheel', no: 2, tool: 'wheel', pts: ends.filter((p) => !slotAt(G.m, 'wheel', p)) };
  if (n((q) => q.t === 'motor') < 2) return { k: 'motor', no: 3, tool: 'motor', pts: P.filter((q) => isWheelT(q.t) && !partAt(G.m, 'motor', q.p)).map((q) => q.p) };
  return { k: 'go', no: 4 };
}
const TUT_TXT = {
  beam: ['Проведите пальцем от точки к точке — встанет балка.', 'Выберите «Балку».'],
  wheel: ['Поставьте колёса на концы балок.', 'Выберите «Колесо».'],
  motor: ['Нажмите на оба колеса — моторы будут их крутить.', 'Выберите «Мотор».'],
  go: ['Машинка готова. Жмите «Пуск»!'],
  gas: ['Держите зелёную кнопку — это «Газ».']
};
// показать нынешний шаг: текст, рамка на кнопке
function tutShow() {
  if (!G || !G.tut) return;
  const s = tutStep(), el = $('#gNote'), tot = G.mode === 'auto' ? 4 : 5;
  document.querySelectorAll('.tut').forEach((x) => x.classList.remove('tut'));
  if (!s) { hideNote(); return; }
  const need = s.tool && G.tool !== s.tool, btn = need ? $(`#pal [data-tool="${s.tool}"]`) : s.k === 'go' ? $('#gFoot .go') : s.k === 'gas' ? $('#gFoot .pad.gas') : null;
  if (btn) { btn.classList.add('tut'); if (need) btn.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  const key = s.k + (need ? '1' : '0'); G.tut.s = s; G.dirty = true;
  if (G.tut.key !== key || el.hidden) {
    G.tut.key = key;
    el.innerHTML = `<p><small>Шаг ${s.no} из ${tot}</small>${TUT_TXT[s.k][need ? 1 : 0]}</p><button type="button" class="btn ghost sm" data-g="tutskip">Пропустить</button>`;
    el.classList.add('step'); el.hidden = false;
  }
}
// подсветка на сетке: пульсирующие узлы, «палец» ведёт балку
function drawTut(c, now) {
  const s = G.tut && G.tut.s; if (!s || G.phase !== 'build' || G.drag || G.preview) return;
  if (s.tool && G.tool !== s.tool) return;
  const u = reduceMotion() ? 0.4 : (now / 1400) % 1, r = 0.26 + 0.12 * Math.sin(u * Math.PI);
  for (const p of s.pts || []) { disc(c, p[0], p[1], r + 0.12, 'rgba(47,158,90,.18)'); disc(c, p[0], p[1], r, null, '#2F9E5A', 0.08); }
  if (s.line) {
    const [a, b] = s.line, k = clamp((u - 0.15) / 0.6, 0, 1), e = k * k * (3 - 2 * k), x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e;
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = 'rgba(47,158,90,.35)'; c.lineWidth = 0.14; c.lineCap = 'round'; c.stroke();
    for (const p of [a, b]) disc(c, p[0], p[1], 0.24, null, '#2F9E5A', 0.07);
    disc(c, x, y, 0.2, 'rgba(47,158,90,.85)', '#FFFFFF', 0.05);
  }
}
