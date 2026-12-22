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
