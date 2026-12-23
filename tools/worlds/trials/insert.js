// insert.js: вписать испытания версии 23 и бесконечные трассы миров 6–10 в <игра>/src/js/4z-trials.js (после прежних 25 и E(1..5)); повторный запуск заменяет вписанное.
// Для нового мира не нужен: его строки — ins.js <мир> — дописывают в конец списка
const fs = require('fs'), { GAME, OUT } = require('../paths'), HK = JSON.parse(fs.readFileSync(__dirname + '/hold.json')), f = GAME + '/src/js/4z-trials.js'; let s = fs.readFileSync(f, 'utf8');
const A = '// ---------- ещё 175 испытаний (версия 23: по 15 мирам 1–5, по 20 мирам 6–10) ----------\n', B = '// ---------- конец испытаний версии 23 ----------\n';
if (s.includes(A)) s = s.slice(0, s.indexOf(A)) + s.slice(s.indexOf(B) + B.length);
const t = fs.readFileSync(OUT + '/trials/new-trials.txt', 'utf8'), e = [6, 7, 8, 9, 10].map((w) => { const j = JSON.parse(fs.readFileSync(`${__dirname}/endl/${w}.json`)); j.st = j.st.map(([i, t]) => (HK[w + ':' + i] ? [i, t, HK[w + ':' + i]] : [i, t])); return `E(${w}, { m: ${j.m}, st: ${JSON.stringify(j.st).replace(/"([a-zA-Z]+)":/g, '$1: ').replace(/"/g, "'").replace(/,/g, ', ')} });\n`; }).join('');
const i = s.search(/\n+(\/\/[^\n]*\n)?E\(1, /); const j = i < 0 ? -1 : i + 1; if (j < 0) throw 'нет E(1)';
const x = s.lastIndexOf('E(5, '), k = s.indexOf('\n', x) + 1; s = s.slice(0, k) + '\n' + A + t + '// бесконечные трассы миров 6–10\n' + e + B + s.slice(k); fs.writeFileSync(f, s.replace(/\n{3,}/g, '\n\n')); console.log('вписано строк', t.split('\n').length - 1);
