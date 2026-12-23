// ===================== Короткая запись машинки (для уровней и эталонных решений) =====================
// mkM([кабина i, j], 'b 0 0 2 0; w 0 0; m 0 0; …'):
//   b — балка, s — пружина (две точки); w — колесо, W — большое колесо, m — мотор, h — шарнир, g — гиря,
//   r i j d — ракета (d: 0 вперёд, 1 вверх, 2 назад, 3 вниз), o — шар, k — крыло, c — сцепка (одна точка); p — пластина (клетка);
//   f i j d — вентилятор (d как у ракеты), v — винт, q — крюк с ящиком, u — зонт, L — лыжа, P — поплавок, X — лебёдка, j i j d — двигатель, t — бак, l — нога, a i j d — серво (d: 0 против часовой, 1 по часовой), e i j d — датчик (d: 0 стена, 1 обрыв, 2 полёт, 3 метка); S k — пружина на колесо прицепа номер k;
//   Лаборатория: M — магнит, B — батарея, K — клешня (одна точка), T — поршень (две точки, от основания к концу), m i j 1 — обратный мотор.
const MK = { b: 'beam', s: 'spring', w: 'wheel', W: 'big', m: 'motor', h: 'hinge', g: 'weight', r: 'rocket', o: 'balloon', k: 'wing', c: 'hitch', p: 'plate', f: 'fan', v: 'prop', q: 'hook', u: 'umbrella', L: 'ski', P: 'float', X: 'winch', j: 'jet', t: 'tank', l: 'leg', a: 'servo', e: 'sensor', M: 'magnet', B: 'battery', K: 'claw', T: 'piston' };
Object.assign(MK, XCODE);
function mkM(cab, spec) {
  const m = { cab: cab.slice(), parts: [] };
  for (const s of spec.split(';').map((x) => x.trim()).filter(Boolean)) {
    const [c, ...n] = s.split(/\s+/);
    if (c === 'S') { m.parts.push({ t: 'spring', tw: +n[0] }); continue; }
    const t = MK[c], v = n.map(Number);
    if (!t) throw new Error('mkM: ' + s);
    const P = PARTS[t];
    if (P.kind === 'edge') m.parts.push({ t, a: [v[0], v[1]], b: [v[2], v[3]] });
    else if (P.kind === 'cell') m.parts.push({ t, c: [v[0], v[1]] });
    else if (t === 'motor' && v[2]) m.parts.push({ t, p: [v[0], v[1]], d: 1 });
    else m.parts.push(PARTS[t].dir ? { t, p: [v[0], v[1]], d: v[2] || 0 } : { t, p: [v[0], v[1]] });
  }
  return m;
}
