// ===================== Песочница =====================
const SBX_GRID = { W: 12, H: 6, cab: [5, 1], trl: 2 };   // trl — у прицепа песочницы два колеса
function sbxGet() {
  const d = store.get('sbx', null) || {};
  return { machines: d.machines || [], tracks: d.tracks || [], cur: d.cur || { m: newMachine(SBX_GRID), track: 'flat', id: null } };
}
function sbxPut(d) { store.set('sbx', d); }
function sbxTrack(d, id) {
  const pre = TRACKS.find((t) => t.id === id);
  if (pre) return { n: pre.n, tr: pre.tr, w: pre.w || 1 };
  const own = d.tracks.find((t) => t.id === id);
  if (own) return { n: own.name, tr: heightsToTrack(own.h) };
  return { n: TRACKS[0].n, tr: TRACKS[0].tr };
}
const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

function renderSandbox() {
  show('sandbox');
  const d = sbxGet();
  const cur = d.cur;
  const chip = (id, n) => `<button type="button" class="chip${cur.track === id ? ' on' : ''}" data-act="sbtrack" data-id="${id}">${esc(n)}</button>`;
  const own = d.tracks.find((t) => t.id === cur.track);
  const name = cur.id ? (d.machines.find((x) => x.id === cur.id) || {}).name : null;
  $('#app').innerHTML = `<div class="sbx">
    <header class="hbar"><button type="button" class="ib" data-act="home" aria-label="Назад">${ICO.back}</button><h2>Песочница</h2><span></span></header>
    <section class="card"><h3>Трасса</h3>
      <div class="chips">${TRACKS.map((t) => chip(t.id, t.n)).join('')}${d.tracks.map((t) => chip(t.id, t.name)).join('')}</div>
      <div class="row">${own ? `<button type="button" class="btn ghost" data-act="sbedit">${ICO.pencil} Изменить</button><button type="button" class="btn ghost danger" data-act="sbdeltrack">Удалить</button>` : ''}
      <button type="button" class="btn ghost" data-act="sbdraw">+ Нарисовать трассу</button></div></section>
    <section class="card"><h3>Машинка</h3>
      <p class="muted">Сейчас: <b>${esc(name || 'без названия')}</b> · деталей ${mCount(cur.m)}</p>
      ${d.machines.length ? `<ul class="mlist">${d.machines.map((x) => `<li><button type="button" class="ml${cur.id === x.id ? ' on' : ''}" data-act="sbload" data-id="${x.id}"><b>${esc(x.name)}</b><small>деталей ${mCount(x.m)}</small></button><button type="button" class="ib x" data-act="sbdel" data-id="${x.id}" aria-label="Удалить">✕</button></li>`).join('')}</ul>` : '<p class="muted">Сохранённых машинок пока нет: соберите и нажмите значок дискеты в мастерской.</p>'}
      <div class="row"><button type="button" class="btn ghost" data-act="sbnew">Новая машинка</button></div></section>
    <button type="button" class="btn wide big" data-act="sbgo">${ICO.wrench} В мастерскую</button></div>`;
}
function sandboxAct(a, b) {
  if (a.startsWith('ed')) { edAct(a, b); return; }
  const d = sbxGet();
  if (a === 'sbtrack') { d.cur.track = b.dataset.id; sbxPut(d); renderSandbox(); }
  else if (a === 'sbload') { const x = d.machines.find((q) => q.id === b.dataset.id); if (x) { d.cur = { m: plain(x.m), track: d.cur.track, id: x.id }; sbxPut(d); renderSandbox(); } }
  else if (a === 'sbdel') {
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.classList.add('warn'); toast('Нажмите ещё раз, чтобы удалить'); setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.classList.remove('warn'); } }, 2500); return; }
    d.machines = d.machines.filter((q) => q.id !== b.dataset.id); if (d.cur.id === b.dataset.id) d.cur.id = null; sbxPut(d); renderSandbox();
  }
  else if (a === 'sbnew') { d.cur = { m: newMachine(SBX_GRID), track: d.cur.track, id: null }; sbxPut(d); renderSandbox(); }
  else if (a === 'sbgo') openSandbox();
  else if (a === 'sbdraw') openEditor(null);
  else if (a === 'sbedit') openEditor(d.cur.track);
  else if (a === 'sbdeltrack') {
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Точно? Нажмите ещё раз'; return; }
    d.tracks = d.tracks.filter((t) => t.id !== d.cur.track); d.cur.track = 'flat'; sbxPut(d); renderSandbox();
  }
}
function openSandbox() {
  const d = sbxGet(), tk = sbxTrack(d, d.cur.track);
  gameStart({ sbx: true, mode: 'drive', lv: null, sbxLv: { tr: tk.tr, task: 'flag', lim: 999, sbx: true, w: tk.w || 1 }, trackName: tk.n, grid: SBX_GRID, m: fitMachine(d.cur.m, SBX_GRID), parts: PART_IDS.slice() });
}
function sandboxSaveCur() { const d = sbxGet(); d.cur.m = G.m; sbxPut(d); }
function sandboxSaveDialog() {
  const d = sbxGet();
  const old = d.cur.id && d.machines.find((x) => x.id === d.cur.id);
  sheet(`<h3>Сохранить машинку</h3>
    <label for="inName">Название</label><input type="text" id="inName" maxlength="30" value="${esc(old ? old.name : 'Машинка ' + (d.machines.length + 1))}">
    <div class="sh-btns">${old ? '<button type="button" class="btn ghost" data-act="saveas">Как новую</button>' : ''}<button type="button" class="btn" data-act="saveok">${old ? 'Сохранить' : 'Сохранить'}</button></div>`, (act) => {
    const name = ($('#inName').value || '').trim() || 'Машинка';
    const dd = sbxGet();
    if (act === 'saveok' && old) { const x = dd.machines.find((q) => q.id === old.id); x.name = name; x.m = plain(G.m); }
    else { const id = newId(); dd.machines.push({ id, name, m: plain(G.m) }); dd.cur.id = id; }
    dd.cur.m = plain(G.m); sbxPut(dd); closeSheet(); toast('Сохранено: ' + name);
  });
}

