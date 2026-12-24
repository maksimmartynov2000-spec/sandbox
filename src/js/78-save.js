// ===================== «Сохранить прогресс»: файл со всем прогрессом =====================
// Нужен, чтобы перейти на другое устройство или вернуть игру после удаления с экрана «Домой» (вместе с ней пропадает и её хранилище).
// Файл — JSON (расширение .txt: его понимают и «Файлы», и мессенджеры):
//   { app: 'sandbox', v: 1, ver, date, prog, last, seen, m: { 'drive:1': машинка }, g: { 'drive:1': призрак }, e: { 1: рекорд бесконечной трассы мира, м },
//     gar: [машинки «Гаража»], stat: { счётчики наград }, ach: [полученные достижения], skin: { p, h } }  — последние четыре с версии 24
// Загрузка только добавляет: звёзды объединяются, машинки ставятся на уровни, где своей ещё нет, рекорд — если он быстрее.
// Файл мог прийти откуда угодно, поэтому каждое поле проверяется (saveRead), и неизвестное отбрасывается.
const SAVE_MAX = 8e6;

function saveData() {
  const m = {}, g = {};
  for (const k of PROG_KEYS) for (let i = 1; i <= LEVELS[k].length; i++) {
    const x = store.get('m:' + k + ':' + i, null); if (x && x.parts && x.parts.length) m[k + ':' + i] = { cab: x.cab, parts: x.parts };
    const y = ghostGet(k, i); if (y) g[k + ':' + i] = y;
  }
  for (const W of WORLDS) { const x = store.get('m:endless:' + W.w, null); if (x && x.parts && x.parts.length) m['endless:' + W.w] = { cab: x.cab, parts: x.parts }; }
  return { app: 'sandbox', v: 1, ver: +VER || 0, e: Object.fromEntries(WORLDS.filter((W) => runBest(W.w)).map((W) => [W.w, runBest(W.w)])), date: new Date().toISOString(), prog: progGet(), last: store.get('last', null), skip: skipGet(), seen: store.get('seen', {}), m, g, gar: garGet(), stat: statGet(), ach: Object.keys(store.get('ach', null) || {}), skin: store.get('skin', null) };
}

// игра пустая (новое устройство или игру удаляли) — сохранять нечего, нужна загрузка
function saveEmpty() {
  if (garGet().length || PROG_KEYS.some((k) => starTotal(k)) || WORLDS.some((W) => runBest(W.w))) return false;
  try { for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i).startsWith(KEY + 'm:') && ((store.get(localStorage.key(i).slice(KEY.length), null) || {}).parts || []).length) return false; } catch (e) { /* нет хранилища */ }
  return true;
}

