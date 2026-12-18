// Renders the link-preview images (assets/img/og/*.png) and the favicons with headless Chrome.
// Run it after changing a project's title, kicker or colour: `node src/og.mjs`.
// Needs Google Chrome; on macOS it also uses the built-in `sips` to resize the icons.
// Set CHROME=/path/to/chrome if Chrome isn't in the default macOS location.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { site, projects } from './content.mjs';
import { drawVisual } from './visuals.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = mkdtempSync(join(tmpdir(), 'og-'));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const host = site.url.replace('https://', '');

function shoot(name, html, w, h, out, transparent = false, jpeg = false) {
  const file = join(tmp, `${name}.html`);
  writeFileSync(file, html);
  mkdirSync(dirname(out), { recursive: true });
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${w},${h}`, '--virtual-time-budget=6000', ...(transparent ? ['--default-background-color=00000000'] : []),
    `--screenshot=${jpeg ? `${file}.png` : out}`, pathToFileURL(file).href], { stdio: 'ignore' });
  if (jpeg) execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '84', `${file}.png`, '--out', out], { stdio: 'ignore' });
  console.log(`  ${out.replace(root + '/', '')}`);
}

/* ---------- the monogram: one path, used for every icon ---------- */
const monogram = (rounded = true) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
  `<rect width="64" height="64" rx="${rounded ? 14 : 0}" fill="#121316"/>` +
  `<path d="M14.5 20.5H20.5C28 20.5 31.5 25.5 31.5 32C31.5 38.5 28 43.5 20.5 43.5H14.5ZM36.5 43.5V20.5L43 33L49.5 20.5V43.5" ` +
  `fill="none" stroke="#fbfbfa" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/* ---------- link-preview cards, 1200 × 630 ---------- */
const card = ({ eyebrow, title, sub, badge, color = '#2448d8', right, path = '/', big = false, brand = true }) => `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300..700&family=Geist+Mono:wght@400..600&display=block">
<style>
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; }
  body { background: #fbfbfa; color: #121316; font-family: Geist, system-ui, sans-serif; --pc: ${color}; --mono: "Geist Mono", monospace; display: grid; grid-template-columns: 1fr ${big ? 400 : 500}px; gap: 44px; padding: 56px 60px; }
  .left { display: flex; flex-direction: column; min-width: 0; }
  .brand { display: flex; align-items: center; gap: 14px; font-size: 24px; font-weight: 600; letter-spacing: -.01em; }
  .brand svg { width: 44px; height: 44px; }
  .main { margin-top: auto; margin-bottom: auto; }
  .eyebrow { font: 500 21px var(--mono); color: #696c74; letter-spacing: -.01em; margin-bottom: 18px; }
  h1 { font-size: ${big ? 92 : 86}px; line-height: .98; letter-spacing: -.045em; font-weight: ${big ? 300 : 600}; }
  .sub { font-size: 30px; line-height: 1.3; color: #3b3d44; margin-top: 22px; letter-spacing: -.015em; }
  .badge { display: inline-flex; margin-top: 26px; padding: 9px 18px; border-radius: 99px; font-size: 21px; font-weight: 500; background: color-mix(in oklab, var(--pc) 13%, transparent); color: color-mix(in oklab, var(--pc) 70%, #121316); }
  .chips { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }
  .chips span { font: 18px var(--mono); padding: 9px 15px; border: 1.5px solid #e4e4df; border-radius: 99px; color: #3b3d44; display: inline-flex; align-items: center; gap: 10px; }
  .chips i { width: 10px; height: 10px; border-radius: 50%; background: #15803d; }
  .url { font: 20px var(--mono); color: #696c74; }
  .right { border-radius: 28px; overflow: hidden; display: grid; place-items: center; background: color-mix(in oklab, var(--pc) 7%, #f2f2ee); color: #121316; }
  .right svg { width: 100%; height: auto; padding: 14px; }
  .right img { width: 100%; height: 100%; object-fit: cover; }
  .sheet { width: 330px; height: 430px; background: #fff; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,.05), 0 24px 60px -20px rgba(0,0,0,.25); padding: 34px 32px; display: grid; align-content: start; gap: 11px; }
  .sheet b { display: block; height: 16px; width: 62%; margin: 0 auto 10px; background: #121316; border-radius: 3px; }
  .sheet i { display: block; height: 7px; background: #d9d9d3; border-radius: 3px; }
  .sheet u { display: block; height: 9px; width: 38%; background: #121316; border-radius: 2px; margin-top: 10px; }
</style></head>
<body>
  <div class="left">
    ${brand ? `<div class="brand">${monogram()}${esc(site.name)}</div>` : `<div class="brand">${monogram()}</div>`}
    <div class="main">
      ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
      <h1>${esc(title)}</h1>
      ${sub ? `<p class="sub">${esc(sub)}</p>` : ''}
      ${badge || ''}
    </div>
    <p class="url">${esc(host + (path === '/' ? '' : path))}</p>
  </div>
  <div class="right">${right}</div>
</body></html>`;

const photo = `<img src="${pathToFileURL(join(root, 'assets/img/dilpreet.webp')).href}" alt="">`;
const sheet = `<div class="sheet"><b></b><i style="width:80%;margin:0 auto 6px"></i><u></u><i></i><i style="width:90%"></i><i style="width:70%"></i><u></u><i></i><i style="width:85%"></i><u></u><i></i><i style="width:92%"></i><i style="width:76%"></i><i style="width:88%"></i><u></u><i></i><i style="width:64%"></i></div>`;

console.log('Rendering images');
shoot('home', card({
  big: true, brand: false, title: site.name, sub: site.tagline,
  badge: `<div class="chips">${site.status.map(s => `<span>${s.live ? '<i></i>' : ''}${esc(s.text)}</span>`).join('')}</div>`,
  right: photo,
}), 1200, 630, join(root, 'assets/img/og/home.jpg'), false, true);
shoot('resume', card({
  title: 'Résumé', sub: `${site.fullName}, on one page. Print it or save it as a PDF.`,
  eyebrow: site.location, right: sheet, path: '/resume/',
}), 1200, 630, join(root, 'assets/img/og/resume.jpg'), false, true);
for (const p of projects.filter(x => x.page)) {
  shoot(p.slug, card({
    eyebrow: p.context, title: p.title, sub: p.kicker, color: p.color, path: `/projects/${p.slug}/`,
    badge: p.award ? `<p class="badge">${esc(p.award)}</p>` : '',
    // The disk sits in the middle of a wide canvas; crop to it so it fills the panel.
    right: p.visual === 'hyperbolic' ? drawVisual(p.visual).replace('viewBox="0 0 640 400"', 'viewBox="124 4 392 392"') : drawVisual(p.visual),
  }), 1200, 630, join(root, `assets/img/og/${p.slug}.jpg`), false, true);
}

/* ---------- icons ---------- */
writeFileSync(join(root, 'assets/img/icon.svg'), monogram() + '\n');
const iconPage = rounded => `<!DOCTYPE html><html><body style="margin:0;background:transparent">${monogram(rounded).replace('<svg ', '<svg width="512" height="512" ')}</body></html>`;
const big = join(tmp, 'icon-512.png'), square = join(tmp, 'square-512.png');
shoot('icon', iconPage(true), 512, 512, big, true);
shoot('square', iconPage(false), 512, 512, square, true);
const resize = (src, size, out) => { execFileSync('sips', ['-z', String(size), String(size), src, '--out', out], { stdio: 'ignore' }); console.log(`  ${out.replace(root + '/', '')}`); };
resize(big, 512, join(root, 'assets/img/icon-512.png'));
resize(big, 192, join(root, 'assets/img/icon-192.png'));
resize(big, 32, join(root, 'assets/img/icon-32.png'));
resize(square, 180, join(root, 'assets/img/apple-touch-icon.png'));

// favicon.ico for clients that ask for it by name: one 32 × 32 PNG inside an ICO wrapper.
const png = readFileSync(join(root, 'assets/img/icon-32.png'));
const ico = Buffer.alloc(22);
ico.writeUInt16LE(0, 0); ico.writeUInt16LE(1, 2); ico.writeUInt16LE(1, 4);
ico.writeUInt8(32, 6); ico.writeUInt8(32, 7); ico.writeUInt8(0, 8); ico.writeUInt8(0, 9);
ico.writeUInt16LE(1, 10); ico.writeUInt16LE(32, 12); ico.writeUInt32LE(png.length, 14); ico.writeUInt32LE(22, 18);
writeFileSync(join(root, 'favicon.ico'), Buffer.concat([ico, png]));
console.log('  favicon.ico');

rmSync(tmp, { recursive: true, force: true });
console.log('Done.');
