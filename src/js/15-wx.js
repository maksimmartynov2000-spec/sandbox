// ===================== Миры с шестого: общий каркас =====================
// WX[w] — описание мира (файлы 16-w6.js и дальше):
//   name, sub — название и подпись; base, unlock — детали и на каком уровне новая открывается (как W5_BASE, W5_UNLOCK)
//   g — тяжесть, tq — множитель силы моторов (при слабой тяжести моторы слабее, иначе машинка встаёт на дыбы)
//   create(S) — после создания заезда; ctl(S, inp, auto, sense, senseUp) — управление новыми деталями → S.xi;
//   step(S, gas) — до шага физики, after(S) — после; fail(S, c) — причина проигрыша или null; hud(S) — строка в шапке
//   pads — кнопки «Водителя», why / whyAuto — советы после проигрыша, whyMap — причины своими словами, autoTxt — про автопилот
//   ico — значок мира (svg 24×24), words — слова заданий: bring, collect [одна, несколько], items, gems, fail…
//   рисунок мира — в 66-…: WX[w].look = { back, decor, stat, build, run, front, fx, item, gem, dust }, цвета — COLX[w], звуки — WX_SND
const WX = {};
// Деталь нового мира. P.x — как она устроена: hb — полуразмеры [x, y] (или r — круг), dy — сдвиг вверх, d — плотность, turn — рисунок и форма
// поворачиваются по направлению d; box — место на сетке; ord — порядок рисования; draw(c, x, y, q, o) — рисунок
const XCODE = {};     // код детали в короткой записи машинки (38-mk.js)
function xPart(id, code, P) { PARTS[id] = P; PART_IDS.push(id); XCODE[code] = id; }
const isWheelT = (t) => t === 'wheel' || t === 'big' || !!(PARTS[t] && PARTS[t].wheel);   // катится: колёса всех миров
// Команды трассы новых миров: XOPS[имя](P, op), P — карандаш: { x, y, pt, curve, gap, add(список, запись) }; списки — XLISTS
const XOPS = {}, XLISTS = [], XPOST = [];   // XPOST — доделать, когда вся земля готова (высота над землёй)
function xOp(name, list, f) { XOPS[name] = f; if (list && !XLISTS.includes(list)) XLISTS.push(list); }
// управление: XHOLD — кнопки, которые держат (в эталоне — отрезки x), XPRESS — которые нажимают (в эталоне — точки x)
const XHOLD = [];
const XPRESS = [];
// чего может ждать эталон (ref.hold): XPH[вид](S, номер) → [период, сдвиг]; XCNT[вид](tr) — сколько таких участков (для склейки испытаний)
const XPH = {}, XCNT = {};
// предмет на трассе в новых мирах: над землёй на высоте h
const xUp = (tr, x, h, y) => { const g = groundAt(tr, x); return +((g === null ? y : g) + h).toFixed(3); };
// все тела машинки (кроме груза)
const carBodies = (S) => S.bodies.map((b) => b.body).concat(S.wheels.map((w) => w.body), S.skis.map((w) => w.body), S.legs.map((w) => w.body));
// задевает ли машинка (груз, прицеп) круг с центром x, y и радиусом r
function touchesDisc(S, x, y, r, also) {
  const pl = planck; let hit = false;
  S.world.queryAABB(pl.AABB(pl.Vec2(x - r, y - r), pl.Vec2(x + r, y + r)), (f) => {
    const u = f.getUserData(); if (u !== 'm' && u !== 'trl' && u !== 'ski' && !(also && also.includes(u))) return true;
    const xf = f.getBody().getTransform();
    for (let k = 0; k < 13; k++) { const a = k * Math.PI / 6, q = k === 12 ? 0 : r; if (f.getShape().testPoint(xf, pl.Vec2(x + Math.cos(a) * q, y + Math.sin(a) * q))) { hit = true; return false; } }
    return true;
  });
  return hit;
}
// груз не трётся о колёса своей машинки (после жёсткой посадки он прижимался к большому колесу и тормозил его)
function noRub(S) {
  const isW = (f) => f.getUserData() === 'm' && S.wheels.some((w) => w.body === f.getBody());
  S.world.on('pre-solve', (ct) => { const a = ct.getFixtureA(), b = ct.getFixtureB(); if ((a.getUserData() === 'cargo' && isW(b)) || (b.getUserData() === 'cargo' && isW(a))) ct.setEnabled(false); });
}
// держит машинку ровно (как маневровые сопла): крутит к горизонтали
function levelCar(S, k) {
  for (const x of S.bodies) { const B = x.body, a = Math.atan2(Math.sin(B.getAngle()), Math.cos(B.getAngle())), w = B.getAngularVelocity(); B.setAngularVelocity(w + (-a * k - w) * 0.12); }
}
const phaseOf = (t, P, s) => ((((t - (s || 0)) % P) + P) % P);
// нажали (а не держат) кнопку k: вызывать раз за шаг
const pressed = (S, inp, k) => { const P = S.xprev || (S.xprev = {}), v = !!inp[k], r = v && !P[k]; P[k] = v; return r; };
// стоит ли машинка хоть одним колесом на чём-нибудь твёрдом
const wheelsOn = (S) => S.wheels.some((w) => { for (let e = w.body.getContactList(); e; e = e.next) if (e.contact.isTouching() && !e.contact.getFixtureA().isSensor() && !e.contact.getFixtureB().isSensor()) return true; return false; });