// ---------- редактор трассы ----------
const ED = { h: null, id: null, tool: 'ground', undo: [], last: null, name: '' };
function openEditor(id) {
  const d = sbxGet();
  const own = id && d.tracks.find((t) => t.id === id);
  ED.id = own ? own.id : null; ED.h = own ? own.h.slice() : flatHeights(); ED.undo = []; ED.tool = 'ground';
  ED.name = own ? own.name : 'Трасса ' + (d.tracks.length + 1);
  show('editor');
  $('#app').innerHTML = `<div class="editor">
    <header class="hbar"><button type="button" class="ib" data-act="edback" aria-label="Назад">${ICO.back}</button><h2>${esc(ED.name)}</h2><button type="button" class="btn sm" data-act="edsave">Готово</button></header>
    <div class="ed-tools"><div class="seg"><button type="button" data-act="edtool" data-v="ground" aria-pressed="true">Земля</button><button type="button" data-act="edtool" data-v="pit" aria-pressed="false">Яма</button></div>
      <button type="button" class="ib" data-act="edundo" aria-label="Отменить">${ICO.undo}</button><button type="button" class="btn ghost sm" data-act="edflat">Ровно</button></div>
    <p class="muted ed-hint">Ведите пальцем — рисуется земля. «Яма» стирает землю: там будет пропасть.</p>
    <canvas id="ecv"></canvas></div>`;
  const ecv = $('#ecv');
  ecv.addEventListener('pointerdown', edDown); ecv.addEventListener('pointermove', edMove);
  ecv.addEventListener('pointerup', () => { ED.last = null; }); ecv.addEventListener('pointercancel', () => { ED.last = null; });
  edDraw();
}
const ED_X0 = -2, ED_X1 = 13 + TRACK_LEN + 7, ED_Y0 = -8, ED_Y1 = 14;
function edCam() {
  const c = $('#ecv'), w = c.clientWidth, h = c.clientHeight;
  // по высоте можно растянуть (до 3 раз): на узком экране иначе холмы не нарисовать
  const s = Math.min(w / (ED_X1 - ED_X0), h / (ED_Y1 - ED_Y0)), sy = Math.min(h / (ED_Y1 - ED_Y0), s * 3);
  return { s, sy, ox: (w - (ED_X1 - ED_X0) * s) / 2 - ED_X0 * s, oy: h - (h - (ED_Y1 - ED_Y0) * sy) / 2 + ED_Y0 * sy, w, h };
}
function edDraw() {
  const c = $('#ecv'); if (!c) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr);
  const x = c.getContext('2d'), cam = edCam();
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = THEME_COL.bg; x.fillRect(0, 0, cam.w, cam.h);
  x.setTransform(cam.s * dpr, 0, 0, -cam.sy * dpr, cam.ox * dpr, cam.oy * dpr);
  x.strokeStyle = THEME_COL.grid; x.lineWidth = 1 / cam.s;
  for (let gx = 0; gx <= ED_X1; gx += 5) { x.beginPath(); x.moveTo(gx, ED_Y0); x.lineTo(gx, ED_Y1); x.stroke(); }
  for (let gy = ED_Y0; gy <= ED_Y1; gy += 2) { x.beginPath(); x.moveTo(ED_X0, gy); x.lineTo(ED_X1, gy); x.stroke(); }
  const tr = buildTrack(heightsToTrack(ED.h));
  x.lineCap = 'round'; x.lineJoin = 'round';
  drawTrack(x, tr);
  drawFlag(x, tr.endX + 3, groundAt(tr, tr.endX + 3) || 0);
  x.save(); x.translate(4, BUILD_Y); x.globalAlpha = 0.35; drawCab(x, 0, 0); x.restore();
}
function edPt(e) {
  const r = $('#ecv').getBoundingClientRect(), cam = edCam();
  return [(e.clientX - r.left - cam.ox) / cam.s, (cam.oy - (e.clientY - r.top)) / cam.sy];
}
function edPaint(p) {
  const k = Math.round(p[0] - 13);
  const y = clamp(Math.round(p[1] * 2) / 2, ED_Y0 + 2, ED_Y1 - 4);
  const k0 = ED.last ? ED.last[0] : k, y0 = ED.last ? ED.last[1] : y;
  const a = Math.min(k0, k), b = Math.max(k0, k);
  for (let i = Math.max(0, a); i <= Math.min(TRACK_LEN, b); i++) {
    if (ED.tool === 'pit') { if (i > 1 && i < TRACK_LEN - 1) ED.h[i] = null; }
    else ED.h[i] = b === a ? y : Math.round((y0 + (y - y0) * (i - k0) / (k - k0)) * 2) / 2;
  }
  ED.last = [k, y];
  edDraw();
}
function edDown(e) { e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch (x) { /* нет захвата */ } ED.undo.push(ED.h.slice()); ED.last = null; edPaint(edPt(e)); }
function edMove(e) { if (e.buttons || e.pointerType === 'touch') { if (ED.last) edPaint(edPt(e)); } }
function edAct(a, b) {
  if (a === 'edtool') { ED.tool = b.dataset.v; document.querySelectorAll('[data-act="edtool"]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }
  else if (a === 'edundo') { if (ED.undo.length) { ED.h = ED.undo.pop(); edDraw(); } }
  else if (a === 'edflat') { ED.undo.push(ED.h.slice()); ED.h = flatHeights(); edDraw(); }
  else if (a === 'edback') renderSandbox();
  else if (a === 'edsave') {
    const d = sbxGet();
    if (ED.id) { const t = d.tracks.find((q) => q.id === ED.id); t.h = ED.h.slice(); }
    else { const id = newId(); d.tracks.push({ id, name: ED.name, h: ED.h.slice() }); d.cur.track = id; }
    sbxPut(d); toast('Трасса сохранена'); renderSandbox();
  }
}
window.addEventListener('resize', () => { if (UI.view === 'editor') edDraw(); });
