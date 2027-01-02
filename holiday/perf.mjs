// Frostlight performance budget. Serves the site locally (gzip for text and
// wasm, as GitHub Pages does), loads /holiday/ in headless Chromium on a
// throttled mid mobile profile and on desktop, and prints:
//   first interactive  ms from navigation to the first frame the game draws
//                      once the world and the game HUD are mounted, and the
//                      main thread's script ms until then
//   fps                steady page frames per second in the village, on the
//                      lake and at the festival, with the frames the game drew
//                      (drawn fps, frame time p50/p95 ms: with the render
//                      worker these are its frames) and the main thread's
//                      script and style+layout ms per frame
//   first-load bytes   bytes sent by the server until the page settles, all
//                      and JS+wasm only
//   blocking at start  any modal dialog or alert open from navigation until
//                      the page settles (a guest lands straight in the world)
//   gl per frame       WebGL calls and draw calls per frame in each area: the
//                      CPU work the game hands the GPU driver, the same on any
//                      machine (and the context, webgl2 or webgl, and whether
//                      it is in the render worker)
// Exits 1 when a number is past its limit in perf-budget.json; the budget's
// targets (the goals) are printed beside it but don't fail.
//
//   npm i --no-save playwright && npx playwright install chromium
//   node holiday/perf.mjs [--json] [--profile mobile|desktop] [--quality high|low] [--no-fail] [--hot] [--ride]
//   node holiday/perf.mjs --deterministic [--profile mobile|desktop]
//
// --hot records a CPU profile over the three areas and prints the top
// functions by self time. --quality starts the game at that setting (default:
// the game's own, High); the render scale each area settled at is printed.
// --ride mounts the vehicles once the page settles and rides a snow bike from
// the guest's feet through every area (vehicles.js): its frame cost is the
// difference from a run without it.
//
// Playwright is resolved from this file's directory, then from the working
// directory, so it can live outside the repository.
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile, readdir, stat} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {join, extname, normalize, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');

// Page frames the deterministic GL count spans at least, whatever the machine's speed: a multiple of the one
// drawn frame in three behind a dialog, so the count is a steady per-frame mean and not a window's luck.
export const DETERMINISTIC_FRAMES = 30;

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
export function probe() {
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
  if (window.frostlightWorld && document.querySelector('.g-badge') && (window.frostlightWorld.render.presented ?? 1) > 0) {
   t.interactive = performance.now();
   return;
  }
  requestAnimationFrame(tick);
 };
 requestAnimationFrame(tick);
 // Every WebGL call is counted (and draw calls on their own), so a frame's GL work reads the same on any machine.
 t.gl = {calls: 0, draws: 0, api: null};
 for (const C of [self.WebGLRenderingContext, self.WebGL2RenderingContext, self.ANGLEInstancedArrays, self.OESVertexArrayObject]) {
  if (!C) continue;
  for (const k of Object.getOwnPropertyNames(C.prototype)) {
   const d = Object.getOwnPropertyDescriptor(C.prototype, k);
   if (typeof d.value !== 'function' || k === 'constructor') continue;
   const f = d.value, draw = k.startsWith('draw');
   C.prototype[k] = function (...a) { t.gl.calls++; if (draw) t.gl.draws++; return f.apply(this, a); };
  }
 }
 const getContext = HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext = function (k, ...a) { const c = getContext.call(this, k, ...a); if (c && this.id === 'scene') t.gl.api = k; return c; };
 // Frames over ms. fps and every per-frame number (WebGL calls, counted in the worker and reported with each
 // frame; script; CPU) are per page frame, as before the render worker, so they compare with older runs: behind a
 // dialog the village redraws one page frame in three. The frame time percentiles and drawn fps count the frames
 // the game drew, which with the worker aren't this thread's rAF ticks, so the page's rAF watches their count.
 // At least `min` page frames: behind a dialog one page frame in three carries a whole frame's GL work, so a window
 // of two or three frames (the throttled mobile profile on a one-CPU gate) reads 0 or half a frame's calls.
 const gl = () => window.frostlightWorld.render.gl || t.gl;
 t.frames = (ms, min = 0) => new Promise(ok => {
  const drawn = () => window.frostlightWorld.render.presented ?? ticks, gaps = [];
  let ticks = 0, start = 0, prev = 0, seen = 0, first = 0, calls = 0, draws = 0;
  const frame = now => {
   ticks++;
   const n = drawn();
   if (!start) { start = prev = now; ticks = 0; seen = first = n; calls = gl().calls; draws = gl().draws; }
   else if (n !== seen) { for (let i = seen; i < n; i++) gaps.push((now - prev) / (n - seen)); prev = now; seen = n; }
   if (now - start < ms || ticks < min) requestAnimationFrame(frame);
   else {
    gaps.sort((a, b) => a - b);
    const at = q => gaps[Math.min(gaps.length - 1, Math.floor(q * gaps.length))] || 0, frames = Math.max(1, ticks);
    ok({fps: ticks * 1000 / (now - start), drawnFps: (n - first) * 1000 / (now - start), frames, p50: at(.5), p95: at(.95),
     glCalls: (gl().calls - calls) / frames, draws: (gl().draws - draws) / frames});
   }
  };
  requestAnimationFrame(frame);
 });
}

