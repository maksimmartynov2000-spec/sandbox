// Проверки облака (57-cloud.js, 78a-cloud-own.js) на подставном сервере (tools/cloud-mock.js): два устройства по очереди и сразу, части, 409, обрыв связи,
// все ошибки, предел размера, отключение и повторный вход, переход с прежней версии, вид на всех экранах в обеих темах. Настоящий сервер не трогает.
//   node tools/cloud.js [only=2,5] [-v]     SHOTS=папка — снимки     OLD=путь к index.html прежней версии (для перехода), по умолчанию — версия 28 из истории
const { chromium } = require('playwright');
const { mock } = require('./cloud-mock.js');
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..'), PAGE = fs.readFileSync(path.join(ROOT, 'index.html'));
const server = http.createServer((q, r) => { const p = q.url.split('?')[0]; if (p === '/') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(page0); } else { r.writeHead(p === '/blank' ? 200 : 404, { 'Content-Type': 'text/html' }); r.end(); } });
let page0 = PAGE, fails = 0, oks = 0;
const ok = (c, t) => { if (c) { oks++; if (process.argv.includes('-v')) console.log('  ✓ ' + t); } else { fails++; console.log('  ✗ ' + t); } return !!c; };
const A = 'TEST-2222', B = 'TEST-3333', OFF = 'TEST-4444', nap = (ms) => new Promise((r) => setTimeout(r, ms));
const DEV = { 'iPhone SE': [375, 667], 'iPhone SE боком': [667, 375], 'iPhone 15': [393, 852], 'iPhone 15 боком': [852, 393], 'iPad mini': [744, 1133], 'iPad Pro 11': [834, 1194], 'iPad Pro 11 боком': [1194, 834], 'компьютер': [1440, 900] };

