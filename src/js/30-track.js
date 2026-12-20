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
// В начале — стенка и 12 м ровного, в конце — 45 м ровного (флаг — в 3 м от начала этого участка) и стенка.
const PIT = 30;
function buildTrack(ops) {
  const segs = [], tops = [], roofs = [], ice = [];
  let x = -14, y = 0;
  let cur = [[-14, 20], [-14, 0]], top = [[-14, 0]];
  const r3 = (v) => +v.toFixed(3);
  const pt = (nx, ny) => { x = nx; y = ny; cur.push([r3(x), r3(y)]); top.push([r3(x), r3(y)]); };
  const curve = (L, f) => {
    const n = Math.max(2, Math.ceil(L / 0.5)), x0 = x, y0 = y;
    for (let k = 1; k <= n; k++) pt(x0 + L * k / n, y0 + f(k / n));
  };
  pt(12, 0);
  for (const op of ops) {
    const [c, a, b, n] = op;
    if (c === 'f') pt(x + a, y);
    else if (c === 's') curve(a, (t) => b * (1 - Math.cos(Math.PI * t)) / 2);
    else if (c === 'r') pt(x + a, y + b);
    else if (c === 'h') curve(a, (t) => b * (1 - Math.cos(2 * Math.PI * t)) / 2);
    else if (c === 'v') curve(a, (t) => -b * (1 - Math.cos(2 * Math.PI * t)) / 2);
    else if (c === 'b') curve(a, (t) => b * (1 - Math.cos(2 * Math.PI * t * n)) / 2);
    else if (c === 'w') pt(x, y + a);
    else if (c === 'c') { const x0 = x; pt(x + a, y); roofs.push([r3(x0), r3(x), r3(y + b)]); }
    else if (c === 'i') { const x0 = x; if (b) curve(a, (t) => b * (1 - Math.cos(Math.PI * t)) / 2); else pt(x + a, y); ice.push([r3(x0), r3(x)]); }
    else if (c === 'g') {
      cur.push([r3(x), r3(y - PIT)]);
      segs.push(cur); tops.push(top);
      x += a; y += (b || 0);
      cur = [[r3(x), r3(y - PIT)], [r3(x), r3(y)]]; top = [[r3(x), r3(y)]];
    }
  }
  const endX = x;
  pt(x + 45, y);
  cur.push([r3(x), r3(y + 20)]);
  segs.push(cur); tops.push(top);
  let lo = Infinity, hi = -Infinity;
  for (const t of tops) for (const p of t) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  return { segs, tops, roofs, ice, endX, x0: -14, lo, hi, killY: lo - 8 };
}
// на льду ли точка x
function onIce(tr, x) { for (const [a, b] of tr.ice || []) if (x >= a && x <= b) return true; return false; }
// высота земли в точке x (верхняя кромка; над пропастью — null)
function groundAt(tr, x) {
  let best = null;
  for (const t of tr.tops) {
    for (let k = 0; k + 1 < t.length; k++) {
      const a = t[k], b = t[k + 1];
      if (x < a[0] || x > b[0]) continue;
      const y = a[0] === b[0] ? Math.max(a[1], b[1]) : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
      best = best === null ? y : Math.max(best, y);
    }
  }
  return best;
}