// CPU ms used so far by this process's descendants (the browser), split into
// the GPU process (WebGL through SwiftShader, compositing) and the rest. Frame
// times swing with machine load; CPU per frame doesn't, so it compares runs.
// Linux only; elsewhere null.
export async function browserCpu(root = process.pid) {
 let names;
 try { names = await readdir('/proc'); } catch { return null; }
 const procs = new Map();
 for (const n of names) {
  if (!/^\d+$/.test(n)) continue;
  try {
   const stat = await readFile(`/proc/${n}/stat`, 'utf8'), f = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
   procs.set(Number(n), {ppid: Number(f[1]), ticks: Number(f[11]) + Number(f[12]), gpu: (await readFile(`/proc/${n}/cmdline`, 'utf8')).includes('--type=gpu-process')});
  } catch {}
 }
 const under = pid => { for (let p = procs.get(pid)?.ppid, i = 0; p && i < 64; p = procs.get(p)?.ppid, i++) if (p === root) return true; return false; };
 const out = {all: 0, gpu: 0}, tick = 1000 / 100;
 for (const [pid, p] of procs) if (under(pid)) { out.all += p.ticks * tick; if (p.gpu) out.gpu += p.ticks * tick; }
 return out;
}

// Top functions by self time in a CDP CPU profile.
export function hotFunctions(profile, n = 8) {
 const self = new Map(), dt = profile.timeDeltas || [];
 const byId = new Map(profile.nodes.map(x => [x.id, x]));
 let total = 0;
 for (let i = 0; i < profile.samples.length; i++) {
  const node = byId.get(profile.samples[i]), d = (dt[i + 1] ?? dt[i] ?? 0) / 1000;
  const f = node.callFrame;
  if (f.functionName === '(idle)') continue;
  const where = f.url ? `${f.url.replace(/^.*\/holiday\//, '').replace(/\?.*$/, '')}:${f.lineNumber + 1}` : '';
  const key = `${f.functionName || '(anonymous)'} ${where}`.trim();
  self.set(key, (self.get(key) || 0) + d);
  total += d;
 }
 return [...self].sort((a, b) => b[1] - a[1]).slice(0, n).map(([fn, ms]) => ({fn, ms: Math.round(ms), share: Math.round(ms / total * 1000) / 10}));
}

