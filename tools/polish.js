// Проверки полировки (версии 26–28): ошибки А–Г обзора и всё, что сделано поверх них. Каждая из проверок А–Г на версии 25 падает.
//   node tools/polish.js            — всё, кроме эталонов (около двух минут)
//   node tools/polish.js refs=drive,auto2 — «А»: эталоны этих рядов в самом браузере (расчёт в браузере отличается от Node последним знаком)
//   node tools/polish.js only=В,3   — только эти разделы
//   SITE=/путь/к/копии node tools/polish.js — проверить другую сборку (там должен лежать index.html)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const SITE = path.resolve(process.env.SITE || path.join(__dirname, '..')), REFS = (process.argv.find((a) => a.startsWith('refs=')) || '').slice(5).split(',').filter(Boolean);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { const p = path.join(SITE, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!p.startsWith(SITE) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(fs.readFileSync(p)); });
let fails = 0, oks = 0;
const ok = (c, t) => { if (c) { oks++; if (process.argv.includes('-v')) console.log('  ✓ ' + t); } else { fails++; console.log('  ✗ ' + t); } return !!c; };
const DEV = { 'iPhone 15': [393, 852], 'iPhone 15 боком': [852, 393], 'iPhone SE': [375, 667], 'iPhone SE боком': [667, 375], 'iPad mini': [744, 1133], 'iPad Pro 11': [834, 1194], 'iPad Pro 11 боком': [1194, 834], 'компьютер': [1440, 900] };

