// Проверка «Болтика» в браузере: вид на телефонах, планшетах и компьютере (обе ориентации, светлая и тёмная тема),
// главный экран, уровни, мастерская всех 50 уровней, сборка касаниями, заезд и итог, песочница и рисование трассы,
// настройки, самообновление и работа без интернета. Скриншоты — в .work/check/ (посмотреть глазами).
// Запуск: node tools/check.js   (нужен Playwright)      node tools/check.js quick — только iPhone 15 и iPad Pro 11
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WORK = path.join(ROOT, '.work', 'check');
fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(WORK, { recursive: true });
const QUICK = process.argv.includes('quick');

// копия сайта во временной папке: в ней меняем метку, чтобы изобразить «вышла новая версия»
const SITE = path.join(ROOT, '.work', 'site');
fs.mkdirSync(SITE, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const put = (build) => fs.writeFileSync(path.join(SITE, 'index.html'), SRC.replace(/(name="app-build" content=")[^"]*/, '$1' + build));
for (const f of ['sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) fs.copyFileSync(path.join(ROOT, f), path.join(SITE, f));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(SITE) || !fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(fs.readFileSync(p));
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
    const btns = [...document.querySelectorAll('button')].filter((b) => vis(b) && !b.closest('#updbar')).filter((b) => { const q = b.getBoundingClientRect(); return q.height < 40 || q.width < 40; })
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

  for (const [name, w, h] of QUICK ? DEVICES.filter((d) => ['iphone15', 'ipadpro11'].includes(d[0])) : DEVICES) {
    for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, hasTouch: name !== 'desktop' });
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
      ok(await nparts(page) > 0, `${L}: на новом уровне — машинка с прошлого`);

      // мастерская всех уровней обоих режимов
      for (const mode of ['drive', 'auto']) {
        for (let i = 1; i <= 25; i++) {
          if (!(['iphone15', 'iphone15-land', 'ipadpro11', 'iphone-se-land'].includes(name) || i % 6 === 1)) continue;
          await page.evaluate(([m, i]) => window.__app.openLevel(m, i), [mode, i]);
          await page.waitForTimeout(40);
          await layoutOk(page, `${L} ${mode} ${i}`, w, h);
          if (main && (i === 13 || i === 23)) await shot(`6${mode}-${i}`);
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

      // песочница
      if (await page.isVisible('#gRes')) { await page.click('#gRes [data-g="build"]'); await page.waitForTimeout(80); }
      await page.click('#gBack'); await page.waitForTimeout(80);
      ok(await page.isVisible('.lt[data-i="13"]'), `${L}: из мастерской — к списку уровней`);
      await page.click('[data-act="home"]'); await page.waitForTimeout(80);
      await page.click('[data-act="sandbox"]'); await page.waitForTimeout(80);
      await layoutOk(page, L + ' песочница', w, h); await shot('8sandbox');
      await page.click('[data-act="sbdraw"]'); await page.waitForTimeout(120);
      const cvb = await page.$('#ecv');
      ok(!!cvb, `${L}: редактор трассы открылся`);
      if (cvb) {
        const b = await cvb.boundingBox();
        await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.7);
        await page.mouse.down();
        await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.35, { steps: 8 });
        await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.6, { steps: 8 });
        await page.mouse.up();
        await page.waitForTimeout(60);
        await layoutOk(page, L + ' редактор трассы', w, h); await shot('9editor');
        await page.click('[data-act="edsave"]'); await page.waitForTimeout(100);
        ok(await page.evaluate(() => (window.__app.store.get('sbx', {}).tracks || []).length) >= 1, `${L}: своя трасса сохранилась`);
      }
      await page.click('[data-act="sbgo"]'); await page.waitForTimeout(150);
      await closeNote(page);
      await layoutOk(page, L + ' мастерская песочницы', w, h); await shot('9sbx-build');
      const pal = await page.evaluate(() => document.querySelectorAll('#pal [data-tool]').length);
      ok(pal >= 12, `${L}: в песочнице все детали (${pal})`);
      await page.click('#gBack'); await page.waitForTimeout(80);
      if (!(await page.isVisible('[data-act="settings"]'))) await page.click('[data-act="home"]');
      await page.waitForTimeout(80);

      // настройки
      await page.click('[data-act="settings"]'); await page.waitForTimeout(100);
      await layoutOk(page, L + ' настройки', w, h); await shot('10settings');

      ok(errs.length === 0, `${L}: без ошибок JS ${errs.slice(0, 3).join(' | ')}`);
      await ctx.close();
    }
  }

  // ---------- самообновление ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
    const page = await ctx.newPage();
    put('2026-01-01·aaaaaaaa');
    await page.goto(url);
    await page.waitForTimeout(2200);
    ok(await page.evaluate(() => window.__upd.on && window.__upd.found === null), 'обновление: та же сборка — ничего не происходит');
    put('2026-01-02·bbbbbbbb');
    await page.evaluate(() => window.__upd.check());
    await page.waitForFunction(() => window.__upd && window.__upd.build === '2026-01-02·bbbbbbbb', null, { timeout: 6000 }).catch(() => {});
    ok(await page.evaluate(() => window.__upd.build) === '2026-01-02·bbbbbbbb', 'обновление: на главном экране — обновилось само');
    ok(!/[?&]v=/.test(page.url()), 'обновление: адрес после обновления чистый');
    // идёт заезд — только плашка
    await page.evaluate(() => { window.__app.openLevel('drive', 1); const G = window.__app.game(); G.m = JSON.parse(JSON.stringify(window.__app.LEVELS.drive[0].ref.m)); window.__app.store.set('m:drive:1', G.m); });
    if (await page.isVisible('#gNote')) await page.click('#gNote [data-g="note"]');
    await page.click('[data-g="go"]');
    put('2026-01-03·cccccccc');
    await page.evaluate(() => window.__upd.check());
    await page.waitForTimeout(700);
    ok(await page.evaluate(() => window.__upd.build) === '2026-01-02·bbbbbbbb', 'обновление: во время заезда не перезагружается');
    ok(await page.isVisible('#updbar'), 'обновление: показана плашка «Обновить»');
    await page.screenshot({ path: path.join(WORK, 'updbar.png') });
    await page.click('#updbar [data-upd="go"]');
    await page.waitForFunction(() => window.__upd && window.__upd.build === '2026-01-03·cccccccc', null, { timeout: 6000 }).catch(() => {});
    ok(await page.evaluate(() => window.__upd.build) === '2026-01-03·cccccccc', 'обновление: кнопка «Обновить» — обновилось');
    ok(await page.evaluate(() => (window.__app.store.get('m:drive:1') || { parts: [] }).parts.length) === 6, 'обновление: машинка уровня сохранилась');
    await ctx.close();
  }

  // ---------- без интернета (service worker работает только на https или localhost) ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
    const page = await ctx.newPage();
    await page.goto(url.replace('127.0.0.1', 'localhost'));
    await page.evaluate(() => navigator.serviceWorker.register('sw.js'));
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForTimeout(500);
    await ctx.setOffline(true);
    await page.reload();
    ok(await page.isVisible('[data-act="sandbox"]'), 'без интернета приложение открывается');
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log(fails ? `\nНе прошло: ${fails}` : `\nВсё прошло. Скриншоты — в .work/check/`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