async function measure(browser, name, {seconds, hot, quality, ride, deterministic}) {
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
 if (quality) await context.addInitScript(q => localStorage.setItem('frostlight-quality', q), quality);
 const page = await context.newPage();
 const errors = [], blocking = [];
 page.on('pageerror', e => errors.push(String(e)));
 page.on('dialog', d => { blocking.push(`${d.type()}: ${d.message()}`); d.dismiss().catch(() => {}); });
 const cdp = await context.newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.setCacheDisabled', {cacheDisabled: true});
 if (p.network) await cdp.send('Network.emulateNetworkConditions', {offline: false, ...p.network});
 if (p.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', {rate: p.cpu});

 if (!deterministic) await cdp.send('Performance.enable');
 const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
 await page.goto(`http://127.0.0.1:${port}/holiday/`, {waitUntil: 'commit'});
 await page.waitForFunction(() => window.__perf.interactive != null, null, {timeout: 120000, polling: 100});
 const interactive = await page.evaluate(() => window.__perf.interactive);
 // The page thread's script time up to here: what kept it from taking input while the game started.
 const startScript = deterministic ? null : (await metrics()).ScriptDuration * 1000;
 // First load: everything the page fetches until the network is quiet.
 await page.waitForLoadState('networkidle', {timeout: 60000}).catch(() => {});
 blocking.push(...await page.evaluate(() => { window.__perf.checkModals(); return window.__perf.modals; }));
 const firstLoad = {all: 0, js: 0, media: 0, image: 0, other: 0, requests: log.length};
 for (const r of log) { firstLoad.all += r.bytes; firstLoad[r.kind] += r.bytes; }
 const files = [...log].sort((a, b) => b.bytes - a.bytes).slice(0, 8).map(r => `${r.path} ${r.bytes}`);
 // Steady fps runs untouched by the network profile.
 if (p.network) await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1});

 const ms = deterministic ? 1000 : seconds * 1000, fps = {}, frame = {};
 const area = async key => {
  // Settle first in both modes. With the render worker the GL count moves when a frame comes back, so frames
  // sent before the move (up to two full village frames as the festival opens) would land in this area's window;
  // on a slow, throttled machine with few page frames a second that alone pushed mobile festival to 62 calls.
  await page.waitForTimeout(1000);
  const a = deterministic ? null : await metrics(), ca = deterministic ? null : await browserCpu();
  const f = await page.evaluate(([ms, min]) => window.__perf.frames(ms, min), [ms, deterministic ? DETERMINISTIC_FRAMES : 0]);
  const b = deterministic ? null : await metrics(), cb = deterministic ? null : await browserCpu(), per = k => (b[k] - a[k]) * 1000 / f.frames;
  fps[key] = f.fps;
  if (deterministic) frame[key] = {glCalls: f.glCalls, draws: f.draws};
  else {
   const r = await page.evaluate(() => window.frostlightWorld.render?.dpr);
   frame[key] = {scale: r, drawnFps: f.drawnFps, p50: f.p50, p95: f.p95, script: per('ScriptDuration'), layout: per('LayoutDuration') + per('RecalcStyleDuration'), glCalls: f.glCalls, draws: f.draws,
    ...(ca ? {cpu: (cb.all - ca.all) / f.frames, gpu: (cb.gpu - ca.gpu) / f.frames} : {})};
  }
 };
 if (ride) await page.evaluate(async () => { const m = await import('./vehicles.js?v=1'); m.mountVehicles(window.frostlightWorld).spawnNear(); });
 if (hot) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {interval: 200}); await cdp.send('Profiler.start'); }
 await area('village');
 await page.evaluate(() => { window.frostlightWorld.setPosition(36, 1); window.frostlightWorld.setOverview(true); });
 await area('lake');
 await page.evaluate(() => document.getElementById('festOpen').click());
 await page.waitForFunction(() => document.getElementById('fest').open, null, {timeout: 10000});
 await area('festival');
 const hotList = hot ? hotFunctions((await cdp.send('Profiler.stop')).profile) : null;
 const {api, worker} = await page.evaluate(() => ({api: window.frostlightWorld.render.api || window.__perf.gl.api, worker: window.frostlightWorld.render.worker}));

 await context.close();
 server.close();
 const round = n => Math.round(n * 10) / 10;
 return {
  profile: name, interactiveMs: deterministic ? undefined : Math.round(interactive), startScriptMs: deterministic ? undefined : Math.round(startScript), api: deterministic ? undefined : (worker ? api + ' in a worker' : api),
  fps: Object.fromEntries(Object.entries(fps).map(([k, v]) => [k, round(v)])),
  frameMs: Object.fromEntries(Object.entries(frame).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([m, x]) => [m, round(x)]))])),
  ...(hotList ? {hot: hotList} : {}),
  firstLoad, blocking, largest: files, blockedHosts: [...external].sort(), errors,
 };
}

