import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const root = new URL('./', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const worker = readFileSync(new URL('sw.js', root), 'utf8');

function startupGraph() {
  const entry = new URL(html.match(/<script type="module" src="([^"]+)">/)[1], root).href;
  const seen = new Set(), walk = href => {
    if (seen.has(href)) return;
    seen.add(href);
    const src = readFileSync(new URL(href.split('?')[0]), 'utf8');
    const deps = [...src.matchAll(/^import [^'"]*from '([^']+)';/gm)].map(m => m[1]);
    if (href === entry) deps.push(src.match(/import\('(\.\/game\.js[^']*)'\)/)[1]);
    for (const dep of deps) walk(new URL(dep, href).href);
  };
  walk(entry);
  return [...seen].map(href => `./${new URL(href).pathname.split('/holiday/')[1]}${new URL(href).search}`).sort();
}

test('service worker precache stays in sync with the startup graph and shell styles', () => {
  const core = worker.match(/const CORE = \[([\s\S]*?)\n\];/)[1];
  const paths = [...core.matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(paths.filter(p => /\.(?:m?js)(?:\?|$)/.test(p) && p !== './render.js?v=w1').sort(), startupGraph());
  assert.ok(paths.includes('./') && paths.includes('./holiday.css'));
  assert.ok(paths.includes('./village.css?v=8') && paths.includes('./festival/style.css?v=6'));
  assert.ok(paths.includes('./render.js?v=w1'));
});

test('registration waits for load, and the worker excludes media and the shop feed', () => {
  assert.match(html, /addEventListener\('load',start/);
  assert.match(html, /register\('\.\/sw\.js',\{scope:'\.\/'\}\)/);
  assert.match(worker, /request\.mode === 'navigate'/);
  assert.match(worker, /name\.startsWith\('frostlight-'\)/);
  assert.doesNotMatch(worker, /\.mp3|\.mp4|cells\.jpg|catalog\.json/);
});

function harness({fetchImpl = async request => new Response(`online:${request.url}`)} = {}) {
  const handlers = {}, stores = new Map(), deleted = [];
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        async addAll(paths) {
          for (const path of paths) {
            const req = new Request(new URL(path, 'https://site.test/holiday/'));
            const response = await fetchImpl(req);
            if (!response.ok) throw new Error('precache failed');
            store.set(req.url, response.clone());
          }
        },
        async match(req) { return store.get(typeof req === 'string' ? new URL(req, 'https://site.test/holiday/').href : req.url)?.clone(); },
        async put(req, response) { store.set(typeof req === 'string' ? new URL(req, 'https://site.test/holiday/').href : req.url, response.clone()); }
      };
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { deleted.push(name); return stores.delete(name); }
  };
  const self = {location: {origin: 'https://site.test'}, clients: {claim: async () => {}} , addEventListener(type, fn) { handlers[type] = fn; }};
  vm.runInNewContext(worker, {self, caches, fetch: fetchImpl, URL, Request});
  return {handlers, stores, deleted};
}

test('install precaches the graph; offline navigation falls back and cached code refreshes when online', async () => {
  let online = true;
  const h = harness({fetchImpl: async request => {
    if (!online) throw new Error('offline');
    return new Response(`online:${request.url}`);
  }});
  let pending;
  h.handlers.install({waitUntil(p) { pending = p; }});
  await pending;
  assert.equal(h.stores.get('frostlight-v1-core').size, startupGraph().length + 5);
  const codeRequest = new Request('https://site.test/holiday/play.js?v=store1');
  const code = {request: codeRequest, respondWith(p) { this.response = p; }, waitUntil(p) { this.update = p; }};
  h.handlers.fetch(code);
  assert.match(await (await code.response).text(), /^online:/);
  await code.update;
  online = false;
  const nav = {request: {url: 'https://site.test/holiday/', method: 'GET', mode: 'navigate'}, respondWith(p) { this.response = p; }};
  h.handlers.fetch(nav);
  assert.equal((await (await nav.response).text()), 'online:https://site.test/holiday/');
});

test('activation removes only older Frostlight caches and an incomplete install is rejected', async () => {
  const failed = harness({fetchImpl: async () => new Response('', {status: 503})});
  let install;
  failed.handlers.install({waitUntil(p) { install = p; }});
  await assert.rejects(install);
  const h = harness();
  h.stores.set('frostlight-old-core', new Map());
  h.stores.set('unrelated-cache', new Map());
  let activate;
  h.handlers.activate({waitUntil(p) { activate = p; }});
  await activate;
  assert.deepEqual(h.deleted, ['frostlight-old-core']);
});
