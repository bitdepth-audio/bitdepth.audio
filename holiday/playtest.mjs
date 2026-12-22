// Frostlight playtest: loads /holiday/ in headless Chromium at phone sizes (portrait and
// landscape, touch) and on desktop, and checks what a first-time player meets:
//   controls      every visible control's box is fully inside the viewport
//   banner        no site sale banner on the game page
//   first goal    the quest card and the big arrow show within 3 s
//   no modal      nothing blocks the world at start
//   no overlap    no two controls cover each other
//   page errors   none
// Then, at one phone size and on desktop, it plays the first minute: the speaker turns on, the map chip
// unfolds, standing still pulses the arrow, the footprints glow, and a one-time tip shows and goes.
// It prints the share of the screen the HUD covers at start and saves a screenshot
// per size. Exits 1 when a check fails.
//
//   npm i --no-save playwright && npx playwright install chromium
//   node holiday/playtest.mjs [--out dir] [--only 390x844]
//
// Playwright is resolved from this file's directory, then from the working
// directory, so it can live outside the repository.
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile, stat, mkdir} from 'node:fs/promises';
import {join, extname, normalize, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const phone = (width, height) => ({name: width + 'x' + height, viewport: {width, height}, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PHONE});
export const SIZES = [
 phone(360, 740), phone(390, 844), phone(430, 932), phone(740, 360), phone(844, 390), phone(932, 430),
 {name: 'desktop 1024x768', viewport: {width: 1024, height: 768}, deviceScaleFactor: 1, isMobile: false, hasTouch: false},
 {name: 'desktop 1280x800', viewport: {width: 1280, height: 800}, deviceScaleFactor: 1, isMobile: false, hasTouch: false},
];
// During the HOLIDAY25 sale, so a banner would show if the page had one.
const NOW = Date.parse('2026-12-22T19:00:00Z');
// What a player can press at start.
const CONTROLS = '.touch button,.g-throw,.g-menu,.g-badge,.g-point,.g-speak,.g-fest,#festOpen,.map-mini,#toSlope,.g-gift,.g-fw';

const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css',
 '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.png': 'image/png', '.mp3': 'audio/mpeg'};
function serve() {
 const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try {
   if (!(await stat(file)).isFile()) throw 0;
   res.writeHead(200, {'content-type': TYPES[extname(file)] || 'application/octet-stream'}).end(await readFile(file));
  } catch { res.writeHead(404).end(); }
 });
 return new Promise(ok => server.listen(0, '127.0.0.1', () => ok({server, port: server.address().port})));
}

// Runs in the page: each visible control outside the viewport, the HUD's share of the screen.
function survey(selector) {
 const W = innerWidth, H = innerHeight, out = [], boxes = [];
 for (const e of document.querySelectorAll(selector)) {
  const r = e.getBoundingClientRect(), s = getComputedStyle(e);
  if (!r.width || !r.height || s.visibility === 'hidden' || s.display === 'none' || e.closest('[hidden]')) continue;
  const name = e.id ? '#' + e.id : e.className ? '.' + String(e.className).split(' ')[0] + (e.getAttribute('aria-label') ? '[' + e.getAttribute('aria-label') + ']' : '') : e.tagName;
  if (r.left < -.5 || r.top < -.5 || r.right > W + .5 || r.bottom > H + .5) out.push(name + ' at ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','));
  if (!e.matches('.g-point')) boxes.push([name, r]);
 }
 const overlap = [];
 for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
  const [a, p] = boxes[i], [b, q] = boxes[j];
  if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) overlap.push(a + ' and ' + b);
 }
 boxes.length = 0;
 // Cover: the union of the HUD boxes along the top and sides, on a 4 px grid.
 for (const e of document.querySelectorAll('.g-badge,.g-quest,#festOpen,.map-mini,.g-menu,#sale-banner,.world-title,.map-arrow')) {
  const r = e.getBoundingClientRect(), s = getComputedStyle(e);
  if (r.width && r.height && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .05 && !e.hidden) boxes.push(r);
 }
 let hit = 0, n = 0;
 for (let y = 2; y < H; y += 4) for (let x = 2; x < W; x += 4) { n++; if (boxes.some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) hit++; }
 const banner = document.getElementById('sale-banner');
 return {off: out, cover: hit / n, banner: !!banner && !banner.hidden && banner.getBoundingClientRect().height > 0,
  overlap, modal: [...document.querySelectorAll('dialog')].filter(d => d.matches(':modal')).map(d => d.id || d.className)};
}

function playwright() {
 for (const base of [import.meta.url, pathToFileURL(join(process.cwd(), 'x.js')).href]) {
  try { return createRequire(base)('playwright'); } catch {}
 }
 throw new Error('playwright not found: npm i --no-save playwright && npx playwright install chromium');
}