// Every limit a result is past, as readable lines. Limits are absolute:
// interactiveMs, cpuMs.*, glCalls.*, draws.* and firstLoad.* are maxima, fps.* are minima.
export function checkBudget(result, budget) {
 const out = [], lim = budget?.[result.profile]?.limit || {};
 if (lim.interactiveMs != null && result.interactiveMs > lim.interactiveMs)
  out.push(`${result.profile} first interactive ${result.interactiveMs} ms > ${lim.interactiveMs} ms`);
 for (const [k, v] of Object.entries(lim.fps || {}))
  if (!(result.fps[k] >= v)) out.push(`${result.profile} ${k} ${result.fps[k]} fps < ${v} fps`);
 // Browser CPU per frame, where the platform reports it (Linux).
 for (const [k, v] of Object.entries(lim.cpuMs || {})) {
  const cpu = result.frameMs?.[k]?.cpu;
  if (cpu != null && cpu > v) out.push(`${result.profile} ${k} browser cpu ${cpu} ms/frame > ${v} ms/frame`);
 }
 for (const m of ['glCalls', 'draws'])
  for (const [k, v] of Object.entries(lim[m] || {})) {
   const n = result.frameMs?.[k]?.[m];
   if (n != null && n > v) out.push(`${result.profile} ${k} ${m} ${n} per frame > ${v}`);
  }
 for (const [k, v] of Object.entries(lim.firstLoad || {}))
  if (result.firstLoad[k] > v) out.push(`${result.profile} first-load ${k} ${result.firstLoad[k]} B > ${v} B`);
 if (lim.blocking === 0 && result.blocking?.length) out.push(`${result.profile} blocking at start: ${result.blocking.join('; ')}`);
 if (lim.errors === 0 && result.errors.length) out.push(`${result.profile} page errors: ${result.errors.join('; ')}`);
 return out;
}

export function checkDeterministicBudget(result, budget) {
 const out = [], lim = budget?.[result.profile]?.limit || {};
 for (const [k, v] of Object.entries(lim.firstLoad || {}))
  if (result.firstLoad[k] > v) out.push(`${result.profile} first-load ${k} ${result.firstLoad[k]} B > ${v} B`);
 for (const m of ['glCalls', 'draws'])
  for (const [k, v] of Object.entries(lim[m] || {})) {
   const n = result.frameMs?.[k]?.[m];
   if (n != null && n > v) out.push(`${result.profile} ${k} ${m} ${n} per frame > ${v}`);
  }
 return out;
}

