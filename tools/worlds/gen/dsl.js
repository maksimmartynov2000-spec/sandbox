// короткая запись уровней: const { d, a } = require('../gen/dsl')({ scr: 1 }, 'scr')
// d(имя, трасса | p => трасса, машинка, подсказка, варианты, ещё)  — «Водитель»; a(…) — «Автопилот»
// ещё: { bad: [...], x: {поля уровня}, r: {поля эталона}, easy, tm, not: [машинки, которые не проходят и с другими кнопками], nb: 1 — без «та же машинка без кнопок» }
module.exports = (defRef, always) => {
  const mk = (mode) => (n, tr, m, hint, vary, o) => [mode, (p) => {
    o = o || {}; const T = typeof tr === 'function' ? tr(p) : tr, r = mode === 'drive' ? Object.assign({}, defRef, o.r) : {};
    const L = Object.assign({ n, tr: T }, typeof o.x === 'function' ? o.x(p) : o.x, hint ? { hint } : {}, { ref: Object.assign({ m }, r) });
    const hasBtn = T.some((q) => Array.isArray(q) && q.length && typeof q[q.length - 1] === 'object' && !Array.isArray(q[q.length - 1]) && Object.keys(q[q.length - 1]).some((k) => k !== 'hold'));
    const bad = (o.bad || []).map((b) => (typeof b === 'string' ? (mode === 'auto' ? { m: b } : Object.assign({ m: b, same: 1 })) : b));
    if (mode === 'drive' && hasBtn && !o.nb) bad.unshift(Object.assign({ m }, defRef));
    if (bad.length) L.bad = bad;
    for (const k of ['easy', 'tm', 'gems', 'sf', 'not']) if (o[k] !== undefined) L[k] = o[k];
    if (o.tm && !(o.x && o.x.task)) L.task = 'time';
    return L;
  }, vary || {}];
  return { d: mk('drive'), a: mk('auto') };
};
