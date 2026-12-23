// общие пути скриптов: SBX — копия игры, на которой считать (по умолчанию этот репозиторий), OUT — куда складывать подсчитанное (.work в git не попадает)
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const GAME = path.resolve(process.env.SBX || ROOT), OUT = path.resolve(process.env.OUT || path.join(ROOT, '.work', 'worlds'));
module.exports = { ROOT, GAME, OUT, load: () => require(path.join(GAME, 'tests', 'load.js')).load() };
