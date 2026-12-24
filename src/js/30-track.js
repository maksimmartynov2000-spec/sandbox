// ===================== Трасса =====================
// Трасса задаётся короткой записью: список команд, каждая сдвигает «карандаш» вправо.
//   ['f', L]          ровно L метров
//   ['s', L, dh]      плавный подъём (спуск) на dh
//   ['r', L, dh]      прямой трамплин: подъём dh с острым краем
//   ['h', L, h]       холм высотой h;  ['v', L, d] — ложбина глубиной d
//   ['b', L, h, n]    n кочек высотой h
//   ['w', dh]         ступенька (вертикально) на dh
//   ['g', L, dy]      пропасть шириной L; дальше земля выше на dy
//   ['c', L, h]       тоннель: L метров ровного под потолком на высоте h над землёй
//   ['i', L, dh]      лёд: L метров (подъём или спуск на dh, по умолчанию ровно), колёса проскальзывают
// Второй мир:
//   ['c', L, h, h2, dh, T]  пещера: потолок на высоте h над землёй в начале и h2 в конце, пол поднимается на dh (прямо);
//                     T — толщина камня над потолком, если не обычная: в Океане 500 — скала до самой поверхности: поверху не проплыть, по стене не вскарабкаться
//   ['t', L, h, len]  пещера с сосулькой-сталактитом посередине: потолок h, сосулька свисает на len
//   ['x', h, J]       деревянная стена высотой h (ломается от удара сильнее J, по умолчанию PHYS.wallJ); карандаш не двигается
//   ['y', n]          стопка из n лёгких ящиков — их можно растолкать; карандаш не двигается
//   ['~', L, f, dh]   ветер на L метрах: f > 0 — попутный, f < 0 — встречный (Н на 1 м² деталей); dh — подъём, как у льда
//   ['^', L, f, H]    восходящий поток: на L метрах ровного всё тянет вверх с силой f на 1 м², до высоты H над землёй (по умолчанию 7 м;
//                     последние 2 м слабее); ветер ['~'] дует до 12 м над землёй
// Второй мир, уровни 26–50:
//   ['k', L, M]       тонкий лёд: мост над пропастью шириной L (дальше земля на той же высоте); ломается, если на нём больше M кг
//   ['~', L, f, dh, P, s] порывы: ветер дует P/2 секунд, потом P/2 секунд тихо (s — сдвиг начала, с)
//   ['W', L, f, P, s] ветер (с порывами, если есть P) над следующими L метрами трассы, какой бы она ни была; карандаш не двигается
//   ['o']             кнопка на земле: её нажимает сброшенный ящик (или ящик из стопки); карандаш не двигается
//   ['d', h]          ворота: открывает кнопка с тем же номером (первая — первые). Под пещерой — до потолка, иначе высотой h; карандаш не двигается
//   ['n', L, dh]      глубокий снег: L метров (подъём или спуск на dh), колёса вязнут — маленькие сильнее
// Второй мир, уровни 51–75:
//   ['e', L, dh, P, s] подъёмник: шахта шириной L, дальше земля выше на dh. Площадка ходит вверх-вниз: P — период (стоит внизу 0,3P,
//                     едет вверх 0,2P, стоит вверху 0,3P, едет вниз 0,2P; s — сдвиг, с). P = 0 — по вызову: поднимается, когда на площадке кабина
//   ['z', L, T, n]    осыпь: мост над пропастью из n каменных плит; плита обваливается через T секунд после того, как её коснулись
//   ['q', L, dh, h]   канатная дорога над пропастью шириной L (дальше земля выше на dh): канат от 3 м до пропасти до 3 м после неё,
//                     на высоте h над землёй (по умолчанию 3,5); крюк, который подъехал под канат, цепляется и едет по нему
//   ['a', L, D, u]    горное озеро длиной L и глубиной D: берег вниз за 2 м, дно, пологий выход на берег за 6 м; вода на 0,25 м ниже берега.
//                     u — течение реки (м/с): больше 0 — по ходу машинки, меньше 0 — навстречу
// Второй мир, уровни 76–100 (карандаш не двигается):
//   ['F', P, s, H, dx] камнепад: со скалы в этой точке (или на dx м дальше) каждые P секунд (сдвиг s) падают два камня с высоты H (по умолчанию 9 м)
//   ['G', P, s, H]    гейзер в этой точке: бьёт 1,4 с из каждых P (сдвиг s), подбрасывает машинку, кабина которой над ним, на высоту около H м
//   ['V', L, v, d]    лавина на следующих L метрах: когда кабина въехала сюда, в d м позади (по умолчанию 8) сходит снежный вал
//                     и катится со скоростью v м/с; догнал кабину — проигрыш; в конце участка останавливается
//   ['A', h, dx]      якорь лебёдки: кольцо на столбике высотой h (по умолчанию 0,6 м) над карандашом (или на dx м дальше)
// Третий мир «Луна»:
//   ['P', L]          посадочная площадка: L метров ровного (задание 'land' — сесть и остановиться на ней; lv.pad — номер площадки)
//   ['K', h, dx]      канистра с топливом на высоте h над землёй в точке x + dx (по умолчанию 0,6; над пропастью — над карандашом); карандаш не двигается
//   ['Y', h, dx]      образец (кристалл) на высоте h, как у канистры — для задания 'collect'; карандаш не двигается
//   ['0', L]          невесомость над следующими L метрами (тяжесть выключена); карандаш не двигается
//   ['N', L]          лунная ночь: тень над следующими L метрами, моторы в тени не крутят; карандаш не двигается
//   ['M', L, P, s]    метеоритный дождь над следующими L метрами: каждые P секунд (сдвиг s) падает метеорит; карандаш не двигается
//   ['H', L, k]       тяжёлая аномалия над следующими L метрами: тяжесть в k раз сильнее; карандаш не двигается
//   ['R', L, v]       разгонный рельс: L метров ровного, разгоняет машинку до v м/с
//   ['p', L, P, s]    парящая платформа над пропастью шириной L: стоит у левого края 0,3P, летит вправо 0,2P, стоит у правого 0,3P, назад 0,2P;
//                     P = 0 — по вызову: заехали и простояли 0,5 с — везёт направо, съехали — через 1 с возвращается
//   ['u', L, dh]      лунная пыль: L метров (подъём или спуск на dh), скользко
//   ['Q', L, P, s, n] лунотрясение: мост из n плит над пропастью шириной L; первые QUAKE_T секунд из каждых P (сдвиг s) плиты трясутся
//   ['D', T, h]       шлюз: дверь высотой h (по умолчанию 4) в этой точке, перед ней площадка-кнопка (3 м); постояли на ней — дверь
//                     открывается на T секунд, потом закрывается; карандаш не двигается
// Четвёртый мир «Завод»:
//   ['C', L, v]       конвейер: L метров ровной ленты, лента едет со скоростью v м/с (меньше 0 — навстречу)
//   ['X', P, s, H]    пресс над дорогой в этой точке (ширина PRESS_W): каждые P секунд (сдвиг s) опускается до земли, стоит и поднимается
//                     на высоту H (по умолчанию 3,6); опускается на машинку — проигрыш; карандаш не двигается
//   ['B', hb, h]      ворота с кнопкой: кнопка висит над дорогой на высоте hb за PHYS.btnDX м до ворот (дотянуться стрелой), ворота высотой h (под потолком — до потолка)
//                     Коснулись кнопки деталью машинки — ворота быстро поднимаются; карандаш не двигается
//   ['J', w, d]       бункер: яма шириной w (по умолчанию 3) и глубиной d (по умолчанию 2,5) под решёткой. Машинка едет по решётке,
//                     груз проваливается сквозь неё (задание 'dump' — высыпать груз в бункер)
//   ['Z', P, s, h]    лазер в этой точке: луч от земли до высоты h (по умолчанию 4) горит первые P/2 секунд каждого периода P (сдвиг s);
//                     задел машинкой или грузом, пока горит, — проигрыш; карандаш не двигается
//   ['m', L, dx]      жёлтая метка на полу длиной L, начинается через dx м (по умолчанию 0; можно и над бункером) — для датчика «метка»; карандаш не двигается
// Пятый мир «Лаборатория»:
//   ['S', L, h, dx, dh] стальной потолок над следующими L метрами (начиная через dx м) на высоте h над карандашом, к концу выше на dh: плита, к ней липнут магниты;
//                     можно и над пропастью; карандаш не двигается
//   ['T', h]          стальная стена: ступенька вверх на h со скруглённым верхом (h < 0 — простой обрыв вниз) и 1,2 м стального пола наверху;
//                     по стали магнитная машинка заезжает вверх. Сталь в tr.steel: [x0, y0, x1, y1, nx, ny (нормаль наружу), плита потолка]
//   ['U', L, H]       магнитное поле над следующими L метрами до высоты H над карандашом: тянет включённые магниты вверх; карандаш не двигается
//   ['E', dx]         зарядка на земле (через dx м): коснулись — батареи заряжены полностью; карандаш не двигается
//   ['O', dx]         образец в колбе на земле (через dx м): клешня его хватает и поднимает (задание 'bring'); карандаш не двигается
// В начале — стенка и 12 м ровного, в конце — 45 м ровного (флаг — в 3 м от начала этого участка) и стенка.
const PIT = 30;
function buildTrack(ops) {
  const segs = [], tops = [], roofs = [], ice = [], spikes = [], walls = [], boxes = [], winds = [], thin = [], buttons = [], gates = [], snow = [], lifts = [], scree = [], cables = [], lakes = [], rocks = [], geysers = [], avs = [], anchors = [],
    pads = [], cans = [], gems = [], zerog = [], shade = [], mets = [], heavy = [], rails = [], ferries = [], dust = [], quakes = [], doors = [],
    xl = Object.fromEntries(XLISTS.map((k) => [k, []])), belts = [], presses = [], wgates = [], hoppers = [], lasers = [], marks = [], steel = [], fields = [], chargers = [], items = [];
  let x = -14, y = 0;
  let cur = [[-14, 20], [-14, 0]], top = [[-14, 0]];
  const r3 = (v) => +v.toFixed(3);
  const pt = (nx, ny) => { x = nx; y = ny; cur.push([r3(x), r3(y)]); top.push([r3(x), r3(y)]); };
  const curve = (L, f) => {
    const n = Math.max(2, Math.ceil(L / 0.5)), x0 = x, y0 = y;
    for (let k = 1; k <= n; k++) pt(x0 + L * k / n, y0 + f(k / n));
  };
  pt(12, 0);
  // карандаш для команд новых миров (XOPS, 15-wx.js); gap(L, dy) — пропасть, дальше земля выше на dy
  const pen = { get x() { return x; }, get y() { return y; }, pt, curve, r3, add: (k, v) => xl[k].push(v),
    gap: (L, dy) => { cur.push([r3(x), r3(y - PIT)]); segs.push(cur); tops.push(top); x += L; y += dy || 0; cur = [[r3(x), r3(y - PIT)], [r3(x), r3(y)]]; top = [[r3(x), r3(y)]]; } };
  for (const op of ops) {
    const [c, a, b, n] = op;
    if (XOPS[c]) XOPS[c](pen, op);
    else if (c === 'f') pt(x + a, y);
    else if (c === 's') curve(a, (t) => b * (1 - Math.cos(Math.PI * t)) / 2);
    else if (c === 'r') pt(x + a, y + b);
    else if (c === 'h') curve(a, (t) => b * (1 - Math.cos(2 * Math.PI * t)) / 2);
    else if (c === 'v') curve(a, (t) => -b * (1 - Math.cos(2 * Math.PI * t)) / 2);
    else if (c === 'b') curve(a, (t) => b * (1 - Math.cos(2 * Math.PI * t * n)) / 2);
    else if (c === 'w') pt(x, y + a);
    else if (c === 'c') { const x0 = x, y0 = y; pt(x + a, y + (op[4] || 0)); const q = [r3(x0), r3(x), r3(y0 + b), r3(y + (n == null ? b : n))]; if (op[5]) q.push(op[5]); roofs.push(q); }
    else if (c === 't') { const x0 = x; pt(x + a, y); roofs.push([r3(x0), r3(x), r3(y + b), r3(y + b)]); spikes.push([r3(x0 + a / 2), r3(y + b), n, Math.min(1.6, a * 0.6)]); }
    else if (c === 'x') walls.push([r3(x), r3(y), a, b || null]);
    else if (c === 'y') boxes.push([r3(x), r3(y), a]);
    else if (c === '~' || c === '^') {
      const x0 = x;
      if (c === '~' && n) curve(a, (t) => n * (1 - Math.cos(Math.PI * t)) / 2); else pt(x + a, y);
      winds.push(c === '~' ? [r3(x0), r3(x), b, 0, r3(Math.max(y, y - (n || 0)) + 12), op[4] || 0, op[5] || 0] : [r3(x0), r3(x), 0, b, r3(y + (n || 7)), 0, 0]);
    }
    else if (c === 'W') winds.push([r3(x), r3(x + a), b, 0, r3(y + 12), n || 0, op[4] || 0]);
    else if (c === 'o') buttons.push([r3(x), r3(y)]);
    else if (c === 'd') { const ry = roofAt({ roofs }, x); gates.push([r3(x), r3(y), r3(ry !== null ? ry - y : (a || 4))]); }
    else if (c === 'n') { const x0 = x; if (b) curve(a, (t) => b * (1 - Math.cos(Math.PI * t)) / 2); else pt(x + a, y); snow.push([r3(x0), r3(x)]); }
    else if (c === 'i') { const x0 = x; if (b) curve(a, (t) => b * (1 - Math.cos(Math.PI * t)) / 2); else pt(x + a, y); ice.push([r3(x0), r3(x)]); }
    else if (c === 'a') {
      const x0 = x, y0 = y;
      curve(2, (t) => -b * (1 - Math.cos(Math.PI * t)) / 2); pt(x + a - 8, y); curve(6, (t) => b * (1 - Math.cos(Math.PI * t)) / 2);
      lakes.push([r3(x0), r3(x), r3(y0 - 0.25), n || 0]);
    }
    else if (c === 'F') rocks.push([r3(x + (op[4] || 0)), r3(y), a, b || 0, n || 9]);
    else if (c === 'G') geysers.push([r3(x), r3(y), a, b || 0, n || 5]);
    else if (c === 'V') avs.push([r3(x), r3(x + a), b, n == null ? 8 : n]);
    else if (c === 'P') { const x0 = x; pt(x + a, y); pads.push([r3(x0), r3(x), r3(y)]); }
    else if (c === 'K' || c === 'Y') (c === 'K' ? cans : gems).push([r3(x + (b || 0)), a == null ? 0.6 : a, y]);   // высота — над землёй в этой точке (считается в конце)
    else if (c === '0') zerog.push([r3(x), r3(x + a)]);
    else if (c === 'N') shade.push([r3(x), r3(x + a)]);
    else if (c === 'M') mets.push([r3(x), r3(x + a), b, n || 0, r3(y)]);
    else if (c === 'H') heavy.push([r3(x), r3(x + a), b]);
    else if (c === 'R') { const x0 = x; pt(x + a, y); rails.push([r3(x0), r3(x), r3(y), b]); }
    else if (c === 'u') { const x0 = x; if (b) curve(a, (t) => b * (1 - Math.cos(Math.PI * t)) / 2); else pt(x + a, y); dust.push([r3(x0), r3(x)]); }
    else if (c === 'D') doors.push([r3(x), r3(y), a, b || 4]);
    else if (c === 'C') { const x0 = x; pt(x + a, y); belts.push([r3(x0), r3(x), r3(y), b]); }
    else if (c === 'X') presses.push([r3(x), r3(y), a, b || 0, n || 3.6]);
    else if (c === 'B') { const ry = roofAt({ roofs }, x + 0.25); wgates.push([r3(x), r3(y), r3(ry !== null ? ry - y : (b || 4)), a]); }
    else if (c === 'Z') lasers.push([r3(x), r3(y), a, b || 0, n || 4]);
    else if (c === 'm') marks.push([r3(x + (b || 0)), r3(x + (b || 0) + a)]);
    else if (c === 'A') anchors.push([r3(x + (b || 0)), r3(y + (a || 0.6)), a || 0.6]);
    else if (c === 'S') { const x0 = x + (n || 0), d = op[4] || 0, L = Math.hypot(a, d); steel.push([r3(x0), r3(y + b), r3(x0 + a), r3(y + b + d), r3(d / L), r3(-a / L), 1]); }   // плита потолка: тянет снизу
    else if (c === 'T') {   // стальная стена со скруглённым верхом (радиус до 1,2 м) и 1,2 м стального пола наверху; вниз — простой обрыв
      if (a <= 0) pt(x, y + a);
      else {
        const R = Math.min(1.2, a * 0.6), top = y + a, path = [[x, y], [x, top - R]];
        for (let k = 1; k <= 6; k++) { const t = Math.PI / 2 * k / 6; path.push([x + R - R * Math.cos(t), top - R + R * Math.sin(t)]); }
        path.push([x + R + 1.2, top]);
        for (let k = 1; k < path.length; k++) {
          const [ax, ay] = path[k - 1], [bx, by] = path[k], L = Math.hypot(bx - ax, by - ay) || 1;
          steel.push([r3(ax), r3(ay), r3(bx), r3(by), r3(-(by - ay) / L), r3((bx - ax) / L), 0]);   // нормаль наружу — слева от пути
          pt(k > 1 ? bx : x, by);
        }
      }
    }
    else if (c === 'U') fields.push([r3(x), r3(x + a), r3(y), r3(y + b)]);
    else if (c === 'E') chargers.push([r3(x + (a || 0)), 0.5, y]);
    else if (c === 'O') items.push([r3(x + (a || 0)), y]);
    else if (c === 'J') {   // бункер: яма под решёткой
      const w = a || 3, d = b || 2.5;
      hoppers.push([r3(x), r3(x + w), r3(y), d]);
      cur.push([r3(x), r3(y - PIT)]); segs.push(cur); tops.push(top);
      x += w;
      cur = [[r3(x), r3(y - PIT)], [r3(x), r3(y)]]; top = [[r3(x), r3(y)]];
    }
    else if (c === 'g' || c === 'k' || c === 'e' || c === 'z' || c === 'q' || c === 'p' || c === 'Q') {
      const dy = c === 'g' || c === 'e' || c === 'q' ? (b || 0) : 0;
      if (c === 'k') thin.push([r3(x), r3(x + a), r3(y), b]);
      if (c === 'e') lifts.push([r3(x), r3(x + a), r3(y), r3(y + dy), n || 0, op[4] || 0]);
      if (c === 'z') scree.push([r3(x), r3(x + a), r3(y), b, n || Math.max(2, Math.round(a / 1.5))]);
      if (c === 'q') { const h = n || 3.5; cables.push([r3(x - 3), r3(y + h), r3(x + a + 3), r3(y + dy + h)]); }
      if (c === 'p') ferries.push([r3(x), r3(x + a), r3(y), b, n || 0]);
      if (c === 'Q') quakes.push([r3(x), r3(x + a), r3(y), b, n || 0, op[4] || Math.max(2, Math.round(a / 2))]);
      cur.push([r3(x), r3(y - PIT)]);
      segs.push(cur); tops.push(top);
      x += a; y += dy;
      cur = [[r3(x), r3(y - PIT)], [r3(x), r3(y)]]; top = [[r3(x), r3(y)]];
    }
  }
  const endX = x;
  pt(x + 45, y);
  cur.push([r3(x), r3(y + 20)]);
  segs.push(cur); tops.push(top);
  let lo = Infinity, hi = -Infinity;
  for (const t of tops) for (const p of t) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  for (const k of items) { const g = groundAt({ tops }, k[0]); k[1] = r3(g === null ? k[1] : g); }   // [x, земля]
  for (const k of cans.concat(gems, chargers)) { const g = groundAt({ tops }, k[0]); k[1] = r3((g === null ? k[2] : g) + k[1]); k.length = 2; }   // над пропастью — от карандаша
  for (const f of XPOST) f({ tops, roofs }, xl);
  return { ...xl, segs, tops, roofs, ice, spikes, walls, boxes, winds, thin, buttons, gates, snow, lifts, scree, cables, lakes, rocks, geysers, avs, anchors,
    pads, cans, gems, zerog, shade, mets, heavy, rails, ferries, dust, quakes, doors, belts, presses, wgates, hoppers, lasers, marks, steel, fields, chargers, items, endX, x0: -14, lo, hi, killY: lo - 8 };
}
// высота потолка пещеры над x (или null)
function roofAt(tr, x) { for (const [a, b, y0, y1] of tr.roofs || []) if (x >= a && x <= b) return y0 + (y1 - y0) * (x - a) / (b - a || 1); return null; }
// порыв: 1 — дует, 0 — тихо (P — период, s — сдвиг); ветер без порывов дует всегда. Нарастает и стихает за 0,4 с
function gustK(P, s, t) {
  if (!P || t == null) return 1;
  const ph = (((t - (s || 0)) % P) + P) % P, half = P / 2;
  return ph >= half ? 0 : clamp(Math.min(ph, half - ph) / 0.4, 0, 1);
}
// ветер в точке x: [fx, fy] (Н на 1 м²); t — время заезда (для порывов)
function windAt(tr, x, y, t) {
  let fx = 0, fy = 0;
  for (const [a, b, wx, wy, top, P, s] of tr.winds || []) if (x >= a && x <= b) { const k = (y == null ? 1 : clamp((top - y) / 2, 0, 1)) * gustK(P, s, t); fx += wx * k; fy += wy * k; }
  return [fx, fy];
}
// подъёмник [x0, x1, y0, y1, P, s]: где верх площадки в момент t (по расписанию; у подъёмника по вызову — внизу)
function liftY(L, t) {
  const [, , y0, y1, P, s] = L;
  if (!P || t == null) return y0;
  const ph = ((((t - (s || 0)) % P) + P) % P) / P, e = (u) => (1 - Math.cos(Math.PI * u)) / 2;
  if (ph < 0.3) return y0;
  if (ph < 0.5) return y0 + (y1 - y0) * e((ph - 0.3) / 0.2);
  if (ph < 0.8) return y1;
  return y1 + (y0 - y1) * e((ph - 0.8) / 0.2);
}
// Луна: участок-отрезок [x0, x1, …] из списка, в котором точка x (или null)
function inSpan(list, x) { for (const s of list || []) if (x >= s[0] && x <= s[1]) return s; return null; }
// парящая платформа [x0, x1, y, P, s]: где её центр в момент t (ширина — FERRY_W)
const FERRY_W = 5, QUAKE_T = 2.4, QUAKE_A = 0.32;
function ferryX(F, t) {
  const [x0, x1, , P, s] = F, a = x0 + FERRY_W / 2 + 0.05, b = x1 - FERRY_W / 2 - 0.05;
  if (!P) return a;   // по вызову: ждёт у левого края
  const ph = ((((t - (s || 0)) % P) + P) % P) / P, e = (u) => (1 - Math.cos(Math.PI * u)) / 2;
  if (ph < 0.3) return a;
  if (ph < 0.5) return a + (b - a) * e((ph - 0.3) / 0.2);
  if (ph < 0.8) return b;
  return b + (a - b) * e((ph - 0.8) / 0.2);
}
// лунотрясение [x0, x1, y, P, s, n]: трясёт ли в момент t
function quakeOn(Q, t) { const ph = ((((t - Q[4]) % Q[3]) + Q[3]) % Q[3]); return ph < QUAKE_T; }
// пресс [x, y, P, s, H]: на какой высоте над землёй его низ в момент t
const PRESS_W = 1.6;
function pressH(Pr, t) {
  const [, , P, s, H] = Pr, ph = ((((t - s) % P) + P) % P), a = PHYS.pressDown, b = a + PHYS.pressHold, c = b + PHYS.pressUp;
  if (ph < a) return H * (1 - (ph / a) ** 2);
  if (ph < b) return 0;
  if (ph < c) return H * (ph - b) / PHYS.pressUp;
  return H;
}
// лазер [x, y, P, s, h]: горит ли в момент t (первую половину периода)
function laserOn(Z, t) { const ph = ((((t - Z[3]) % Z[2]) + Z[2]) % Z[2]); return ph < Z[2] / 2; }
// на конвейере ли точка x: [x0, x1, y, v] или null
function beltAt(tr, x) { for (const b of tr.belts || []) if (x >= b[0] && x <= b[1]) return b; return null; }
// вода в точке x: уровень воды (или null)
function waterAt(tr, x) { for (const [a, b, y] of tr.lakes || []) if (x >= a && x <= b) return y; return null; }
// течение реки в точке x (м/с)
function currentAt(tr, x) { for (const [a, b, , u] of tr.lakes || []) if (x >= a && x <= b) return u || 0; return 0; }
// гейзер [x, y, P, s, H]: бьёт ли в момент t (первые GEY_T секунд каждого периода)
const GEY_T = 1.4;
function geyserOn(g, t) { const ph = ((((t - g[3]) % g[2]) + g[2]) % g[2]); return ph < GEY_T; }
// канат [ax, ay, bx, by]: высота в точке x
const cableY = (cb, x) => cb[1] + (cb[3] - cb[1]) * (x - cb[0]) / (cb[2] - cb[0]);
// в снегу ли точка x
function onSnow(tr, x) { for (const [a, b] of tr.snow || []) if (x >= a && x <= b) return true; return false; }
// на льду ли точка x
function onIce(tr, x) { for (const [a, b] of tr.ice || []) if (x >= a && x <= b) return true; return false; }
// высота земли в точке x (верхняя кромка; над пропастью — null)
function groundAt(tr, x) {
  let best = null;
  for (const t of tr.tops) {
    const n = t.length; if (n < 2 || x < t[0][0] || x > t[n - 1][0]) continue;
    let lo = 0, hi = n - 2;   // первый отрезок, который доходит до x (точки идут слева направо) — на длинной трассе перебирать все дорого
    while (lo < hi) { const m = (lo + hi) >> 1; if (t[m + 1][0] < x) lo = m + 1; else hi = m; }
    for (let k = lo; k + 1 < n && t[k][0] <= x; k++) {
      const a = t[k], b = t[k + 1];
      if (x < a[0] || x > b[0]) continue;
      const y = a[0] === b[0] ? Math.max(a[1], b[1]) : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
      best = best === null ? y : Math.max(best, y);
    }
  }
  return best;
}