export function table(result, budget) {
 const b = budget?.[result.profile] || {}, t = b.target || {}, l = b.limit || {};
 const kb = n => n == null ? '-' : (n / 1024).toFixed(0) + ' KiB';
 const row = (name, v, lim, goal) => `  ${name.padEnd(22)}${String(v).padStart(12)}   limit ${String(lim ?? '-').padStart(9)}   target ${goal ?? '-'}`;
 return [
  `${result.profile}:`,
  row('first interactive ms', result.interactiveMs, l.interactiveMs, t.interactiveMs),
  ...(result.startScriptMs != null ? [row('script until then ms', result.startScriptMs, '-', '-')] : []),
  ...(result.api ? [row('context', result.api, '-', '-')] : []),
  ...Object.entries(result.fps).map(([k, v]) => row(`fps ${k}`, v, l.fps?.[k], t.fps?.[k])),
  ...Object.entries(result.frameMs || {}).map(([k, v]) => `  ${('frame ms ' + k).padEnd(22)}${v.scale != null ? `scale ${v.scale}  ` : ''}${v.drawnFps != null ? `drawn fps ${v.drawnFps}  ` : ''}p50 ${v.p50}  p95 ${v.p95}  script ${v.script}  style+layout ${v.layout}${v.cpu != null ? `  browser cpu ${v.cpu} (gpu ${v.gpu})` : ''} ms/frame${l.cpuMs?.[k] != null ? `  limit ${l.cpuMs[k]}` : ''}`),
  ...Object.entries(result.frameMs || {}).filter(([, v]) => v.glCalls != null).map(([k, v]) => `  ${('gl per frame ' + k).padEnd(22)}calls ${v.glCalls}${l.glCalls?.[k] != null ? ` (limit ${l.glCalls[k]})` : ''}  draws ${v.draws}${l.draws?.[k] != null ? ` (limit ${l.draws[k]})` : ''}`),
  row('first load (all)', kb(result.firstLoad.all), kb(l.firstLoad?.all), kb(t.firstLoad?.all)),
  row('first load (js+wasm)', kb(result.firstLoad.js), kb(l.firstLoad?.js), kb(t.firstLoad?.js)),
  row('first load (media)', kb(result.firstLoad.media), kb(l.firstLoad?.media), '-'),
  row('first load requests', result.firstLoad.requests, '-', '-'),
  row('blocking at start', result.blocking.length ? result.blocking.join(', ') : 'none', l.blocking, 'none'),
  `  largest: ${result.largest.join(', ')}`,
  ...(result.hot ? ['  hot (self ms, % of busy):', ...result.hot.map(h => `    ${String(h.ms).padStart(6)}  ${String(h.share).padStart(5)}%  ${h.fn}`)] : []),
  ...(result.blockedHosts.length ? [`  blocked external hosts: ${result.blockedHosts.join(', ')}`] : []),
  ...(result.errors.length ? [`  page errors: ${result.errors.join('; ')}`] : []),
 ].join('\n');
}

async function loadPlaywright() {
 for (const base of [import.meta.url, pathToFileURL(join(process.cwd(), 'x')).href]) {
  try { return createRequire(base)('playwright'); } catch {}
 }
 try { return createRequire('/opt/stave-ci/playwright/loader.cjs')('playwright'); } catch {}
 throw new Error('playwright not found: npm i --no-save playwright && npx playwright install chromium');
}

async function main(argv) {
 const flag = f => argv.includes(f), opt = f => argv[argv.indexOf(f) + 1];
 const names = flag('--profile') ? [opt('--profile')] : ['mobile', 'desktop'];
 const budget = JSON.parse(await readFile(join(HERE, 'perf-budget.json'), 'utf8'));
 const seconds = Number(process.env.FROSTLIGHT_PERF_SECONDS || 5);
 const deterministic = flag('--deterministic');
 const {chromium} = await loadPlaywright();
 // WebGL in headless Chromium goes through SwiftShader on machines without a GPU.
 const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required']});
 const results = [], fails = [];
 try {
  for (const name of names) {
   const r = await measure(browser, name, {seconds, hot: flag('--hot'), ride: flag('--ride'), quality: flag('--quality') ? opt('--quality') : null, deterministic});
   results.push(r);
   fails.push(...(deterministic ? checkDeterministicBudget(r, budget) : checkBudget(r, budget)));
  }
 } finally { await browser.close(); }
 if (flag('--json')) console.log(JSON.stringify(results, null, 1));
 else if (deterministic) for (const r of results) {
  console.log(`${r.profile}: first-load all ${r.firstLoad.all} B (limit ${budget[r.profile].limit.firstLoad.all}), JS ${r.firstLoad.js} B (limit ${budget[r.profile].limit.firstLoad.js})`);
  for (const [area, frame] of Object.entries(r.frameMs))
   console.log(`  ${area}: ${frame.glCalls} GL calls/frame (limit ${budget[r.profile].limit.glCalls[area]}), ${frame.draws} draws/frame (limit ${budget[r.profile].limit.draws[area]})`);
 }
 else for (const r of results) console.log(table(r, budget));
 if (fails.length) {
  console.error(`\nFrostlight perf budget exceeded:\n  ${fails.join('\n  ')}`);
  if (!flag('--no-fail')) process.exitCode = 1;
 } else (flag('--json') ? console.error : console.log)('\nFrostlight perf budget: within limits');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
 main(process.argv.slice(2)).catch(e => { console.error(e); process.exitCode = 2; });
}
