import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkBudget, checkDeterministicBudget, hotFunctions, kind, probe, DETERMINISTIC_FRAMES, PROFILES} from './perf.mjs';
const budget = JSON.parse(readFileSync(new URL('./perf-budget.json', import.meta.url), 'utf8'));
const ok = {profile: 'mobile', interactiveMs: 2500, fps: {village: 40, lake: 40, festival: 40}, firstLoad: {all: 60000, js: 30000}, blocking: [], errors: []};
test('the budget has a limit for every profile the script measures', () => {
 for (const name of Object.keys(PROFILES)) {
  const lim = budget[name].limit;
  assert.ok(lim.interactiveMs > 0 && lim.firstLoad.all > 0 && lim.firstLoad.js > 0);
  assert.deepEqual(Object.keys(lim.fps).sort(), ['festival', 'lake', 'village']);
  assert.equal(lim.blocking, 0, `${name}: a guest lands in the world, so no modal at start`);
 }
});
test('a result within its limits passes and one past any limit fails', () => {
 assert.deepEqual(checkBudget(ok, budget), []);
 assert.equal(checkBudget({...ok, interactiveMs: 99999}, budget).length, 1);
 assert.match(checkBudget({...ok, fps: {...ok.fps, lake: 1}}, budget)[0], /lake 1 fps/);
 assert.match(checkBudget({...ok, fps: {village: 40, festival: 40}}, budget)[0], /lake undefined fps/);
 assert.match(checkBudget({...ok, firstLoad: {all: 999999, js: 1}}, budget)[0], /first-load all/);
 assert.match(checkBudget({...ok, errors: ['TypeError']}, budget)[0], /page errors/);
 assert.match(checkBudget({...ok, frameMs: {lake: {cpu: 99999}}}, budget)[0], /lake browser cpu 99999/);
 assert.deepEqual(checkBudget({...ok, frameMs: {lake: {cpu: null}}}, budget), []);
 assert.match(checkBudget({...ok, frameMs: {lake: {glCalls: 99999, draws: 1}}}, budget)[0], /lake glCalls 99999 per frame/);
 assert.match(checkBudget({...ok, frameMs: {festival: {glCalls: 1, draws: 99999}}}, budget)[0], /festival draws 99999 per frame/);
 assert.match(checkBudget({...ok, blocking: ['#closet']}, budget)[0], /blocking at start: #closet/);
 assert.match(checkBudget({...ok, blocking: ['alert: hi']}, budget)[0], /alert: hi/);
});
test('the deterministic audit checks first-load bytes and GL budgets only', () => {
 const result = {profile: 'mobile', firstLoad: {all: 60000, js: 30000}, frameMs: {village: {glCalls: 100, draws: 10}}};
 assert.deepEqual(checkDeterministicBudget(result, budget), []);
 assert.match(checkDeterministicBudget({...result, firstLoad: {all: 999999, js: 1}}, budget)[0], /first-load all/);
 assert.match(checkDeterministicBudget({...result, frameMs: {village: {glCalls: 999, draws: 10}}}, budget)[0], /village glCalls/);
 assert.match(checkDeterministicBudget({...result, firstLoad: {all: 1, js: 999999}}, budget)[0], /first-load js/);
});
// probe() in a fake page: a page frame every `every` ms, the game drawing one in three (a dialog is open) at
// 124 GL calls and 21 draws each, as the gate's throttled mobile profile at the festival (land-web-9c56848c).
async function festivalFrames(ms, min, every = 500) {
 const queue = [], g = globalThis, saved = {};
 for (const k of ['window', 'self', 'document', 'requestAnimationFrame', 'HTMLCanvasElement']) saved[k] = g[k];
 g.window = g.self = g;
 g.document = {querySelectorAll: () => [], querySelector: () => null};
 g.HTMLCanvasElement = class { getContext() { return null; } };
 g.requestAnimationFrame = f => queue.push(f);
 try {
  probe();
  const render = {gl: {calls: 0, draws: 0}, presented: 0};
  window.frostlightWorld = {render};
  const done = window.__perf.frames(ms, min);
  let result = null;
  done.then(r => { result = r; });
  for (let tick = 0, now = 10000; !result && tick < 10000; tick++, now += every) {
   if (tick % 3 === 1) { render.gl.calls += 124; render.gl.draws += 21; render.presented++; }
   for (const f of queue.splice(0)) f(now);
   await null;
  }
  return result;
 } finally { Object.assign(g, saved); delete g.frostlightWorld; delete g.__perf; }
}
test('the deterministic GL count covers enough page frames that a slow machine reads the same as a fast one', async () => {
 // Two page frames in the 1 s window, one of them a full festival frame: 62 calls, the gate's failure.
 assert.equal((await festivalFrames(1000)).glCalls, 62);
 const slow = await festivalFrames(1000, DETERMINISTIC_FRAMES), fast = await festivalFrames(1000, DETERMINISTIC_FRAMES, 16);
 assert.ok(slow.frames >= DETERMINISTIC_FRAMES && fast.frames >= DETERMINISTIC_FRAMES);
 for (const r of [slow, fast]) { assert.ok(Math.abs(r.glCalls - 124 / 3) < 124 / 30, String(r.glCalls)); assert.ok(r.draws < 12); }
});
test('JS and wasm count as script bytes', () => {
 assert.equal(kind('/holiday/world.js'), 'js');
 assert.equal(kind('/holiday/bloom-mini.wasm'), 'js');
 assert.equal(kind('/holiday/festival/cells.mp4'), 'media');
 assert.equal(kind('/holiday/festival/cells.jpg'), 'image');
});
// The module graph play.js starts with: static imports, plus play.js's import of
// game.js, which starts the HUD.
function startGraph() {
 const root = new URL('./', import.meta.url), html = readFileSync(new URL('index.html', root), 'utf8');
 const entry = new URL(html.match(/<script type="module" src="([^"]+)">/)[1], root).href;
 const seen = new Set(), walk = href => {
  if (seen.has(href)) return;
  seen.add(href);
  const src = readFileSync(new URL(href.split('?')[0]), 'utf8');
  const deps = [...src.matchAll(/^import [^'"]*from '([^']+)';/gm)].map(m => m[1]);
  if (href === entry) deps.push(src.match(/import\('(\.\/game\.js[^']*)'\)/)[1]);
  for (const d of deps) walk(new URL(d, href).href);
 };
 walk(entry);
 seen.delete(entry);
 return {root, html, seen};
}
test('index.html preloads the whole module graph play.js starts with, and nothing else', () => {
 const {root, html, seen} = startGraph();
 const preloads = new Set([...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => new URL(m[1], root).href));
 assert.deepEqual([...preloads].sort(), [...seen].sort());
});
test('the festival dialog, its replay, the arcade and the starlings load with the festival, not with the village', () => {
 const names = [...startGraph().seen].map(h => new URL(h).pathname.replace(/^.*\/holiday\//, ''));
 assert.ok(names.includes('festival/stages.js') && names.includes('store.js'));
 for (const lazy of ['festival/room.js', 'festival/replay.js', 'festival/arcade.js', 'festival/flock.js']) assert.ok(!names.includes(lazy), lazy);
});
test('hotFunctions ranks self time and leaves out idle', () => {
 const f = (id, name, line) => ({id, callFrame: {functionName: name, url: 'http://x/holiday/world.js?v=1', lineNumber: line}});
 const profile = {nodes: [f(1, '(idle)', -1), f(2, 'draw', 9), f(3, 'hgt', 4)], samples: [1, 2, 2, 3], timeDeltas: [0, 1000, 1000, 1000]};
 const hot = hotFunctions(profile);
 assert.deepEqual(hot.map(h => h.fn), ['draw world.js:10', 'hgt world.js:5']);
 assert.equal(hot[0].share, 66.7);
});
test('the render worker, its preload and the page fallback load the same render.js', () => {
 const root = new URL('./', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
 const html = read('index.html'), worker = html.match(/fetch\("(render\.js[^"]*)"\)/)[1], page = read('world.js').match(/import\('\.\/(render\.js[^']*)'\)/)[1];
 assert.equal(worker, page);
 assert.equal(html.match(/<link rel="preload" href="(render\.js[^"]*)" as="fetch" crossorigin>/)[1], worker, 'the preload is the fetch');
});
