// Frostlight performance budget. Serves the site locally (gzip for text and
// wasm, as GitHub Pages does), loads /holiday/ in headless Chromium on a
// throttled mid mobile profile and on desktop, and prints:
//   first interactive  ms from navigation to the first frame after the world
//                      and the game HUD are mounted
//   fps                steady frames per second in the village, on the lake
//                      and at the festival
//   first-load bytes   bytes sent by the server until the page settles, all
//                      and JS+wasm only
//   blocking at start  any modal dialog or alert open from navigation until
//                      the page settles (a guest lands straight in the world)
// Exits 1 when a number is past its limit in perf-budget.json; the budget's
// targets (the goals) are printed beside it but don't fail.
//
//   npm i --no-save playwright && npx playwright install chromium
//   node holiday/perf.mjs [--json] [--profile mobile|desktop] [--no-fail]
//
// Playwright is resolved from this file's directory, then from the working
// directory, so it can live outside the repository.
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile, stat} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {join, extname, normalize, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');

export const PROFILES = {
 // A mid phone: 4x CPU slowdown and DevTools' 3G ("Fast 3G") network.
 mobile: {
  viewport: {width: 390, height: 844}, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  cpu: 4, network: {latency: 562.5, downloadThroughput: 180000, uploadThroughput: 84375},
 },
 desktop: {viewport: {width: 1440, height: 900}, deviceScaleFactor: 1, isMobile: false, hasTouch: false, cpu: 1, network: null},
};

const TYPES = {
 '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8',
 '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm',
 '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webp': 'image/webp',
};
const GZIP = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.wasm']);

export function kind(path) {
 const ext = extname(path);
 if (ext === '.js' || ext === '.mjs' || ext === '.wasm') return 'js';
 if (ext === '.mp3' || ext === '.mp4') return 'media';
 if (ext === '.png' || ext === '.jpg' || ext === '.webp' || ext === '.svg') return 'image';
 return 'other';
}

// A static server that counts the bytes it sends per path.
function serve() {
 const log = [];
 const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try {
   if (!(await stat(file)).isFile()) throw 0;
   let body = await readFile(file);
   const ext = extname(file), headers = {'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': 'max-age=600'};
   if (GZIP.has(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { body = gzipSync(body); headers['content-encoding'] = 'gzip'; }
   // Ranges (media elements ask for them) are served whole: the count is what a
   // first play would fetch.
   headers['content-length'] = body.length;
   res.writeHead(200, headers).end(body);
   log.push({path, bytes: body.length, kind: kind(path)});
  } catch { res.writeHead(404).end(); }
 });
 return new Promise(ok => server.listen(0, '127.0.0.1', () => ok({server, log, port: server.address().port})));
}

// Runs in the page before any of its scripts.
function probe() {
 const t = {interactive: null, modals: []};
 window.__perf = t;
 t.checkModals = () => {
  for (const e of document.querySelectorAll('dialog[open],[aria-modal="true"]')) {
   const name = e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className ? '.' + e.className : '');
   if (e.matches('dialog:modal,[aria-modal="true"]') && !t.modals.includes(name)) t.modals.push(name);
  }
 };
 const tick = () => {
  t.checkModals();
  if (window.frostlightWorld && document.querySelector('.g-badge') && document.getElementById('scene').width > 0) {
   t.interactive = performance.now();
   return;
  }
  requestAnimationFrame(tick);
 };
 requestAnimationFrame(tick);
 t.fps = ms => new Promise(ok => {
  let n = 0, start = 0;
  const frame = now => {
   if (!start) start = now;
   else n++;
   if (now - start < ms) requestAnimationFrame(frame);
   else ok(n * 1000 / (now - start));
  };
  requestAnimationFrame(frame);
 });
}

async function measure(browser, name, {seconds}) {
 const p = PROFILES[name];
 const {server, log, port} = await serve();
 const context = await browser.newContext({
  viewport: p.viewport, deviceScaleFactor: p.deviceScaleFactor, isMobile: p.isMobile, hasTouch: p.hasTouch,
  ...(p.userAgent ? {userAgent: p.userAgent} : {}), serviceWorkers: 'block',
 });
 const external = new Set();
 await context.route(url => !url.href.startsWith(`http://127.0.0.1:${port}/`), route => {
  external.add(new URL(route.request().url()).host);
  return route.abort();
 });
 await context.addInitScript(probe);
 const page = await context.newPage();
 const errors = [], blocking = [];
 page.on('pageerror', e => errors.push(String(e)));
 page.on('dialog', d => { blocking.push(`${d.type()}: ${d.message()}`); d.dismiss().catch(() => {}); });
 const cdp = await context.newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.setCacheDisabled', {cacheDisabled: true});
 if (p.network) await cdp.send('Network.emulateNetworkConditions', {offline: false, ...p.network});
 if (p.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', {rate: p.cpu});

 await page.goto(`http://127.0.0.1:${port}/holiday/`, {waitUntil: 'commit'});
 await page.waitForFunction(() => window.__perf.interactive != null, null, {timeout: 120000, polling: 100});
 const interactive = await page.evaluate(() => window.__perf.interactive);
 // First load: everything the page fetches until the network is quiet.
 await page.waitForLoadState('networkidle', {timeout: 60000}).catch(() => {});
 blocking.push(...await page.evaluate(() => { window.__perf.checkModals(); return window.__perf.modals; }));
 const firstLoad = {all: 0, js: 0, media: 0, image: 0, other: 0, requests: log.length};
 for (const r of log) { firstLoad.all += r.bytes; firstLoad[r.kind] += r.bytes; }
 const files = [...log].sort((a, b) => b.bytes - a.bytes).slice(0, 8).map(r => `${r.path} ${r.bytes}`);
 // Steady fps runs untouched by the network profile.
 if (p.network) await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1});

 const ms = seconds * 1000, fps = {};
 await page.waitForTimeout(1000);
 fps.village = await page.evaluate(ms => window.__perf.fps(ms), ms);
 await page.evaluate(() => { window.frostlightWorld.setPosition(36, 1); window.frostlightWorld.setOverview(true); });
 await page.waitForTimeout(1000);
 fps.lake = await page.evaluate(ms => window.__perf.fps(ms), ms);
 await page.evaluate(() => document.getElementById('festOpen').click());
 await page.waitForFunction(() => document.getElementById('fest').open, null, {timeout: 10000});
 await page.waitForTimeout(1000);
 fps.festival = await page.evaluate(ms => window.__perf.fps(ms), ms);

 await context.close();
 server.close();
 const round = n => Math.round(n * 10) / 10;
 return {
  profile: name, interactiveMs: Math.round(interactive),
  fps: Object.fromEntries(Object.entries(fps).map(([k, v]) => [k, round(v)])),
  firstLoad, blocking, largest: files, blockedHosts: [...external].sort(), errors,
 };
}

