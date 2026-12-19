// Рисует значки приложения из одного SVG: icon-512.png, icon-192.png, apple-touch-icon.png
// и icon-maskable-512.png (рисунок в «безопасной зоне» — Android обрезает такой значок кругом).
// Запуск: node tools/icons.js (нужен Playwright). Значки лежат в репозитории; перерисовывать — только если меняется рисунок.
// Рисунок: жёлтый фон, Болтик — шестигранная головка болта с глазами и улыбкой.
const { chromium } = require('playwright');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const svg = (scale) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7C443"/><stop offset="1" stop-color="#EBA524"/></linearGradient>
    <linearGradient id="nut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE1E6"/><stop offset="1" stop-color="#AEB5BE"/></linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(256 262) scale(${scale}) translate(-256 -256)">
    <path d="M256 92l142 82v164l-142 82-142-82V174z" fill="#00000022" transform="translate(0 14)"/>
    <path d="M256 92l142 82v164l-142 82-142-82V174z" fill="url(#nut)" stroke="#6F7680" stroke-width="14" stroke-linejoin="round"/>
    <circle cx="204" cy="236" r="33" fill="#fff"/><circle cx="308" cy="236" r="33" fill="#fff"/>
    <circle cx="212" cy="240" r="18" fill="#2B2D31"/><circle cx="316" cy="240" r="18" fill="#2B2D31"/>
    <path d="M212 310q44 34 88 0" fill="none" stroke="#2B2D31" stroke-width="15" stroke-linecap="round"/>
  </g>
</svg>`;

(async () => {
  const browser = await chromium.launch();
  for (const [name, size, scale] of [['icon-512.png', 512, 1], ['icon-192.png', 192, 1], ['apple-touch-icon.png', 180, 1], ['icon-maskable-512.png', 512, 0.78]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(scale)}`);
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(ROOT, name), clip: { x: 0, y: 0, width: size, height: size } });
    await page.close();
    console.log('  ✓ ' + name);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