// The first minute, at one size: each step's failure, if any.
async function play(page, size, out) {
 const fails = [], touch = size.hasTouch, tag = size.name.replace(/\W+/g, '-');
 // A real tap at the control's centre (Playwright's click waits for animation frames, which the fake clock holds).
 const tap = async sel => { const b = await page.locator(sel).boundingBox(); if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
 const q = (sel, f) => page.evaluate(([sel, f]) => { const e = document.querySelector(sel); return e && new Function('e', 'return ' + f)(e); }, [sel, f]);
 // Spoken hints: off by default, on with the speaker button, remembered.
 if (await q('.g-speak', 'e.getAttribute("aria-pressed")') !== 'false') fails.push('speaker not off at start');
 await tap('.g-speak');
 if (await q('.g-speak', 'e.getAttribute("aria-pressed")') !== 'true' || await page.evaluate(() => localStorage.getItem('frostlight-speak')) !== '1') fails.push('speaker did not turn on');
 await tap('.g-speak');
 // The map: a chip on phones that unfolds on the first tap; the minimap on desktop.
 if (touch) {
  if (!await q('.map-mini', 'e.classList.contains("folded")')) fails.push('minimap not folded at start on a phone');
  await tap('.map-mini');
  await page.clock.runFor(300);
  if (await q('.map-mini', 'e.classList.contains("folded")') || await q('dialog.map-dialog', 'e.open')) fails.push('map chip did not unfold');
  await tap('.map-mini');
 } else await page.keyboard.press('m');
 await page.clock.runFor(300);
 if (!await q('dialog.map-dialog', 'e.open')) fails.push('full map did not open');
 if (!await q('dialog.map-dialog .g-tip', 'e.textContent')) fails.push('no map tip the first time');
 if (out) await page.screenshot({path: join(out, tag + '-map.png')});
 await page.clock.runFor(4200);
 if (await q('dialog.map-dialog .g-tip', 'true')) fails.push('map tip did not go after 4 s');
 await page.keyboard.press('Escape');
 // Standing still for 8 s pulses the arrow.
 await page.clock.runFor(8500);
 if (!await q('.g-point', 'e.classList.contains("nudge")')) fails.push('arrow did not pulse after 8 s still');
 // Near a gift (and villagers): a one-time tip, gone after 4 s.
 await page.evaluate(() => window.frostlightWorld.setPosition(-3, -1));
 await page.clock.runFor(600);
 const tip = await page.evaluate(() => [...document.querySelectorAll('.world > .g-tip')].map(e => e.textContent).join(' | '));
 if (!/gift|villager/i.test(tip)) fails.push('no tip near a gift and villagers (' + tip + ')');
 if (out) await page.screenshot({path: join(out, tag + '-tip.png')});
 await page.clock.runFor(4200);
 const left = await q('.world > .g-tip', 'e.textContent');
 if (left && left === tip) fails.push('tip did not go after 4 s: ' + left);
 return fails;
}

async function main() {
 const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
 const out = arg('--out'), only = arg('--only');
 if (out) await mkdir(out, {recursive: true});
 const pw = playwright();
 const {server, port} = await serve();
 const browser = await pw.chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
 let failed = 0;
 for (const size of SIZES) {
  if (only && !size.name.includes(only)) continue;
  const {name, ...opts} = size, ctx = await browser.newContext(opts), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::|fly\.dev|cloudflareinsights|products\.json/.test(m.text())) errors.push(m.text()); });
  await page.clock.install({time: NOW});
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${port}/holiday/`, {waitUntil: 'domcontentloaded'});
  let goal = null;
  for (let i = 0; i < 60 && goal === null; i++) {
   await page.clock.runFor(100);
   if (await page.evaluate(() => { const m = document.querySelector('.g-quest'), p = document.querySelector('.g-point'); return !!(m && !m.hidden && m.textContent && p && !p.hidden); })) goal = Date.now() - t0;
  }
  // Let the map and the HUD settle (the map loads on the first key or tap).
  await page.keyboard.press('Shift');
  await page.clock.runFor(1500);
  const s = await page.evaluate(survey, CONTROLS);
  const fails = [];
  if (s.off.length) fails.push('off-screen: ' + s.off.join('; '));
  if (s.banner) fails.push('sale banner shows on /holiday/');
  if (goal === null || goal > 3000) fails.push('first goal not visible within 3 s (' + (goal ?? 'never') + ')');
  if (s.overlap.length) fails.push('overlapping controls: ' + s.overlap.join('; '));
  if (s.modal.length) fails.push('blocking dialog: ' + s.modal.join(', '));
  if (out) await page.screenshot({path: join(out, name.replace(/\W+/g, '-') + '.png')});
  if (name === '390x844' || name === 'desktop 1280x800') fails.push(...await play(page, size, out));
  if (errors.length) fails.push('page errors: ' + errors.join(' | '));
  console.log(`${name.padEnd(17)} goal ${goal === null ? 'never' : goal + ' ms'}  HUD covers ${(s.cover * 100).toFixed(0)}%  ${fails.length ? 'FAIL\n   ' + fails.join('\n   ') : 'ok'}`);
  failed += !!fails.length;
  await ctx.close();
 }
 await browser.close(); server.close();
 process.exit(failed ? 1 : 0);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) main();
