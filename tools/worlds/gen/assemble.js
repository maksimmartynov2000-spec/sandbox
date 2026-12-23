// node assemble.js <мир> → <игра>/src/js/<файл> из $OUT/wN/p_sd1…sd4.js, p_sa1…sa4.js (файл уровней мира заменяется целиком)
const fs = require('fs'), { GAME, OUT, load } = require('../paths');
const W = +process.argv[2], FILE = { 6: '4b-levels6.js', 7: '4d-levels7.js', 8: '4f-levels8.js', 9: '4h-levels9.js', 10: '4j-levels10.js' }[W], WHO = { 6: ['шестого', 'Океан'], 7: ['седьмого', 'Вулкан'], 8: ['восьмого', 'Парк'], 9: ['девятого', 'Джунгли'], 10: ['десятого', 'Будущее'] }[W];
const q = (s) => s.replace(/"((?:[^"\\]|\\.)*)"/g, (m, x) => (x.includes("'") ? m : `'${x}'`)).replace(/\{'(\w+)':/g, '{ $1: ').replace(/, ?'(\w+)': ?/g, ', $1: ').replace(/(\d)\}/g, '$1 }');
let out = `// ===================== Уровни ${WHO[0]} мира «${WHO[1]}» =====================
// Сделаны генератором: окна кнопок, ожидания и числа трасс подобраны симуляцией, проверяются tests/levels.js. Поля — как в 40-levels.js,
// кнопки этого мира в эталоне (ref) — отрезки или точки x с именами из WX[${W}].pads. «Автопилот» ничего не жмёт: механизмы слушаются датчиков.
`;
for (const [m, T] of [['d', 'Водитель'], ['a', 'Автопилот']]) { out += `\n// --- «${T}» ---\n`; for (let k = 1; k <= 4; k++) out += q(fs.readFileSync(`${OUT}/w${W}/p_s${m}${k}.js`, 'utf8').replace(/, {2}/g, ', ')); }
fs.writeFileSync(`${GAME}/src/js/${FILE}`, out);
const G = load(); console.log(FILE, (out.length / 1024).toFixed(0) + ' КБ', G.LEVELS['drive' + W].length, G.LEVELS['auto' + W].length);
