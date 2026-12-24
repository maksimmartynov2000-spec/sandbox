// Проверка «Sandbox» в браузере: вид на телефонах, планшетах и компьютере (обе ориентации, светлая и тёмная тема),
// главный экран, уровни, мастерская всех 2000 уровней, сборка касаниями, заезд и итог, новинки 51–100 в заезде (тоннель, лёд, мяч, стекло, прицеп — короткий, длинный, двойной, пружины на колёсах прицепа, финальный экзамен,
// мишени, таймер «на время»), новинки миров 6–10, испытания и бесконечные трассы,
// обучение, перенос деталей, «Вернуть», «Гараж», пауза, награды, музыка, настройки, облёт трассы при открытии уровня, конфетти и торможение на финише, заставка (все сцены на всех экранах, касание с 5-й секунды, сама через 10 с, не та же сцена подряд,
// «уменьшение движения», нет после самообновления), обновление в фоне и работа без интернета. Скриншоты — в .work/check/ (посмотреть глазами).
// Запуск: node tools/check.js   (нужен Playwright)      node tools/check.js quick — только iPhone 15 и iPad Pro 11
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TAG = process.env.CHECK_TAG || '';   // параллельные прогоны: CHECK_TAG=-a node tools/check.js only=… devonly — своя папка снимков и сайта
const WORK = path.join(ROOT, '.work', 'check' + TAG);
fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(WORK, { recursive: true });
const QUICK = process.argv.includes('quick');
const DEVONLY = process.argv.includes('devonly'), NODEV = process.argv.includes('nodev');   // только экраны устройств / только облёт, заставка, обновление, офлайн
// part=2/3 — доля заездов и мастерских для одного экрана: части не зависят друг от друга, идут параллельно (тёмная тема — вся в первой части)
const [PK, PN] = ((process.argv.find((a) => a.startsWith('part=')) || 'part=1/1').slice(5)).split('/').map(Number);
let turn = 0; const mine = () => turn++ % PN === PK - 1;
const ONLY = (process.argv.find((a) => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);   // only=ipadmini,desktop — только эти экраны

// копия сайта во временной папке: в ней меняем метку, чтобы изобразить «вышла новая версия»
const SITE = path.join(ROOT, '.work', 'site' + TAG);
fs.mkdirSync(SITE, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const put = (build, ver) => fs.writeFileSync(path.join(SITE, 'index.html'), SRC.replace(/(name="app-build" content=")[^"]*/, '$1' + build).replace(/(name="app-version" content=")[^"]*/, '$1' + (ver || '26')));
for (const f of ['sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) fs.copyFileSync(path.join(ROOT, f), path.join(SITE, f));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let STALE = null;   // метка сборки, которую сервер отдаёт на всё, кроме проверки обновления (?upd=): «кэш хостинга отстал»
const server = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(SITE) || !fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  const body = fs.readFileSync(p);
  res.end(STALE && p.endsWith('index.html') && !/[?&]upd=/.test(req.url) ? body.toString().replace(/(name="app-build" content=")[^"]*/, '$1' + STALE) : body);
});

let fails = 0;
const ok = (cond, what) => { if (!cond) { console.log('  ✗ ' + what); fails++; } else if (process.argv.includes('-v')) console.log('  ✓ ' + what); return cond; };

const DEVICES = [
  ['iphone15', 393, 852], ['iphone15-land', 852, 393], ['ipadpro11', 834, 1194], ['ipadpro11-land', 1194, 834],
  ['ipadmini', 744, 1133], ['iphone-se', 375, 667], ['iphone-se-land', 667, 375], ['desktop', 1440, 900],
];

async function layoutOk(page, label, w, h) {
  const r = await page.evaluate(([w, h]) => {
    const vis = (el) => { if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return false; const q = el.getBoundingClientRect(); return q.width > 0 && q.height > 0; };
    const sw = document.documentElement.scrollWidth, sh = document.documentElement.scrollHeight;
    const small = [...document.querySelectorAll('body *')].filter((el) => vis(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 12)
      .map((el) => el.className || el.tagName);
    const btns = [...document.querySelectorAll('button')].filter((b) => vis(b)).filter((b) => { const q = b.getBoundingClientRect(); return q.height < 40 || q.width < 40; })
      .map((b) => (b.textContent.trim().slice(0, 16) || b.className) + ` ${Math.round(b.getBoundingClientRect().width)}×${Math.round(b.getBoundingClientRect().height)}`);
    // в игре всё на одном экране: кнопки не вылезают за края
    const game = !document.getElementById('game').hidden;
    const out = game ? [...document.querySelectorAll('#game button')].filter((b) => vis(b) && !b.closest('#pal')).filter((b) => { const q = b.getBoundingClientRect(); return q.left < -1 || q.top < -1 || q.right > w + 1 || q.bottom > h + 1; })
      .map((b) => b.textContent.trim().slice(0, 16) || b.className) : [];
    // кнопки в игре не наезжают друг на друга
    const bs = game ? [...document.querySelectorAll('#game button')].filter((b) => vis(b) && !b.closest('#pal') && !b.closest('#gRes') && !b.closest('#gNote')) : [];
    const lap = [];
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i].getBoundingClientRect(), b = bs[j].getBoundingClientRect();
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) lap.push((bs[i].textContent.trim() || bs[i].className) + ' / ' + (bs[j].textContent.trim() || bs[j].className));
    }
    return { sw, sh, small, btns, out, lap, game };
  }, [w, h]);
  ok(r.sw <= w, `${label}: нет прокрутки вбок (${r.sw} ≤ ${w})`);
  if (r.game) ok(r.sh <= h + 1, `${label}: игра без прокрутки вниз (${r.sh} ≤ ${h})`);
  ok(r.small.length === 0, `${label}: нет текста мельче 12px ${r.small.slice(0, 3).join(', ')}`);
  ok(r.btns.length === 0, `${label}: кнопки не меньше 40px ${r.btns.slice(0, 4).join(' | ')}`);
  ok(r.out.length === 0, `${label}: кнопки на экране ${r.out.join(' | ')}`);
  ok(r.lap.length === 0, `${label}: кнопки не наезжают ${r.lap.slice(0, 3).join(' | ')}`);
}