// Every limit a result is past, as readable lines. Limits are absolute:
// interactiveMs and firstLoad.* are maxima, fps.* are minima.
export function checkBudget(result, budget) {
 const out = [], lim = budget?.[result.profile]?.limit || {};
 if (lim.interactiveMs != null && result.interactiveMs > lim.interactiveMs)
  out.push(`${result.profile} first interactive ${result.interactiveMs} ms > ${lim.interactiveMs} ms`);
 for (const [k, v] of Object.entries(lim.fps || {}))
  if (!(result.fps[k] >= v)) out.push(`${result.profile} ${k} ${result.fps[k]} fps < ${v} fps`);
 for (const [k, v] of Object.entries(lim.firstLoad || {}))
  if (result.firstLoad[k] > v) out.push(`${result.profile} first-load ${k} ${result.firstLoad[k]} B > ${v} B`);
 if (lim.blocking === 0 && result.blocking?.length) out.push(`${result.profile} blocking at start: ${result.blocking.join('; ')}`);
 if (lim.errors === 0 && result.errors.length) out.push(`${result.profile} page errors: ${result.errors.join('; ')}`);
 return out;
}

export function table(result, budget) {
 const b = budget?.[result.profile] || {}, t = b.target || {}, l = b.limit || {};
 const kb = n => n == null ? '-' : (n / 1024).toFixed(0) + ' KiB';
 const row = (name, v, lim, goal) => `  ${name.padEnd(22)}${String(v).padStart(12)}   limit ${String(lim ?? '-').padStart(9)}   target ${goal ?? '-'}`;
 return [
  `${result.profile}:`,
  row('first interactive ms', result.interactiveMs, l.interactiveMs, t.interactiveMs),
  ...Object.entries(result.fps).map(([k, v]) => row(`fps ${k}`, v, l.fps?.[k], t.fps?.[k])),
  row('first load (all)', kb(result.firstLoad.all), kb(l.firstLoad?.all), kb(t.firstLoad?.all)),
  row('first load (js+wasm)', kb(result.firstLoad.js), kb(l.firstLoad?.js), kb(t.firstLoad?.js)),
  row('first load (media)', kb(result.firstLoad.media), kb(l.firstLoad?.media), '-'),
  row('first load requests', result.firstLoad.requests, '-', '-'),
  row('blocking at start', result.blocking.length ? result.blocking.join(', ') : 'none', l.blocking, 'none'),
  `  largest: ${result.largest.join(', ')}`,
  ...(result.blockedHosts.length ? [`  blocked external hosts: ${result.blockedHosts.join(', ')}`] : []),
  ...(result.errors.length ? [`  page errors: ${result.errors.join('; ')}`] : []),
 ].join('\n');
}

async function loadPlaywright() {
 for (const base of [import.meta.url, pathToFileURL(join(process.cwd(), 'x')).href]) {
  try { return createRequire(base)('playwright'); } catch {}
 }
 throw new Error('playwright not found: npm i --no-save playwright && npx playwright install chromium');
}

async function main(argv) {
 const flag = f => argv.includes(f), opt = f => argv[argv.indexOf(f) + 1];
 const names = flag('--profile') ? [opt('--profile')] : ['mobile', 'desktop'];
 const budget = JSON.parse(await readFile(join(HERE, 'perf-budget.json'), 'utf8'));
 const seconds = Number(process.env.FROSTLIGHT_PERF_SECONDS || 5);
 const {chromium} = await loadPlaywright();
 // WebGL in headless Chromium goes through SwiftShader on machines without a GPU.
 const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required']});
 const results = [], fails = [];
 try {
  for (const name of names) {
   const r = await measure(browser, name, {seconds});
   results.push(r);
   fails.push(...checkBudget(r, budget));
  }
 } finally { await browser.close(); }
 if (flag('--json')) console.log(JSON.stringify(results, null, 1));
 else for (const r of results) console.log(table(r, budget));
 if (fails.length) {
  console.error(`\nFrostlight perf budget exceeded:\n  ${fails.join('\n  ')}`);
  if (!flag('--no-fail')) process.exitCode = 1;
 } else (flag('--json') ? console.error : console.log)('\nFrostlight perf budget: within limits');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
 main(process.argv.slice(2)).catch(e => { console.error(e); process.exitCode = 2; });
}
