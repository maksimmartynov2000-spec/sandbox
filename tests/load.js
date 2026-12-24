// Загружает физику и ядро игры (src/vendor/planck.min.js + src/js/00–49) в отдельную область, как в браузере.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const NAMES = ['WORLDS', 'wkey', 'T', 'ENDLESS', 'endlessLv', 'glueStages', 'stageOf', 'stageOps', 'partsFor2', 'partsFor3', 'currentAt', 'geyserOn', 'GEY_T', 'PARTS', 'PART_IDS', 'PHYS', 'newMachine', 'canPlace', 'placePart', 'removePart', 'partHit', 'fitMachine', 'movePart', 'bringMachine', 'machineBox', 'topAt', 'onIce', 'targetsOf', 'mCount', 'trailerAt', 'hitchOf', 'levelGrid', 'trlSprings', 'trailerSpan',
  'buildTrack', 'groundAt', 'simCreate', 'simStep', 'simStars', 'simRun', 'refCtl', 'roofAt', 'windAt', 'gustK', 'onSnow', 'liftY', 'waterAt', 'cableY', 'inSpan', 'ferryX', 'quakeOn', 'FERRY_W', 'QUAKE_T', 'LEVELS', 'M3', 'M4', 'M5', 'steelNear', 'W5_UNLOCK', 'partsFor5', 'pressH', 'laserOn', 'PRESS_W', 'beltAt', 'inHopper', 'L', 'B', 'REFS', 'mkM', 'WX', 'XHOLD', 'XPRESS', 'XPH', 'XCNT', 'M6', 'M7', 'M8', 'M9', 'M10', 'SPLASH', 'SPLASH_RUN', 'splashLevel', 'splashCtl', 'DT'];
// load(true) — «другая математика»: G.shift(зерно) — и у каждого пятого sin, cos, atan2… последний знак чуть другой. Так отличаются движки браузеров;
// G.shift(0) — как есть. Надёжный образец проходит уровень при любых таких сдвигах, а не только на той машине, где его подбирали.
function shiftMath() {
  const M = {}; let h = 0;
  for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k];
  for (const k of ['sin', 'cos', 'tan', 'atan2', 'pow', 'hypot', 'exp', 'asin', 'acos', 'log']) {
    const f = Math[k];
    M[k] = (...a) => { const v = f(...a); if (!h || !v || v === 1 || v === -1) return v; h = (h * 1103515245 + 12345) & 0x7fffffff; const z = (h >> 16) % 10; return z > 1 ? v : v * (z ? 1 + 2.3e-16 : 1 - 1.2e-16); };
  }
  return [M, (s) => { h = s ? s * 7919 : 0; }];
}
function load(other) {
  const root = path.join(__dirname, '..', 'src');
  const dir = path.join(root, 'js');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f < '5').sort();
  const code = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const [M, shift] = other ? shiftMath() : [Math, null], ctx = vm.createContext({ console, Math: M });
  vm.runInContext(fs.readFileSync(path.join(root, 'vendor', 'planck.min.js'), 'utf8'), ctx);
  const names = NAMES.filter((n) => new RegExp('(const|function|let) ' + n + '\\b').test(code));
  return Object.assign(vm.runInContext(code + '\n;({' + names.join(',') + '})', ctx), { shift });
}
module.exports = { load };
