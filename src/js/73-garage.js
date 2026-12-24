// ===================== «Гараж»: свои машинки, которые можно взять на любой уровень (версия 24) =====================
// btk:garage — список [{ id, n: название, m: машинка, w: мир, at: когда }], новые сверху, не больше GAR_MAX.
// На другом уровне машинка сдвигается на его сетку, а деталей, которых там нет, на ней не будет (bringMachine) — об этом сказано в списке.
const GAR_MAX = 40, GAR_NAME = 28;
const GAR_GRID = { W: 12, H: 8, cab: [2, 0] };   // с запасом: больше любой сетки уровня
const garGet = () => { const g = store.get('garage', []); return Array.isArray(g) ? g.filter((x) => x && x.m && Array.isArray(x.m.parts)) : []; };
const garPut = (g) => store.set('garage', g);
// удалили машинку: запомнить, чтобы она не вернулась из облака
function garForget(id) {
  const x = garGet().find((q) => q.id === id), c = x && machCode(x.m), d = store.get('garDel', null) || {}; if (!c) return;
  d[c] = Math.max(nowS(), Math.floor((x.at || 0) / 1000)); const ks = Object.keys(d).sort((a, b) => d[b] - d[a]); for (const k of ks.slice(CL_DEL)) delete d[k];
  store.set('garDel', d);
}
function garSave(m, w) {
  const g = garGet(), nums = g.map((x) => +(/^Машинка (\d+)$/.exec(x.n) || [])[1] || 0);
  if (g.length >= GAR_MAX) { toast(`В гараже ${GAR_MAX} машинок — больше не поместится. Удалите лишнюю`, 3200); return null; }
  const twin = g.find((x) => same(x.m, m)); if (twin) { toast(`Такая машинка уже есть: «${twin.n}»`, 2600); return null; }
  const x = { id: Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), n: 'Машинка ' + (Math.max(0, ...nums) + 1), m: JSON.parse(JSON.stringify(m)), w, at: Math.max(Date.now(), (((store.get('garDel', null) || {})[machCode(m)] || 0) + 1) * 1000) };
  if (!garPut([x].concat(g))) { toast('На устройстве не хватило места'); return null; }
  statAdd({ gar: 1 }); for (const a of achCheck()) setTimeout(() => { sfx('prize'); toast(`Достижение «${a.n}»`, 2600); }, 500);
  return x;
}
// машинка целиком — в картинку
function drawMini(cv, m) {
  const c = cv.getContext('2d'), b = machineBox(m), w = cv.width, h = cv.height;
  for (const q of m.parts) if (q.t === 'balloon') b.y1 = Math.max(b.y1, q.p[1] + 2.1);
  const s = Math.min(w / (b.x1 - b.x0 + 0.5), h / (b.y1 - b.y0 + 0.5), 60);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round';
  c.setTransform(s, 0, 0, -s, w / 2 - (b.x0 + b.x1) / 2 * s, h / 2 + (b.y0 + b.y1) / 2 * s);
  drawMachine(c, m);
}
// что не встанет на этом уровне: «Ракета, Шар ×2»
const missTxt = (miss) => Object.keys(miss).map((t) => PARTS[t].name + (miss[t] > 1 ? ' ×' + miss[t] : '')).join(', ');
// машинки, которые есть и без сохранения: с прошлого уровня и с лучшего заезда этого уровня
function garAuto() {
  const out = [], add = (n, m) => { if (m && m.parts && m.parts.length && !same(m, G.m) && !out.some((x) => same(x.m, m))) out.push({ n, m }); };
  if (!G.lv.endless) { const g = ghostGet(G.wk, G.lv.i); add('С лучшего заезда', g && g.m); }
  const prev = G.lv.trial ? LEVELS.trial.find((x) => x.w === G.lv.w && x.no === G.lv.no - 1) : LEVELS[G.wk] && LEVELS[G.wk][G.lv.i - 2];
  if (prev) add('С прошлого уровня', machGet('m:' + G.wk + ':' + prev.i));
  return out;
}
function renderGarage(edit) {
  const auto = garAuto(), own = garGet(), all = auto.concat(own);
  const row = (x, k) => {
    const { miss } = bringMachine(x.m, G.grid, G.parts), ms = missTxt(miss), n = mCount(x.m);
    if (edit === x.id && x.id) return `<li class="gr ed"><canvas width="168" height="120" data-gi="${k}"></canvas><div class="gr-e"><input type="text" id="grName" maxlength="${GAR_NAME}" value="${esc(x.n)}" aria-label="Название машинки" autocomplete="off"><div><button type="button" class="btn sm" data-act="name" data-id="${x.id}">Готово</button><button type="button" class="btn ghost danger sm" data-act="del" data-id="${x.id}">Удалить</button></div></div></li>`;
    return `<li class="gr"><button type="button" class="gr-b" data-act="take" data-k="${k}"><canvas width="168" height="120" data-gi="${k}"></canvas><span><b>${esc(x.n)}</b><small>${n} ${plural(n, 'деталь', 'детали', 'деталей')}${ms ? ` · здесь нет: ${ms}` : ''}</small></span></button>${x.id ? `<button type="button" class="ib" data-act="edit" data-id="${x.id}" aria-label="Изменить: ${esc(x.n)}">${ICO.pencil}</button>` : ''}</li>`;
  };
  const can = G.m.parts.length > 0;
  sheet(`<h3>Гараж</h3>
    <button type="button" class="btn wide" data-act="put" ${can ? '' : 'disabled'}>${ICO.save} Сохранить эту машинку</button>
    <p class="muted">${own.length ? 'Нажмите на машинку — она встанет на этот уровень.' : 'Сохраните удачную машинку — и её можно будет взять на любой уровень любого мира.'}</p>
    ${all.length ? `<ul class="grs">${all.map(row).join('')}</ul>` : ''}
    <div class="sh-btns"><button type="button" class="btn ghost" data-act="close">Закрыть</button></div>`, (act, b) => {
    if (act === 'put') { const x = garSave(G.m, G.lv.w); if (x) { sfx('put'); renderGarage(x.id); } }
    else if (act === 'edit') renderGarage(b.dataset.id);
    else if (act === 'name') { const v = $('#grName').value.trim().replace(/\s+/g, ' ').slice(0, GAR_NAME); if (v) garPut(garGet().map((x) => (x.id === b.dataset.id ? Object.assign(x, { n: v, u: Math.max(nowS(), (x.u || 0) + 1) }) : x))); renderGarage(); }
    else if (act === 'del') {
      if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Точно удалить?'; return; }
      garForget(b.dataset.id); garPut(garGet().filter((x) => x.id !== b.dataset.id)); sfx('del'); renderGarage();
    }
    else if (act === 'take') {
      const r = bringMachine(all[+b.dataset.k].m, G.grid, G.parts), ms = missTxt(r.miss);
      remember(); G.m = r.m; saved(); closeSheet(); sfx('put');
      toast(ms ? `Машинка на месте. Здесь нет деталей: ${ms}` : 'Машинка на месте — «Отменить» вернёт прежнюю', 3000);
    }
  });
  $('#sheet').querySelectorAll('canvas[data-gi]').forEach((cv) => drawMini(cv, all[+cv.dataset.gi].m));
  const inp = $('#grName'); if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#sheet [data-act="name"]').click(); });
}
