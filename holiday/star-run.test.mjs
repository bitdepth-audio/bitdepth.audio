import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Star Run stays out of the first load',()=>{
 const page=readFileSync(new URL('index.html',import.meta.url),'utf8'),play=readFileSync(new URL('play.js',import.meta.url),'utf8');
 assert.doesNotMatch(page,/run\.css|downhill\.js/);
 assert.doesNotMatch(play,/^import[^\n]*downhill/m);
 assert.match(play,/import\('\.\/downhill\.js/);
});

test('riding leaves the festival dialog visible',()=>{
 const rule=readFileSync(new URL('run.css',import.meta.url),'utf8').match(/\.world\.riding>[^{]*/)[0];
 assert.match(rule,/:not\(#fest\)/);
});

test('every achievement has its own id',()=>{
 const game=readFileSync(new URL('game.js',import.meta.url),'utf8');
 const ids=[...game.slice(game.indexOf('const ACH=['),game.indexOf('const DAILY=')).matchAll(/\['([\w-]+)','/g)].map(m=>m[1]);
 assert.ok(ids.length>20);
 assert.deepEqual(ids.filter((id,i)=>ids.indexOf(id)!==i),[]);
});

test('a dialog stops the guest and the game clocks, not the village',()=>{
 const world=readFileSync(new URL('world.js',import.meta.url),'utf8'),draw=world.slice(world.indexOf(' function draw(t){'),world.indexOf('\n }\n',world.indexOf(' function draw(t){')));
 assert.match(draw,/if\(covered\)\{keys\.clear\(\)/);
 assert.match(draw,/if\(!gps&&!covered\)/);
 assert.match(draw,/if\(tick&&!covered\)/);
 assert.doesNotMatch(draw,/dialog\[open\]/);
 assert.match(draw,/guideElves\(/);
});
