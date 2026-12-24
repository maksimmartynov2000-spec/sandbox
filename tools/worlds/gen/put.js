// node put.js <мир> <out из gen.js с номерами> […] — вставить отдельные уровни «Водителя» в готовый файл уровней, остальные строки не трогая.
// Если уровень стоит в испытаниях или на бесконечной трассе, прежние трасса и эталон остаются в поле was: рекорды испытаний не собьются.
const fs = require('fs'), path = require('path'), { GAME, load } = require('../paths');
const W = +process.argv[2], FILE = { 6: '4b-levels6.js', 7: '4d-levels7.js', 8: '4f-levels8.js', 9: '4h-levels9.js', 10: '4j-levels10.js' }[W], p = path.join(GAME, 'src/js', FILE), G = load();
const q = (s) => s.replace(/, {2}/g, ', ').replace(/"((?:[^"\\]|\\.)*)"/g, (m, x) => (x.includes("'") ? m : `'${x}'`)).replace(/\{'(\w+)':/g, '{ $1: ').replace(/, ?'(\w+)': ?/g, ', $1: ').replace(/(\d)\}/g, '$1 }');
const used = new Set(); for (const t of G.LEVELS.trial.filter((x) => x.w === W).concat([G.ENDLESS[W]])) for (const s of t.st) used.add(Array.isArray(s) ? s[0] : s);
const L = fs.readFileSync(p, 'utf8').split('\n'), at = L.map((s, k) => (s.startsWith(`L('drive${W}'`) ? k : -1)).filter((k) => k >= 0);
// значение поля целиком, со всеми вложенными скобками
const part = (s, key) => { const a = s.indexOf(key + ': ') + key.length + 2; let k = a, n = 0; do { if ('[{'.includes(s[k])) n++; if (']}'.includes(s[k])) n--; k++; } while (n); return s.slice(a, k); };
let n = 0;
for (const f of process.argv.slice(3)) for (const row of fs.readFileSync(f, 'utf8').split('\n').filter(Boolean)) {
  const [i, src] = row.split('\t'), k = at[i - 1], next = L[k + 1] || '', two = !L[k].endsWith(' });'), old = L[k] + (two ? next : '');
  const was = old.includes('was: {') ? part(old, 'was') : `{ tr: ${part(old, 'tr')}, ref: ${part(old, 'ref')} }`;
  let s = q(src); if (used.has(+i)) s = s.replace(/ \}\);$/, `,\n  was: ${was} });`);
  L[k] = s; if (two) L[k + 1] = null; n++;
}
fs.writeFileSync(p, L.filter((s) => s !== null).join('\n')); console.log(FILE, 'заменено уровней:', n);
