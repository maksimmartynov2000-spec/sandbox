// Загружает физику и ядро игры (src/vendor/planck.min.js + src/js/00–49) в отдельную область, как в браузере.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const NAMES = ['WORLDS', 'wkey', 'T', 'ENDLESS', 'endlessLv', 'glueStages', 'stageOf', 'stageOps', 'partsFor2', 'partsFor3', 'currentAt', 'geyserOn', 'GEY_T', 'PARTS', 'PART_IDS', 'PHYS', 'newMachine', 'canPlace', 'placePart', 'removePart', 'partHit', 'fitMachine', 'movePart', 'bringMachine', 'machineBox', 'topAt', 'onIce', 'targetsOf', 'mCount', 'trailerAt', 'hitchOf', 'levelGrid', 'trlSprings', 'trailerSpan',
  'buildTrack', 'groundAt', 'simCreate', 'simStep', 'simStars', 'simRun', 'refCtl', 'roofAt', 'windAt', 'gustK', 'onSnow', 'liftY', 'waterAt', 'cableY', 'inSpan', 'ferryX', 'quakeOn', 'FERRY_W', 'QUAKE_T', 'LEVELS', 'M3', 'M4', 'M5', 'steelNear', 'W5_UNLOCK', 'partsFor5', 'pressH', 'laserOn', 'PRESS_W', 'beltAt', 'inHopper', 'L', 'B', 'REFS', 'mkM', 'WX', 'XHOLD', 'XPRESS', 'XPH', 'XCNT', 'M6', 'M7', 'M8', 'M9', 'M10', 'SPLASH', 'SPLASH_RUN', 'splashLevel', 'splashCtl', 'DT'];
function load() {
  const root = path.join(__dirname, '..', 'src');
  const dir = path.join(root, 'js');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f < '5').sort();
  const code = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const ctx = vm.createContext({ console, Math });
  vm.runInContext(fs.readFileSync(path.join(root, 'vendor', 'planck.min.js'), 'utf8'), ctx);
  const names = NAMES.filter((n) => new RegExp('(const|function|let) ' + n + '\\b').test(code));
  return vm.runInContext(code + '\n;({' + names.join(',') + '})', ctx);
}
module.exports = { load };