const tapNode = async (page, i, j) => { const [x, y] = await page.evaluate(([i, j]) => window.__app.nodeXY(i, j), [i, j]); await page.mouse.click(x, y); await page.waitForTimeout(40); };
const tool = async (page, t) => { await page.click(`#pal [data-tool="${t}"]`); await page.waitForTimeout(30); };
const closeNote = async (page) => { if (await page.isVisible('#gNote')) await page.click('#gNote [data-g="note"]'); };
const nparts = (page) => page.evaluate(() => window.__app.game().m.parts.length);

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  put('2026-01-01·aaaaaaaa');
  let SPLASH_NAMES = [];
  {
    const ctx = await browser.newContext(); await ctx.addInitScript(() => { window.__noSplash = true; window.__noFly = window.__noTrans = true; window.__noTut = true; });
    const page = await ctx.newPage(); await page.goto(url);
    SPLASH_NAMES = await page.evaluate(() => window.__app.SPLASH.map((s) => s.name));
    await ctx.close();
  }

  for (const [name, w, h] of NODEV ? [] : ONLY.length ? DEVICES.filter((d) => ONLY.includes(d[0])) : QUICK ? DEVICES.filter((d) => ['iphone15', 'ipadpro11'].includes(d[0])) : DEVICES) {
    for (const scheme of PK > 1 ? ['light'] : ['light', 'dark']) {
      turn = 0; const mineL = () => scheme === 'dark' || mine();
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, hasTouch: name !== 'desktop' }); await ctx.addInitScript(() => { window.__noSplash = true; window.__noFly = window.__noTrans = true; window.__noTut = true; });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      const L = `${name} ${scheme}`;
      const main = scheme === 'light' || ['iphone15', 'iphone15-land'].includes(name);
      const shot = async (s) => { if (main) await page.screenshot({ path: path.join(WORK, `${name}-${scheme}-${s}.png`) }); };
      await page.goto(url);
      await page.waitForTimeout(250);
      await layoutOk(page, L + ' главный', w, h); await shot('0home');

      // уровни «Водителя»
      await page.click('[data-act="mode"][data-m="drive"]');
      await page.waitForTimeout(60);
      // экран миров: миры со звёздами
      ok(await page.evaluate(() => document.querySelectorAll('.wcard').length) === 10, `${L}: после режима — экран миров (десять миров)`);
      await layoutOk(page, L + ' миры', w, h); await shot('1worlds');
      await page.click('[data-act="world"][data-k="drive"]');
      await page.waitForTimeout(60);
      await layoutOk(page, L + ' уровни', w, h); await shot('1levels');
      ok(await page.evaluate(() => document.querySelectorAll('.lt:not(.off)').length) === 1, `${L}: сначала открыт только первый уровень`);

      // уровень 1: подсказка, сборка касаниями, заезд, итог
      await page.click('.lt[data-i="1"]');
      await page.waitForTimeout(150);
      ok(await page.isVisible('#gNote'), `${L}: на первом уровне — подсказка`);
      await layoutOk(page, L + ' мастерская с подсказкой', w, h); await shot('2note');
      await closeNote(page);
      const [ci, cj] = await page.evaluate(() => window.__app.game().m.cab);
      await tool(page, 'beam'); await tapNode(page, ci - 1, cj); await tapNode(page, ci, cj); await tapNode(page, ci + 1, cj); await tapNode(page, ci + 2, cj);
      await tool(page, 'wheel'); await tapNode(page, ci - 1, cj); await tapNode(page, ci + 2, cj);
      await tool(page, 'motor'); await tapNode(page, ci - 1, cj); await tapNode(page, ci + 2, cj);
      ok(await nparts(page) === 6, `${L}: машинка собрана касаниями (${await nparts(page)} деталей из 6)`);
      await tool(page, 'motor'); await tapNode(page, 0, 3);
      ok(await nparts(page) === 6, `${L}: мотор без колеса не ставится`);
      await layoutOk(page, L + ' мастерская', w, h); await shot('3build');
      const free = await page.evaluate(() => { const G = window.__app.game(), [x, y] = window.__app.nodeXY(G.grid.W, 0), g = document.querySelector('#gFoot .go').getBoundingClientRect(); return x + 12 < g.left || y + 12 < g.top; });
      ok(free, `${L}: сетка мастерской не уходит под «Пуск»`);
      await page.click('[data-g="preview"]'); await page.waitForTimeout(80); await shot('3preview');
      await page.click('[data-g="preview"]'); await page.waitForTimeout(40);
      await page.click('[data-g="go"]');
      await page.waitForTimeout(100);
      const gas = await (await page.$('[data-pad="gas"]')).boundingBox();
      await page.mouse.move(gas.x + gas.width / 2, gas.y + gas.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(1500);
      ok(await page.evaluate(() => window.__app.game().S.cabPos().x > 1.5), `${L}: «Газ» — машинка едет`);
      await layoutOk(page, L + ' заезд', w, h); await shot('4run');
      ok(await page.evaluate(() => window.__app.busy()), `${L}: во время заезда приложение «занято» (обновление подождёт)`);
      await page.evaluate(() => { window.__fast = 8; });
      await page.waitForSelector('#gRes:not([hidden])', { timeout: 20000 }).catch(() => {});
      await page.evaluate(() => { window.__fast = 1; });
      await page.mouse.up();
      await page.waitForTimeout(300);
      ok(await page.isVisible('#gRes'), `${L}: итог заезда показан`);
      const st = await page.evaluate(() => window.__app.store.get('prog', {}));
      ok(st && st.drive && st.drive[1] && st.drive[1][0], `${L}: звезда за уровень 1 сохранилась`);
      await layoutOk(page, L + ' итог', w, h); await shot('5result');
      await page.click('[data-g="next"]');
      await page.waitForTimeout(150);
      ok(await page.evaluate(() => window.__app.game().lv.i) === 2, `${L}: «Дальше» — уровень 2`);
      // уровни подряд без выхода в меню: кадр рисуется один раз, а не по разу за каждый открытый уровень
      const per = await page.evaluate(async () => {
        for (let i = 3; i < 9; i++) openLevel('drive', i); openLevel('drive', 2);
        const R = window.requestAnimationFrame; let n = 0, f = 0; window.requestAnimationFrame = (q) => { n++; return R.call(window, q); };
        await new Promise((q) => { const t = () => { if (++f < 12) R.call(window, t); else q(); }; R.call(window, t); });
        window.requestAnimationFrame = R; return n / f;
      });
      ok(per > 0.5 && per < 1.3, `${L}: после нескольких уровней подряд кадр рисуется один раз (${per.toFixed(1)})`);
      ok(await nparts(page) > 0, `${L}: на новом уровне — машинка с прошлого`);

      // мастерская всех уровней обоих режимов и всех миров
      for (const mode of await page.evaluate(() => WORLDS.flatMap((W) => [wkey('drive', W.w), wkey('auto', W.w)]))) {
        for (let i = 1; i <= 100; i++) {
          if (!((scheme === 'light' && ['iphone15', 'iphone15-land', 'ipadpro11', 'iphone-se-land'].includes(name)) || i % 6 === 1) || !mineL()) continue;   // все уровни — в светлой теме, в тёмной — каждый шестой
          await page.evaluate(([m, i]) => window.__app.openLevel(m, i), [mode, i]);
          await page.waitForTimeout(40);
          await layoutOk(page, `${L} ${mode} ${i}`, w, h);
          if (main && (/([6-9]|10)$/.test(mode) ? [1, 6, 11, 16, 26, 36, 51, 66, 100].includes(i) : mode.endsWith('5') ? [1, 11, 16, 26, 31, 66, 100].includes(i) : mode.endsWith('4') ? [1, 11, 26, 41, 66, 100].includes(i) : mode.endsWith('3') ? [1, 11, 26, 51, 76, 91].includes(i) : mode.endsWith('2') ? [1, 7, 12, 22].includes(i) : [13, 23, 35, 47].includes(i))) await shot(`6${mode}-${i}`);
          await closeNote(page);
        }
      }
      // автопилот: эталон уровня «Ракета сама» доезжает в браузере
      await page.evaluate(() => { const lv = window.__app.LEVELS.auto[12]; window.__app.openLevel('auto', 13); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(lv.ref.m)); });
      await closeNote(page);
      await page.click('[data-g="go"]');
      await page.evaluate(() => { window.__fast = 4; });
      await page.waitForFunction(() => { const S = window.__app.game().S; return S && S.zoneOn; }, null, { timeout: 15000 }).catch(() => {});
      await page.evaluate(() => { window.__fast = 1; });
      await page.waitForTimeout(500);
      await layoutOk(page, L + ' автопилот', w, h); await shot('7auto');
      await page.evaluate(() => { window.__fast = 8; });
      await page.waitForSelector('#gRes:not([hidden])', { timeout: 20000 }).catch(() => {});
      await page.evaluate(() => { window.__fast = 1; });
      ok(await page.evaluate(() => window.__app.game().S.state === 'won'), `${L}: автопилот с ракетой доезжает`);

      // новинки 51–100 (автопилот, эталонные машинки): тоннель, лёд, мяч, стекло, мишени, на время, прицеп, финальный экзамен — в заезде
      if (scheme === 'light' && (main || name === 'iphone-se')) for (const [i, x, tag] of [[51, 26, 'tunnel'], [53, 26, 'ice'], [55, 20, 'ball'], [57, 22, 'glass'], [59, 30, 'targets'], [61, 26, 'time'], [76, 18, 'trailer'], [82, 22, 'long'], [87, 20, 'tglass'], [90, 22, 'double'], [96, 20, 'dglass'], [100, 40, 'exam']].filter(mine)) {
        if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
        await page.evaluate((i) => { window.__app.openLevel('auto', i); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.auto[i - 1].ref.m)); updCount(); G.dirty = true; }, i);
        await closeNote(page);
        // счётчик деталей для второй звезды виден у «Пуска» и не налезает на него
        const pc = await page.evaluate(() => { const e = document.querySelector('#gCount'), g = document.querySelector('#gFoot .go'); if (!e) return null;
          const a = e.getBoundingClientRect(), b = g.getBoundingClientRect(), G = window.__app.game();
          return { t: e.textContent, want: `${window.__app.mCount(G.m)} из ${G.lv.lim}`, over: e.classList.contains('over'), cross: !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top), vis: a.width > 0 && a.bottom <= innerHeight && a.left >= 0 };
        });
        ok(pc && pc.t.startsWith(pc.want) && !pc.over && !pc.cross && pc.vis, `${L} auto ${i}: счётчик деталей «${pc && pc.t}» виден у «Пуска»`);
        if (i === 51) {
          const ov = await page.evaluate(() => { const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.auto[56].ref.m)); updCount(); const e = document.querySelector('#gCount'); const r = e.classList.contains('over'); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.auto[50].ref.m)); updCount(); return r; });
          ok(ov, `${L}: больше деталей, чем можно, — счётчик красный`);
        }
        if (i === 76) {
          // сцепка: новая деталь в палитре; нажатие на другой узел переносит её (она одна), без неё прицеп стоит
          const hc = await page.evaluate(() => {
            const G = window.__app.game(), b = document.querySelector('#pal [data-tool="hitch"]');
            const n0 = G.m.parts.length;
            const t0 = G.tool; G.tool = 'hitch'; tapAt([3, 0]);
            const moved = G.m.parts.filter((q) => q.t === 'hitch').map((q) => q.p.join(','));
            tapAt([0, 0]); G.tool = t0;
            return { pal: !!b && b.classList.contains('new'), moved: moved.join('|'), n: G.m.parts.length === n0 };
          });
          ok(hc.pal && hc.moved === '3,0' && hc.n, `${L}: сцепка в палитре (новая) и переносится, а не добавляется (${JSON.stringify(hc)})`);
        }
        if (i === 87) {
          // пружины на колёсах прицепа: нажатие пружиной на колесо ставит её (это деталь), второе нажатие снимает
          const sc = await page.evaluate(() => {
            const G = window.__app.game(), lv = G.lv;
            G.m.parts = G.m.parts.filter((q) => q.tw == null); updCount();
            const n0 = window.__app.mCount(G.m), wh = trailerAt(G.m, lv.trailer)[0].wheels;
            const t0 = G.tool; G.tool = 'spring';
            tapAt(wh[0]); tapAt(wh[1]);
            const two = G.m.parts.filter((q) => q.tw != null).map((q) => q.tw).sort().join(','), n2 = window.__app.mCount(G.m);
            tapAt(wh[1]); const one = G.m.parts.filter((q) => q.tw != null).length;
            tapAt(wh[1]); G.tool = t0; updCount();
            return { two, n: n2 - n0, one, cnt: document.querySelector('#gCount').textContent };
          });
          ok(sc.two === '0,1' && sc.n === 2 && sc.one === 1, `${L}: пружина ставится на колесо прицепа и снимается (${JSON.stringify(sc)})`);
          await page.evaluate(() => { window.__app.game().tool = 'spring'; window.__app.game().dirty = true; });
          await page.waitForTimeout(60); await shot('7n-tglass-spring');
          await page.evaluate(() => { window.__app.game().tool = 'beam'; window.__app.game().dirty = true; });
        }
        await page.waitForTimeout(60);
        await layoutOk(page, `${L} auto ${i} мастерская`, w, h);
        if (['tunnel', 'glass', 'trailer', 'long', 'tglass', 'double', 'dglass', 'exam'].includes(tag)) await shot(`7n-${tag}-build`);
        await page.click('[data-g="go"]');
        await page.evaluate(() => { window.__fast = 4; });
        await page.waitForFunction((x) => { const S = window.__app.game().S; return S && (S.cabPos().x > x || S.state !== 'run'); }, x, { timeout: 20000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        await page.waitForTimeout(80);
        await layoutOk(page, `${L} auto ${i} заезд`, w, h); await shot(`7n-${tag}`);
        if (tag === 'time') {
          const t = await page.$eval('#gTask', (e) => e.textContent);
          ok(/^Осталось \d+[.,]\d с из 9$/.test(t), `${L}: на время — в шапке остаток времени («${t}»)`);
        }
        await page.evaluate(() => { window.__fast = 8; });
        await page.waitForSelector('#gRes:not([hidden])', { timeout: 90000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        ok(await page.evaluate(() => window.__app.game().S.state === 'won'), `${L}: автопилот ${i} (${tag}) — эталон проходит в браузере`);
      }

      // второй мир: кнопки механизмов у «Водителя» и заезды автопилота с вентилятором, винтами, крюком, зонтом, шарами, ветром, досками и пещерой
      if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
      await page.evaluate(() => { window.__app.openLevel('drive2', 9); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.drive2[8].ref.m)); updCount(); G.dirty = true; });
      await closeNote(page);
      await page.click('[data-g="go"]'); await page.waitForTimeout(150);
      const pads = await page.evaluate(() => [...document.querySelectorAll('.gads .pad')].map((e) => { const r = e.getBoundingClientRect(); return { k: e.dataset.pad, w: r.width, h: r.height, in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }));
      ok(pads.map((p) => p.k).sort().join(',') === 'drop,fan' && pads.every((p) => p.w >= 44 && p.h >= 44 && p.in), `${L}: у «Водителя» — кнопки только своих механизмов (${JSON.stringify(pads)})`);
      await layoutOk(page, L + ' кнопки механизмов', w, h); await shot('7w2-pads');
      const fan = await (await page.$('[data-pad="fan"]')).boundingBox();
      await page.mouse.move(fan.x + fan.width / 2, fan.y + fan.height / 2); await page.mouse.down(); await page.waitForTimeout(250);
      ok(await page.evaluate(() => window.__app.game().S.fanOn), `${L}: «Вентиляторы» — винты и вентилятор работают, пока держишь`);
      await page.mouse.up();
      await page.click('#gBack'); await page.waitForTimeout(80);   // в мастерскую
      // Луна: кнопка «Двигатели» (с 6-го уровня), горят, пока держишь
      await page.evaluate(() => { window.__app.openLevel('drive3', 6); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.drive3[5].ref.m)); updCount(); G.dirty = true; });
      await closeNote(page);
      await page.click('[data-g="go"]'); await page.waitForTimeout(150);
      const jpads = await page.evaluate(() => [...document.querySelectorAll('.gads .pad')].map((e) => e.dataset.pad));
      ok(jpads.includes('jet'), `${L}: у машинки с двигателями — кнопка «Двигатели» (${jpads.join(',')})`);
      const jb = await page.$('[data-pad="jet"]');
      if (jb) {
        const jbb = await jb.boundingBox();
        await page.mouse.move(jbb.x + jbb.width / 2, jbb.y + jbb.height / 2); await page.mouse.down(); await page.waitForTimeout(250);
        ok(await page.evaluate(() => window.__app.game().S.jetOn), `${L}: «Двигатели» горят, пока держишь`);
        if (main) await shot('7m-jet');
        await page.mouse.up();
      }
      await page.click('#gBack'); await page.waitForTimeout(80);
      // Луна: эталоны автопилота доезжают в браузере (снимок — на доле f трассы)
      if (scheme === 'light' && (main || name === 'iphone-se')) for (const [i, f, tag] of [[1, 0.5, 'moon'], [6, 0.4, 'jetzone'], [11, 0.5, 'land'], [16, 0.4, 'can'], [26, 0.4, 'zerog'], [31, 0.4, 'night'], [36, 0.4, 'meteor'], [51, 0.3, 'rail'], [56, 0.35, 'ferry'], [61, 0.4, 'dust'], [66, 0.4, 'tow'], [76, 0.35, 'heavy'], [81, 0.3, 'quake'], [86, 0.35, 'door'], [91, 0.35, 'crater'], [100, 0.5, 'exam6']].filter(mine)) {
        if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
        await page.evaluate((i) => { window.__app.openLevel('auto3', i); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.auto3[i - 1].ref.m)); updCount(); G.dirty = true; }, i);
        await closeNote(page);
        await page.waitForTimeout(40);
        await page.click('[data-g="go"]');
        await page.evaluate(() => { window.__fast = 4; });
        await page.waitForFunction((f) => { const S = window.__app.game().S; return S && (S.cabPos().x > f * S.tr.endX || S.state !== 'run'); }, f, { timeout: 25000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        await page.waitForTimeout(80);
        await layoutOk(page, `${L} auto3 ${i} заезд`, w, h); await shot(`7m-${tag}`);
        await page.evaluate(() => { window.__fast = 8; });
        await page.waitForSelector('#gRes:not([hidden])', { timeout: 90000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        ok(await page.evaluate(() => window.__app.game().S.state === 'won'), `${L}: мир 3, автопилот ${i} (${tag}) — эталон проходит в браузере`);
      }
      if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
      // Завод: кнопка «Серво» — кузов опрокидывается, пока держишь
      await page.evaluate(() => { window.__app.openLevel('drive4', 1); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.drive4[0].ref.m)); updCount(); G.dirty = true; });
      await closeNote(page);
      await page.click('[data-g="go"]'); await page.waitForTimeout(150);
      const spads = await page.evaluate(() => [...document.querySelectorAll('.gads .pad')].map((e) => e.dataset.pad));
      ok(spads.join(',') === 'servo', `${L}: у машинки с серво — кнопка «Серво» (${spads.join(',')})`);
      const sb = await page.$('[data-pad="servo"]');
      if (sb) {
        const sbb = await sb.boundingBox();
        await page.mouse.move(sbb.x + sbb.width / 2, sbb.y + sbb.height / 2); await page.mouse.down(); await page.waitForTimeout(400);
        ok(await page.evaluate(() => window.__app.game().S.servoOn), `${L}: «Серво» включено, пока держишь`);
        if (main) await shot('7f-servo');
        await page.mouse.up();
      }
      await page.click('#gBack'); await page.waitForTimeout(80);
      // Завод: эталоны автопилота с датчиками доезжают в браузере
      if (scheme === 'light' && (main || name === 'iphone-se')) for (const [i, f, tag] of [[1, 0.35, 'dump'], [11, 0.3, 'gate'], [16, 0.35, 'press'], [22, 0.35, 'gap'], [26, 0.3, 'laser'], [36, 0.3, 'lift'], [42, 0.4, 'hooks'], [66, 0.35, 'tow'], [100, 0.4, 'exam8']].filter(mine)) {
        if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
        await page.evaluate((i) => { window.__app.openLevel('auto4', i); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.auto4[i - 1].ref.m)); updCount(); G.dirty = true; }, i);
        await closeNote(page);
        await page.waitForTimeout(40);
        await page.click('[data-g="go"]');
        await page.evaluate(() => { window.__fast = 4; });
        await page.waitForFunction((f) => { const S = window.__app.game().S; return S && (S.cabPos().x > f * S.tr.endX || S.state !== 'run'); }, f, { timeout: 25000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        await page.waitForTimeout(80);
        await layoutOk(page, `${L} auto4 ${i} заезд`, w, h); await shot(`7f-${tag}`);
        await page.evaluate(() => { window.__fast = 8; });
        await page.waitForSelector('#gRes:not([hidden])', { timeout: 90000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        ok(await page.evaluate(() => window.__app.game().S.state === 'won'), `${L}: мир 4, автопилот ${i} (${tag}) — эталон проходит в браузере`);
      }
      if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
      // Лаборатория: кнопки «Магнит» и «Поршни», магнит держит, пока жмёшь
      await page.evaluate(() => { window.__app.openLevel('drive5', 11); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.drive5[10].ref.m)); updCount(); G.dirty = true; });
      await closeNote(page);
      await page.click('[data-g="go"]'); await page.waitForTimeout(150);
      const lpads = await page.evaluate(() => [...document.querySelectorAll('.gads .pad')].map((e) => e.dataset.pad));
      ok(lpads.join(',') === 'pist', `${L}: у машинки с поршнем — кнопка «Поршни» (${lpads.join(',')})`);
      const pb = await page.$('[data-pad="pist"]');
      if (pb) {
        const pbb = await pb.boundingBox();
        await page.mouse.move(pbb.x + pbb.width / 2, pbb.y + pbb.height / 2); await page.mouse.down(); await page.waitForTimeout(400);
        ok(await page.evaluate(() => window.__app.game().inp.pist), `${L}: «Поршни» выдвинуты, пока держишь`);
        if (main) await shot('7l-piston');
        await page.mouse.up();
      }
      await page.click('#gBack'); await page.waitForTimeout(80);
      await page.evaluate(() => { window.__app.openLevel('drive5', 1); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.drive5[0].ref.m)); updCount(); G.dirty = true; });
      await closeNote(page);
      await page.click('[data-g="go"]'); await page.waitForTimeout(150);
      const mpads = await page.evaluate(() => [...document.querySelectorAll('.gads .pad')].map((e) => e.dataset.pad));
      ok(mpads.join(',') === 'mag', `${L}: у машинки с магнитами — кнопка «Магнит» (${mpads.join(',')})`);
      await page.click('#gBack'); await page.waitForTimeout(80);
      // Лаборатория: эталоны автопилота доезжают в браузере (магниты включены всегда, поршни и клешни — от датчиков)
      if (scheme === 'light' && (main || name === 'iphone-se')) for (const [i, f, tag] of [[1, 0.4, 'wall'], [11, 0.35, 'gate'], [16, 0.35, 'ceil'], [26, 0.3, 'field'], [31, 0.45, 'claw'], [36, 0.5, 'dump'], [66, 0.35, 'tow'], [100, 0.4, 'exam']].filter(mine)) {
        if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
        await page.evaluate((i) => { window.__app.openLevel('auto5', i); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.auto5[i - 1].ref.m)); updCount(); G.dirty = true; }, i);
        await closeNote(page);
        await page.waitForTimeout(40);
        await page.click('[data-g="go"]');
        await page.evaluate(() => { window.__fast = 4; });
        await page.waitForFunction((f) => { const S = window.__app.game().S; return S && (S.cabPos().x > f * S.tr.endX || S.state !== 'run'); }, f, { timeout: 25000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        await page.waitForTimeout(80);
        await layoutOk(page, `${L} auto5 ${i} заезд`, w, h); await shot(`7l-${tag}`);
        await page.evaluate(() => { window.__fast = 8; });
        await page.waitForSelector('#gRes:not([hidden])', { timeout: 90000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        ok(await page.evaluate(() => window.__app.game().S.state === 'won'), `${L}: мир 5, автопилот ${i} (${tag}) — эталон проходит в браузере`);
      }
      if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
      // миры 6–10: у каждого механизма своя кнопка (держать или нажать), она работает; эталоны доезжают в браузере
      for (const [key, i, pad, hold] of [['drive6', 9, 'up,scr', 1], ['drive6', 26, 'torp', 0], ['drive7', 1, 'cool', 1], ['drive7', 11, 'drill', 1], ['drive8', 1, 'turbo', 0], ['drive8', 7, 'gyro', 1], ['drive8', 16, 'fire', 0], ['drive9', 1, 'jump', 0], ['drive9', 16, 'grap', 1], ['drive10', 1, 'blink', 0], ['drive10', 6, 'grav', 1], ['drive10', 16, 'chron', 1]].filter(mineL)) {
        await page.evaluate(([k, i]) => { window.__app.openLevel(k, i); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS[k][i - 1].ref.m)); updCount(); G.dirty = true; }, [key, i]);
        await closeNote(page);
        await page.click('[data-g="go"]'); await page.waitForTimeout(150);
        const xp = await page.evaluate(() => [...document.querySelectorAll('.gads .pad')].map((e) => { const r = e.getBoundingClientRect(); return { k: e.dataset.pad, big: r.width >= 44 && r.height >= 44, in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }));
        const p1 = pad.split(',')[0];
        ok(pad.split(',').every((k) => xp.some((q) => q.k === k)) && xp.every((q) => q.big && q.in), `${L}: ${key} ${i} — кнопки механизмов ${pad} (${JSON.stringify(xp)})`);
        const xb = await page.$(`[data-pad="${p1}"]`);
        if (xb) {
          const b = await xb.boundingBox();
          await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(hold ? 300 : 120);
          ok(await page.evaluate(([k, hold]) => { const { inp, S } = window.__app.game(); return hold ? !!inp[k] && !!S.xi[k] : { torp: () => S.torpQ.length < S.xp.torpedo.length, turbo: () => S.turboAt > 0, fire: () => S.shots.length > 0, jump: () => S.jumpAt > 0, blink: () => S.blinkAt > 0 || S.blinkQ > 0 }[k](); }, [p1, hold]), `${L}: ${key} ${i} — «${p1}» ${hold ? 'работает, пока держишь' : 'срабатывает от нажатия'}`);
          if (main) await shot(`7x-pad-${key}-${p1}`);
          await page.mouse.up(); await page.waitForTimeout(60);
          if (hold) ok(await page.evaluate((k) => !window.__app.game().inp[k], p1), `${L}: ${key} ${i} — отпустили, «${p1}» выключается`);
        }
        await layoutOk(page, `${L} ${key} ${i} кнопки`, w, h);
        await page.click('#gBack'); await page.waitForTimeout(80);
      }
      // миры 6–10: эталоны автопилота с новинками доезжают в браузере
      if (scheme === 'light' && (main || name === 'iphone-se')) for (const [k, i, f] of [
        [6, 1, 0.35], [6, 9, 0.4], [6, 14, 0.4], [6, 16, 0.3], [6, 26, 0.35], [6, 32, 0.35], [6, 36, 0.4], [6, 56, 0.4], [6, 66, 0.4], [6, 100, 0.5],
        [7, 1, 0.35], [7, 6, 0.3], [7, 11, 0.4], [7, 16, 0.4], [7, 21, 0.3], [7, 31, 0.5], [7, 44, 0.4], [7, 66, 0.4], [7, 100, 0.5],
        [8, 1, 0.35], [8, 6, 0.33], [8, 9, 0.35], [8, 11, 0.35], [8, 13, 0.35], [8, 14, 0.35], [8, 16, 0.35], [8, 18, 0.35], [8, 26, 0.4], [8, 66, 0.4], [8, 100, 0.5],
        [9, 1, 0.35], [9, 6, 0.35], [9, 11, 0.35], [9, 14, 0.4], [9, 16, 0.35], [9, 26, 0.4], [9, 31, 0.5], [9, 46, 0.4], [9, 66, 0.4], [9, 100, 0.5],
        [10, 1, 0.35], [10, 6, 0.35], [10, 7, 0.4], [10, 11, 0.35], [10, 12, 0.4], [10, 17, 0.35], [10, 18, 0.35], [10, 19, 0.35], [10, 66, 0.4], [10, 100, 0.5]].filter(mine)) {
        if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
        await page.evaluate(([k, i]) => { window.__app.openLevel(k, i); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS[k][i - 1].ref.m)); updCount(); G.dirty = true; }, ['auto' + k, i]);
        await closeNote(page);
        await page.waitForTimeout(40);
        await page.click('[data-g="go"]');
        await page.evaluate(() => { window.__fast = 4; });
        await page.waitForFunction((f) => { const S = window.__app.game().S; return S && (S.cabPos().x > f * S.tr.endX || S.state !== 'run'); }, f, { timeout: 25000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        await page.waitForTimeout(80);
        await layoutOk(page, `${L} auto${k} ${i} заезд`, w, h); await shot(`7x-${k}-${i}`);
        await page.evaluate(() => { window.__fast = 8; });
        await page.waitForSelector('#gRes:not([hidden])', { timeout: 90000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        ok(await page.evaluate(() => window.__app.game().S.state === 'won'), `${L}: мир ${k}, автопилот ${i} — эталон проходит в браузере`);
      }
      if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
      // призрак лучшего заезда: после победы запись есть, в следующем заезде призрак едет рядом, время — в итоге
      if (scheme === 'light' && main) {
        await page.evaluate(() => { window.__app.openLevel('auto5', 2); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.auto5[1].ref.m)); updCount(); G.dirty = true; });
        await closeNote(page);
        await page.click('[data-g="go"]');
        await page.evaluate(() => { window.__fast = 8; });
        await page.waitForSelector('#gRes:not([hidden])', { timeout: 90000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        const g1 = await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('btk:g:auto5:2') || 'null'); return g && { t: g.t, n: g.f.length, txt: document.querySelector('#gRes .rtime') && document.querySelector('#gRes .rtime').textContent }; });
        ok(g1 && g1.n > 30 && g1.t > 5 && /Время/.test(g1.txt || ''), `${L}: призрак — лучший заезд записан (${JSON.stringify(g1)})`);
        await page.click('#gRes [data-g="again"]'); await page.waitForTimeout(100);
        await page.evaluate(() => { window.__fast = 2; });
        await page.waitForFunction(() => { const S = window.__app.game().S; return S && S.t > 6; }, null, { timeout: 25000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        ok(await page.evaluate(() => !!window.__app.game().ghost), `${L}: призрак едет в следующем заезде`);
        await shot('7l-ghost');
        await page.evaluate(() => { window.__fast = 8; });
        await page.waitForSelector('#gRes:not([hidden])', { timeout: 90000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        const rt = await page.evaluate(() => document.querySelector('#gRes .rtime') && document.querySelector('#gRes .rtime').textContent);
        ok(/лучшее|рекорд/.test(rt || ''), `${L}: в итоге — лучшее время («${rt}»)`);
        ok(await page.evaluate(() => { const g = window.__app.store.get('g:auto5:2'), k = 'g:drive:28', a = !!ghostGet('auto5', 2); const old = Object.assign({}, g); delete old.h; window.__app.store.set(k, old); const b = !ghostGet('drive', 28); window.__app.store.set('g:auto5:2', Object.assign({}, g, { h: 1 })); const c = !ghostGet('auto5', 2); window.__app.store.set('g:auto5:2', g); localStorage.removeItem('btk:' + k); return a && b && c; }), `${L}: призрак со старой трассы не показывается`);
        if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
        await page.click('#gBack'); await page.waitForTimeout(80);
      }
      // шапка: название и задание видны целиком на всех уровнях (на узком телефоне стоя задание — своей строкой)
      if (scheme === 'light') {
        const cut = await page.evaluate(() => { const A = window.__app, t = document.querySelector('#gTitle'), g = document.querySelector('#gTask'), out = []; for (const k in A.LEVELS) A.LEVELS[k].forEach((l, i) => { document.querySelector('#gTitle').textContent = `${i + 1}. ${l.n}`; g.textContent = taskTxt(l); if (t.scrollWidth > t.clientWidth + 1 || g.scrollWidth > g.clientWidth + 1) out.push(`${k} ${i + 1} «${l.n}»`); }); return out; });
        const empty = await page.evaluate(() => { const A = window.__app, out = []; for (const k in A.LEVELS) A.LEVELS[k].forEach((l, i) => { const t = taskTxt(l); if (!t || /undefined/.test(t)) out.push(k + ' ' + (i + 1)); }); return out; });
        ok(!empty.length, `${L}: у каждого уровня есть текст задания ${empty.slice(0, 6).join(', ')}`);
        ok(!cut.length, `${L}: название и задание уровня не обрезаны ${cut.slice(0, 6).join(', ')} (${cut.length})`);
      }
      // подсказка: после трёх неудач подряд — в итоге кнопка «Подсказка», в окне «Задание и детали» — что пригодится; победа сбрасывает счёт
      await page.evaluate(() => { const A = window.__app; A.store.set('fails', {}); A.openLevel('drive5', 13); A.game().m = JSON.parse(JSON.stringify(A.LEVELS.drive[0].ref.m)); updCount(); });
      await closeNote(page);
      const lose = async (why) => { await page.evaluate((why) => { const S = window.__app.game().S; S.state = 'fail'; S.why = why; S.endT = S.t; }, why); await page.waitForSelector('#gRes:not([hidden])', { timeout: 20000 }); };
      await page.click('[data-g="go"]');
      for (let q = 0; q < 3; q++) {
        await lose('Машинка упала');
        ok(await page.isVisible('#gRes [data-g="hint"]') === (q === 2), `${L}: кнопка «Подсказка» — ${q === 2 ? 'после третьей неудачи' : 'рано'} (${q + 1})`);
        if (!q) ok(await page.evaluate(() => (document.querySelector('#gRes .tip') || { textContent: '' }).textContent.length > 10), `${L}: под причиной проигрыша — совет`);
        if (q < 2) await page.click('#gRes [data-g="again"]');
      }
      await layoutOk(page, `${L} итог с подсказкой`, w, h); await shot('7m-fail');
      await page.click('#gRes [data-g="hint"]'); await page.waitForTimeout(150);
      const hp = await page.evaluate(() => [...document.querySelectorAll('#sheet .hintp span')].map((e) => e.textContent.trim()));
      ok(hp.length >= 4 && hp.includes('Поршень'), `${L}: в подсказке — детали эталона (${hp.join(', ')})`);
      ok(await page.evaluate(() => { const r = document.querySelector('#sheet .sh-btns .btn').getBoundingClientRect(); return r.bottom <= innerHeight && r.top > 0; }), `${L}: кнопка «Понятно» видна без прокрутки`);
      await layoutOk(page, `${L} подсказка`, w, h); await shot('7m-hint');
      await page.click('#sheet [data-act="close"]'); await page.waitForTimeout(150);
      await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80);
      await page.click('[data-g="info"]'); await page.waitForTimeout(150);
      ok(await page.isVisible('#sheet .hintp'), `${L}: подсказка есть и в окне «Задание и детали»`);
      await page.click('#sheet [data-act="close"]'); await page.waitForTimeout(150);
      // своя машинка, собранная из деталей, которых теперь на уровне нет, остаётся целой, а её детали — в палитре
      const old = await page.evaluate(() => { const A = window.__app, lv = A.LEVELS.drive2[2], x = lv.all.find((t) => !lv.parts.includes(t) && ['weight', 'rocket', 'plate', 'balloon', 'umbrella', 'hook'].includes(t)); A.openLevel('drive2', 3); const m = JSON.parse(JSON.stringify(A.LEVELS.drive[0].ref.m)); m.parts.push(x === 'plate' ? { t: x, c: [2, 2] } : { t: x, p: m.parts[0].a, d: 0 }); A.store.set('m:drive2:3', m); A.openLevel('drive2', 3); return { x, kept: A.game().m.parts.some((q) => q.t === x), pal: !!document.querySelector(`#pal [data-tool="${x}"]`) }; });
      ok(old.x && old.kept && old.pal, `${L}: деталь старой машинки остаётся на месте и в палитре (${JSON.stringify(old)})`);
      await page.evaluate(() => { window.__app.store.del ? window.__app.store.del('m:drive2:3') : localStorage.removeItem('btk:m:drive2:3'); });
      await closeNote(page);
      await page.click('#gBack'); await page.waitForTimeout(80);
      // лебёдка (с 87-го уровня второго мира): своя кнопка, тянет, пока держишь
      await page.evaluate(() => { window.__app.openLevel('drive2', 87); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.drive2[86].ref.m)); updCount(); G.dirty = true; });
      await closeNote(page);
      await page.click('[data-g="go"]'); await page.waitForTimeout(150);
      const wpads = await page.evaluate(() => [...document.querySelectorAll('.gads .pad')].map((e) => e.dataset.pad));
      ok(wpads.join(',') === 'winch', `${L}: у машинки с лебёдкой — кнопка «Лебёдка» (${wpads.join(',')})`);
      const wb = await (await page.$('[data-pad="winch"]')).boundingBox();
      await page.mouse.move(wb.x + wb.width / 2, wb.y + wb.height / 2); await page.mouse.down(); await page.waitForTimeout(250);
      ok(await page.evaluate(() => window.__app.game().S.winchOn), `${L}: «Лебёдка» включена, пока держишь`);
      await page.mouse.up();
      if (main) await shot('7w2-winch');
      await page.click('#gBack'); await page.waitForTimeout(80);
      if (scheme === 'light' && (main || name === 'iphone-se')) for (const [i, x, tag] of [[1, 30, 'fan'], [2, 30, 'wind'], [3, 30, 'cave'], [4, 32, 'prop'], [6, 30, 'wall'], [7, 50, 'hook'], [8, 40, 'boxes'], [10, 30, 'umb'], [11, 34, 'updraft'], [12, 56, 'pop'], [25, 60, 'exam2'], [26, 38, 'thin'], [31, 30, 'gust'], [32, 52, 'gustjump'], [36, 57, 'gate'], [41, 30, 'snow'], [44, 46, 'snowcave'], [50, 116, 'exam3'], [51, 29, 'lift'], [56, 52, 'scree'], [57, 40, 'ski'], [61, 52, 'cable'], [66, 56, 'lake'], [75, 68, 'exam4'], [76, 54, 'river'], [81, 47, 'rocks'], [86, 47, 'geyser'], [87, 52, 'winch'], [91, 62, 'avalanche'], [100, 100, 'exam5']].filter(mine)) {
        if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
        await page.evaluate((i) => { window.__app.openLevel('auto2', i); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.auto2[i - 1].ref.m)); updCount(); G.dirty = true; }, i);
        await closeNote(page);
        await page.waitForTimeout(40);
        if (['hook', 'umb', 'pop'].includes(tag)) { await layoutOk(page, `${L} auto2 ${i} мастерская`, w, h); await shot(`7w-${tag}-build`); }
        await page.click('[data-g="go"]');
        await page.evaluate(() => { window.__fast = 4; });
        await page.waitForFunction((x) => { const S = window.__app.game().S; return S && (S.cabPos().x > x || S.state !== 'run'); }, x, { timeout: 25000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        await page.waitForTimeout(80);
        await layoutOk(page, `${L} auto2 ${i} заезд`, w, h); await shot(`7w-${tag}`);
        await page.evaluate(() => { window.__fast = 8; });
        await page.waitForSelector('#gRes:not([hidden])', { timeout: 90000 }).catch(() => {});
        await page.evaluate(() => { window.__fast = 1; });
        ok(await page.evaluate(() => window.__app.game().S.state === 'won'), `${L}: мир 2, автопилот ${i} (${tag}) — эталон проходит в браузере`);
      }
      await page.waitForSelector('#gRes:not([hidden])', { timeout: 5000 }).catch(() => {});

      // из мастерской — к списку уровней, к мирам и на главный
      if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
      await page.click('#gBack'); await page.waitForTimeout(80);
      ok(await page.isVisible('.lt[data-i="13"]'), `${L}: из мастерской — к списку уровней`);
      ok(/Мир 2/.test(await page.$eval('.levels .hbar h2', (e) => e.textContent).catch(() => '')), `${L}: в шапке списка — режим и мир`);
      await page.click('[data-act="worlds"]'); await page.waitForTimeout(80);
      ok(await page.evaluate(() => document.querySelectorAll('.wcard').length) === 10, `${L}: из списка уровней — назад к мирам`);
      await page.click('[data-act="home"]'); await page.waitForTimeout(80);
      // испытания: список, мастерская, листание трассы, заезд с флажками, продолжение с флажка, итог, бесконечная трасса
      const TN = await page.evaluate(() => LEVELS.trial.length);
      await page.click('[data-act="trials"]'); await page.waitForTimeout(80);
      ok(await page.evaluate(() => document.querySelectorAll('.wcard[data-act="trialw"]').length) === 10, `${L}: испытания — сначала выбор мира`);
      await layoutOk(page, L + ' испытания, миры', w, h); await shot('7trials-w');
      let nTr = 0;
      for (let tw = 1; tw <= 10; tw++) {
        await page.click(`[data-act="trialw"][data-w="${tw}"]`); await page.waitForTimeout(60);
        const q = await page.evaluate(() => ({ n: document.querySelectorAll('.tr[data-act="trial"]').length, e: document.querySelectorAll('.tr[data-act="endless"]').length, cut: [...document.querySelectorAll('.tr-n')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) }));
        nTr += q.n; ok(q.n >= 20 && q.e === 1 && !q.cut.length, `${L}: мир ${tw} — испытания (${q.n}) и бесконечная трасса в списке, названия помещаются ${q.cut.join(', ')}`);
        if (tw === 1 || tw === 1 + (w % 10)) { await layoutOk(page, `${L} испытания мира ${tw}`, w, h); await shot('7trials-' + tw); }
        await page.click('.hbar [data-act="trials"]'); await page.waitForTimeout(40);
      }
      ok(nTr === TN, `${L}: в списках все испытания (${nTr} из ${TN})`);
      for (let i = 1; i <= TN; i++) {
        if (!mineL() && i > 1) continue;
        await page.evaluate((i) => { window.__app.openLevel('trial', i); }, i); await page.waitForTimeout(50);
        await layoutOk(page, `${L} испытание ${i}`, w, h); if (main && i % 9 === 1) await shot(`7trial-${i}`);
        await closeNote(page);
      }
      await page.evaluate(() => window.__app.openLevel('trial', 1)); await page.waitForTimeout(60); await closeNote(page);
      ok(!(await page.$('#gCount')), `${L}: в испытании нет счётчика деталей`);
      await page.click('[data-g="info"]'); await page.waitForTimeout(60);
      ok(/Без продолжения с флажков/.test(await page.textContent('#sheet')) && /Быстрее \d+ с/.test(await page.textContent('#sheet')), `${L}: в «i» — за что звёзды`);
      await layoutOk(page, L + ' испытание, «i»', w, h); await page.click('#sheet [data-act="close"]');
      await page.click('[data-g="preview"]'); await page.waitForTimeout(80); await shot('7trial-look');
      {
        const x0 = await page.evaluate(() => window.__app.game().pvx);
        await page.mouse.move(w * 0.7, h * 0.5); await page.mouse.down(); await page.mouse.move(w * 0.4, h * 0.5, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(80);
        ok(await page.evaluate(() => window.__app.game().pvx) > x0 + 5 && await page.evaluate(() => window.__app.game().preview), `${L}: длинную трассу листают пальцем`);
        await page.mouse.click(w * 0.6, h * 0.5); await page.waitForTimeout(60);
        ok(!(await page.evaluate(() => window.__app.game().preview)), `${L}: касание — обратно к мастерской`);
      }
      // проехать эталоном до точки (или до конца заезда); btn — сначала нажать кнопку: сразу, без пауз, иначе на занятом компьютере машинка успевает постоять и эталон едет иначе
      const ride = (x, btn) => page.evaluate(([x, btn]) => { if (btn) document.querySelector(btn).click(); const G = window.__app.game(), c = refCtl(G.lv.ref); let n = 0; while (G.S.state === 'run' && G.S.cabPos().x < x && n++ < 30000) { simStep(G.S, c(G.S)); ghostRec(G.S); } while (G.S.state === 'win' && n++ < 30000) simStep(G.S, { gas: 0 }); return [G.S.state, G.S.why, G.S.cp]; }, [x, btn]);
      await page.evaluate(() => { const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); G.dirty = true; });
      await page.click('[data-g="go"]'); await page.waitForTimeout(60);
      ok(!(await page.isVisible('#gCp')), `${L}: до первого флажка вернуться некуда`);
      const cp1 = await page.evaluate(() => window.__app.game().lv.cps[1]);
      await ride(cp1 + 3); await page.waitForTimeout(150);
      ok(await page.isVisible('#gCp') && /Флажки 2 из \d/.test(await page.textContent('#gTask')), `${L}: в шапке — сколько флажков пройдено (${await page.textContent('#gTask')})`);
      await layoutOk(page, L + ' испытание, заезд', w, h); await shot('7trial-run');
      ok(await page.evaluate(() => { const S = window.__app.game().S; for (let k = 0; k < 3; k++) { runTimer(S); if (document.querySelector('#gTask').classList.contains('hurry')) return false; } return true; }), `${L}: в испытании время в шапке не мигает красным`);
      await page.evaluate(() => { const S = window.__app.game().S; fail(S, 'Машинка упала'); }); await page.waitForSelector('#gRes:not([hidden])', { timeout: 5000 }).catch(() => {});
      ok(await page.isVisible('#gRes [data-g="cp"]') && await page.isVisible('#gRes [data-g="again"]'), `${L}: после проигрыша — «С флажка» или «Сначала»`);
      ok(/Не хватило скорости/.test(await page.textContent('#gRes')) && await page.evaluate(() => { const t = (w, mode) => whyTip({ lv: { w }, mode, why: 'Машинка упала' }); return [2, 3, 4, 5, 6, 7].every((w) => t(w, 'drive') === t(1, 'drive')) && new Set([1, 8, 9, 10].map((w) => t(w, 'drive'))).size === 4 && new Set([1, 8, 9, 10].map((w) => t(w, 'auto'))).size === 4; }), `${L}: совет после проигрыша — своего мира, а не чужого`);
      await layoutOk(page, L + ' испытание, проигрыш', w, h); await shot('7trial-fail');
      await page.click('#gRes [data-g="cp"]'); await page.waitForTimeout(60);
      ok(await page.evaluate((x) => { const G = window.__app.game(); return Math.abs(G.S.X0 - x) < 0.01 && G.S.t0 > 5 && !G.ghost; }, cp1), `${L}: продолжение — с флажка, часы идут дальше`);
      const r1 = await ride(1e9, '#gCp'); await page.waitForSelector('#gRes:not([hidden])', { timeout: 5000 }).catch(() => {});
      ok(r1[0] === 'won' && JSON.stringify(await page.evaluate(() => starsOf('trial', 1).slice(0, 2))) === '[1,0]', `${L}: доехал с флажка — звезда за финиш есть, «без флажков» нет (${r1})`);
      await layoutOk(page, L + ' испытание, итог', w, h);
      await ride(1e9, '#gRes [data-g="again"]'); await page.waitForSelector('#gRes:not([hidden])', { timeout: 5000 }).catch(() => {});
      ok(JSON.stringify(await page.evaluate(() => starsOf('trial', 1))) === '[1,1,1]' && await page.evaluate(() => !!ghostGet('trial', 1)), `${L}: одним заездом — все три звезды и призрак`);
      await shot('7trial-won');
      await page.click('#gRes [data-g="next"]'); await page.waitForTimeout(80);
      ok(await page.evaluate(() => window.__app.game().lv.no) === 2, `${L}: «Дальше» — следующее испытание`); await closeNote(page);
      await page.click('#gBack'); await page.waitForTimeout(80);
      ok(await page.isVisible('.tr.done[data-i="1"]'), `${L}: из испытания — к списку, пройденное отмечено`);
      {
        const ew = 1 + (w % 10);   // на разных экранах — разные миры
        await page.click('.hbar [data-act="trials"]'); await page.waitForTimeout(60); await page.click(`[data-act="trialw"][data-w="${ew}"]`); await page.waitForTimeout(60);
        await page.click(`.tr[data-act="endless"][data-w="${ew}"]`); await page.waitForTimeout(80);
        ok(!(await page.$('[data-g="preview"]')) && /Бесконечная трасса/.test(await page.textContent('#gTitle')), `${L}: бесконечная трасса открывается`);
        await layoutOk(page, L + ' бесконечная, мастерская', w, h); await closeNote(page);
        await page.evaluate((k) => { const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(ENDLESS[k].m)); G.dirty = true; }, ew);
        const s0 = await page.evaluate(() => window.__app.game().lv.seed);
        await page.click('[data-g="go"]'); await page.waitForTimeout(60);
        ok(await page.evaluate(() => window.__app.game().lv.seed) !== s0, `${L}: каждый заезд — новая трасса`);
        await ride(200); await page.waitForTimeout(150);
        ok(/Осталось [\d.]+ с · \d+ м/.test(await page.textContent('#gTask')), `${L}: в шапке — сколько осталось и сколько проехали`);
        await layoutOk(page, L + ' бесконечная, заезд', w, h); await shot('7endless-run');
        await page.evaluate(() => { const S = window.__app.game().S; if (S.state === 'run') fail(S, 'Время вышло'); }); await page.waitForSelector('#gRes:not([hidden])', { timeout: 5000 }).catch(() => {});
        const rec = await page.evaluate((k) => runBest(k), ew);
        ok(rec > 20 && new RegExp('^' + rec + ' м').test(await page.textContent('#gRes h3')), `${L}: рекорд в метрах сохранился (${rec})`);
        await layoutOk(page, L + ' бесконечная, итог', w, h); await shot('7endless-res');
        await page.click('#gRes [data-g="build"]'); await page.click('#gBack'); await page.waitForTimeout(80);
        ok(new RegExp(rec + ' м').test(await page.textContent(`.tr[data-act="endless"][data-w="${ew}"]`)), `${L}: рекорд виден в списке`);
        await page.click('.hbar [data-act="trials"]'); await page.waitForTimeout(60);
      }
      await page.click('[data-act="home"]'); await page.waitForTimeout(80);
      ok(await page.evaluate(() => !document.querySelector('[data-act="sandbox"]') && !/Песочниц/.test(document.body.textContent)), `${L}: песочницы на главном экране нет`);
      if (!(await page.isVisible('[data-act="settings"]'))) await page.click('[data-act="home"]');
      await page.waitForTimeout(80);

      // настройки
      await page.click('[data-act="settings"]'); await page.waitForTimeout(100);
      await layoutOk(page, L + ' настройки', w, h); await shot('10settings');
      const vt = await page.$eval('#sheet .ver', (e) => e.textContent).catch(() => '');
      ok(/^Версия \d+$/.test(vt), `${L}: в настройках номер версии числом («${vt}»)`);

      // файл прогресса: сохранить всё, «переехать» на пустое устройство, загрузить; ничего не теряется и не затирается
      await page.click('#sheet [data-act="save"]'); await page.waitForTimeout(100);
      
      const sv = await page.evaluate(() => {
        const keep = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('btk:')) keep[k] = localStorage.getItem(k); }
        const clear = () => { for (const k of Object.keys(localStorage)) if (k.startsWith('btk:')) localStorage.removeItem(k); };
        clear();
        const lv = LEVELS.drive[4], lv2 = LEVELS.auto5[9], pg = { drive: { 5: [1, 1, 0] }, auto5: { 10: [1, 0, 1] } };
        store.set('prog', Object.fromEntries(PROG_KEYS.map((k) => [k, pg[k] || {}]))); store.set('m:drive:5', plain(lv.ref.m)); store.set('m:auto5:10', plain(lv2.ref.m)); store.set('last', { k: 'drive', i: 5 });
        store.set('m:trial:120', plain(LEVELS.trial[119].ref.m)); store.set('m:endless:10', plain(ENDLESS[10].m)); store.set('endless', { 10: 740 });
        store.set('g:drive:5', { t: 12.5, m: plain(lv.ref.m), o: [1, 1], f: [1, 1, 0, 2, 1, 0], h: ghostSig(lv) }); store.set('gidx', ['drive:5']);
        window.__svText = JSON.stringify(saveData());
        const snap = () => JSON.stringify([progGet(), store.get('m:drive:5'), store.get('m:auto5:10'), store.get('m:trial:120'), store.get('m:endless:10'), store.get('endless'), store.get('g:drive:5'), store.get('gidx'), store.get('last')]);
        window.__svKeep = keep; window.__svSnap = snap; window.__svWas = snap();
        const full = saveEmpty(); clear(); closeSheet(); renderHome();
        return { full, empty: saveEmpty(), label: document.querySelector('.svb').textContent };
      });
      ok(!sv.full && sv.empty && /Загрузить прогресс/.test(sv.label), `${L}: на пустой игре кнопка «Загрузить прогресс» (${sv.label})`);
      await layoutOk(page, L + ' главный пустой', w, h); await shot('10home-empty');
      await page.click('.svb'); await page.waitForTimeout(80); await layoutOk(page, L + ' загрузить прогресс', w, h); await shot('10load-empty');
      const put1 = (t) => page.setInputFiles('#svIn', { name: 'Sandbox.txt', mimeType: 'text/plain', buffer: Buffer.from(t) }).then(() => page.waitForTimeout(150));
      await put1('привет'); ok(/не файл прогресса/.test(await page.textContent('#svMsg')) && await page.isHidden('#svLoad'), `${L}: чужой файл не принимается`);
      const full = await page.evaluate(() => window.__svText);
      await put1(full.slice(0, -40)); ok(/не файл прогресса/.test(await page.textContent('#svMsg')) && await page.isHidden('#svLoad'), `${L}: обрезанный файл не принимается`);
      await put1(full); await layoutOk(page, L + ' что добавится из файла', w, h); await shot('10load');
      ok(/Звёзды\+4Машинки уровней\+4Рекорды\+2/.test(await page.textContent('#svMsg .svl')), `${L}: перед загрузкой видно, что добавится`);
      await page.click('#svLoad'); await page.waitForTimeout(100);
      ok(await page.evaluate(() => window.__svSnap() === window.__svWas), `${L}: из файла вернулось всё один в один`);
      ok(await page.evaluate(() => !saveRead(window.__svText).any), `${L}: тот же файл второй раз ничего не меняет`);
      ok(await page.evaluate(() => {
        // своё не затирается: другая машинка, быстрый рекорд, свои звёзды и рекорд бесконечной трассы остаются
        const lv = LEVELS.drive[4], mine = { cab: lv.cab.slice(), parts: [{ t: 'wheel', p: [0, 0] }] };
        store.set('m:drive:5', mine); store.set('prog', { drive: { 5: [1, 0, 1] } }); store.set('g:drive:5', { t: 9, m: mine, o: [1, 1], f: [1, 1, 0, 2, 1, 0], h: ghostSig(lv) });
        store.set('m:endless:10', mine); store.set('endless', { 10: 900, 3: 50 });
        const r = saveRead(window.__svText); if (!saveApply(r)) return false;
        return progGet().drive[5].join() === '1,1,1' && same(store.get('m:drive:5'), mine) && store.get('g:drive:5').t === 9 && same(store.get('m:endless:10'), mine) && same(store.get('endless'), { 10: 900, 3: 50 }) && store.get('m:trial:120').parts.length > 3;
      }), `${L}: загрузка файла ничего не затирает`);
      ok(await page.evaluate(() => {
        // испорченный файл не ломает игру; не хватило места — всё как было
        const d = JSON.parse(window.__svText); d.e = { 10: 'много', 99: 5, 2: -4 }; d.sbx = { machines: [7] }; d.m = { 'drive:7': { cab: 'a' }, 'zzz:1': {}, 'drive:8': { cab: [1, 1], parts: [{ t: 'beam' }, { t: 'constructor', p: [0, 0] }, null, { t: 'wheel', p: [1, 0] }] } }; d.g = { 'drive:7': { t: 1 } }; d.prog.drive = { 7: 'abc', 999: [1, 1, 1] };
        for (const k of Object.keys(localStorage)) if (k.startsWith('btk:')) localStorage.removeItem(k);
        const r = saveRead(JSON.stringify(d)), good = r.set['m:drive:8'].parts.length === 1 && r.mach === 1 && !r.recs && !r.set.endless && r.stars === 2 && !Object.keys(r.set).some((k) => /sbx|drive:7|zzz/.test(k));
        const r2 = saveRead(window.__svText), real = store.set; let n = 0, back; store.set('sound', true); const before = JSON.stringify(Object.entries(localStorage).sort());
        store.set = (k, v) => (++n === 3 ? false : real.call(store, k, v)); try { back = saveApply(r2); } finally { store.set = real; }
        return good && back === false && JSON.stringify(Object.entries(localStorage).sort()) === before;
      }), `${L}: испорченный файл не ломает игру, при нехватке места всё остаётся как было`);
      await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('btk:')) localStorage.removeItem(k); for (const k in window.__svKeep) localStorage.setItem(k, window.__svKeep[k]); store.set('prog', { drive: { 1: [1, 1, 1] } }); renderHome(); });
      ok(/Сохранить прогресс/.test(await page.textContent('.svb')), `${L}: на главном «Сохранить прогресс»`);
      await page.click('.svb'); await page.waitForTimeout(80); await layoutOk(page, L + ' сохранить прогресс', w, h); await shot('10save');
      if (name === 'desktop') {
        const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#sheet [data-act="file"]')]);
        ok(/^Sandbox \d{4}-\d\d-\d\d\.txt$/.test(dl.suggestedFilename()) && JSON.parse(fs.readFileSync(await dl.path(), 'utf8')).app === 'sandbox', `${L}: файл скачивается (${dl.suggestedFilename()})`);
      } else {
        const sh = await page.evaluate(async () => { let f = null; navigator.canShare = () => true; navigator.share = async (x) => { f = x.files[0]; }; document.querySelector('#sheet [data-act="file"]').click(); await new Promise((r) => setTimeout(r, 60)); return f && { n: f.name, app: JSON.parse(await f.text()).app, last: document.querySelector('#svLast').textContent }; });
        ok(sh && /^Sandbox .*\.txt$/.test(sh.n) && sh.app === 'sandbox' && /Последний раз/.test(sh.last), `${L}: «Сохранить в файл» открывает меню «Поделиться» (${JSON.stringify(sh)})`);
      }

      // копия прогресса: код читается, обрезанный — нет, загрузка только добавляет звёзды
      await page.click('#sheet [data-act="code"]'); await page.waitForTimeout(100);
      await layoutOk(page, L + ' копия прогресса', w, h); await shot('11code');
      const code = await page.evaluate(() => { const p = {}; for (const k of PROG_KEYS) p[k] = {}; for (let i = 1; i <= 71; i++) p.drive3[i] = [1, i % 2, 0]; store.set('prog', p); const c = progCode(); store.set('prog', { auto: { 1: [1, 1, 1] } }); return c; });
      await page.fill('#codeIn', code.slice(0, -6));
      ok(/не код/.test(await page.textContent('#codeMsg')) && await page.isDisabled('#sheet [data-act="load"]'), `${L}: обрезанный код прогресса не принимается`);
      await page.fill('#codeIn', code.slice(0, 30) + '\n' + code.slice(30)); await page.click('#sheet [data-act="load"]'); await page.waitForTimeout(100);
      ok(await page.evaluate(() => { const p = progGet(); return p.drive3[71].join() === '1,1,0' && p.drive3[70].join() === '1,0,0' && !p.drive3[72] && p.auto[1].join() === '1,1,1' && progRead(progCode()).add === 0; }), `${L}: код прогресса добавил звёзды и ничего не стёр`);

      // «Продолжить» и список уровней: первый непройденный уровень виден сразу, шапка на месте
      await page.evaluate(() => { store.set('last', { k: 'drive3', i: 5 }); renderHome(); }); await page.waitForTimeout(60);
      await layoutOk(page, L + ' главный с «Продолжить»', w, h); await shot('12home');
      ok(/^72\. /.test(await page.$eval('.cont small', (e) => e.textContent).catch(() => '')), `${L}: «Продолжить» ведёт на первый непройденный уровень`);
      await page.click('.cont'); await page.waitForTimeout(150);
      ok(await page.evaluate(() => { const g = window.__app.game(); return g.wk === 'drive3' && g.lv.i === 72; }), `${L}: «Продолжить» открывает уровень`);
      await page.click('#gBack'); await page.waitForTimeout(100);
      await layoutOk(page, L + ' уровни Луны', w, h); await shot('12levels');
      ok(await page.evaluate(() => { const r = document.querySelector('.lt.cur').getBoundingClientRect(), b = document.querySelector('.levels .hbar').getBoundingClientRect(); return document.querySelector('.lt.cur').dataset.i === '72' && r.top >= b.bottom - 1 && r.bottom <= innerHeight + 1 && Math.abs(b.top) < 1; }), `${L}: в списке сразу виден текущий уровень`);
      ok(await page.evaluate(() => /inset/.test(getComputedStyle(document.querySelector('.lt.cur')).boxShadow) && /inset/.test(getComputedStyle(document.querySelector('.lt.done')).boxShadow)), `${L}: рамка текущего уровня и полоска пройденных видны`);
      ok(await page.evaluate(() => document.querySelectorAll('.lsec').length === 4 && document.querySelectorAll('.lt-x').length === 4 && [...document.querySelectorAll('.lt, .lt-s')].every((e) => e.scrollWidth <= e.clientWidth + 1)), `${L}: четыре блока по 25, четыре экзамена, звёзды помещаются`);

      // напоминание сохранить: метка с числом новых звёзд, после сохранения пропадает, сброс звёзд её не ломает
      ok(await page.evaluate(() => {
        const set = (n) => { const d = {}; for (let i = 1; i <= n; i++) d[i] = [1, 0, 0]; const p = Object.fromEntries(PROG_KEYS.map((k) => [k, {}])); p.drive = d; store.set('prog', p); };
        const b = () => { renderHome(); const e = document.querySelector('.svb i'); return e ? e.textContent.trim() : ''; };
        store.del('saved'); store.del('savedN'); set(24); const r = [b()]; set(25); r.push(b());
        store.set('saved', Date.now()); r.push(b()); set(52); r.push(b()); r.push(/27 новых звёзд/.test(savedTxt())); store.set('savedN', allStars()); r.push(b()); set(0); r.push(b()); set(26); r.push(b());
        return JSON.stringify(r) === JSON.stringify(['', '+25', '', '+27', true, '', '', '+26']);
      }), `${L}: напоминание сохранить прогресс — от 25 новых звёзд`);
      await layoutOk(page, L + ' главный с напоминанием', w, h); await shot('13nudge');

      // рисунки: у каждой детали есть значок, он не обрезан краем и чёткий на экране 3×
      const ico = await page.evaluate(() => { openLevel('drive', 1); G.parts = Object.keys(PARTS); buildPalette(); return [...document.querySelectorAll('#pal canvas')].map((e) => {
        const n = e.width, d = e.getContext('2d').getImageData(0, 0, n, n).data; let ink = 0, edge = 0;
        for (let i = 0; i < n * n; i++) { const a = d[i * 4 + 3]; if (a < 200) continue; ink++; const x = i % n, y = (i / n) | 0; if (!x || !y || x === n - 1 || y === n - 1) edge++; }
        return [e.dataset.ico, ink / n / n, edge, n / e.clientWidth]; }).filter((q) => q[1] < 0.03 || (q[2] && q[0] !== 'sensor') || q[3] < 3).map((q) => q.join(' ')); });
      ok(!ico.length, `${L}: значки всех деталей нарисованы, не обрезаны (луч датчика уходит за край) и чёткие ${ico.join('; ')}`);
      await layoutOk(page, L + ' вся палитра', w, h); await shot('14palette');
      // «щелчок» при установке, пыль, дым, тень, лицо водителя; фон едет назад, а не вперёд
      const fx = await page.evaluate(async () => {
        openLevel('drive', 9); const r = {}; G.m = plain(G.lv.ref.m); commit({ t: 'beam', a: [0, 4], b: [1, 4] }); r.pop = !!G.pop;
        await new Promise((q) => setTimeout(q, 600)); r.popEnd = G.pop === null && !G.dirty;
        G.m = plain(G.lv.ref.m); runStart(); G.phase = 'hold'; const S = G.S, F = { ps: [], t: 0, w: [] }, ctl = refCtl(G.lv.ref); let mx = 0, grin = faceOf(S).joy;
        for (let k = 0; k < 60 * 60 && (S.state === 'run' || S.state === 'win'); k++) { simStep(S, ctl(S)); fxStep(F, S); mx = Math.max(mx, F.ps.length); if (S.state === 'win') grin = faceOf(S).joy; }
        r.dust = mx > 3 && mx <= FX_MAX; r.joy = grin; S.state = 'fail'; r.sad = faceOf(S).sad;
        openLevel('drive', 1); G.m = mkM([2, 1], 'b 1 0 4 0; b 2 0 2 1; r 1 0 0'); runStart(); G.phase = 'hold'; const S2 = G.S, F2 = { ps: [], t: 0, w: [] };
        for (let k = 0; k < 60; k++) { simStep(S2, { gad: true, gas: 1 }); fxStep(F2, S2); } r.smoke = S2.rockets.length === 1 && F2.ps.length > 3;
        // шум на картинке камеры ox: узор фона при сдвиге камеры вправо едет влево
        const cn = document.createElement('canvas'); cn.width = 400; cn.height = 300; const c = cn.getContext('2d', { willReadFrequently: true });
        const row = (f, ox) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 400, 300); f(c, { s: 40, ox, oy: 280 }, 260); return c.getImageData(0, 0, 400, 300).data; };
        const back = (f) => { const a = row(f, 0), at = (d) => { const b = row(f, -d / 0.25); let e = 0; for (let y = 20; y < 250; y += 7) for (let x = 100; x < 300; x += 3) { const i = (y * 400 + x) * 4, j = (y * 400 + x + d) * 4; e += Math.abs(a[j] - b[i]) + Math.abs(a[j + 2] - b[i + 2]); } return e; }; return at(20); };
        const w0 = VW; VW = 400; themeFor(4); r.hall = back(drawHall) < 2000; themeFor(5); r.lab = back(drawLabBack) < 2000; VW = w0;
        return r;
      });
      ok(Object.values(fx).every(Boolean), `${L}: «щелчок», пыль, дым, лицо водителя, фон едет в правильную сторону (${JSON.stringify(fx)})`);

      ok(errs.length === 0, `${L}: без ошибок JS ${errs.slice(0, 3).join(' | ')}`);
      await ctx.close();
      // ---------- версия 24: обучение, перенос деталей, «Вернуть», «Гараж», пауза, итог, награды, музыка ----------
      if (PK === 1) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, hasTouch: name !== 'desktop' }); await ctx.addInitScript(() => { window.__noSplash = true; window.__noFly = window.__noTrans = true; });
        const page = await ctx.newPage(), errs = [];
        page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
        const shot = async (s) => { if (main) await page.screenshot({ path: path.join(WORK, `${name}-${scheme}-24${s}.png`) }); };
        const P = () => page.evaluate(() => JSON.stringify(window.__app.game().m)), xy = (i, j) => page.evaluate(([i, j]) => window.__app.nodeXY(i, j), [i, j]);
        const drag = async (a, b, hold) => { const A = await xy(...a), B = await xy(...b); await page.mouse.move(...A); await page.mouse.down(); if (hold) await page.waitForTimeout(hold); await page.mouse.move((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, { steps: 4 }); await page.mouse.move(...B, { steps: 4 }); };
        await page.goto(url); await page.waitForTimeout(200);
        ok(await page.evaluate(() => { const q = document.querySelector('.hero').getBoundingClientRect(); return document.documentElement.scrollHeight <= innerHeight + 1 && q.height > 100 && [...document.querySelectorAll('.tile')].length === 4; }), `${L}: главный экран целиком без прокрутки, четыре плитки`);
        const hb = await (await page.$('.hero canvas')).boundingBox(); await page.mouse.click(hb.x + hb.width / 2, hb.y + hb.height * 0.75); await page.waitForTimeout(120);   // машинка подпрыгивает
        // обучение: шаги идут сами, лишней подсказки нет
        const step = () => page.evaluate(() => (document.querySelector('#gNote.step') && !document.querySelector('#gNote').hidden ? document.querySelector('#gNote small').textContent : ''));
        await page.evaluate(() => window.__app.openLevel('drive', 1)); await page.waitForTimeout(150);
        ok(/Шаг 1 из 5/.test(await step()), `${L}: у новичка на первом уровне — обучение (${await step()})`); await layoutOk(page, L + ' обучение', w, h); await shot('tut1');
        const [ci, cj] = await page.evaluate(() => window.__app.game().m.cab);
        await drag([ci, cj], [ci - 1, cj]); await page.mouse.up(); await drag([ci + 1, cj], [ci + 2, cj]); await page.mouse.up(); await page.waitForTimeout(60);
        ok(/Шаг 2/.test(await step()), `${L}: обучение: балки стоят — дальше колёса (${await step()})`);
        await tool(page, 'wheel'); await tapNode(page, ci - 1, cj); await tapNode(page, ci + 2, cj); ok(/Шаг 3/.test(await step()), `${L}: обучение: дальше моторы (${await step()})`);
        await tool(page, 'motor'); await tapNode(page, ci - 1, cj); await tapNode(page, ci + 2, cj); ok(/Шаг 4/.test(await step()), `${L}: обучение: дальше «Пуск» (${await step()})`); await shot('tut4');
        ok(await nparts(page) === 6, `${L}: обучение: машинка собрана (${await nparts(page)})`);
        // перенос: колесо с мотором — просто тянуть; с балкой в руках — подержать; отпустить за сеткой — деталь остаётся где была
        const was = await P(); await tool(page, 'wheel'); await drag([ci + 2, cj], [ci + 2, cj + 1]); await page.waitForTimeout(60); await shot('move'); await page.mouse.up(); await page.waitForTimeout(60);
        const moved = await page.evaluate(([i, j]) => ['wheel', 'motor'].every((t) => window.__app.game().m.parts.some((q) => q.t === t && q.p[0] === i && q.p[1] === j)), [ci + 2, cj + 1]);
        ok(moved && await nparts(page) === 6, `${L}: колесо вместе с мотором переехало пальцем`);
        await page.click('[data-g="undo"]'); ok(await P() === was, `${L}: «Отменить» возвращает деталь на место`);
        await page.click('[data-g="redo"]'); ok(await P() !== was && await page.evaluate(() => document.querySelector('[data-g="redo"]').classList.contains('dim')), `${L}: «Вернуть» повторяет отменённое`);
        await page.click('[data-g="undo"]'); await tool(page, 'beam'); await drag([ci - 1, cj], [ci - 1, cj + 1], 450); await page.mouse.up(); await page.waitForTimeout(60);
        ok(await page.evaluate(([i, j]) => window.__app.game().m.parts.some((q) => q.t === 'wheel' && q.p[0] === i && q.p[1] === j), [ci - 1, cj + 1]), `${L}: с балкой в руках деталь переносится после удержания`);
        await page.click('[data-g="undo"]'); ok(await P() === was, `${L}: после отмены — прежняя машинка`);
        // «Гараж»
        await page.click('[data-g="garage"]'); await page.waitForTimeout(60); await page.click('#sheet [data-act="put"]'); await page.waitForTimeout(80); await layoutOk(page, L + ' гараж', w, h); await shot('garage');
        await page.click('#sheet [data-act="name"]'); await page.waitForTimeout(40); await page.click('#sheet [data-act="close"]');
        ok(await page.evaluate(() => garGet().length === 1 && same(garGet()[0].m, G.m)), `${L}: машинка сохранилась в «Гараж»`);
        // заезд: последний шаг обучения, пауза, итог
        await page.click('[data-g="go"]'); await page.waitForTimeout(120); ok(/Шаг 5/.test(await step()), `${L}: обучение: в заезде — про «Газ» (${await step()})`);
        await page.click('[data-g="pause"]'); await page.waitForTimeout(80); const t0 = await page.evaluate(() => window.__app.game().S.t); await page.waitForTimeout(250);
        ok(await page.isVisible('#gPause') && await page.evaluate(() => window.__app.game().S.t) === t0, `${L}: на паузе время стоит`); await layoutOk(page, L + ' пауза', w, h); await shot('pause');
        await page.click('#gPause [data-g="tmus"]'); ok(await page.evaluate(() => !MUS.on && store.get('music', true) === false && SND.on), `${L}: музыка выключается отдельно от звука`); await page.click('#gPause [data-g="tmus"]');
        await page.click('#gPause [data-g="resume"]'); await page.evaluate(() => { const G = window.__app.game(), c = refCtl(G.lv.ref); let n = 0; while (G.S.state === 'run' && n++ < 9000) simStep(G.S, c(G.S)); }); await page.waitForSelector('#gRes:not([hidden])', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(900);
        ok(await page.evaluate(() => document.querySelectorAll('#gRes .r3 .st').length === 3 && /Первый финиш/.test(document.querySelector('#gRes').textContent)), `${L}: в итоге — три звезды и первое достижение`);
        ok(await page.evaluate(() => { const r = document.querySelector('#gRes .rc'), b = [...r.querySelectorAll('.rbtns .btn')].pop().getBoundingClientRect(); return b.bottom <= innerHeight && b.top >= 0 && r.scrollHeight <= r.clientHeight + 2; }), `${L}: итог помещается на экран целиком`); await layoutOk(page, L + ' итог с наградой', w, h); await shot('result');
        ok(await page.evaluate(() => { openLevel('drive', 1); return !document.querySelector('#gNote.step') || document.querySelector('#gNote').hidden; }), `${L}: обучение второй раз не показывается`);
        // машинка из «Гаража» в другом мире
        await page.evaluate(() => { openLevel('drive4', 6); G.m.parts = []; }); await closeNote(page); await page.click('[data-g="garage"]'); await page.waitForTimeout(60); await page.click('#sheet [data-act="take"]'); await page.waitForTimeout(80);
        ok(await nparts(page) === 6, `${L}: машинка из «Гаража» встала на уровень другого мира`);
        // награды: карточки, выбор раскраски и образа, рисунок машинки меняется
        await page.evaluate(() => { const p = Object.fromEntries(PROG_KEYS.map((k) => [k, {}])); for (let i = 1; i <= 100; i++) p.drive[i] = p.auto[i] = [1, 1, 1]; store.set('prog', p); renderHome(); }); await page.click('[data-act="rewards"]'); await page.waitForTimeout(80);
        await layoutOk(page, L + ' награды, раскраски', w, h); await shot('rw-p');
        const px = () => page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d'); x.setTransform(40, 0, 0, -40, 20, 80); drawBeam(x, [0, 0], [2, 0]); return c.toDataURL(); });
        const c0 = await px(); await page.click('.rwi:not(.off):not(.on)'); await page.waitForTimeout(40); ok(await px() !== c0 && await page.evaluate(() => skinGet().p.id === store.get('skin', {}).p), `${L}: раскраска меняет машинку и запоминается`);
        await page.click('[data-act="rwtab"][data-t="h"]'); await page.waitForTimeout(60); await layoutOk(page, L + ' награды, водитель', w, h); await shot('rw-h'); await page.click('.rwi:not(.off):not(.on)');
        ok(await page.evaluate(() => store.get('skin', {}).h === skinGet().h.id && !!skinGet().h.id), `${L}: образ водителя запоминается`);
        ok(await page.evaluate(() => { const off = document.querySelector('.rwi.off'); if (!off) return true; const a = JSON.stringify(store.get('skin', {})); off.click(); return JSON.stringify(store.get('skin', {})) === a; }), `${L}: закрытую награду выбрать нельзя`);
        await page.click('[data-act="rwtab"][data-t="a"]'); await page.waitForTimeout(60); await layoutOk(page, L + ' награды, достижения', w, h); await shot('rw-a');
        // новое — в файле прогресса
        ok(await page.evaluate(() => { const t = JSON.stringify(saveData()), look = () => { const k = store.get('skin', {}); return [k.p, k.h]; }, a = [store.get('garage', []).length, store.get('ach', {}), look()]; for (const k of Object.keys(localStorage)) if (k.startsWith('btk:')) localStorage.removeItem(k); const r = saveRead(t); if (!r || !saveApply(r)) return false; return store.get('garage', []).length === a[0] && same(Object.keys(store.get('ach', {})).sort(), Object.keys(a[1]).sort()) && same(look(), a[2]) && a[2].every(Boolean); }), `${L}: «Гараж», достижения и раскраска переезжают в файле прогресса`);
        // музыка своя у каждого мира
        await page.evaluate(() => { renderHome(); sndUnlock(); });
        ok(await page.evaluate(() => { const seen = new Set(); for (const W of WORLDS) seen.add(JSON.stringify(WMUS[W.w])); for (const n of Object.keys(SFX)) sfx(n); return seen.size === WORLDS.length; }), `${L}: у каждого мира своя музыка`);
        await page.waitForTimeout(200); ok(errs.length === 0, `${L}: версия 24 — без ошибок JS ${errs.slice(0, 3).join(' | ')}`);
        await ctx.close();
      }
    }
  }

  if (!DEVONLY) {
  // ---------- облёт трассы при открытии и праздник на финише ----------
  for (const [name, w, h] of [['iphone15', 393, 852], ['iphone15-land', 852, 393], ['ipadpro11', 834, 1194]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true });
    await ctx.addInitScript(() => { window.__noSplash = true; window.__noTut = true; });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    const L = 'облёт ' + name;
    await page.goto(url);
    await page.waitForTimeout(200);
    // уровень 1: облёт, подсказка — после него
    await page.evaluate(() => window.__app.openLevel('drive', 1));
    await page.waitForTimeout(150);
    const f = await page.evaluate(() => { const G = window.__app.game(); return G.fly ? { x0: G.fly.x0, x1: G.fly.x1, dur: G.fly.dur, note: G.noteAfter } : null; });
    ok(f && f.x1 > f.x0, `${L}: при открытии уровня камера летит от финиша к старту`);
    ok(f && f.note && !(await page.isVisible('#gNote')), `${L}: подсказка уровня ждёт конца облёта`);
    await page.screenshot({ path: path.join(WORK, `fly-${name}-0.png`) });
    await page.waitForTimeout(f ? f.dur * 500 : 0);
    await page.screenshot({ path: path.join(WORK, `fly-${name}-1.png`) });
    await page.waitForTimeout(f ? f.dur * 500 + 400 : 0);
    ok(await page.evaluate(() => !window.__app.game().fly), `${L}: облёт кончается сам`);
    ok(await page.isVisible('#gNote'), `${L}: после облёта — подсказка уровня`);
    await page.screenshot({ path: path.join(WORK, `fly-${name}-2.png`) });
    await page.click('#gNote [data-g="note"]');
    // касание пропускает облёт
    await page.evaluate(() => window.__app.openLevel('drive', 1));
    await page.waitForTimeout(300);
    const before = await page.evaluate(() => JSON.stringify(window.__app.game().m));
    const r = await page.evaluate(() => { const b = document.getElementById('cv').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    await page.mouse.click(r[0], r[1]);
    await page.waitForTimeout(80);
    ok(await page.evaluate(() => !window.__app.game().fly), `${L}: касание пропускает облёт`);
    ok(await page.evaluate((b) => JSON.stringify(window.__app.game().m) === b && !window.__app.game().pend, before), `${L}: касание при пропуске ничего не ставит`);
    // финиш: конфетти и надпись, машинка встаёт недалеко за флагом
    await page.evaluate(() => { window.__app.openLevel('drive', 1); const G = window.__app.game(); G.fly = null; G.noteAfter = false; G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.drive[0].ref.m)); });
    await page.click('[data-g="go"]');
    await page.evaluate(() => { window.__app.game().inp.gas = 1; });
    await page.waitForFunction(() => window.__app.game().S.state !== 'run', null, { timeout: 20000 }).catch(() => {});
    ok(await page.evaluate(() => window.__app.game().S.state === 'win' && !!window.__app.game().party), `${L}: на финише — конфетти и «Финиш!»`);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(WORK, `finish-${name}.png`) });
    await page.waitForTimeout(3500);
    const d = await page.evaluate(() => { const S = window.__app.game().S; return S.cabPos().x - S.flagX; });
    ok(d < 8, `${L}: после финиша машинка встаёт недалеко за флагом (${d.toFixed(1)} м)`);
    ok(await page.evaluate(() => !window.__app.game().party), `${L}: конфетти исчезают`);
    ok(errs.length === 0, `${L}: без ошибок JS ${errs.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  {
    // «уменьшение движения»: без облёта, подсказка сразу
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { window.__noSplash = true; window.__noTut = true; });
    const page = await ctx.newPage();
    await page.goto(url);
    await page.evaluate(() => window.__app.openLevel('drive', 1));
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => !window.__app.game().fly) && await page.isVisible('#gNote'), 'облёт: при «уменьшении движения» его нет, подсказка сразу');
    await ctx.close();
  }

  // ---------- заставка ----------
  {
    // вид: все сцены на всех экранах (последний кадр — через «уменьшение движения», тот же рисунок без анимации)
    const SD = QUICK ? DEVICES.filter((d) => ['iphone15', 'ipadpro11'].includes(d[0])) : DEVICES;
    for (const [name, w, h] of SD) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: name !== 'desktop' });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(String(e)));
      for (let k = 1; k <= 6; k++) {
        await page.goto(url + '?scene=' + k);
        await page.waitForTimeout(150);
        const r = await page.evaluate(() => {
          const q = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
          const sp = q('#splash'), cv = q('#spCv'), ti = q('.sp-title'), su = q('.sp-sub'), tp = q('.sp-tap');
          const lh = ti ? parseFloat(getComputedStyle(document.querySelector('.sp-title')).fontSize) * 1.6 : 0;
          const cvEl = document.getElementById('spCv');
          // на холсте что-то нарисовано: в средней полосе есть цвета деталей (не только фон)
          let colors = 0;
          if (cvEl) { const c = cvEl.getContext('2d'), d = c.getImageData(0, 0, cvEl.width, cvEl.height).data, seen = new Set();
            for (let i = 0; i < d.length; i += 4 * 37) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); colors = seen.size; }
          return { sp, cv, ti, su, tp, lh, still: document.getElementById('splash')?.classList.contains('still'), scene: window.__app.splashScene(), colors,
            ws: document.documentElement.scrollWidth, small: parseFloat(getComputedStyle(document.querySelector('.sp-sub')).fontSize) };
        });
        const L = `заставка ${name} сцена ${k}`;
        if (!ok(r.sp, `${L}: заставка на экране`)) continue;
        ok(r.sp.left <= 0 && r.sp.top <= 0 && r.sp.right >= w && r.sp.bottom >= h, `${L}: закрывает весь экран`);
        ok(r.still, `${L}: «уменьшение движения» — сразу последний кадр`);
        ok(r.cv.height >= 150 && r.cv.width >= w - 1, `${L}: рисунок крупный (${Math.round(r.cv.width)}×${Math.round(r.cv.height)})`);
        ok(r.colors >= 12, `${L}: на рисунке что-то нарисовано (${r.colors} цветов)`);
        ok(r.ti.height < r.lh && r.ti.left >= 0 && r.ti.right <= w, `${L}: название в одну строку и в ширину экрана`);
        ok(r.su.left >= 0 && r.su.right <= w && r.small >= 13, `${L}: подпись в ширину экрана, не мельче 13px`);
        ok(r.tp.bottom <= h, `${L}: «Коснитесь» на экране`);
        const mid = (r.cv.top + r.tp.bottom) / 2;
        ok(Math.abs(mid - h / 2) < h * 0.08, `${L}: блок по центру по вертикали (${Math.round(mid)} из ${h})`);
        ok(r.ws <= w, `${L}: нет прокрутки вбок`);
        ok(r.scene === SPLASH_NAMES[k - 1], `${L}: ?scene=${k} — нужная сцена (${r.scene})`);
        if (['iphone15', 'iphone15-land', 'ipadpro11', 'desktop'].includes(name)) await page.screenshot({ path: path.join(WORK, `splash-${name}-${k}.png`) });
      }
      ok(errs.length === 0, `заставка ${name}: без ошибок JS ${errs.slice(0, 3).join(' | ')}`);
      await ctx.close();
    }

    // поведение: касание до 5-й секунды ничего не делает, после — открывает игру; без касания — сама через 10 с
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    const since = () => page.evaluate(() => performance.now());
    const up = () => page.evaluate(() => !!document.getElementById('splash') && !document.getElementById('splash').classList.contains('done'));
    await page.goto(url);
    await page.waitForTimeout(1200);
    ok(await up(), 'заставка: показана при запуске');
    ok(!(await page.evaluate(() => window.__app.splashGone())), 'заставка: пока она на экране, игра её ждёт');
    await page.screenshot({ path: path.join(WORK, 'splash-anim-1s.png') });
    await page.mouse.click(196, 426);
    await page.waitForTimeout(2400);
    ok(await up(), 'заставка: касание до 5-й секунды ничего не делает');
    ok(!(await page.evaluate(() => document.getElementById('splash').classList.contains('cantap'))), 'заставка: до 5-й секунды «Коснитесь» не видно');
    await page.screenshot({ path: path.join(WORK, 'splash-anim-3.6s.png') });
    await page.waitForTimeout(Math.max(0, 5300 - (await since())));
    ok(await page.evaluate(() => document.getElementById('splash').classList.contains('cantap')), 'заставка: после 5-й секунды — «Коснитесь, чтобы начать»');
    await page.screenshot({ path: path.join(WORK, 'splash-anim-5.3s.png') });
    const s1 = await page.evaluate(() => window.__app.splashScene());
    await page.mouse.click(196, 426);
    await page.waitForTimeout(700);
    ok(!(await page.evaluate(() => !!document.getElementById('splash'))), 'заставка: касание после 5-й секунды — сразу игра');
    ok(await page.isVisible('[data-act="trials"]'), 'заставка: за ней главный экран');
    // не та же сцена подряд
    const names = [s1];
    for (let i = 0; i < 5; i++) { await page.reload(); await page.waitForTimeout(200); names.push(await page.evaluate(() => window.__app.splashScene())); }
    ok(names.every((n, i) => !i || n !== names[i - 1]), `заставка: сцена не повторяется подряд (${names.join(', ')})`);
    // без касания — уходит сама через 10 с
    await page.reload();
    await page.waitForTimeout(9000);
    ok(await up(), 'заставка: на 9-й секунде ещё на экране');
    await page.screenshot({ path: path.join(WORK, 'splash-anim-9s.png') });
    await page.waitForTimeout(1900);
    ok(!(await page.evaluate(() => !!document.getElementById('splash'))), 'заставка: через 10 с уходит сама');
    // после самообновления (?v=) заставки нет
    await page.goto(url + '?v=x');
    await page.waitForTimeout(200);
    ok(!(await page.evaluate(() => !!document.getElementById('splash'))), 'заставка: после самообновления её нет');
    ok(errs.length === 0, `заставка: без ошибок JS ${errs.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }

  // ---------- самообновление: скачивается в фоне, включается, когда приложение свернули ----------
  // «свернуть» — подменить document.hidden: настоящего сворачивания в проверке нет
  const hide = (page, on) => page.evaluate((on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, on).catch(() => {});
  const isBuild = (page, b) => page.waitForFunction((b) => window.__upd && window.__upd.build === b && document.readyState === 'complete' && window.__app && !!window.__app.ui.view, b, { timeout: 6000 }).then(() => true, () => false);
  const quiet = (page) => page.evaluate(() => { const t = document.querySelector('#toast'); return !document.querySelector('#updbar') && !/Обновить/.test(document.body.innerText) && (t.hidden || !/обнов|верси/i.test(t.textContent)); });
  {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } }); await ctx.addInitScript(() => { if (!/[?&]v=/.test(location.search)) window.__noSplash = true; window.__noFly = window.__noTrans = true; window.__noTut = true; });
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    put('2026-01-01·aaaaaaaa');
    await page.goto(url);
    await page.waitForTimeout(2200);
    ok(await page.evaluate(() => window.__upd.on && window.__upd.found === null), 'обновление: та же сборка — ничего не происходит');
    await hide(page, true); await page.waitForTimeout(300); await hide(page, false);
    ok(await page.evaluate(() => window.__upd.build) === '2026-01-01·aaaaaaaa' && !/[?&]v=/.test(page.url()), 'обновление: новой сборки нет — свернули и вернулись без перезагрузки');
    // сохранения прежних версий: без «Гаража», наград и музыки
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('btk:')) localStorage.removeItem(k);
      const S = window.__app.store, L = window.__app.LEVELS, m = (l) => JSON.parse(JSON.stringify(l.ref.m));
      S.set('prog', { drive: { 1: [1, 1, 1], 2: [1, 0, 1] }, auto5: { 3: [1, 1, 0] } }); S.set('m:drive:1', m(L.drive[0])); S.set('m:drive2:4', m(L.drive2[3])); S.set('m:trial:7', m(L.trial[6]));
      S.set('endless', { 3: 512 }); S.set('last', { k: 'drive2', i: 4 }); S.set('seen', { drive1: 1 }); S.set('sound', false); S.set('theme', 'dark'); S.set('ach', {});
    });
    const saves = () => page.evaluate(() => JSON.stringify(['prog', 'm:drive:1', 'm:drive2:4', 'm:trial:7', 'endless', 'sound', 'theme'].map((k) => { const v = window.__app.store.get(k, null); return k.startsWith('m:') ? { cab: v.cab, parts: v.parts } : v; })));   // у тронутой машинки прибавляется время (t) — для облака
    const sv0 = await saves();
    // с каждого экрана: скачалось незаметно, свернули — новая сборка, человек там же
    let n = 1, cur = '2026-01-01·aaaaaaaa';
    const look = () => page.evaluate(() => { const g = window.__app.game(), q = (s) => { const e = document.querySelector(s); return e && !e.hidden ? e.textContent.trim() : ''; }; return JSON.stringify({ view: window.__app.ui.view, menu: g ? null : [window.__app.ui.nav, Math.round(scrollY), q('.hbar h2'), document.querySelectorAll('#app button').length],
      game: g && [g.wk, g.lv.w, g.lv.trial ? 1 : 0, g.lv.endless ? 0 : g.lv.i, g.phase, g.tool, g.preview, g.undo, g.redo, g.m, q('#gTitle'), q('#gNote')], tut: !!(g && g.tut), sheet: window.__app.ui.sheet }); });
    const next = async () => { const b = `2026-02-0${++n}·${String(n).repeat(8)}`; put(b, '30'); await page.evaluate(() => window.__upd.check()); await page.waitForFunction(() => window.__upd.ready, null, { timeout: 6000 }).catch(() => {}); return b; };
    const same = async (what, go) => {
      await page.evaluate(go); await page.waitForTimeout(150); await page.evaluate(() => { document.querySelector('#toast').textContent = ''; }); const b = await next(), was = await look();
      ok(await page.evaluate(() => window.__upd.build) === cur && await quiet(page), `обновление, ${what}: скачалось незаметно, на экране ничего не появилось`);
      await hide(page, true); ok(await isBuild(page, b), `обновление, ${what}: свернули — включилась новая сборка`); cur = b;
      ok(await page.evaluate(() => !document.getElementById('splash')), `обновление, ${what}: без заставки`);
      const now = await look(); ok(now === was, `обновление, ${what}: человек на том же экране${now === was ? '' : `\n    было  ${was.slice(0, 700)}\n    стало ${now.slice(0, 700)}`}`);
      ok(await page.evaluate(() => !document.querySelector('#toast').textContent), `обновление, ${what}: никаких надписей об обновлении`);
      ok(!/[?&]v=/.test(page.url()), `обновление, ${what}: адрес чистый`);
    };
    await same('главный', () => renderHome());
    await same('миры', () => { renderWorlds('auto'); scrollTo(0, 400); });
    await same('уровни', () => { renderLevels('auto5'); scrollTo(0, 500); });
    await same('миры испытаний', () => renderWorlds('trial'));
    await same('испытания мира', () => { renderTrials(9); scrollTo(0, 300); });
    await same('награды', () => renderRewards('a'));
    await same('мастерская', () => { openLevel('drive2', 4); hideNote(); remember(); G.m.parts.pop(); saved(); remember(); G.m.parts.pop(); saved(); stepBack(G.undo, G.redo); selectTool('wheel'); });
    await page.click('[data-g="redo"]'); await page.click('[data-g="undo"]'); await page.click('[data-g="undo"]');
    ok(await page.evaluate(() => JSON.stringify(G.m) === JSON.stringify(plain(LEVELS.drive2[3].ref.m)) && !G.undo.length), 'обновление: «Отменить» и «Вернуть» помнят прежние шаги');
    await same('подсказка уровня', () => openLevel('auto3', 6));
    await same('обзор трассы', () => { openLevel('drive', 1); hideNote(); document.querySelector('[data-g="preview"]').click(); document.querySelector('#toast').hidden = true; });
    await same('испытание', () => { openLevel('trial', 7); hideNote(); });
    await same('бесконечная трасса', () => { openEndless(4); hideNote(); });
    ok(await saves() === sv0.replace(/^\[(\{.*?\}\}),/, '[$1,'), 'обновление: сохранения прежних версий целы');
    // идёт игра, открыто окно — ждёт
    await page.evaluate(() => { openLevel('drive', 1); hideNote(); }); await page.click('[data-g="go"]'); await page.waitForTimeout(200);
    const b1 = await next(); await hide(page, true); await page.waitForTimeout(500);
    ok(await page.evaluate(() => window.__upd.build) === cur && await page.evaluate(() => G.paused && G.S.state === 'run'), 'обновление: во время заезда ждёт, заезд на паузе'); await hide(page, false);
    await page.click('#gPause [data-g="resume"]'); await page.evaluate(() => { const c = refCtl(G.lv.ref); let k = 0; while (G.S.state === 'run' && k++ < 9000) simStep(G.S, c(G.S)); }); await page.waitForSelector('#gRes:not([hidden])', { timeout: 6000 }).catch(() => {});
    await hide(page, true); await page.waitForTimeout(500); ok(await page.evaluate(() => window.__upd.build) === cur && await page.isVisible('#gRes'), 'обновление: итог заезда не пропадает'); await hide(page, false);
    await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); await page.click('[data-g="garage"]'); await page.waitForTimeout(80); await hide(page, true); await page.waitForTimeout(500);
    ok(await page.evaluate(() => window.__upd.build) === cur && await page.evaluate(() => UI.sheet), 'обновление: открыто окно — ждёт'); await hide(page, false); await page.click('#sheet [data-act="close"]');
    await hide(page, true); ok(await isBuild(page, b1), 'обновление: всё закрыли и свернули — включилась'); cur = b1;
    // файл скачался не целиком — не годится; сервер отдаёт прежнюю страницу — не крутимся по кругу
    await page.evaluate(() => renderHome());
    put('2026-03-01·cccccccc', '31'); const whole = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8'); fs.writeFileSync(path.join(SITE, 'index.html'), whole.slice(0, -5000));
    await page.evaluate(() => window.__upd.check()); await page.waitForTimeout(500); await hide(page, true); await page.waitForTimeout(400);
    ok(await page.evaluate(() => !window.__upd.ready && window.__upd.build) === cur, 'обновление: обрезанный файл не включается'); await hide(page, false);
    put('2026-03-01·cccccccc', '31'); STALE = cur; let loads = 0; const cnt = (f) => { if (f === page.mainFrame()) loads++; }; page.on('framenavigated', cnt);
    for (let k = 0; k < 4; k++) { await page.evaluate(() => window.__upd.check()); await page.waitForTimeout(500); await hide(page, true); await page.waitForTimeout(700); await hide(page, false); }
    page.off('framenavigated', cnt); STALE = null;
    ok(await page.evaluate(() => window.__upd.build) === cur && loads <= 4, `обновление: сервер отдаёт прежнюю страницу — после двух попыток ждём (${loads})`);
    ok(errs.length === 0, `обновление: без ошибок JS ${errs.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  // закрыли и открыли заново — сразу новая сборка, с заставкой как при любом запуске; скачанное включается и без связи
  {
    const loc = url.replace('127.0.0.1', 'localhost'), ctx = await browser.newContext({ viewport: { width: 393, height: 852 } }); await ctx.addInitScript(() => { if (!/[?&]v=/.test(location.search)) window.__noSplash = true; window.__noFly = window.__noTrans = true; window.__noTut = true; });
    put('2026-04-01·aaaaaaaa'); let page = await ctx.newPage(); await page.goto(loc); await page.evaluate(() => navigator.serviceWorker.register('sw.js')); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForTimeout(500);
    put('2026-04-02·bbbbbbbb', '30'); await page.evaluate(() => window.__upd.check()); await page.waitForFunction(() => window.__upd.ready, null, { timeout: 6000 }).catch(() => {}); await page.close();
    page = await ctx.newPage(); await page.goto(loc); ok(await page.evaluate(() => window.__upd.build) === '2026-04-02·bbbbbbbb', 'обновление: закрыли и открыли заново — сразу новая сборка');
    await page.evaluate(() => { openLevel('drive', 3); hideNote(); }); put('2026-04-03·cccccccc', '31'); await page.evaluate(() => window.__upd.check()); await page.waitForFunction(() => window.__upd.ready, null, { timeout: 6000 }).catch(() => {});
    await ctx.setOffline(true); await hide(page, true); ok(await isBuild(page, '2026-04-03·cccccccc') && await page.evaluate(() => G && G.lv.i === 3), 'обновление: скачанная сборка включается и без связи');
    await ctx.close();
  }

  // ---------- без интернета (service worker работает только на https или localhost) ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } }); await ctx.addInitScript(() => { window.__noSplash = true; window.__noFly = window.__noTrans = true; window.__noTut = true; });
    const page = await ctx.newPage();
    await page.goto(url.replace('127.0.0.1', 'localhost'));
    await page.evaluate(() => navigator.serviceWorker.register('sw.js'));
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForTimeout(500);
    await ctx.setOffline(true);
    await page.reload();
    ok(await page.isVisible('[data-act="trials"]'), 'без интернета приложение открывается');
    // копию на устройстве стёрли: при открытии с сетью она собирается заново — и страница, и значки, и описание приложения
    const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'], lost = () => page.evaluate(async (F) => { const c = await caches.open('btk-v1'), h = await Promise.all(F.map((f) => c.match(f))); return F.filter((f, i) => !h[i]); }, FILES);
    for (const gone of [FILES, FILES.slice(2, 4)]) {
      await ctx.setOffline(false); await page.evaluate(async (F) => { const c = await caches.open('btk-v1'); await Promise.all(F.map((f) => c.delete(f))); }, gone);
      await page.reload(); let left = FILES; for (let k = 0; k < 30 && left.length; k++) { await page.waitForTimeout(100); left = await lost(); }
      ok(!left.length, `офлайн-копия чинится сама: не хватает ${left.join(', ') || 'ничего'}`);
      await ctx.setOffline(true); await page.reload(); ok(await page.isVisible('[data-act="trials"]'), 'после починки открывается без интернета');
    }
    await ctx.close();
  }

  }
  await browser.close();
  server.close();
  console.log(fails ? `\nНе прошло: ${fails}` : `\nВсё прошло. Скриншоты — в .work/check${TAG}/`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