(async () => {
  await new Promise((a) => server.listen(0, '127.0.0.1', a));
  const url = `http://127.0.0.1:${server.address().port}/`, br = await chromium.launch();
  // новое устройство: своё хранилище; S — его сервер
  const dev = async (S, o = {}) => {
    const [w, h] = DEV[o.dev || 'iPhone 15'], ctx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true, colorScheme: o.dark ? 'dark' : 'light', locale: 'ru-RU' });
    await S.route(ctx); await ctx.addInitScript(() => {
      window.__noSplash = window.__noFly = window.__noTut = window.__noTrans = true; let hid = false;
      Object.defineProperty(document, 'hidden', { get: () => hid }); Object.defineProperty(document, 'visibilityState', { get: () => (hid ? 'hidden' : 'visible') });
      window.__hide = (v) => { hid = v; document.dispatchEvent(new Event('visibilitychange')); };
      window.__skip = (ms) => { const n = Date.now; Date.now = () => n() + ms; };   // часы вперёд
    });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e))); await p.goto(url); return p;
  };
  const close = async (...ps) => { for (const p of ps) { ok(!p.errs.length, 'без ошибок JS ' + p.errs.slice(0, 2).join(' | ')); await p.context().close(); } };
  const login = (p, code, sure) => p.evaluate(([c, s]) => cloud.login(c, s), [code, sure]);
  const star = (p, k, i, s) => p.evaluate(([k, i, s]) => { saveStars(k, i, { goal: s[0], budget: s[1], pick: s[2] }); }, [k, i, s || [1, 0, 0]]);
  const stars = (p, k, i) => p.evaluate(([k, i]) => starsOf(k, i).join(''), [k, i]);
  // машинка уровня из n колёс — чтобы отличать
  const car = (p, id, n) => p.evaluate(([id, n]) => { const m = { cab: machGrid(id).cab.slice(), parts: [] }; for (let i = 0; i < n; i++) placePart(m, { t: 'beam', a: [i, 0], b: [i + 1, 0] }, machGrid(id)); machPut('m:' + id, m); }, [id, n]);
  const cars = (p, id) => p.evaluate((id) => { const m = store.get('m:' + id, null); return m ? m.parts.length : -1; }, id);
  const push = (p) => p.evaluate(async () => { window.__skip(61000); await cloud.sync({}); });          // прошла минута — записать
  const pull = (p) => p.evaluate(async () => { window.__skip(61000); await cloud.sync({ read: 1 }); });  // вернулись в игру
  const state = (p) => p.evaluate(() => cloud.state.join());
  const rec = async (S, code) => { const d = S.db[(code || A) + '/btk']; if (!d) return null; return JSON.parse(require('zlib').inflateSync(Buffer.from(d.data, 'base64url')).toString()); };
  const ONLY = (process.argv.find((a) => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
  const part = async (name, fn) => { if (ONLY.length && !ONLY.some((q) => name.startsWith(q + '.'))) return; const t = Date.now(), n = fails; try { await fn(); } catch (e) { ok(false, `${name}: ${String(e.stack || e).split('\n').slice(0, 3).join(' ')}`); } console.log(`${name} — ${fails > n ? 'НЕ ПРОШЛО' : 'ok'}, ${((Date.now() - t) / 1000).toFixed(0)} с`); };
  const srv = (o) => mock(Object.assign({ codes: [A, B], off: [OFF] }, o));

  await part('1. Без кода — как раньше', async () => {
    const S = srv(), p = await dev(S); await star(p, 'drive', 1); await p.evaluate(async () => { openLevel('drive', 1); G.m = plain(LEVELS.drive[0].ref.m); saved(); window.__hide(true); window.__hide(false); window.dispatchEvent(new Event('online')); await new Promise((r) => setTimeout(r, 300)); });
    ok(!S.log.length, 'без кода в сеть ничего не уходит'); ok(await p.evaluate(() => store.get('cloud', null) === null && store.get('dev', null) === null), 'и на устройстве ничего лишнего');
    await close(p);
  });

  await part('2. Код: как его вводят', async () => {
    const S = srv(), p = await dev(S);
    const r = await p.evaluate(() => ['test2222', ' TEST 2222 ', 'TEST—2222', 'ТЕSТ-2222', 'TEST-222', 'TEST-22222', 'TEST-2220', 'TESI-2222', '', 'привет'].map(cloudCode));
    ok(JSON.stringify(r) === JSON.stringify([A, A, A, A, '', '', '', '', '', '']), 'строчные, пробелы, тире и русские буквы понимает, не код — нет ' + JSON.stringify(r));
    ok(await login(p, 'TEST-22') === 'form' && !S.log.length, 'неполный код в сеть не уходит');
    ok(await login(p, 'TEST-9999') === 'code' && await login(p, OFF) === 'off' && !await p.evaluate(() => cloud.on()), 'чужой и отключённый код не подходят');
    S.fail = 'net'; ok(await login(p, A) === 'net' && !await p.evaluate(() => cloud.on()), 'нет связи — не вошли'); S.fail = null;
    ok(await login(p, A) === '' && await state(p) === 'ok,ok', 'верный код — вошли, всё сохранено'); const w = S.log[S.log.length - 1];
    ok(S.log.every((x) => x.method === 'POST' && x.type.startsWith('text/plain') && /^[a-z0-9]{8,32}$/.test(x.device)) && new Set(S.log.map((x) => x.device)).size === 1 && w.code === A, 'запросы по правилам, номер устройства постоянный');
    await p.reload(); await nap(400); ok(new Set(S.log.map((x) => x.device)).size === 1 && await p.evaluate(() => cloud.on()), 'после перезапуска вход и номер прежние');
    await close(p);
  });

  await part('3. Два устройства по очереди', async () => {
    const S = srv(), a = await dev(S), b = await dev(S);
    await star(a, 'drive', 1, [1, 0, 1]); await star(a, 'trial', 120); await car(a, 'drive:1', 3); await car(a, 'trial:120', 2); await car(a, 'endless:7', 4);
    await a.evaluate(() => { store.set('endless', { 7: 500 }); store.set('stat', { runs: 10, wins: 4 }); store.set('ach', { x1: 1, [ACHS[0].id]: 1 }); store.set('seen', { drive1: 1, mv: 1 }); store.set('skip', { 'drive6:12': 1 }); store.set('skin', { p: PAINTS[1].id, h: OUTFITS[0].id, t: nowS() }); store.set('last', { k: 'drive', i: 2, t: nowS() }); garSave(plain(LEVELS.drive[4].ref.m), 1); const g = garGet(); g[0].n = 'Моя быстрая'; g[0].u = nowS() + 1; garPut(g); });
    ok(await login(a, A) === '', 'первое устройство вошло'); ok(await login(b, A) === '', 'второе вошло');
    const got = await b.evaluate(() => ({ s: starsOf('drive', 1).join('') + starsOf('trial', 120).join(''), e: runBest(7), st: statGet().runs, ach: !!store.get('ach', {})[ACHS[0].id], seen: store.get('seen', {}), skip: isSkip('drive6', 12), last: store.get('last', null), gar: garGet().map((x) => x.n), skin: store.get('skin', {}).p === PAINTS[1].id, any: cloud.got.any }));
    ok(got.s === '101100' && got.e === 500 && got.st === 10 && got.ach && got.seen.drive1 && got.skip && got.last.i === 2 && got.gar[0] === 'Моя быстрая' && got.skin && got.any, 'на втором — всё, что было на первом ' + JSON.stringify(got));
    ok(await cars(b, 'drive:1') === 3 && await cars(b, 'trial:120') === 2 && await cars(b, 'endless:7') === 4, 'и машинки уровня, испытания и бесконечной трассы');
    const d = await rec(S); ok(!/"f":|"o":/.test(JSON.stringify(d)) && !d.gh, 'призраков в облаке нет');
    await star(b, 'drive', 1, [1, 1, 0]); await star(b, 'auto10', 100); await push(b); await pull(a);
    ok(await stars(a, 'drive', 1) === '111' && await stars(a, 'auto10', 100) === '100', 'звёзды сложились: 101 и 110 — 111');
    const n = S.writes().length; for (let k = 0; k < 3; k++) { await pull(a); await pull(b); } ok(S.writes().length === n, 'нового нет — лишних записей нет');
    ok(await a.evaluate(() => statGet().runs) === 10, 'счётчики не удвоились');
    // машинки
    await car(a, 'drive:1', 4); await push(a); await pull(b); ok(await cars(b, 'drive:1') === 4, 'нетронутая машинка из облака обновляется вслед за облаком');
    await car(b, 'drive:1', 5); await b.evaluate(() => { const m = store.get('m:drive:1'); m.t += 5; store.set('m:drive:1', m); }); await car(a, 'drive:1', 6); await push(b); await push(a);
    ok(await cars(a, 'drive:1') === 6 && await cars(b, 'drive:1') === 5, 'своя машинка на устройстве не заменяется'); ok((await rec(S)).m['drive:1'].split(',').length - 1 === 5, 'в облаке — та, что менялась последней');
    const c = await dev(S); await login(c, A); ok(await cars(c, 'drive:1') === 5, 'новое устройство получает её же'); const n2 = S.writes().length; await pull(a); await pull(b); await pull(a); ok(S.writes().length === n2, 'разные машинки не перетягивают облако туда-сюда');
    // пустая машинка
    await a.evaluate(() => { const m = store.get('m:trial:120'); machPut('m:trial:120', { cab: m.cab, parts: [] }); }); await push(a); await pull(a); await pull(b); ok(await cars(a, 'trial:120') === 0 && await cars(b, 'trial:120') === 2, '«Очистить» — только на этом устройстве, и машинка сама не возвращается');
    // раскраска: пришла из облака — меняется вслед за ним, своя — остаётся
    const paint = (p, k, t) => p.evaluate(([k, t]) => store.set('skin', { p: PAINTS[k].id, h: OUTFITS[0].id, t: nowS() + t }), [k, t]), pk = (p) => p.evaluate(() => PAINTS.findIndex((x) => x.id === store.get('skin', {}).p));
    await paint(a, 2, 300); await push(a); await pull(b); const p1 = await pk(b); await paint(b, 3, 100); await push(b); await pull(a); await pull(b); ok(p1 === 2 && await pk(a) === 2 && await pk(b) === 3 && (await rec(S)).c[0] === await a.evaluate(() => PAINTS[2].id), 'раскраска: из облака обновляется, своя остаётся');
    // «Гараж»: удаление, имя
    const nm = () => a.evaluate(() => garGet().map((x) => x.n).join()), nb = () => b.evaluate(() => garGet().map((x) => x.n).join());
    await b.evaluate(() => { const g = garGet(); g[0].n = 'Новое имя'; g[0].u = nowS() + 200; garPut(g); }); await push(b); await pull(a); ok(await nm() === 'Новое имя', 'новое имя машинки «Гаража» доходит ' + await nm());
    await a.evaluate(() => { const g = garGet(); garForget(g[0].id); garPut([]); }); await push(a); await pull(a); await pull(b); await pull(a); ok(await nm() === '' && await nb() === 'Новое имя', 'удалённая из «Гаража» не возвращается, на другом устройстве остаётся');
    const e = await dev(S); await login(e, A); ok(await e.evaluate(() => garGet().length) === 0, 'на новое устройство удалённая не приходит');
    await a.evaluate(() => garSave(plain(LEVELS.drive[4].ref.m), 1)); await push(a); await pull(e); ok(await e.evaluate(() => garGet().length) === 1, 'сохранили её снова — она снова в облаке');
    await star(b, 'drive6', 12); await b.evaluate(() => skipSet('drive6', 12, false)); await push(b); await pull(a); ok(await a.evaluate(() => !isSkip('drive6', 12)) && !(await rec(S)).k['drive6:12'], 'пройденный уровень больше не пропущен');
    await close(a, b, c, e);
  });

  await part('4. Два устройства сразу: 409', async () => {
    const S = srv(), a = await dev(S), b = await dev(S); await login(a, A); await login(b, A);
    for (let r = 1; r <= 5; r++) { await star(a, 'drive', r); await star(b, 'auto', r); await Promise.all([push(a), push(b)]); }
    await pull(a); await pull(b); let all = true; for (let r = 1; r <= 5; r++) for (const p of [a, b]) all = all && await stars(p, 'drive', r) === '100' && await stars(p, 'auto', r) === '100';
    ok(all, 'пять раз записали одновременно — ничего не потерялось'); ok(S.log.some((x) => x.out === 'rev'), 'ответ 409 действительно был');
    // запись меняется прямо перед каждой нашей
    let k = 0; S.before = (q) => { if (q.write && k < 3) { k++; S.db[A + '/btk'].rev++; } }; await star(a, 'drive', 9); await push(a); S.before = null; ok((await rec(S)).p.drive[8] === '1' && await state(a) === 'ok,ok', 'три 409 подряд — дописал');
    S.before = (q) => { if (q.write) S.db[A + '/btk'].rev++; }; await star(a, 'drive', 10); await push(a); ok(await state(a) === 'busy,wait' && await stars(a, 'drive', 10) === '100', '409 без конца — отложил, прогресс цел'); S.before = null; await push(a); ok((await rec(S)).p.drive[9] === '1', 'потом дописал');
    await close(a, b);
  });

  await part('5. Части', async () => {
    const S = srv({ part: 100 }), a = await dev(S), b = await dev(S);
    await a.evaluate(() => { for (let i = 1; i <= 100; i++) store.set('m:drive:' + i, plain(LEVELS.drive[i - 1].ref.m)); const p = progGet(); for (let i = 1; i <= 100; i++) p.drive[i] = [1, i % 2, i % 3 ? 0 : 1]; store.set('prog', p); });
    await login(a, A); S.log.length = 0; await login(b, A); const n = S.reads().length; ok(n > 5 && await b.evaluate(() => starTotal('drive')) === await a.evaluate(() => starTotal('drive')) && await cars(b, 'drive:77') === await cars(a, 'drive:77'), `запись из ${n} частей собралась`);
    let k = 0; S.before = (q) => { if (q.part === 3 && !k++) S.db[A + '/btk'] = { rev: S.db[A + '/btk'].rev + 1, data: S.db[A + '/btk'].data }; }; const c = await dev(S); S.log.length = 0; ok(await login(c, A) === '' && await cars(c, 'drive:77') === await cars(a, 'drive:77') && S.reads().filter((x) => !x.part).length === 2, 'запись поменялась посреди чтения — прочитал заново');
    k = 0; const full = S.db[A + '/btk'].data; S.before = (q) => { if (q.part === 2 && !k++) { S.db[A + '/btk'] = { rev: S.db[A + '/btk'].rev + 1, data: full }; S.part = 100000; } }; const d = await dev(S); ok(await login(d, A) === '' && await cars(d, 'drive:5') === await cars(a, 'drive:5'), 'частей стало меньше (ошибка part) — прочитал заново');
    S.before = null; await close(a, b, c, d);
  });

  await part('6. Обрыв связи', async () => {
    const S = srv(), a = await dev(S); await login(a, A); await star(a, 'drive', 1); S.fail = 'net'; await push(a);
    ok(await state(a) === 'net,wait' && /^Нет связи с облаком\. Прогресс сохранён на устройстве/.test(await a.evaluate(() => CLOUD_TXT.net)), 'сеть есть, облако не достать — «Нет связи с облаком»');
    await a.context().setOffline(true); ok(await state(a) === 'offline,wait' && await a.evaluate(() => CLOUD_TXT[cloud.state[0]]) === 'Сохранится, когда будет интернет', 'интернета нет — «Сохранится, когда будет интернет»'); await a.context().setOffline(false);
    await a.reload(); await nap(300); ok(await state(a) === 'net,wait' && await stars(a, 'drive', 1) === '100', 'перезапустили без связи — прогресс на месте, состояние то же');
    S.fail = null; await a.evaluate(() => { window.__skip(61000); window.dispatchEvent(new Event('online')); }); await nap(400); ok(await state(a) === 'ok,ok' && (await rec(S)).p.drive === '1', 'связь появилась — сохранилось само');
    await star(a, 'drive', 2); S.fail = (q) => (q.write ? 'lost' : null); await push(a); ok(await state(a) === 'net,wait' && (await rec(S)).p.drive === '11', 'записалось, но ответ не дошёл'); const rev = S.db[A + '/btk'].rev; S.fail = null; await push(a);
    ok(await state(a) === 'ok,ok' && S.db[A + '/btk'].rev === rev, 'повтор понял, что всё уже в облаке, и второй раз не писал');
    S.fail = 'net'; await pull(a); ok(await state(a) === 'ok,ok', 'без связи и без нового — «Сохранено в облаке»'); S.fail = null;
    S.fail = 'html'; await star(a, 'drive', 3); await push(a); ok(await state(a) === 'busy,wait', 'вместо ответа — страница ошибки: отложил'); S.fail = null; await push(a); ok((await rec(S)).p.drive === '111', 'и дописал');
    await close(a);
  });

  await part('7. Все ошибки', async () => {
    const S = srv(), a = await dev(S); await login(a, A); let i = 0;
    for (const [e, tone] of [['code', 'bad'], ['off', 'bad'], ['app', 'bad'], ['data', 'bad'], ['often', 'wait'], ['busy', 'wait'], ['zzz', 'bad']]) {
      await star(a, 'drive', ++i); S.fail = e; await push(a); const s = await state(a), t = await a.evaluate(() => CLOUD_TXT[cloud.state[0]]);
      ok(s === ({ zzz: 'data', often: 'go' }[e] || e) + ',' + tone && t.length > 10, `${e}: ${t}`); S.fail = null; await pull(a); ok(await state(a) === 'ok,ok' && (await rec(S)).p.drive.length === i, `${e}: прошла — всё сохранилось`);
    }
    const p = await dev(S); for (const e of ['often', 'busy', 'app', 'data', 'net']) { S.fail = e; const r = await login(p, A); ok(r === e && await p.evaluate((k) => CLOUD_IN[k].length > 10, r) && !await p.evaluate(() => cloud.on()), `вход, ${e}: понятная ошибка, не вошли`); } S.fail = null;
    const good = S.db[A + '/btk'].data; S.db[A + '/btk'].data = 'abc.def'; S.db[A + '/btk'].rev++; await star(a, 'drive', 50); await pull(a); ok(await state(a) === 'bad,bad' && S.db[A + '/btk'].data === 'abc.def', 'запись не читается — не затирает её');
    ok(await login(p, A) === 'bad', 'и войти с ней нельзя'); S.db[A + '/btk'].data = require('zlib').deflateSync('{"v":2,"p":{}}').toString('base64url'); S.db[A + '/btk'].rev++; await pull(a); ok(await state(a) === 'new,bad', 'запись новой версии — не трогает'); S.db[A + '/btk'].data = good; S.db[A + '/btk'].rev++; await pull(a); ok(await state(a) === 'ok,ok', 'исправилась — снова сохраняет');
    S.db[A + '/btk'].data = require('zlib').deflateSync(JSON.stringify({ v: 1, p: { drive: 'абв', auto: 7, drive11: '777' }, m: { 'drive:1': 5, 'zzz:9': '1.21,b0020', 'drive:2': '1.21,??,qq99,b0010', 'drive11:4': '5.21,b0020' }, g: { '21,b0010': 'x' }, e: { 1: 'много' }, a: 5, n: [1, 'drive1'], c: 'x', l: [1], новое: { a: 1 } })).toString('base64url'); S.db[A + '/btk'].rev++;
    await pull(a); const d = await rec(S); ok(await state(a) === 'ok,ok' && d.p.drive11 === '777' && d.m['drive11:4'] && d['новое'].a === 1 && d.p.drive.length === 50, 'испорченные поля отброшены, незнакомые ряды и поля остались в записи ' + JSON.stringify(d.p));
    await close(a, p);
  });

  await part('8. Предел размера', async () => {
    const S = srv(), a = await dev(S);
    const n = await a.evaluate(() => { let n = 0; for (const k of PROG_KEYS) for (const lv of LEVELS[k]) { store.set('m:' + k + ':' + lv.i, plain(lv.ref.m)); n++; } for (const W of WORLDS) { store.set('m:endless:' + W.w, plain(ENDLESS[W.w].m)); n++; } const p = progGet(); for (const k of PROG_KEYS) for (const lv of LEVELS[k]) p[k][lv.i] = [1, 1, 1]; store.set('prog', p); return n; });
    ok(await login(a, A) === '' && await a.evaluate(() => cloud.cut) === 0, `все ${n} машинок-образцов и звёзды помещаются: ${S.db[A + '/btk'].data.length} знаков`);
    const b = await dev(S); await login(b, A); ok(await b.evaluate(() => allStars()) === await a.evaluate(() => allStars()) && await b.evaluate(() => machAll().length) === n, 'и доходят до второго устройства');
    // по 40 случайных деталей на каждом уровне — больше предела
    await a.evaluate(() => { const rnd = (x) => x[Math.floor(Math.random() * x.length)]; for (const [id, old] of machAll()) { const g = machGrid(id), m = { cab: g.cab.slice(), parts: [] }; for (let k = 0; k < 500 && m.parts.length < 40; k++) { const t = rnd(PART_IDS), P = PARTS[t], x = Math.floor(Math.random() * g.W), y = Math.floor(Math.random() * g.H), q = P.kind === 'edge' ? { t, a: [x, y], b: [x + (Math.random() < 0.5 ? 1 : 0), y + 1] } : P.kind === 'cell' ? { t, c: [x, y] } : { t, p: [x, y] }; if (P.dir) q.d = 1; placePart(m, q, g); } machPut('m:' + id, m); } const p = progGet(); p.drive[7] = [1, 0, 0]; store.set('stat', { runs: 5 }); });
    await push(a); const cut = await a.evaluate(() => cloud.cut), len = S.db[A + '/btk'].data.length, d = await rec(S);
    ok(cut > 0 && len <= 100000 && len > 90000 && await state(a) === 'ok,ok', `не помещается: в облаке ${len} знаков, без ${cut} машинок`); ok(Object.values(d.p).join('').length === n - 10 && d.s.runs === 5, 'звёзды, рекорды и счётчики — в облаке все'); ok(await a.evaluate(() => machAll().filter(([, m]) => m.parts.length).length) === n, 'на устройстве машинки все');
    const w = S.writes().length; await pull(a); await pull(a); ok(S.writes().length === w, 'повтор ничего не переписывает');
    S.max = 60000; await star(a, 'drive', 1); await a.evaluate(() => { statAdd({ runs: 1 }); }); await push(a); ok(await state(a) === 'ok,ok' && S.db[A + '/btk'].data.length <= 60000, 'сервер принимает меньше (ошибка size) — ужался'); S.max = 100000;
    await close(a, b);
  });

  await part('9. Отключение и повторный вход', async () => {
    const S = srv(), a = await dev(S); await star(a, 'drive', 1); await car(a, 'drive:1', 3); await login(a, A); await a.evaluate(() => cloud.out()); ok(!await a.evaluate(() => cloud.on()) && await stars(a, 'drive', 1) === '100' && !(await a.evaluate(() => localStorage.getItem('btk:cloud'))).includes('TEST'), 'отключили: прогресс на месте, кода на устройстве нет');
    const n = S.log.length; await star(a, 'drive', 2); await a.evaluate(() => { window.__skip(61000); window.__hide(true); window.__hide(false); cloud.save(); }); await nap(300); ok(S.log.length === n, 'отключено — запросов нет');
    ok(await login(a, A) === '' && (await rec(S)).p.drive === '11' && await a.evaluate(() => allStars()) === 2, 'вошли снова — новое добавилось, ничего не удвоилось');
    S.delay = 400; await star(a, 'drive', 3); const q = push(a); await nap(100); await a.evaluate(() => cloud.out()); await q; await nap(500); S.delay = 0; ok(!await a.evaluate(() => cloud.on()) && await stars(a, 'drive', 3) === '100', 'отключили посреди сохранения — вход не вернулся');
    S.db[B + '/btk'] = { rev: 4, data: require('zlib').deflateSync(JSON.stringify({ v: 1, p: { auto: '7' } })).toString('base64url') };
    const w = S.writes().length; ok(await login(a, B) === 'other' && !await a.evaluate(() => cloud.on()) && S.writes().length === w && await stars(a, 'auto', 1) === '000', 'другой код на устройстве с прогрессом — сначала спросит'); ok(await login(a, B, true) === '' && (await rec(S, B)).p.drive === '111' && await stars(a, 'auto', 1) === '111', 'согласились — объединил'); ok((await rec(S)).p.auto === undefined, 'запись первого кода не тронута');
    // другая вкладка вошла с другим кодом: старая запись в новый код не попадает
    await star(a, 'drive', 4); await a.evaluate((c) => store.set('cloud', { code: c, was: cloudSig(c), d: 1 }), A); const w9 = S.writes().length; await push(a); ok(S.writes().slice(w9).every((x) => x.code === A) && (await rec(S)).p.drive === '1111' && await state(a) === 'ok,ok', 'код сменили в другой вкладке — прочитал его запись, а не писал старую');
    // «Ввести другой код»: не подошёл — прежний остаётся и работает
    ok(await login(a, 'TEST-9999') === 'code' && await a.evaluate(() => cloud.code) === A, 'другой код не подошёл — прежний на месте'); await star(a, 'drive', 5); await push(a); ok((await rec(S)).p.drive === '11111' && await state(a) === 'ok,ok', 'и сохраняет'); ok(await login(a, B) === 'other' && await login(a, B, true) === '' && await a.evaluate(() => cloud.code) === B, 'подошёл — перешли на него');
    const c = await dev(S); S.delay = 300; const l1 = login(c, A); await nap(50); const l2 = login(c, B); ok(await l1 === null && await l2 === '' && await c.evaluate(() => cloud.code) === B, 'два входа подряд — действует последний'); S.delay = 0;
    await close(a, c);
  });

  await part('10. Когда сохраняет', async () => {
    const S = srv(), a = await dev(S); await login(a, A); S.log.length = 0;
    await star(a, 'drive', 1); ok(await state(a) === 'go,wait', 'есть новое — «Сохраняю в облаке…»'); await a.evaluate(() => window.__hide(true)); await nap(300); ok(S.writes().length === 1 && await state(a) === 'ok,ok', 'свернули сразу после победы — сохранил, минуты не ждал'); await a.evaluate(() => window.__hide(false));
    await star(a, 'drive', 12); await a.evaluate(() => window.__hide(true)); await nap(300); ok(S.writes().length === 2, 'и ещё раз в ту же минуту'); await a.evaluate(() => { window.__hide(false); window.__hide(true); }); await nap(300); ok(S.writes().length === 2, 'нового нет — при сворачивании не пишет'); await a.evaluate(() => window.__hide(false));
    // закрылась раньше ответа: сервер записал или не успел — всё равно при следующем запуске всё в облаке, и один раз
    for (const lost of [false, true]) { const i = lost ? 14 : 13; await star(a, 'drive', i); S.fail = (q) => (q.write ? (lost ? 'lost' : 'net') : null); S.delay = 200; a.evaluate(() => window.__hide(true)).catch(() => {}); await nap(80); await a.reload(); S.fail = null; S.delay = 0; const n = S.db[A + '/btk'].rev; await nap(500); ok(await state(a) === 'ok,ok' && (await rec(S)).p.drive[i - 1] === '1' && S.db[A + '/btk'].rev <= n + 1, `закрыли раньше ответа (${lost ? 'дошло' : 'не дошло'}) — при запуске сохранено`); }
    // «слишком часто»: молча ждёт минуту и повторяет сам
    { const t0 = await a.evaluate(() => { window.__tm = []; const f = window.setTimeout; window.setTimeout = (g, ms, ...x) => { window.__tm.push(ms); return f(g, ms === 60000 ? 300 : ms, ...x); }; }); S.fail = 'often'; await star(a, 'drive', 15); await push(a); const s1 = await state(a); S.fail = null; await nap(800); ok(s1 === 'go,wait' && await a.evaluate(() => window.__tm.includes(60000)) && await state(a) === 'ok,ok' && (await rec(S)).p.drive[14] === '1', '«often»: игроку — «Сохраняю в облаке…», через минуту повторил сам'); }
    await a.reload(); await nap(300);
    // не чаще раза в минуту
    await a.evaluate(() => store.set('cloud', Object.assign(store.get('cloud'), { w: Date.now() }))); S.log.length = 0; for (let k = 2; k < 8; k++) { await star(a, 'drive', k); await a.evaluate(() => cloud.save()); await nap(60); } await nap(1800); ok(S.writes().length === 0 && await state(a) === 'go,wait', 'минута не прошла — после побед не пишет'); await push(a); ok(S.writes().length === 1 && (await rec(S)).p.drive.startsWith('1111111'), 'прошла — одна запись со всеми победами');
    // открыли окно «Сохранить прогресс» с несохранённым — отправляет, не дожидаясь сворачивания
    S.log.length = 0; await star(a, 'drive', 8); await a.evaluate(() => { window.__skip(61000); renderSave(); }); await a.waitForFunction(() => document.querySelector('.cl-st span').textContent === 'Сохранено в облаке', null, { timeout: 5000 }); ok(S.writes().length === 1, 'открыли окно — новое ушло в облако, надпись поменялась сама'); await a.evaluate(() => closeSheet());
    // заезд
    S.log.length = 0; await a.evaluate(() => { window.__skip(61000); openLevel('drive', 5); G.m = plain(G.lv.ref.m); saved(); runStart(); store.set('stat', { runs: 77 }); window.__busy = 0; const j = clJoin, t = clTake; cloud.sync({ read: 1 }); }); await nap(900); const mid = await a.evaluate(() => [G.phase, G.S.state, cloud.state[0]]);
    ok(mid[1] === 'run' && !S.writes().length, 'идёт заезд — запись ждёт ' + mid.join()); await a.evaluate(() => window.__hide(true)); await nap(500); ok(S.writes().length === 1, 'свернули во время заезда — сохранил сразу'); await a.evaluate(() => window.__hide(false));
    // настоящая победа
    S.log.length = 0; await a.evaluate(() => { window.__skip(61000); setPhase('build'); runStart(); const c = refCtl(G.lv.ref); for (let k = 0; k < 60 * 60 && G.S.state !== 'won' && !/^fail/.test(G.S.state); k++) simStep(G.S, c(G.S)); }); await a.waitForFunction(() => G.resShown, null, { timeout: 8000 }); await nap(2200); ok(S.writes().length === 1 && (await rec(S)).p.drive[4] === '7', `победа — сохранил (${S.writes().length}) ${(await rec(S)).p.drive}`);
    // возвращение в игру: открытый уровень под руками не меняется
    const b = await dev(S); await login(b, A); await b.evaluate(() => { openLevel('drive', 20); }); const was = await b.evaluate(() => JSON.stringify([G.m, UI.nav, G.lv.i])); await car(a, 'drive:20', 5); await car(a, 'drive:21', 4); await star(a, 'auto', 9); await push(a);
    await b.evaluate(() => { window.__skip(61000); window.__hide(true); window.__hide(false); }); await nap(500); ok(await b.evaluate(() => JSON.stringify([G.m, UI.nav, G.lv.i])) === was && await cars(b, 'drive:20') === -1 && await cars(b, 'drive:21') === 4 && await stars(b, 'auto', 9) === '100', 'вернулись: звёзды пришли, открытый уровень не тронут');
    await b.evaluate(() => renderLevels('auto')); await star(a, 'auto', 10); await push(a); await b.evaluate(() => { window.__skip(61000); window.__hide(true); window.__hide(false); }); await nap(500); ok(await b.evaluate(() => UI.view === 'levels' && document.querySelectorAll('.lt.done').length === 2), 'в списке уровней новые звёзды видны сразу');
    await close(a, b);
  });

  await part('11. Переход с прежней версии и файл', async () => {
    let old = null; try { old = process.env.OLD ? fs.readFileSync(process.env.OLD) : cp.execSync('git show 2c1209f:index.html', { cwd: ROOT, maxBuffer: 1e8 }); } catch (e) { /* нет истории */ } if (!old) { console.log('  версии 28 в истории нет — переход не проверен (укажите OLD=…)'); return; }
    const S = srv(), ver = /app-version" content="(\d+)/.exec(old.toString('utf8', 0, 4096))[1]; page0 = old; const a = await dev(S);
    const was = await a.evaluate(() => { openLevel('drive', 4); G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); saved(); garSave(G.m, 1); saveStars('drive', 4, { goal: 1, budget: 1 }); saveStars('drive9', 33, { goal: 1 }); store.set('endless', { 2: 321 }); store.set('m:auto:9', JSON.parse(JSON.stringify(LEVELS.auto[8].ref.m))); window.__f = JSON.stringify(saveData()); return { all: Object.entries(localStorage).filter(([k]) => k.startsWith('btk:')).sort(), file: window.__f }; });
    page0 = PAGE; await a.goto(url); ok(await a.evaluate((w) => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('btk:')).sort()) === JSON.stringify(w), was.all), `версия ${ver} → новая: сохранённое не поменялось`);
    ok(await login(a, A) === '', 'вошли'); const b = await dev(S); await login(b, A); ok(await b.evaluate(() => [starsOf('drive', 4).join(''), starsOf('drive9', 33).join(''), runBest(2), garGet().length, store.get('m:auto:9').parts.length > 2, store.get('m:drive:4').parts.length > 2].join()) === '110,100,321,1,true,true', 'прогресс прежней версии дошёл до второго устройства');
    const c = await dev(S); ok(await c.evaluate((f) => { const r = saveRead(f); return r && r.any && saveApply(r) && starsOf('drive', 4).join('') === '110' && garGet().length === 1; }, was.file), `файл версии ${ver} читается`); await login(c, A); ok(await c.evaluate(() => garGet().length === 1 && allStars() === 3), 'файл и облако вместе — ничего не удвоилось');
    ok(await c.evaluate((f) => { localStorage.clear(); const d = JSON.parse(f); const r = saveRead(JSON.stringify(d)); return saveApply(r) && JSON.stringify(Object.keys(JSON.parse(JSON.stringify(saveData()))).sort()) === JSON.stringify(Object.keys(d).sort()); }, was.file), 'состав файла прежний');
    await close(a, b, c);
  });

  await part('12. Вид', async () => {
    const S = srv(), dir = process.env.SHOTS; if (dir) fs.mkdirSync(dir, { recursive: true });
    await Promise.all(Object.keys(DEV).map(async (d) => { for (const dark of [false, true]) {
      const p = await dev(S, { dev: d, dark }), T = `${d}${dark ? ', тёмная' : ''}`, snap = async (n) => { if (dir) await p.screenshot({ path: path.join(dir, `${n}-${d.replace(/ /g, '_')}${dark ? '-dark' : ''}.png`) }); };
      const fit = async (n, sel) => { const r = await p.evaluate((sel) => { const vis = (e) => { const q = e.getBoundingClientRect(); return q.width && q.height; }, root = document.querySelector(sel), b = [...root.querySelectorAll('button, input[type="text"]')].filter(vis).map((e) => [e, e.getBoundingClientRect()]); return { wide: document.documentElement.scrollWidth <= innerWidth && root.scrollWidth <= root.clientWidth + 1, small: b.filter(([, q]) => q.height < 43.5).map(([e]) => e.textContent || e.className), out: b.filter(([, q]) => q.left < 0 || q.right > innerWidth).length, lap: b.some(([e, q], i) => b.some(([f, z], k) => k > i && !e.closest('.sh-btns') && !f.closest('.sh-btns') && q.left < z.right - 1 && z.left < q.right - 1 && q.top < z.bottom - 1 && z.top < q.bottom - 1)), tiny: [...root.querySelectorAll('*')].filter((e) => vis(e) && [...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length }; }, sel); ok(r.wide && !r.small.length && !r.out && !r.lap && !r.tiny, `${T}, ${n}: помещается ${JSON.stringify(r)}`); await snap(n); };
      await nap(150); ok(await p.evaluate(() => [...document.querySelectorAll('.svb')].map((b) => b.textContent).join('|')) === 'Загрузить прогресс|Войти по коду', `${T}: на пустой игре — вход по коду`); await fit('home-empty', '#app');
      ok(await p.evaluate(() => { const r = [...document.querySelectorAll('.svb')].map((x) => x.getBoundingClientRect()), g = document.querySelector('.hbar .ib').getBoundingClientRect(), t = document.querySelector('.hero-t h1').getBoundingClientRect(); return r.every((x) => x.right <= g.left && (x.bottom <= t.top + 2 || x.right <= t.left || x.left >= t.right)); }), `${T}: кнопки не наезжают на название и шестерёнку`);
      await p.click('[data-act="code"]'); ok(await p.evaluate(() => document.activeElement.classList.contains('cl-in') && document.querySelector('#sheet h4').textContent === 'Личный код'), `${T}: «Войти по коду» — сразу поле, оно первое`); await fit('in-empty', '#sheet');
      await p.fill('.cl-in', 'test 9999'); await p.click('.cl-f button'); await p.waitForFunction(() => /нет/.test(document.querySelector('.cl-msg').textContent)); await fit('in-bad', '#sheet');
      await p.fill('.cl-in', 'test2222'); await p.press('.cl-in', 'Enter'); await p.waitForSelector('.cl-st'); await nap(100); ok(await p.textContent('.cl-st span') === 'Сохранено в облаке', `${T}: после входа — «Сохранено в облаке»`); await p.evaluate(() => toastOff()); await fit('on', '#sheet');
      await p.click('[data-cl="code"]'); ok(await p.textContent('.cl-c.big') === A && /там появится тот же прогресс/.test(await p.textContent('.cl')), `${T}: «Показать код»`); await fit('code', '#sheet');
      await p.click('[data-cl="form"]'); ok(await p.isVisible('.cl-in') && await p.evaluate(() => cloud.on()), `${T}: «Ввести другой код»`); await fit('form', '#sheet'); await p.click('[data-cl="back"]'); await p.waitForSelector('.cl-st');
      await p.click('#sheet [data-act="close"]'); await p.evaluate(() => { const q = progGet(); for (let i = 1; i <= 60; i++) q.drive[i] = [1, 1, 1]; store.set('prog', q); renderHome(); }); ok(await p.evaluate(() => document.querySelectorAll('.svb').length === 1 && document.querySelector('.svb').textContent === 'Прогресс в облаке'), `${T}: с облаком напоминания «+N ★» нет`); await fit('home-on', '#app');
      S.fail = null; await p.evaluate(() => { cloud.sync = cloud.sync; store.set('cloud', Object.assign(store.get('cloud'), { d: 1, e: 'net' })); Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false }); renderSave(); }); ok(await p.textContent('.cl-st span') === 'Сохранится, когда будет интернет', `${T}: без связи`); await fit('net', '#sheet'); await p.evaluate(() => { delete navigator.onLine; });
      await p.evaluate(() => { store.set('cloud', Object.assign(store.get('cloud'), { d: 1, e: 'off' })); renderHome(); }); await fit('home-off', '#app'); await p.evaluate(() => { renderSave(); }); ok(/отключён/.test(await p.textContent('.cl-st span')) && await p.isVisible('[data-cl="again"]'), `${T}: код отключён — видно и можно повторить`); await fit('off', '#sheet');
      await p.click('[data-cl="again"]'); await p.waitForFunction(() => document.querySelector('.cl-st span').textContent === 'Сохранено в облаке' || /Сохраняю/.test(document.querySelector('.cl-st span').textContent));
      await p.click('[data-cl="out"]'); ok(await p.evaluate(() => cloud.on()) && (await p.textContent('.cl')).includes(`Подключиться снова можно тем же кодом: ${A}. Запишите его`), `${T}: «Отключить код» переспрашивает и показывает код`); await fit('out', '#sheet'); await p.click('[data-cl="back"]'); ok(await p.isVisible('[data-cl="out"]'), `${T}: «Не отключать»`); await p.click('[data-cl="out"]');
      await p.click('[data-cl="yes"]'); await p.waitForSelector('.cl-in'); ok(/добавится к коду/.test(await p.textContent('.cl-msg')), `${T}: перед входом видно, что прогресс добавится к коду`); await p.evaluate(() => toastOff()); await fit('in', '#sheet');
      await p.fill('.cl-in', B); await p.click('.cl-f button'); await p.waitForFunction(() => /объединить/.test(document.querySelector('.cl-f button').textContent)); await fit('other', '#sheet'); await p.fill('.cl-in', A); ok(await p.textContent('.cl-f button') === 'Войти', `${T}: поправили код — вопрос снят`);
      await p.evaluate(() => { closeSheet(); renderHome(); }); ok(/\+60|\+180/.test(await p.textContent('.svb')), `${T}: без облака напоминание вернулось`);
      await close(p);
    } }));
    // сброс звёзд при включённом облаке
    const p = await dev(S); await login(p, A); await star(p, 'drive', 1); await p.evaluate(() => renderSettings()); await p.click('#sheet [data-act="reset"]'); await p.click('#sheet [data-act="reset"]'); ok(await stars(p, 'drive', 1) !== '000' && /вернутся/.test(await p.textContent('#toast')), 'с облаком «Сбросить звёзды» объясняет, что сначала отключить код'); await close(p);
  });

  await br.close(); server.close(); console.log(fails ? `НЕ ПРОШЛО: ${fails} (прошло ${oks})` : `Всё прошло (${oks} проверок)`); process.exit(fails ? 1 : 0);
})();
