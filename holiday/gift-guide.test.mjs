import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {categoryItems,GIFT_CATEGORIES} from './gift-guide.js';
import {merge,marketItems} from './shop.js';
const snapshot=JSON.parse(readFileSync(new URL('./catalog.json',import.meta.url)));
const feed=JSON.parse(readFileSync(new URL('./shop-feed.fixture.json',import.meta.url)));
const items=merge(snapshot,feed);
const handles=category=>categoryItems(category,items).map(i=>i.handle);

test('Gift Guide offers each requested category and routes through the shared shop catalog',()=>{
 assert.deepEqual(GIFT_CATEGORIES.map(c=>c.id),['kids','baby','family','music','books','cozy']);
 for(const category of GIFT_CATEGORIES){
  const result=categoryItems(category.id,items);
  assert.ok(result.every(i=>marketItems(items).includes(i)),category.id+' uses the market catalog');
 }
 assert.ok(handles('kids').includes('bitdepth-audio-gift-card'));
 assert.ok(handles('baby').includes('bitdepth-audio-gift-card'));
 assert.ok(handles('family').includes('bitdepth-audio-gift-card'));
 assert.ok(handles('music').includes('bloom'));
 assert.deepEqual(handles('books'),[],'does not invent products that are not in the shop');
});

test('Gift Guide never promotes adults-only items, unavailable products or pass-like items',()=>{
 const all=merge(snapshot,{products:[...feed.products,{handle:'frostlight-voice',variants:[{id:1,title:'Default Title',price:'0.99'}]}]});
 const every=GIFT_CATEGORIES.flatMap(c=>categoryItems(c.id,all));
 assert.ok(!every.some(i=>i.adult));
 assert.ok(!every.some(i=>i.handle==='frostlight-voice'));
 assert.ok(!every.some(i=>i.handle==='frostlight-expansion'));
 assert.ok(!every.some(i=>i.handle==='frostlight-weather'));
});

test('the legacy gift page opens the live category browser without generic search links',()=>{
 const html=readFileSync(new URL('./pass.html',import.meta.url),'utf8');
 assert.match(html,/id="openGiftGuide"/);
 assert.doesNotMatch(html,/etsy\.com\/search|bandcamp\.com\/search/);
 assert.match(html,/merchant’s own site/);
});
