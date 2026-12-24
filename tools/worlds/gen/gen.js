// node gen.js <мир> <файл-спек> <out> [номера — тогда в out строки с номером: node gen/put.js вставит их в игру]   (SBX — копия игры, OFF — сколько уровней ряда уже есть)
// спек: module.exports = (G, M) => [[режим 'drive'|'auto', поля | (p) => поля, варианты], …]
const fs = require('fs'), path = require('path');
const G = require('../paths').load();
const W = +process.argv[2], specFile = path.resolve(process.argv[3]), out = process.argv[4], only = (process.argv[5] || '').split(',').filter(Boolean).map(Number);
const ML = G['M' + W], spec = require(specFile)(G, ML), OFF = +(process.env.OFF || 0), VERB = !!process.env.V;
const HOLDK = ['gad', 'fan', 'servo', 'pist', 'mag', 'jet', 'slow', 'stop', 'tip', 'winch'].concat(G.XHOLD), PRESSK = ['drop', 'pop'].concat(G.XPRESS);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const mname = (m) => { for (const [k, v] of Object.entries(ML)) if (v === m) return 'M' + W + '.' + k; throw new Error('машинка не из M' + W); };
const js = (v) => JSON.stringify(v).replace(/"([^"]*)"/g, (q, s) => (s.includes("'") ? q : `'${s}'`)).replace(/,/g, ', ');
const fmtRef = (r) => '{ ' + Object.entries(r).map(([k, v]) => k + ': ' + (k === 'm' ? mname(v) : js(v))).join(', ') + ' }';
const fmtBad = (b) => (Object.keys(b).length === 1 ? `B(${mname(b.m)})` : fmtRef(b));
// короткая запись трассы: число n → ['f', n]; объект в конце команды — кнопки у этого места:
//   { up: [от, до, [длины]] } — держать; { torp: [от, до, шаг] } — нажать; { hold: вид | [вид, назад] } — ждать фазу этой команды
const HOLDCNT = {};
function expand(o) {
  if (!o.tr) return o;
  const n = {}, tr = [], ref = Object.assign({}, typeof o.ref === 'string' ? { m: o.ref } : o.ref);
  for (let op of o.tr) {
    if (op === null || op === undefined || op === false) continue;
    if (typeof op === 'number') op = ['f', op];
    op = op.slice(); const k = tr.length, x = op[op.length - 1], w = x && typeof x === 'object' && !Array.isArray(x) ? op.pop() : null;
    if (w) for (const b in w) {
      if (b === 'hold') { const [kind, back] = [].concat(w.hold), j = n[op[0]] || 0; (ref.hold = ref.hold || []).push(['?' + k, kind, j, back || 7]); }
      else for (const z of Array.isArray(w[b][0]) ? w[b] : [w[b]]) (ref[b] = Array.isArray(ref[b]) ? ref[b] : []).push(['?' + k, z.slice(0, 2), ...z.slice(2)]);
    }
    const cnt = HOLDOP[op[0]]; if (!cnt || cnt(op)) n[op[0]] = (n[op[0]] || 0) + 1;
    tr.push(op);
  }
  return Object.assign({}, o, { tr, ref });
}
// какие команды считаются при нумерации (мины, приливы — только с периодом)
const HOLDOP = { mine: (o) => o[4], cur: (o) => o[3] };
const combos = (v) => { let o = [{}]; for (const [k, vals] of Object.entries(v || {})) { const n = []; for (const c of o) for (const x of vals) n.push(Object.assign({}, c, { [k]: x })); o = n; } return o; };
const ang = (S) => Math.abs(Math.atan2(Math.sin(S.cab.getAngle()), Math.cos(S.cab.getAngle())));
const TMAX = 60, PRESS = require('./press'), RAND = +(process.env.RAND || 25);   // RAND — случайных заездов каждой «чужой» машинкой
const lines = []; let bad = 0;
const [PK, PN] = (process.env.PART || '1/1').split('/').map(Number);
spec.forEach((e, idx) => {
  const [mode, f, vary] = e, key = mode + W, i = OFF + idx + 1;
  if (only.length && !only.includes(i)) return;
  if (idx % PN !== PK - 1) return;
  const cs = combos(vary); let last = null;
  for (const c of cs) { const r = make(key, i, expand(typeof f === 'function' ? f(c) : f), c); if (r.ok) alien(r, f, key, i); if (!last || r.ok || r.msgs.length < last.msgs.length) last = r; if (r.ok) break; if (VERB) console.log('   ~', i, JSON.stringify(c), r.msgs.join('; ')); }
  // «ещё».not — машинки, которые не должны пройти, даже если подобрать им кнопки заново; ALT=SUB,SUB2 — просто показать, кто ещё проходит
  if (last.ok) for (const m of (process.env.ALT || '').split(',').filter(Boolean)) last.line += ' ' + (passes(m, last, f, key, i) ? '+' : '−') + m;
  if (!last.ok) bad++;
  console.log(last.line); lines.push(PN > 1 || only.length ? i + '\t' + last.src : last.src);
});
// проходит ли уровень машинка m: сначала с подбором кнопок у препятствий, потом случайными нажатиями (press.js)
function passes(m, r0, f, key, i) {
  const lv = G.LEVELS[key][i - 1], keep = Object.assign({}, lv), o = expand(typeof f === 'function' ? f(r0.pv) : f);
  const r = make(key, i, Object.assign({}, o, { ref: Object.assign({}, o.ref, { m }), easy: 1, bad: [], not: 0 }), r0.pv);
  for (const k of Object.keys(lv)) delete lv[k]; Object.assign(lv, keep);
  return !r.msgs.some((q) => /эталон/.test(q)) || PRESS.tries(G, lv, G['M' + W][m], RAND, i, 1).ok > 0;
}
function alien(r, f, key, i) { for (const m of r.not || []) if (passes(m, r, f, key, i)) { r.ok = false; r.msgs.push('проходит и ' + m); r.line = r.line.replace(' ok ', ' XX ') + ' !! проходит и ' + m; return; } }
function make(key, i, o1, pv) {
  const o0 = JSON.parse(JSON.stringify(o1)), msgs = [], mode = key.replace(/\d+$/, '');
  const xAt = (k) => G.buildTrack(o0.tr.slice(0, k)).endX, yAt = (k) => { const t = G.buildTrack(o0.tr.slice(0, k)); return G.groundAt(t, t.endX); };
  const res = (v) => (typeof v === 'string' && /^@\d+:/.test(v) ? r2(xAt(+v.slice(1, v.indexOf(':'))) + +v.slice(v.indexOf(':') + 1)) : Array.isArray(v) ? (typeof v[0] === 'string' && /^@\d+$/.test(v[0]) ? [r2(xAt(+v[0].slice(1)) + v[1]), r2(xAt(+v[0].slice(1)) + v[2]), ...v.slice(3)] : v.map(res)) : v);
  const mk = (r) => { r = typeof r === 'string' ? { m: r } : Object.assign({}, r); for (const k in r) if (k !== 'm') r[k] = res(r[k]); const n = r.m; r.m = ML[n]; if (!r.m) throw new Error('нет машинки ' + n); return r; };
  const ref = mk(o0.ref), easy = o0.easy, tm = o0.tm, gems = o0.gems, sf = o0.sf || 0.45, not = o0.not;
  let bads = (o0.bad || []).map(mk);
  for (const k of ['ref', 'bad', 'easy', 'tm', 'gems', 'sf', 'not']) delete o0[k];
  for (const k of ['target', 'basket', 'zone']) if (o0[k] != null) o0[k] = res(o0[k]);
  while (G.LEVELS[key].length >= i) G.LEVELS[key].pop();
  while (G.LEVELS[key].length < i - 1) G.LEVELS[key].push({});
  G.L(key, Object.assign({}, o0, { ref, bad: bads }));
  const lv = G.LEVELS[key][i - 1];
  const need = (x) => (S) => (S.gems || []).every((g) => g.got || g.x > x) && (lv.task !== 'shoot' || S.tgts.every((g) => g.hit || g.x > x));
  const run = (m, r, rec) => { const S = G.simCreate(lv, m, mode), ctl = G.refCtl(r), P = []; while (S.state === 'run' && S.t < TMAX + 8) { G.simStep(S, ctl(S)); if (rec) P.push([S.cabPos().x, S.cabPos().y]); } S.path = P; return S; };
  // доезжает ли до cap (или выигрывает): стоя на колёсах, не бросая груз
  const reach = (r, cap) => {
    const S = G.simCreate(lv, r.m, mode), ctl = G.refCtl(r); let bx = -1e9, bt = 0;
    while (S.state === 'run' && S.t < TMAX && S.t - bt < (r.hold ? 14 : 4)) { G.simStep(S, ctl(S)); const x = S.cabPos().x; if (x > bx + 0.05) { bx = x; bt = S.t; } if (x >= cap && S.gup && ang(S) > 2.5 && need(x - 2)(S)) return { ok: true, bx, t: S.t };   // едет по потолку
      if (x >= cap && ang(S) < 0.6 && need(x - 2)(S)) { const g = G.groundAt(S.tr, x); if (g !== null && S.cabPos().y - g < 3.2) return { ok: true, bx, t: S.t }; } if (x > cap + 9) break; }
    return { ok: S.state === 'win', bx, t: S.t };
  };
  // окна '?k' подбираются слева направо: [ '?k', [от, до], [длины], шаг ] для кнопок «держать», ['?k', [от, до], шаг] — для «нажать», ['?k', вид, номер, назад] — ждать
  const qs = [], isQ = (w) => Array.isArray(w) && typeof w[0] === 'string' && w[0][0] === '?';
  for (const k of [...HOLDK, ...PRESSK, 'hold']) if (Array.isArray(ref[k]) && ref[k].some(isQ)) { const L0 = ref[k]; const l = { k, cur: L0.filter((w) => !isQ(w)) }; ref[k] = l.cur.slice(); L0.forEach((w) => { if (isQ(w)) { const kk = +w[0].slice(1); qs.push({ l, w, kk, x0: xAt(kk), x: xAt(kk) + (k === 'hold' ? -(w[3] || 7) : (w[1] ? w[1][0] : -8)) }); } }); }
  qs.sort((a, b) => a.x - b.x || a.kk - b.kk);
  const srt = (l) => { ref[l.k] = l.cur.slice().sort((a, b) => (Array.isArray(a) ? a[0] - b[0] : a - b)); };
  qs.forEach((q, qi) => {
    if (q.skip) return;
    // два «держать» подряд над одной пропастью (w[4] === 'pair'): подбираются вместе — первое без второго до земли не доводит
    if (q.w[4] === 'pair') {
      const z = qs.slice(qi + 1).find((y) => y.l === q.l), nn = qs.slice(qi + 1).find((y) => y !== z), k = q.l.k, D1 = [], D2 = [], sp = q.w[3] || 1;
      for (let d = q.w[1][0]; d <= q.w[1][1] + 1e-6; d += sp) D1.push(d); for (let d = z.w[1][0]; d <= z.w[1][1] + 1e-6; d += sp) D2.push(d);
      const cap = Math.min(nn ? nn.x - 0.5 : Infinity, xAt(z.kk + 1 + (q.w[5] || 1)) + 5), A = [D1, q.w[2], D2, z.w[2]], T = {}, mkw = (I) => [[r2(q.x0 + D1[I[0]]), r2(q.x0 + D1[I[0]] + A[1][I[1]])], [r2(z.x0 + D2[I[2]]), r2(z.x0 + D2[I[2]] + A[3][I[3]])]];
      const val = (I) => { if (I.some((v, n) => v < 0 || v >= A[n].length)) return 0; const key = I.join(); if (key in T) return T[key]; const W = mkw(I); if (W[1][0] < W[0][1] + 0.4) return (T[key] = 0); ref[k] = q.l.cur.concat(W); return (T[key] = reach(ref, cap).ok ? 1 : 0); };
      let bs = 0, bI = null; for (let a = D1.length - 1; a >= 0; a -= 2) for (let b = 0; b < A[1].length; b++) for (let c = 0; c < D2.length; c++) for (let e = 0; e < A[3].length; e++) { const I = [a, b, c, e]; if (!val(I)) continue; let sc = 1; for (let n = 0; n < 4; n++) for (const u of [-1, 1]) { const J = I.slice(); J[n] += u; sc += val(J); } if (sc > bs) { bs = sc; bI = I; } }
      if (!bI) msgs.push('пара окон ' + k + ' не найдена'); else if (bs < 5) msgs.push('пара окон ' + k + ' узкая ' + bs);
      q.l.cur.push(...mkw(bI || [0, 0, 0, 0])); srt(q.l); z.skip = 1; return;
    }
    const k = q.l.k, w = q.w, pq = HOLDK.includes(k) && qs.slice(qi + 1).find((z) => z.kk === q.kk && PRESSK.includes(z.l.k)), nx = qs.slice(qi + 1).find((z) => z !== pq && z.x > q.x + 0.01);
    const capN = nx ? nx.x - 0.5 : Infinity, opEnd = xAt(q.kk + 1);
    const set = (v) => { ref[k] = q.l.cur.concat([v]).sort((a, b) => (Array.isArray(a) ? a[0] - b[0] : a - b)); };
    let best = null;
    // «держать» и «нажать» над одной командой: пока держим, нажатие — примерно там, где ему быть
    const pq0 = pq && (ref[pq.l.k] || []).slice();
    if (pq) { const A = pq.w[1] || [-10, 0]; ref[pq.l.k] = pq0.concat([r2(pq.x0 + A[0] + 0.3 * (A[1] - A[0]))]).sort((a, b) => a - b); }
    if (k === 'hold') {
      const back = w[3] || 7, a = r2(q.x0 - back), b = r2(a + Math.max(2.5, back - 4)), S0 = G.simCreate(lv, ref.m, mode), [P] = G.XPH[w[1]] ? G.XPH[w[1]](S0, w[2]) : w[1] === 'x' ? [S0.tr.presses[w[2]][2]] : w[1] === 'z' ? [S0.tr.lasers[w[2]][2]] : [4];
      const cap = Math.min(capN, Math.max(opEnd + 6, q.x0 + 8)), N = Math.max(8, Math.round(P / 0.3)), okA = [];
      for (let n = 0; n < N; n++) { const lo = P * n / N; set([a, b, w[1], w[2], r2(lo), r2(Math.min(P, lo + 0.12))]); okA.push(reach(ref, cap).ok); }
      let bl = 0, bs = 0; for (let s = 0; s < N; s++) { let L = 0; while (L < N && okA[(s + L) % N]) L++; if (L > bl) { bl = L; bs = s; } }
      const st = P / N, lo = bl ? (bs + (bl > 2 ? 0.7 : 0.2)) * st : 0, hi = bl ? (bs + bl - (bl > 2 ? 1 : 0.6)) * st : st;
      best = [a, b, w[1], w[2], r2(lo % P), r2(hi % P)]; if (!bl) msgs.push(`ждать ${w[0]} — нет фазы`);
    } else if (PRESSK.includes(k)) {
      const A = w[1] || [-10, 0], sp = w[2] || 0.5, arr = [];
      const cap = Math.min(capN, Math.max(opEnd + 6, q.x0 + 8));
      for (let d = A[0]; d <= A[1] + 1e-6; d += sp) { set(r2(q.x0 + d)); arr.push([d, reach(ref, cap)]); }
      best = r2(q.x0 + pickRun(arr, w[0]));
    } else {
      const A = w[1] || [-8, 4], Ls = w[2] || [2, 4, 6, 8, 12], sp = w[3] || 1; let bs = -Infinity;
      // нажатие в том же месте (pq): пробуем несколько точек, потом — по-старому, до самого нажатия
      for (const gs of pq ? [0.3, 0.1, 0.6, null] : [null]) {
        const T = {}, cand = [], cN = pq && gs === null ? Math.min(capN, pq.x - 0.5) : capN;
        if (pq) { const B = pq.w[1] || [-10, 0]; ref[pq.l.k] = gs === null ? pq0.slice() : pq0.concat([r2(pq.x0 + B[0] + gs * (B[1] - B[0]))]).sort((a, b) => a - b); }
        for (let d = A[0]; d <= A[1] + 1e-6; d += sp) for (const L of Ls) { const cap = Math.min(cN, Math.max(opEnd + 5, q.x0 + 6, q.x0 + d + L + 1)); set([r2(q.x0 + d), r2(q.x0 + d + L)]); const R = reach(ref, cap); T[r2(d) + ':' + L] = R; cand.push([d, L, R]); }
        for (const [d, L, R] of cand) { const li = Ls.indexOf(L), nb = (dd, l2) => { const z = T[r2(dd) + ':' + l2]; return z && z.ok ? 1 : 0; }; const sc = R.ok ? 1000 + 3 * nb(d - sp, L) + 3 * nb(d + sp, L) + 2 * (nb(d, Ls[li - 1]) + nb(d, Ls[li + 1])) + nb(d - 2 * sp, L) + nb(d + 2 * sp, L) - L * 0.01 : R.bx - 1000; if (sc > bs) { bs = sc; best = [r2(q.x0 + d), r2(q.x0 + d + L)]; } }
        if (bs >= 1000) break;
      }
      if (bs < 1000) msgs.push(`окно ${k} ${w[0]} не найдено (до ${(bs + 1000).toFixed(0)})`);
    }
    q.l.cur.push(best); if (pq) ref[pq.l.k] = pq0; srt(q.l);
  });
  function pickRun(arr, nm) { let bl = 0, bs = -1; for (let s = 0; s < arr.length; s++) { let L = 0; while (s + L < arr.length && arr[s + L][1].ok) L++; if (L > bl) { bl = L; bs = s; } } if (bs < 0) { msgs.push(`точка ${nm} не найдена`); return arr.reduce((b, q) => (q[1].bx > b[1].bx ? q : b))[0]; } return arr[bs + Math.floor((bl - 1) / 2)][0]; }
  const L = G.buildTrack(lv.tr).endX - 12;
  if (L < 80 || L > 150) msgs.push(`длина ${L.toFixed(0)}`);
  if (mode === 'auto' && Object.keys(ref).length > 1) msgs.push('автопилот жмёт');
  lv.lim = G.mCount(ref.m);
  if (G.fitMachine(ref.m, G.levelGrid(lv), lv.parts).parts.length !== ref.m.parts.length) msgs.push('эталон не помещается/недоступен');
  // образцы по пути эталона
  if (gems) {
    const S = run(ref.m, ref, true), tr = G.buildTrack(lv.tr);
    const ops = gems.map((f) => { const p = S.path[Math.floor(S.path.length * f)], g = G.groundAt(tr, p[0]); return ['Y', r1(p[1] - (g === null ? 0 : g)), r1(p[0] - 12)]; });
    o0.tr = ops.concat(o0.tr); lv.tr = o0.tr;
  }
  let R = run(ref.m, ref, true), star = null;
  if (R.state !== 'win') msgs.push(`эталон: ${R.state} ${R.why} x=${R.cabPos().x.toFixed(1)} t=${R.t.toFixed(1)}`);
  else {
    if (tm) { o0.time = Math.ceil(R.t * tm); lv.time = o0.time; }
    const tr = G.buildTrack(lv.tr);
    for (const f of [sf, sf + 0.07, sf - 0.07, sf + 0.14, sf - 0.14, 0.62, 0.3, 0.7]) {
      const p = R.path[Math.floor(R.path.length * f)]; if (!p) continue;
      const g = G.groundAt(tr, p[0]), st = [r1(p[0]), r1(p[1] - (g === null ? 0 : g))];
      if (st[1] < 0.5) continue;
      lv.star = st; const s = G.simStars(run(ref.m, ref)); if (s.goal && s.pick) { star = st; break; }
    }
    if (!star) { msgs.push('звезда не берётся'); delete lv.star; } else lv.star = star;
    const shift = (d) => Object.assign({}, ref, Object.fromEntries(HOLDK.filter((k) => Array.isArray(ref[k])).map((k) => [k, ref[k].map(([a, b]) => [a + d, b + d])])), Object.fromEntries(PRESSK.filter((k) => ref[k]).map((k) => [k, ref[k].map((x) => x + d)])));
    if (mode === 'drive' && [...HOLDK, ...PRESSK].some((k) => Array.isArray(ref[k]))) for (const d of [-0.5, 0.5]) { const S = run(ref.m, shift(d)); if (S.state !== 'win') msgs.push(`нет запаса ${d}: ${S.why || S.state}`); }
    if (lv.load === 'glass' && ((R.glassMax || 0) > 0.8 * G.PHYS.glassDv || (R.joltMax || 0) > 0.8 * G.PHYS.trailer.jolt)) msgs.push(`стекло на пределе ${(R.glassMax || 0).toFixed(2)} ${(R.joltMax || 0).toFixed(2)}`);
    const S3 = run(ref.m, ref); for (let k = 0; k < 400; k++) G.simStep(S3, { gas: 1 }); if (S3.cabPos().x - lv.flag > 0) { /* */ }
    const x1 = R.cabPos().x; if (S3.cabPos().x - x1 > 8) msgs.push('после финиша не встаёт');
  }
  // простые тележки не должны проходить (кроме easy); плохие, которые проходят, выбрасываются
  const same = bads.map((b) => (b.same ? Object.assign({}, ref, { m: b.m }) : b));
  const carts = ['CAR', 'BIG'].filter((n) => ML[n] && ML[n] !== ref.m && !same.some((b) => b.m === ML[n])).map((n) => ({ m: ML[n], cart: n }));
  const all = same.concat(carts), resB = all.map((b) => { if (G.fitMachine(b.m, G.levelGrid(lv), lv.all).parts.length !== b.m.parts.length) { msgs.push('плохая не помещается ' + mname(b.m)); return null; } return run(b.m, b.cart ? Object.assign({}, ref, { m: b.m }) : b); });
  const cw = carts.filter((c, k) => resB[same.length + k] && resB[same.length + k].state === 'win').map((c) => c.cart);
  if (cw.length && !easy) msgs.push('проходит тележка ' + cw.join(', '));
  const pw = same.filter((b, k) => resB[k] && resB[k].state === 'win').map((b) => mname(b.m)); if (pw.length && same.length && pw.length === same.length) msgs.push('плохие проходят ' + pw.join(', '));
  const keep = all.filter((b, k) => resB[k] && resB[k].state !== 'win' && (!b.cart || !easy)).map((b) => { const q = Object.assign({}, b); delete q.cart; delete q.same; for (const k in q) if (k !== 'm' && Array.isArray(q[k]) && !q[k].length) delete q[k]; return q; });
  const ok = !msgs.length, why = resB.filter((S) => S && S.state !== 'win').map((S) => (S.why || 'стоит').slice(0, 16));
  const line = `${key} ${String(i).padStart(3)} ${ok ? 'ok ' : 'XX '} ${lv.n.padEnd(24)} t=${R.t.toFixed(1).padStart(4)} L=${L.toFixed(0)} lim=${lv.lim} ${Object.keys(pv).length ? JSON.stringify(pv) : ''} | ${why.join(' / ')} ${msgs.length ? '!! ' + msgs.join('; ') : ''}`;
  const F = ['n', 'task', 'pad', 'time', 'load', 'cargo', 'trailer', 'target', 'basket', 'drops', 'fill', 'no', 'tr', 'zones', 'zone', 'hint'].filter((k) => o0[k] !== undefined).map((k) => `${k}: ${js(o0[k])}`);
  if (star) F.push(`star: [${star.join(', ')}]`);
  F.push(`lim: ${lv.lim}`, `ref: ${fmtRef(ref)}`); if (keep.length) F.push(`bad: [${keep.map(fmtBad).join(', ')}]`);
  return { ok, msgs, line, not, pv, src: `L('${key}', { ${F.join(', ')} });` };
}
if (out) fs.writeFileSync(out, lines.join('\n') + '\n');
console.log(bad ? `не готово: ${bad}` : 'всё готово');