(async () => {
  await new Promise((a) => server.listen(0, '127.0.0.1', a));
  const url = `http://127.0.0.1:${server.address().port}/`, br = await chromium.launch();
  const open = async (dev, o = {}) => {
    const [w, h] = DEV[dev], ctx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: dev !== 'компьютер', reducedMotion: o.calm ? 'reduce' : 'no-preference', locale: 'ru-RU' });
    await ctx.addInitScript((o) => {
      window.__noSplash = window.__noFly = window.__noTut = true; window.__noTrans = !o.trans;
      if (!o.frames) return;
      const q = []; let id = 0;   // кадры — вручную: __frame(мс)
      window.requestAnimationFrame = (f) => { q.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => { const k = q.findIndex((x) => x[0] === i); if (k >= 0) q.splice(k, 1); };
      window.__frame = (t) => { for (const [, f] of q.splice(0)) f(t); };
    }, o);
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text()); });
    await p.goto(url); return p;
  };
  // раздел падает целиком — это тоже «не прошло»
  const part0 = async (name, fn) => { const t = Date.now(); try { await fn(); } catch (e) { ok(false, `${name}: ${String(e.message || e).split('\n')[0]}`); } console.log(`${name} — ${((Date.now() - t) / 1000).toFixed(0)} с`); };
  const close = async (p, t) => { ok(!p.errs.length, `${t}: без ошибок JS ${p.errs.slice(0, 2).join(' | ')}`); await p.context().close(); };

  const ONLY = (process.argv.find((a) => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean), part = (name, fn) => (ONLY.length && !ONLY.some((q) => name.startsWith(q)) ? null : part0(name, fn));   // only=В,3 — только эти разделы
  if (REFS.length) await part('А. Эталоны в браузере', async () => {
    const p = await open('iPhone 15');
    for (const key of REFS) {
      const n = await p.evaluate((k) => LEVELS[k].length, key), bad = [];
      for (let i = 1; i <= n; i += 5) bad.push(...await p.evaluate(([k, i]) => LEVELS[k].slice(i - 1, i + 4).map((lv) => { const S = simRun(lv, lv.ref.m, lv.mode, refCtl(lv.ref), k === 'trial' ? 300 : 70), s = simStars(S); return s.goal && s.budget && s.pick ? '' : `#${lv.i} «${lv.n}» — ${S.why || S.state}`; }).filter(Boolean), [key, i]));
      ok(!bad.length, `А. ${key}: эталоны берут три звезды и в браузере ${bad.join('; ')}`);
    }
    await close(p, 'А');
  });
  else {
    await part('Б. Касание до первого кадра', async () => {
      const p = await open('iPhone 15', { frames: 1 });
      const r = await p.evaluate(() => {
        openLevel('drive', 5); selectTool('beam'); let err = ''; const h = (e) => { err = e.message; }; window.addEventListener('error', h);
        const q = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, clientX: q.width / 2, clientY: q.height * 0.45, bubbles: true })); cv.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: q.width / 2, clientY: q.height * 0.45, bubbles: true }));
        window.removeEventListener('error', h); return err;
      });
      ok(!r, 'Б. касание холста до первого кадра не ломает мастерскую ' + r); p.errs.length = 0; await p.context().close();
    });

    await part('Д. Любая деталь в любом месте', async () => {
      const p = await open('iPhone 15');
      const bad = await p.evaluate(() => {
        const out = [], B = { t: 'beam', a: [6, 1], b: [7, 1] }, H = { t: 'hinge', p: [6, 1] }, Z = { t: 'spring', a: [6, 1], b: [7, 1] }, K = { t: 'wheel', p: [7, 1] };
        for (const w of WORLDS) for (const mode of ['drive', 'auto']) { const lv = LEVELS[wkey(mode, w.w)][99], g = levelGrid(lv); for (const t of lv.all) for (const x of [[], [B], [B, H], [Z], [Z, K]]) for (const at of [[6, 1], [7, 1], [7, 2], [3, 1]]) {
          const P = PARTS[t], q = P.kind === 'edge' ? { t, a: at, b: [at[0] + 1, at[1]] } : P.kind === 'cell' ? { t, c: at } : { t, p: at }; if (P.dir) q.d = 0;
          const m = fitMachine({ cab: [2, 1], parts: JSON.parse(JSON.stringify(x.concat([q]))) }, g, lv.all); if (m.parts.length !== x.length + 1) continue;
          try { const S = simCreate(lv, m, mode); for (let k = 0; k < 8; k++) simStep(S, { gas: 1, servo: 1, pist: 1, mag: 1, gad: 1, jet: 1 }); } catch (e) { out.push(`${lv.key}: ${PARTS[t].name} ${at} — ${e.message}`); }
        } }
        return out;
      });
      ok(!bad.length, `Д. «Пуск» не ломается от детали, которой не за что держаться — ${bad.length}: ${bad.slice(0, 3).join('; ')}`); await close(p, 'Д');
    });

    await part('В. Надписи', () => Promise.all(Object.keys(DEV).map(async (d) => {
      const p = await open(d);
      const bad = await p.evaluate(async () => {
        const out = [], texts = ['Колесо', 'Открылась подсказка — кнопка «i» в мастерской', 'Поворачивает детали в своём узле на четверть оборота. Нажмите ещё раз — в другую сторону.'];
        const see = (where) => {
          const root = UI.sheet ? '#sheet' : UI.view === 'game' ? '#game' : '#app';
          for (const t of texts) {
            toast(t, 50); const a = document.querySelector('#toast'); a.style.transition = 'none'; a.classList.add('on'); const r = a.getBoundingClientRect();
            if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) out.push(`${where}: за краем экрана`);
            for (const e of document.querySelectorAll(['h1', 'h2', 'h3', '.gtitle b', '.gtitle small', '.ib', '.btn', '.seg button', '.go', '.pad', '.gnote', '.pcount'].map((q) => root + ' ' + q).join(','))) {
              const q = e.getBoundingClientRect(); if (!q.width || !e.textContent.trim() && !e.matches('button')) continue;
              if (Math.min(q.right, r.right) - Math.max(q.left, r.left) > 2 && Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 2) out.push(`${where}: на «${(e.textContent.trim() || e.getAttribute('aria-label') || e.className).slice(0, 24)}»`);
            }
          }
        };
        renderHome(); see('главный'); renderWorlds('drive'); see('миры'); renderLevels('drive', 1); see('уровни'); renderWorlds('trial'); see('испытания'); renderTrials(1); see('список испытаний');
        for (const t of ['paint', 'face', 'ach']) { renderRewards(t); see('награды ' + t); }
        openLevel('drive', 30); hideNote(); camBuild(); see('мастерская'); openLevel('drive', 23); showNote(); see('мастерская с подсказкой'); hideNote();
        G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); runStart(); see('заезд'); setPhase('build');
        renderSave(); see('сохранить прогресс'); renderCode(); see('код'); closeSheet(); renderGarage(); see('гараж'); closeSheet();
        // надпись уже висит, а под ней что-то открылось: на новое окно она не ложится
        const over = (where, fn, root) => { toast(texts[1], 9000); const a = document.querySelector('#toast'); a.style.transition = 'none'; a.classList.add('on'); fn(); if (a.hidden) return; const r = a.getBoundingClientRect();
          for (const e of document.querySelectorAll(['h3', '.btn', '.gnote'].map((q) => root + ' ' + q).join(','))) { const q = e.getBoundingClientRect(); if (q.width && Math.min(q.right, r.right) - Math.max(q.left, r.left) > 2 && Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 2) { out.push(`${where}: открылось под надписью`); break; } } };
        for (const [n, f] of [['настройки', renderSettings], ['сохранить прогресс', renderSave], ['гараж', renderGarage]]) { over(n, f, '#sheet'); closeSheet(); }
        openLevel('drive', 23); hideNote(); over('подсказка', showNote, '#game'); hideNote();
        G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); runStart(); over('пауза', pauseOn, '#gPause'); pauseOff();
        G.S.state = 'failed'; G.S.why = 'Машинка упала'; G.S.endT = 1; over('итог', showResult, '#gRes'); setPhase('build');
        return [...new Set(out)];
      });
      ok(!bad.length, `В. ${d}: надпись не закрывает заголовки, вкладки и кнопки — ${bad.slice(0, 5).join('; ')}`); await close(p, 'В ' + d);
    })));

    await part('Г. Подсказка и сетка', () => Promise.all(Object.keys(DEV).map(async (d) => {
      const p = await open(d);
      const r = await p.evaluate(() => {
        // самые длинные подсказки для каждого размера сетки в каждом мире
        const pick = {}, bad = [], go = []; let min = 99;
        for (const k in LEVELS) for (const lv of LEVELS[k]) if (lv.hint || lv.nw) { const g = levelGrid(lv), q = `${lv.w}:${g.W}x${g.H}:${lv.trailer ? 1 : 0}`, n = (lv.hint || '').length + (lv.nw ? (TIPS[lv.nw] || PARTS[lv.nw].about).length + 20 : 0); (pick[q] = pick[q] || []).push([n, k, lv.i]); }
        for (const q in pick) for (const [, k, i] of pick[q].sort((a, b) => b[0] - a[0]).slice(0, 3)) {
          openLevel(k, i); showNote(); const n = document.querySelector('#gNote').getBoundingClientRect(), c = camBuild(), [x0, y1] = toScreen(c, -0.25, BUILD_Y - 0.25), [x1, y0] = toScreen(c, G.grid.W + 0.25, BUILD_Y + G.grid.H + 0.25);
          min = Math.min(min, c.s);
          if (Math.min(x1, n.right) - Math.max(x0, n.left) > 1 && Math.min(y1, n.bottom) - Math.max(y0, n.top) > 1) bad.push(`${k} ${i}`);
          const g = document.querySelector('#gFoot .go').getBoundingClientRect(); if (Math.min(g.right, n.right) - Math.max(g.left, n.left) > 1 && Math.min(g.bottom, n.bottom) - Math.max(g.top, n.top) > 1) go.push(`${k} ${i}`);
          if (x0 < 0 || x1 > VW || y1 > VH) bad.push(`${k} ${i} (сетка за краем)`);
        }
        return { bad, go, min };
      });
      ok(!r.bad.length, `Г. ${d}: подсказка не закрывает сетку — ${r.bad.length}: ${r.bad.slice(0, 6).join(', ')}`); ok(!r.go.length, `Г. ${d}: подсказка не закрывает «Пуск» — ${r.go.slice(0, 6).join(', ')}`); ok(r.min >= 16, `Г. ${d}: сетка при подсказке не мельче 16 точек (${r.min.toFixed(1)})`); await close(p, 'Г ' + d);
    })));

    await part('1–2. Лента деталей и «Вся трасса»', () => Promise.all(Object.keys(DEV).map(async (d) => {
      const p = await open(d), out = [], pv = [];
      for (const [k, i] of [['drive', 1], ['drive', 60], ['drive', 100], ['auto4', 25], ['drive6', 50], ['auto10', 100]]) {
        await p.evaluate(([k, i]) => { openLevel(k, i); hideNote(); }, [k, i]); await p.waitForTimeout(60);
        const r = await p.evaluate(() => {
          const el = document.querySelector('#pal'), land = VW > VH, a = el.getBoundingClientRect(), T = [...el.children].map((x) => x.getBoundingClientRect()), end = land ? a.bottom : a.right, more = land ? el.scrollHeight - el.clientHeight > 2 : el.scrollWidth - el.clientWidth > 2;
          const cut = T.map((r) => (land ? (Math.min(end, r.bottom) - r.top) / r.height : (Math.min(end, r.right) - r.left) / r.width)).filter((v) => v > 0.02 && v < 0.98);
          return { more, cut, mark: el.classList.contains('more1'), small: Math.min(...T.map((r) => Math.min(r.width, r.height))) };
        });
        if (r.small < 44) out.push(`${k} ${i}: кнопка ${r.small.toFixed(0)}`);
        if (r.more !== r.mark) out.push(`${k} ${i}: тень у края ${r.mark}, а дальше ${r.more ? 'есть' : 'нет'} детали`);
        if (r.more && !(r.cut.length === 1 && r.cut[0] > 0.3 && r.cut[0] < 0.75)) out.push(`${k} ${i}: следующая деталь видна на ${(r.cut[0] || 0).toFixed(2)}`);
        const v = await p.evaluate(async () => {
          document.querySelector('[data-g="preview"]').click(); for (let k = 0; k < 3; k++) await new Promise((a) => requestAnimationFrame(a)); const c = G.camB, tr = G.tr, all = toScreen(c, G.lv.flag != null ? G.lv.flag : tr.endX + 3, 0)[0] <= VW - 10 && !pvLong(), q = cv.getBoundingClientRect(), ev = (t, x) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: q.height * 0.4, bubbles: true }));
          const x0 = G.pvx; ev('pointerdown', q.width * 0.7); ev('pointermove', q.width * 0.35); ev('pointerup', q.width * 0.35); await new Promise((a) => setTimeout(a, 40)); const moved = G.preview && G.pvx > x0 + 3;
          if (G.preview) { ev('pointerdown', 200); ev('pointerup', 200); } return { s: c.s, all, moved, shut: !G.preview };
        });
        if (v.s < 11.99) pv.push(`${k} ${i}: ${v.s.toFixed(1)} точки на метр`); if (!v.all && !v.moved) pv.push(`${k} ${i}: не листается`); if (!v.shut) pv.push(`${k} ${i}: касание не закрывает`);
      }
      ok(!out.length, `1. ${d}: видно, что дальше есть ещё детали — ${out.slice(0, 4).join('; ')}`); ok(!pv.length, `2. ${d}: «Вся трасса» не мельче 12 точек на метр и листается — ${pv.slice(0, 4).join('; ')}`); await close(p, '1–2 ' + d);
    })));

    await part('3. Ровный ход и тот же расчёт', async () => {
      const p = await open('iPhone 15', { frames: 1 });
      // что видно: место машинки и трассы на экране в каждом кадре; скачок — вторая разность, в точках
      const r = await p.evaluate(() => {
        const run = (hz, round) => {
          openLevel('drive', 1); G.lv = Object.assign({}, G.lv, { tr: [['f', 400]], flag: 390, star: null }); G.tr = null; G.m = mkM([1, 1], 'b 0 1 1 1; b 2 1 3 1; W 0 1; W 3 1; m 0 1; m 3 1'); runStart();
          const was = drawScene, sim = drawSim, X = [], O = []; let ox = 0, s = 0; drawScene = (c, t) => { ox = c.ox; s = c.s; return was(c, t); }; drawSim = (c, S, o) => { const x = S.cabPos().x; X.push(ox + x * s); O.push(ox); return sim(c, S, o); };
          let t = 1000; const N = Math.round(hz * 7), A = Math.round(hz * 4); G.inp.gas = 1; const ki = keyInput; G.last = 0;
          for (let k = 0; k < N; k++) { t += 1000 / hz; G.inp.gas = 1; __frame(round ? Math.round(t) : t); }
          drawScene = was; drawSim = sim; const j = (a) => { let m = 0; for (let k = A + 1; k < a.length - 1; k++) m = Math.max(m, Math.abs(a[k + 1] - 2 * a[k] + a[k - 1])); return +m.toFixed(2); };
          const v = +(Math.abs(O[O.length - 1] - O[A]) / (O.length - A)).toFixed(2); setPhase('build'); return { hz, v, car: j(X), road: j(O) };
        };
        return [run(60), run(60, 1), run(120), run(144), run(90)];
      });
      for (const q of r) ok(q.v > 0.5 && q.car < 0.6 && q.road < 0.6, `3. ${q.hz} Гц: ход ровный — скачок машинки ${q.car}, дороги ${q.road} точки (сдвиг за кадр ${q.v})`);
      // рисунок между шагами расчёт не трогает: заезд с рисунком на любой частоте — число в число как без рисунка
      await close(p, '3');
      const RUNS = [['auto', 60], ['auto2', 45], ['auto3', 60], ['auto4', 50], ['auto5', 50], ['auto6', 50], ['auto7', 50], ['auto8', 50], ['auto9', 50], ['auto10', 50], ['drive9', 60], ['drive10', 50]];
      const bad = (await Promise.all([0, 1, 2, 3].map(async (n) => { const p = await open('iPhone SE', { frames: 1 }), r = await p.evaluate((RUNS) => {
        const sig = (S) => { const a = [S.state, S.t, S.endT]; for (let b = S.world.getBodyList(); b; b = b.getNext()) { const x = b.getPosition(), v = b.getLinearVelocity(); a.push(x.x, x.y, b.getAngle(), v.x, v.y, b.getAngularVelocity()); } return JSON.stringify(a); }, out = [];
        for (const [k, i] of RUNS) for (const hz of [60, 120, 144, 47]) {
          openLevel(k, i); hideNote(); G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); runStart(); let t = 1000, n = 0; const step = simStep; simStep = (S, a) => { n++; return step(S, a); };
          while (n < 260) { t += 1000 / hz; G.inp.gas = 1; if (hz === 47 && n > 100 && n < 110) { const a = G.acc; renderRun(t); if (G.acc !== a) out.push('acc'); } __frame(t); }
          simStep = step; const a = sig(G.S), S = simCreate(G.lv, G.m, G.mode); for (let q = 0; q < n; q++) step(S, { gas: 1 }); if (a !== sig(S)) out.push(`${k} ${i} на ${hz} Гц`); setPhase('build');
        }
        return out;
      }, RUNS.filter((q, k) => k % 4 === n)); await close(p, '3'); return r; }))).flat();
      ok(!bad.length, `3. расчёт с рисунком и без — один в один ${bad.slice(0, 5).join('; ')}`);
    });

    await part('4. Переходы', async () => {
      for (const d of ['iPhone 15', 'iPhone 15 боком', 'iPad Pro 11']) {
        const p = await open(d, { frames: 1, trans: 1 });
        const r = await p.evaluate(() => {
          let t = 1000, pos = null; const J = [], fr = (n) => { for (let k = 0; k < n; k++) { t += 1000 / 60; __frame(t); } };
          openLevel('drive', 12); hideNote(); G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); G.dirty = true; fr(40);
          const [cx, cy] = G.m.cab, at0 = toScreen(G.camB, cx + 0.5, cy + 0.5 + BUILD_Y); pos = at0;
          const was = drawScene; let cam = null; drawScene = (c, q) => { cam = c; return was(c, q); }; runStart();
          for (let k = 0; k < 40; k++) { t += 1000 / 60; __frame(t); const c = G.S.cabPos(), q = toScreen(cam, c.x, c.y); J.push(Math.hypot(q[0] - pos[0], q[1] - pos[1])); pos = q; }
          drawScene = was; const mixed = !!G.mix; setPhase('build'); const back = !!G.mix; fr(30); return { jump: Math.max(...J), mixed, back, end: !!G.mix };
        });
        ok(r.jump < 22, `4. ${d}: по «Пуску» машинка не прыгает (больше всего ${r.jump.toFixed(0)} точек за кадр)`); ok(!r.mixed && r.back && !r.end, `4. ${d}: переходы камеры кончаются сами`);
        await close(p, '4 ' + d);
      }
      const p = await open('iPhone 15', { trans: 1 });
      // касания не теряются: нажимаем сразу, пока экран ещё проступает
      await p.click('[data-act="mode"][data-m="drive"]'); await p.click('[data-act="world"][data-k="drive"]', { force: true }); await p.click('.lt[data-i="1"]', { force: true });
      ok(await p.evaluate(() => UI.view === 'game' && G.lv.i === 1), '4. три экрана подряд без ожидания — открылся уровень');
      const fast = await p.evaluate(async () => {
        const mid = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, hit = (x, y) => document.elementFromPoint(x, y);
        hideNote(); document.querySelector('[data-g="info"]').click(); const [bx, by] = mid(document.querySelector('[data-g="go"]')); const on = document.getAnimations().length;
        document.querySelector('#sheet [data-act="close"]').click(); const free = !!hit(bx, by).closest('[data-g="go"]'), fade = !document.querySelector('#sheet').hidden; sheet('<h3>Ещё</h3><button data-act="close">x</button>'); await new Promise((a) => setTimeout(a, 260)); const stays = !document.querySelector('#sheet').hidden && UI.sheet && !document.querySelector('#sheet').classList.contains('out'); closeSheet(); await new Promise((a) => setTimeout(a, 260)); return { on, free, fade, stays, gone: document.querySelector('#sheet').hidden };
      });
      ok(fast.on > 0 && fast.free && fast.fade && fast.stays && fast.gone, `4. окно гаснет, а касания уже проходят; новое окно поверх гаснущего остаётся (${JSON.stringify(fast)})`);
      await close(p, '4');
      const c = await open('iPhone 15', { trans: 1, calm: 1 });
      const calm = await c.evaluate(async () => { renderWorlds('drive'); openLevel('drive', 23); const a = document.getAnimations().length; hideNote(); G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); await new Promise((a) => setTimeout(a, 60)); runStart(); shake(1); const m = !!G.mix, s = !!G.shk; await new Promise((a) => setTimeout(a, 60)); starTake(G.S); return { a, m, s, fly: !!document.querySelector('.gfly'), lit: document.querySelector('#gStar').classList.contains('on'), sp: !!G.sparks }; });
      ok(!calm.a && !calm.m && !calm.s && !calm.fly && !calm.sp && calm.lit, `4. «Уменьшение движения»: без переходов, встряски, искр и полёта звезды, но звезда в шапке загорается (${JSON.stringify(calm)})`); await close(c, '4 спокойно');
    });

    await part('5–6. Запас на кнопках, звёздочка, искры', async () => {
      const p = await open('iPhone 15', { frames: 1, trans: 1 });
      const r = await p.evaluate(() => {
        const out = {}, go = (k, need) => { const lv = LEVELS[k].find((x) => need.every((t) => x.ref.m.parts.some((q) => q.t === t))); openLevel(k, lv.i); hideNote(); G.m = JSON.parse(JSON.stringify(lv.ref.m)); runStart(); let t = 1000; return { b: (q) => document.querySelector(`[data-pad="${q}"]`), fr: (n, inp) => { for (let j = 0; j < n; j++) { Object.assign(G.inp, inp); t += 1000 / 60; __frame(t); } } }; };
        const q = (b) => +(b.style.getPropertyValue('--q'));
        let a = go('drive3', ['jet']); a.fr(3, {}); let x = q(a.b('jet')); a.fr(40, { jet: true }); out['двигатели'] = x === 1 && q(a.b('jet')) < 0.95; const n = G.S.fuel; G.S.fuel = 0; a.fr(2, {}); out['пусто — бледнеет'] = a.b('jet').classList.contains('low'); G.S.fuel = n; a.fr(2, {}); out['снова есть — ярче'] = !a.b('jet').classList.contains('low');
        a = go('drive5', ['magnet']); a.fr(3, {}); x = q(a.b('mag')); for (let k = 0; k < 40 && q(a.b('mag')) === x; k++) a.fr(20, { mag: true, gas: 1 }); out['магнит'] = x === 1 && q(a.b('mag')) < 1;
        a = go('drive6', ['torpedo']); a.fr(3, {}); const i = a.b('torp').querySelector('i'); x = +i.textContent; a.fr(1, { torp: true }); a.fr(20, { torp: false }); out['торпеды'] = x > 0 && +i.textContent === x - 1;
        a = go('drive8', ['turbo']); a.fr(3, {}); x = q(a.b('turbo')); a.fr(2, { turbo: true }); a.fr(70, { turbo: false }); const y = q(a.b('turbo')); a.fr(60, {}); out['турбо заряжается'] = x === 1 && y < 0.5 && q(a.b('turbo')) > y;
        a = go('drive4', ['servo']); out['нет запаса — нет кольца'] = !a.b('servo').querySelector('u, i');
        // звёздочка
        a = go('drive', ['wing']); a.fr(3, {}); const el = document.querySelector('#gStar'); out['звезда в шапке'] = !!el && !el.classList.contains('on'); starTake(G.S); out['летит'] = !!document.querySelector('.gfly') && !!G.sparks; a.fr(40, {}); out['искры гаснут'] = !G.sparks;
        shake(1); a.fr(30, {}); out['встряска кончается'] = !G.shk;
        // звук выключен — новые эффекты молчат
        setSound(false); let made = 0; const AC = window.AudioContext && AudioContext.prototype, o = AC && AC.createOscillator, bs = AC && AC.createBufferSource; if (AC) { AC.createOscillator = function () { made++; return o.call(this); }; AC.createBufferSource = function () { made++; return bs.call(this); }; } sfx('star'); sfx('land'); starTake(G.S); if (AC) { AC.createOscillator = o; AC.createBufferSource = bs; } out['без звука'] = !made; setSound(true);
        return out;
      });
      ok(Object.values(r).every(Boolean), `5–6. ${Object.entries(r).filter((q) => !q[1]).map((q) => q[0]).join(', ') || 'всё на месте'}`);
      const lit = await p.waitForFunction(() => document.querySelector('#gStar.on') && !document.querySelector('.gfly'), null, { timeout: 4000, polling: 100 }).then(() => true, () => false); ok(lit, '6. звёздочка долетела, звезда в шапке горит');
      await close(p, '5–6');
    });

    await part('7. Заставка', async () => {
      const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(); await p.goto(url + '?scene=1'); await p.waitForTimeout(1200);
      ok(await p.evaluate(() => /gradient/.test(getComputedStyle(document.querySelector('#spCv')).maskImage || getComputedStyle(document.querySelector('#spCv')).webkitMaskImage || '')), '7. края картинки заставки растворяются'); await ctx.close();
    });

    // версия 27: фон рисуется только там, где его видно, — значит, на экране не должно остаться ни дыр, ни следов прошлого кадра
    // (до 12 отличий — сглаживание краёв: оно чуть зависит от того, как разбит контур)
    await part('9. Фоны и земля', () => Promise.all([['iPhone 15', [1, 2, 3, 4, 5]], ['iPad Pro 11 боком', [1, 2, 3, 4, 5]], ['iPhone 15', [6, 7, 8, 9, 10]]].map(async ([d, ws]) => {
      const p = await open(d), T = `9. ${d}, миры ${ws[0]}–${ws[4]}`;
      await p.evaluate(() => {
        const t0 = performance.now(); performance.now = () => t0;   // стенки парка и вулкана живут по часам — для сравнения часы стоят
        window.__shot = (cam, col) => { const c = cx2; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height); G.part = null; drawScene(cam, 1); return new Uint32Array(c.getImageData(0, 0, cv.width, cv.height).data.buffer); };
        window.__diff = (a, b, lim) => { let n = 0; for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) { const x = a[k], y = b[k]; if (Math.max(Math.abs((x & 255) - (y & 255)), Math.abs((x >> 8 & 255) - (y >> 8 & 255)), Math.abs((x >> 16 & 255) - (y >> 16 & 255))) > lim) n++; } return n; };
      });
      for (const w of ws) {
        const bad = await p.evaluate((w) => {
          const out = [];
          for (const [key, i] of [['drive', 5], ['drive', 60], ['drive', 88], ['auto', 34], ['auto', 72]].map(([m, i]) => [wkey(m, w), i])) {
            if (G) setPhase('build'); openLevel(key, i); themeFor(w); const tr = G.tr || (G.tr = buildTrack(G.lv.tr)), L = tr.endX + 14, small = Math.max(8, VW / (L + 8)), s = VW / (VW > VH ? 26 : 15);
            const cams = [['вся трасса', { s: small, ox: 6 * small, oy: VH * 0.6 }]]; for (let x = -6; x < L; x += 31) cams.push([`x=${x}`, { s, ox: VW * 0.4 - x * s, oy: VH * 0.58 + backY(tr, x) * s }]);
            __shot(cams[0][1], '#f0f');
            for (const [n, cam] of cams) {
              const a = __shot(cam, '#ff00ff'), q = __diff(a, __shot(cam, '#00ff00'), 0); if (q) out.push(`${key} ${i} ${n}: след прошлого кадра, точек ${q}`);
              for (const [f, v, t] of [['backLow', () => VH, 'фон обрезан'], ['trackPart', (z) => z, 'трасса обрезана']]) { const o = window[f]; window[f] = v; const z = __diff(a, __shot(cam, '#ff00ff'), 24); window[f] = o; if (z > 12) out.push(`${key} ${i} ${n}: ${t}, точек ${z}`); }
            }
          }
          return out;
        }, w);
        ok(!bad.length, `${T}: мир ${w} — без дыр и следов ${bad.slice(0, 4).join('; ')}`);
      }
      if (ws[0] === 1 && d === 'iPhone 15') {
        const r = await p.evaluate(() => {
          const out = { мало: [], наружу: [], всего: 0 };
          for (const w of [1, 2, 3, 4, 5]) for (const m of ['drive', 'auto']) for (const lv of LEVELS[wkey(m, w)]) {
            const tr = buildTrack(lv.tr), V = soilView(tr, w, tr.segs[0][1][0], tr.endX), F = V.L.flatMap((C) => C.finds); out.всего += F.length; if (F.length < 4) out.мало.push(`${lv.key} ${lv.i}: ${F.length}`);
            for (const [t, x, y] of F) { const r = FIND_R[t] || 0.6; for (const u of [-r, 0, r]) { const g = groundAt(tr, x + u); if (g === null || y + r * 0.7 > g) { out.наружу.push(`${lv.key} ${lv.i} ${t} x=${x.toFixed(1)}`); break; } } }
          }
          // «уменьшение движения» и мастерская — фон стоит; в заезде идёт по часам заезда
          openLevel('drive', 5); G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); const b = backT(); runStart(); for (let k = 0; k < 90; k++) simStep(G.S, { gas: 1 }); out.стоит = b === 0; out.идёт = backT() === G.S.t && G.S.t > 1;
          return out;
        });
        ok(r.всего > 4000 && !r.мало.length, `9. находки в земле есть на всех уровнях (${r.всего}) ${r.мало.slice(0, 4)}`); ok(!r.наружу.length, `9. находки не торчат из земли — ${r.наружу.length}: ${r.наружу.slice(0, 4)}`); ok(r.стоит && r.идёт, '9. в мастерской фон стоит, в заезде идёт по часам заезда');
        const q = await open('iPhone 15', { calm: 1 }); ok(await q.evaluate(() => { openLevel('drive', 5); G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); runStart(); for (let k = 0; k < 90; k++) simStep(G.S, { gas: 1 }); return backT() === 0; }), '9. «уменьшение движения» — фон стоит'); await close(q, '9. «уменьшение движения»');
      }
      await close(p, T);
    })));
    await part('10. Пропуск и звёзды', () => Promise.all(Object.keys(DEV).map(async (d) => {
      const p = await open(d), T = `10 ${d}`, snap = async (n) => { if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `${n}-${d.replace(/ /g, '_')}.png`) }); };
      const lose = (k) => p.evaluate((k) => { for (let j = 0; j < k; j++) { G.m = JSON.parse(JSON.stringify(LEVELS.drive[0].ref.m)); runStart(); G.S.state = 'lost'; G.S.why = 'Машинка упала'; G.resShown = false; showResult(); if (j < k - 1) setPhase('build'); } }, k);
      const has = () => p.evaluate(() => !!document.querySelector('#gRes [data-g="skip"]'));
      await p.evaluate(() => { const q = {}; for (let i = 1; i <= 11; i++) q[i] = i === 4 ? [1, 0, 1] : i === 7 ? [1, 1, 0] : [1, 1, 1]; store.set('prog', { drive6: q }); openLevel('drive6', 12); });
      await lose(4); ok(!await has(), `${T}: после четырёх неудач пропуска ещё нет`);
      await p.evaluate(() => setPhase('build')); await lose(1); ok(await has(), `${T}: после пяти неудач — «Пропустить уровень»`); await p.waitForTimeout(350); await snap('res');
      const fit = await p.evaluate(() => { const c = document.querySelector('#gRes .rc'), b = [...c.querySelectorAll('button')].map((x) => x.getBoundingClientRect()); return { roll: c.scrollHeight - c.clientHeight, small: b.filter((r) => r.height < 44).length, out: b.filter((r) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).length, hit: b.some((r, i) => b.some((q, k) => k > i && r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom)) }; });
      ok(fit.roll <= 1 && !fit.small && !fit.out && !fit.hit, `${T}: итог с пропуском помещается ${JSON.stringify(fit)}`);
      await p.evaluate(() => setPhase('build')); await p.click('[data-g="info"]'); ok(await p.locator('#sheet [data-act="skip"]').count() === 1, `${T}: пропуск есть и в «Задание и детали»`); await p.click('#sheet [data-act="close"]');
      await lose(1); await p.click('#gRes [data-g="skip"]');
      const s1 = await p.evaluate(() => ({ at: G.wk + G.lv.i, st: starsOf('drive6', 12), open: [levelOpen('drive6', 13), levelOpen('drive6', 14)], next: firstOpen('drive6'), res: resumeAt(), sum: starTotal('drive6') }));
      ok(s1.at === 'drive613' && !s1.st.some(Boolean) && s1.open[0] && !s1.open[1] && s1.next === 13 && s1.res.i === 13 && s1.sum === 31, `${T}: открылся следующий, звёзд за пропуск нет ${JSON.stringify(s1)}`);
      await p.evaluate(() => { toastOff(); renderLevels('drive6'); }); await p.waitForTimeout(150); await snap('list');
      const li = await p.evaluate(() => { const b = document.querySelector('.lack'), r = b.getBoundingClientRect(), h = document.querySelector('.hbar h2').getBoundingClientRect(), t = document.querySelector('.lt[data-i="12"]'); return { n: b.querySelector('b').textContent, h: r.height, in: r.left >= 0 && r.right <= innerWidth, over: r.left < h.right && h.left < r.right && r.top < h.bottom && h.top < r.bottom, line: b.querySelector('span').getClientRects().length, mark: !!t.querySelector('.lt-k'), off: t.classList.contains('off'), cur: document.querySelector('.lt.cur').dataset.i, wide: document.documentElement.scrollWidth <= innerWidth }; });
      ok(li.n === '3' && li.h >= 44 && li.in && !li.over && li.line === 1 && li.mark && !li.off && li.cur === '13' && li.wide, `${T}: список — кнопка и отметка ${JSON.stringify(li)}`);
      // по кругу: после 13-го — с начала: 4, 7, 12
      const go = []; for (let k = 0; k < 4; k++) { await p.click('[data-act="lack"]'); go.push(await p.evaluate(() => G.lv.i + ': ' + document.querySelector('#toast').textContent)); if (!k) { await p.waitForTimeout(400); await snap('lack'); } await p.evaluate(() => renderLevels('drive6')); }
      ok(go.map((x) => x.split(':')[0]).join() === '4,7,12,4' && /деталей/.test(go[0]) && /звёздочка/.test(go[1]) && /пропустили/.test(go[2]), `${T}: «Где не хватает звёзд» идёт по порядку ${go.join(' | ')}`);
      if (d === 'iPhone 15') {
        const e = await p.evaluate(() => {
          const o = {}, can = (k, i, st) => { openLevel(k, i); const f = store.get('fails', {}); f[k + ':' + i] = 9; store.set('fails', f); if (st) { const q = progGet(); q[k][i] = st; store.set('prog', q); } return canSkip(); };
          o.exam = [25, 50, 75, 100].map((i) => can('drive6', i)); o.last = can('auto', 100); o.trial = can('trial', 3); o.done = can('drive6', 30, [1, 0, 0]); o.yes = can('auto3', 7); o.again = can('drive6', 12);
          // файл прогресса: пропуски едут с ним, экзамены и пройденные — нет
          const d = saveData(); d.skip['drive6:25'] = 1; d.skip['drive6:3'] = 1; d.skip['zzz:1'] = 1; d.skip['auto2:9'] = 1; d.prog.drive6[41] = [1, 0, 0]; store.del('skip'); saveApply(saveRead(JSON.stringify(d))); o.file = skipGet();
          const old = saveData(); delete old.skip; old.prog.drive6[40] = [1, 1, 1]; o.oldFile = !!saveRead(JSON.stringify(old));
          // прошли пропущенный — отметка снимается
          openLevel('drive6', 12); G.m = JSON.parse(JSON.stringify(G.lv.ref.m)); runStart(); G.S = simRun(G.lv, G.m, 'drive', refCtl(G.lv.ref)); if (G.S.state === 'win') G.S.state = 'won'; G.resShown = false; showResult(); o.won = [G.S.state, starsOf('drive6', 12), skipGet()['drive6:12'] || 0, failsOf()];
          return o;
        });
        ok(!e.exam.some(Boolean) && !e.last && !e.trial && !e.done && e.yes && !e.again, `${T}: экзамены, испытания и пройденные не пропускаются ${JSON.stringify(e)}`);
        ok(Object.keys(e.file).sort().join() === 'auto2:9,drive6:12' && e.oldFile, `${T}: пропуски в файле прогресса ${JSON.stringify(e.file)}`);
        ok(e.won[0] === 'won' && e.won[1].every(Boolean) && !e.won[2] && !e.won[3], `${T}: прошли пропущенный — отметка снята ${JSON.stringify(e.won)}`);
        const z = await p.evaluate(() => { const q = progGet(); for (let i = 1; i <= 100; i++) q.drive[i] = [1, 1, 1]; store.set('prog', q); renderLevels('drive'); const a = !document.querySelector('.lack'); renderLevels('auto7'); return a && !document.querySelector('.lack'); }); ok(z, `${T}: звёзд хватает — кнопки нет`);
        // номер в заголовке, в «Задание и детали» и в «Продолжить» — у уровней, где каких-то деталей нет, и у испытаний
        const no = await p.evaluate(() => { const o = []; let n = 0; for (const k in LEVELS) for (const lv of LEVELS[k]) if (lv.no && (!lv.trial || lv.i % 9 === 0)) { n++; if (!lv.trial) saveStars(k, lv.i - 1, { goal: 1 }); openLevel(k, lv.i); const w = (lv.trial ? lv.no : lv.i) + '. ' + lv.n; showInfo(); const h = document.querySelector('#sheet h3').textContent; closeSheet(); if (document.querySelector('#gTitle').textContent !== w || h !== w || !(lv.trial || starsOf(k, lv.i)[0] || contBtn().includes('>' + w + '<'))) o.push(w + ' — ' + document.querySelector('#gTitle').textContent); } return [n, o]; });
        ok(no[0] > 20 && !no[1].length, `${T}: номера уровней на месте (${no[0]}) ${no[1].slice(0, 3)}`);
        // груз: в задании сказано, что его надо довезти
        const load = await p.evaluate(() => { const o = []; let n = 0; for (const k in LEVELS) if (k !== 'trial') for (const lv of LEVELS[k]) if (lv.load && !lv.trailer) { n++; if (!/Довезти/.test(taskTxt(lv))) o.push(`${k} ${lv.i}: ${taskTxt(lv)}`); } return [n, o]; });
        ok(load[0] > 130 && !load[1].length, `${T}: груз назван в задании (${load[0]}) ${load[1].slice(0, 3)}`);
        const r = await p.evaluate(() => { skipSet('drive6', 60, true); renderSettings(); const b = document.querySelector('#sheet [data-act="reset"]'); b.click(); b.click(); return Object.keys(skipGet()).length; }); ok(r === 0, `${T}: «Сбросить звёзды» убирает и пропуски`);
      }
      await close(p, T);
    })));
  }
  await br.close(); server.close();
  console.log(fails ? `Не прошло: ${fails} (прошло ${oks})` : `Всё прошло (${oks})`); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
