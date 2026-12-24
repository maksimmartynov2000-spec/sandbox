// node rand.js <мир> <машинки через запятую> [номера через запятую] [заездов на пару, 60] [часть/частей]
// Проходит ли готовый уровень «Водителя» машинка, для которой он не сделан, — случайными нажатиями (press.js). «сосед» — эталон прошлого уровня.
const { load } = require('../paths'), G = load(), { tries } = require('./press'), W = +process.argv[2], key = 'drive' + (W > 1 ? W : ''), row = G.LEVELS[key];
const nums = (process.argv[4] || '').split(',').filter(Boolean).map(Number), N = +(process.argv[5] || 60), [pk, pn] = (process.argv[6] || '1/1').split('/').map(Number);
const jobs = (nums.length ? nums : row.map((l) => l.i)).flatMap((i) => process.argv[3].split(',').map((w) => [i, w])).filter((_, k) => k % pn === pk - 1);
for (const [i, w] of jobs) {
  const lv = row[i - 1], r = tries(G, lv, w === 'сосед' ? row[i - 2].ref.m : G['M' + W][w], N, i);
  console.log(`${key} ${i} ${lv.n}: ${w} ${r.same ? 'это и есть эталон' : r.ok ? `ПРОХОДИТ ${r.ok} из ${r.n} ${JSON.stringify(r.ex)}` : 'нет'}`);
}