// ---------- проверка того, что пришло в файле ----------
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isPt = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger);
function cleanMachine(m, grid) {
  if (!isObj(m) || !isPt(m.cab) || m.cab[0] < 0 || m.cab[1] < 0 || !Array.isArray(m.parts)) return null;
  const parts = [];
  for (const q of m.parts.slice(0, 400)) {
    if (!isObj(q) || !PART_IDS.includes(q.t)) continue;
    const kind = PARTS[q.t].kind, o = { t: q.t };
    if (Number.isInteger(q.tw)) o.tw = q.tw;
    else if (kind === 'edge') { if (!isPt(q.a) || !isPt(q.b)) continue; o.a = q.a.slice(); o.b = q.b.slice(); }
    else if (kind === 'cell') { if (!isPt(q.c)) continue; o.c = q.c.slice(); }
    else { if (!isPt(q.p)) continue; o.p = q.p.slice(); }
    if (Number.isInteger(q.d) && q.d >= 0 && q.d <= 3) o.d = q.d;
    parts.push(o);
  }
  return fitMachine({ cab: m.cab, parts }, grid);
}
function cleanGhost(g, k, i) {
  if (!isObj(g) || !(g.t > 0) || !isPt2(g.o) || !Array.isArray(g.f) || g.f.length < 6 || g.f.length > 20000 || g.f.length % 3 || !g.f.every(Number.isFinite)) return null;
  const m = cleanMachine(g.m, levelGrid(LEVELS[k][i - 1])); if (!m || !ghostFits(g, k, i)) return null;
  const o = { t: g.t, m, o: g.o.slice(), f: g.f.slice() }; if (Number.isFinite(g.h)) o.h = g.h;
  return o;
}
const isPt2 = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Прочитать файл и посчитать, что изменится: { set: { ключ: значение }, stars, mach, recs, date } ; не наш файл — null
function saveRead(text) {
  let d; try { d = JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch (e) { return null; }
  if (!isObj(d) || d.app !== 'sandbox' || !isObj(d.prog)) return null;
  if (d.v > 1) return { newer: true };
  return saveMerge(d);
}
// d — содержимое файла (или записи из облака: cl — 78a-cloud-own.js); что из него добавится к тому, что на устройстве
function saveMerge(d, cl) {
  const r = { set: {}, stars: 0, mach: 0, recs: 0, gar: 0, ach: 0, date: typeof d.date === 'string' && !isNaN(new Date(d.date)) ? new Date(d.date) : null };
  const src = (x) => (isObj(x) ? x : {});
  // звёзды
  const p = progGet();
  for (const k of PROG_KEYS) for (let i = 1; i <= LEVELS[k].length; i++) {
    const a = src(d.prog[k])[i]; if (!Array.isArray(a)) continue;
    const old = p[k][i] || [0, 0, 0], now = old.map((v, j) => (v || a[j] === 1 ? 1 : 0));
    const add = now.reduce((s, v, j) => s + (v && !old[j] ? 1 : 0), 0);
    if (add) { r.stars += add; p[k][i] = now; }
  }
  if (r.stars) r.set.prog = p;
  // пропущенные уровни: только непройденные и не экзамены
  const sk = skipGet(); let skn = false;
  for (const k of PROG_KEYS) if (k !== 'trial') for (let i = 1; i < LEVELS[k].length; i++) if (src(d.skip)[k + ':' + i] === 1 && !sk[k + ':' + i] && !isExam(i) && !(p[k][i] || [])[0]) { sk[k + ':' + i] = 1; skn = true; }
  // машинки уровней — туда, где своей нет; рекорды — если быстрее
  const gm = src(d.m), gg = src(d.g), idx = (store.get('gidx', []) || []).slice(), fresh = [];
  for (const k of PROG_KEYS) for (let i = 1; i <= LEVELS[k].length; i++) {
    const id = k + ':' + i;
    if (gm[id]) {
      const old = store.get('m:' + id, null), m = cleanMachine(gm[id], levelGrid(LEVELS[k][i - 1]));
      if (m && m.parts.length && !(old && old.parts && old.parts.length)) { r.set['m:' + id] = m; r.mach++; }
    }
    if (gg[id]) {
      const g = cleanGhost(gg[id], k, i), old = ghostGet(k, i);
      if (g && (!old || g.t < old.t)) {
        if (!idx.includes(id)) { if (idx.length + fresh.length >= GHOST_MAX) continue; fresh.push(id); }
        r.set['g:' + id] = g; r.recs++;
      }
    }
  }
  // бесконечные трассы: своя машинка остаётся, рекорд — больший
  const run = Object.assign({}, store.get('endless', {})); let rn = false;
  for (const { w } of WORLDS) {
    const id = 'endless:' + w, old = store.get('m:' + id, null), m = gm[id] && cleanMachine(gm[id], levelGrid(trialGrid(w))), v = src(d.e)[w];
    if (m && m.parts.length && !(old && old.parts && old.parts.length)) { r.set['m:' + id] = m; r.mach++; }
    if (Number.isInteger(v) && v > runBest(w) && v < 1e5) { run[w] = v; rn = true; r.recs++; }
  }
  if (rn) r.set.endless = run;
  if (fresh.length) r.set.gidx = fresh.concat(idx);
  // «Гараж»: таких машинок ещё нет — добавятся в конец
  const gar = garGet(), g0 = gar.length;
  for (const x of (Array.isArray(d.gar) ? d.gar : []).slice(0, GAR_MAX)) {
    const m = isObj(x) && cleanMachine(x.m, GAR_GRID); if (!m || !m.parts.length || gar.length >= GAR_MAX || gar.some((y) => same(y.m, m))) continue;
    gar.push({ id: 'f' + Date.now().toString(36) + gar.length, n: typeof x.n === 'string' && x.n.trim() ? x.n.trim().slice(0, GAR_NAME) : 'Машинка', m, w: WORLDS[x.w - 1] ? x.w : 1, at: Number.isFinite(x.at) ? x.at : 0 });
  }
  if ((r.gar = gar.length - g0)) r.set.garage = gar;
  // достижения объединяются, счётчики — большие из двух
  const ach = Object.assign({}, store.get('ach', null)), st = statGet(); let sg = false;
  for (const a of ACHS) if (Array.isArray(d.ach) && d.ach.includes(a.id) && !ach[a.id]) { ach[a.id] = 1; r.ach++; }
  if (r.ach) r.set.ach = ach;
  for (const k of STAT_KEYS) { const v = src(d.stat)[k]; if (Number.isFinite(v) && v > st[k] && v < 1e9) { st[k] = Math.floor(v); sg = true; } }
  // мелочи, которые не считаем: пропуски, счётчики, раскраска, закрытые подсказки и место для «Продолжить»
  if (cl || Object.keys(r.set).length) {
    if (skn) r.set.skip = sk;
    if (sg) r.set.stat = st;
    const k = src(d.skin); if (!store.get('skin', null) && PAINTS.some((x) => x.id === k.p) && OUTFITS.some((x) => x.id === k.h)) r.set.skin = { p: k.p, h: k.h };
    const seen = Object.assign({}, store.get('seen', {})); let sn = false;
    for (const k of Object.keys(src(d.seen))) if (/^((drive|auto)\d{0,2}|trial|endless):?\d{1,3}$/.test(k) && !seen[k]) { seen[k] = 1; sn = true; }
    if (sn) r.set.seen = seen;
    const l = src(d.last); if (!store.get('last', null) && PROG_KEYS.includes(l.k) && LEVELS[l.k][l.i - 1]) r.set.last = { k: l.k, i: l.i };
  }
  r.any = !!(r.stars || r.mach || r.recs || r.gar || r.ach);
  return r;
}
// Записать всё или ничего: не хватило места — вернуть как было
function saveApply(r) {
  const was = {};
  for (const k of Object.keys(r.set)) {
    was[k] = store.get(k, null);
    if (!store.set(k, r.set[k])) {
      for (const q of Object.keys(was)) if (was[q] === null) store.del(q);
      for (const q of Object.keys(was)) if (was[q] !== null) store.set(q, was[q]);
      return false;
    }
  }
  return true;
}

// ---------- окно ----------
const dayTxt = (d) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '');
function saveFileName() { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `Sandbox ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.txt`; }
function saveToFile() {
  const text = JSON.stringify(saveData()), name = saveFileName();
  const done = () => { store.set('saved', Date.now()); store.set('savedN', allStars()); toast('Прогресс сохранён', 2600); const el = $('#svLast'); if (el) el.textContent = savedTxt(); };
  const down = () => {
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); done();
  };
  // iPhone и iPad — меню «Поделиться» (там «Сохранить в Файлы»), компьютер — обычная загрузка
  let file = null; try { file = new File([text], name, { type: 'text/plain' }); } catch (e) { /* старый браузер */ }
  if (file && matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).then(done, (e) => { if (!e || e.name !== 'AbortError') down(); });
  else down();
}
const savedTxt = () => { const t = store.get('saved', 0), n = newStars(); return t ? 'Последний раз: ' + dayTxt(new Date(t)) + '.' + (n ? ` С тех пор — ${n} ${plural(n, 'новая звезда', 'новые звезды', 'новых звёзд')}.` : '') : 'В файл вы ещё ни разу не сохраняли.'; };
// напоминание: сколько звёзд прибавилось с последнего сохранения; от SAVE_NUDGE — метка на кнопке главного экрана
const SAVE_NUDGE = 25;
function newStars() {
  const n = allStars(); let was = store.get('savedN', null);
  if (was === null && store.get('saved', 0)) store.set('savedN', was = n);   // сохраняли в версии 20, счёта ещё не было — считаем с этого дня
  if (was !== null && was > n) store.set('savedN', was = n);                 // звёзды сбросили
  return n - (was || 0);
}
const saveBadge = () => { if (cloud.on()) return cloud.state[1] === 'bad' ? '<i class="warn">!</i>' : ''; const n = newStars(); return n >= SAVE_NUDGE ? `<i>+${n} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg></i>` : ''; };
// code — сразу к полю «Личный код»
function renderSave(code) {
  let rd = null, no = 0;
  const none = saveEmpty();
  sheet(`<h3>${none && !cloud.on() ? 'Загрузить' : 'Сохранить'} прогресс</h3><div class="cl" id="svCloud"></div>
    <h4>${none ? 'Или из файла' : 'Запасной способ — файл'}</h4>${none ? '' : `
    <p class="muted">Звёзды, машинки и рекорды — в одном файле. Сохраните его заранее: он вернёт игру${cloud.on() ? '' : ', если её удалили с экрана,'} и без личного кода.</p>
    <button type="button" class="btn${cloud.on() ? ' ghost' : ''} wide" data-act="file">${ICO.save} Сохранить в файл</button>
    <p class="muted" id="svLast">${savedTxt()}</p>
`}
    <input type="file" id="svIn" hidden>
    <button type="button" class="btn${none ? '' : ' ghost'} wide" data-act="pick">Выбрать файл</button>
    <div id="svMsg" role="status"><p class="muted">${none ? 'Выберите файл, который сохранили раньше: вернутся звёзды, машинки и рекорды.' : 'Прогресс из файла добавится к вашему, ничего не сотрётся.'}</p></div>
    <div class="sh-btns"><button type="button" class="btn ghost" data-act="code" id="svCode">Код со звёздами</button><button type="button" class="btn" data-act="close" id="svClose">Готово</button><button type="button" class="btn" data-act="load" id="svLoad" hidden>Загрузить</button></div>`, (act) => {
    if (act === 'file') saveToFile();
    else if (act === 'pick') $('#svIn').click();
    else if (act === 'code') renderCode();
    else if (act === 'load' && rd && rd.any) {
      if (!saveApply(rd)) { toast('На устройстве не хватило места. Ничего не изменилось', 3600); return; }
      if (rd.stars) store.set('savedN', (store.get('savedN', 0) || 0) + rd.stars);   // эти звёзды уже есть в файле
      skinApply(); closeSheet(); toast('Прогресс загружен', 2600); if (UI.view === 'home') renderHome(); cloud.save();
    }
  });
  cloudBox($('#svCloud'), cloud, { ico: ICO.cloud, done: (inn) => {
    const g = cloud.got; if (UI.view === 'home') renderHome(); if (UI.sheet) renderSave();
    toast(!inn ? 'Код отключён. Прогресс остался на этом устройстве' : g && g.any ? 'Прогресс из облака загружен' : 'Готово: прогресс сохраняется в облаке', 3200);
  } });
  if (code) { const i = $('#svCloud input'); if (i) i.focus(); }
  const say = (html, can) => { $('#svMsg').innerHTML = html; $('#svLoad').hidden = !can; $('#svClose').hidden = $('#svCode').hidden = !!can; const pk = $('#sheet [data-act="pick"]'); pk.textContent = can ? 'Выбрать другой файл' : 'Выбрать файл'; pk.classList.toggle('ghost', !!can || !none); if (can) $('#svMsg').scrollIntoView({ block: 'nearest' }); };
  $('#svIn').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const my = ++no; let text = ''; rd = null;
    if (f.size <= SAVE_MAX) try { text = await f.text(); } catch (err) { /* не прочитался */ }
    if (my !== no || !$('#svMsg')) return;
    rd = text ? saveRead(text) : null;
    if (!rd) return say('<p class="muted">Это не файл прогресса Sandbox.</p>');
    if (rd.newer) { rd = null; return say('<p class="muted">Файл сохранён в более новой версии. Сначала обновите игру.</p>'); }
    const from = rd.date ? ` от ${dayTxt(rd.date)}` : '';
    if (!rd.any) return say(`<p class="muted">В файле${from} нет ничего нового: всё это у вас уже есть.</p>`);
    const li = [['Звёзды', rd.stars], ['Машинки уровней', rd.mach], ['Рекорды', rd.recs], ['Машинки в «Гараже»', rd.gar], ['Достижения', rd.ach]].filter((x) => x[1]).map((x) => `<li><span>${x[0]}</span><b>+${x[1]}</b></li>`).join('');
    say(`<p>Из файла${from} добавится:</p><ul class="svl">${li}</ul>${none ? '' : '<p class="muted">Ваши машинки останутся как есть, ничего не сотрётся.</p>'}`, true);
  });
}
