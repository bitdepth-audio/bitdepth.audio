import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SALE,merge,onSale,priceOf,checkoutUrl,purchase,marketItems,giftNote,loadShop,resetShop} from './shop.js';
const json=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)));
const snapshot=json('./catalog.json'),feed=json('./shop-feed.fixture.json');
const BEFORE=Date.parse('2026-12-24T12:00:00Z'),AFTER=Date.parse('2027-01-02T07:00:00Z');
const live=merge(snapshot,feed),find=(list,h)=>list.find(i=>i.handle===h);

test('prices shown equal the feed, and only what the feed lists and has available shows',()=>{
 for(const p of feed.products){
  const item=find(live,p.handle),open=p.variants.filter(v=>v.available!==false);
  if(!open.length||!find(snapshot,p.handle)){assert.equal(item,undefined,p.handle);continue}
  assert.deepEqual(item.options.map(o=>[o.id,o.price]),open.map(v=>[String(v.id),Number(v.price).toFixed(2)]),p.handle);
  assert.equal(priceOf(item,item.options[0],AFTER).text,'$'+Number(open[0].price).toFixed(2));
 }
 assert.equal(find(live,'bloom').price,'17.00');assert.equal(find(live,'vault'),undefined,'sold out');
 assert.equal(find(live,'anvil'),undefined,'not in the feed');
 assert.deepEqual(find(live,'bitdepth-audio-gift-card').options.map(o=>o.title),['$10','$25','$50']);
});
test('without the feed the snapshot shows, minus the items that wait for the feed',()=>{
 const off=merge(snapshot,null);
 assert.equal(off.length,snapshot.filter(i=>!i.live).length);
 assert.equal(find(off,'frostlight-weather'),undefined);assert.equal(find(live,'frostlight-weather').price,'0.99');
 assert.equal(merge(snapshot,{error:'blocked'}).length,off.length);
});
test('the snapshot agrees with _build/shopify_catalog.json',()=>{
 const shop=json('../_build/shopify_catalog.json'),rows=Object.values(shop).flatMap(Object.values);
 for(const r of rows){const item=find(snapshot,r.handle);assert.ok(item,r.handle);const opt=item.options.find(o=>o.id===r.variant_id);assert.ok(opt,r.handle+' has variant '+r.variant_id);assert.equal(opt.price,r.price,r.handle)
  if(item.options.length===1)assert.equal(item.id,r.variant_id,r.handle)}
 for(const i of snapshot){assert.ok(i.gets&&i.lasts&&i.seen,i.handle+' says what you get, for how long and who sees it');assert.ok(Number(i.price)>0)}
 for(const i of snapshot.filter(i=>i.kind==='game'))assert.ok(Number(i.price)>=0.99&&Number(i.price)<=4.99,i.handle);
});
test('the HOLIDAY25 price shows while the sale runs and disappears after the end date',t=>{
 const plugin=find(live,'aeolian'),bloom=find(live,'bloom'),card=find(live,'bitdepth-audio-gift-card');
 t.mock.method(Date,'now',()=>BEFORE);
 assert.equal(onSale(plugin),true);assert.deepEqual(priceOf(plugin),{full:1499,sale:1124,pay:1124,text:'$11.24 (was $14.99)'});
 assert.equal(priceOf(bloom).pay,1275);assert.equal(priceOf(card).sale,null,'no sale on gift cards');
 assert.match(checkoutUrl(plugin),/\/discount\/HOLIDAY25\?/);
 Date.now.mock.mockImplementation(()=>SALE.ends);
 assert.equal(onSale(plugin),false);assert.deepEqual(priceOf(plugin),{full:1499,sale:null,pay:1499,text:'$14.99'});
 assert.doesNotMatch(checkoutUrl(plugin),/discount/);
 Date.now.mock.mockImplementation(()=>SALE.ends-1);assert.equal(onSale(plugin),true);
});
test('HOLIDAY25 is off: the store stopped applying it on 2026-12-29',()=>{
 const plugin=find(live,'aeolian'),now=Date.parse('2026-12-29T23:00:00Z');
 assert.ok(SALE.ends<=now);assert.equal(onSale(plugin,now),false);
 assert.doesNotMatch(checkoutUrl(plugin,undefined,{now}),/discount/);
});
test('every buy link is a Shopify cart for one unit and carries utm_source=frostlight',()=>{
 let n=0;
 for(const item of [...live,...merge(snapshot,null)])for(const o of item.options)for(const now of [BEFORE,AFTER])for(const gift of [null,{who:'Sam',note:'Merry Christmas'}]){
  const u=new URL(checkoutUrl(item,o,{gift,now}));n++;
  assert.equal(u.origin,'https://shop.bitdepth.audio');assert.equal(u.searchParams.get('utm_source'),'frostlight');
  const cart=new URL(u.pathname.startsWith('/discount/')?u.searchParams.get('redirect'):u.pathname+u.search,u.origin);
  assert.equal(cart.pathname,'/cart/'+o.id+':1');assert.equal(cart.searchParams.get('utm_source'),'frostlight');
  assert.equal(cart.searchParams.get('note'),gift?'Frostlight gift for Sam — Merry Christmas':null);
 }
 assert.ok(n>150);
 assert.equal(checkoutUrl(find(snapshot,'frostlight-weather')),null,'no variant, no link');
 assert.equal(giftNote('','x'.repeat(400)).length,300);
});
test('no purchase without the grown-up step',()=>{
 const opened=[],open=u=>opened.push(u),item=find(live,'complete-studio');
 for(const grownUp of [undefined,false,'yes',1])assert.equal(purchase(item,item.options[0],{grownUp,open}),null);
 assert.deepEqual(opened,[]);
 const url=purchase(item,item.options[0],{grownUp:true,open,now:AFTER});
 assert.deepEqual(opened,[url]);assert.match(url,/^https:\/\/shop\.bitdepth\.audio\/cart\/72091844411414:1\?/);
});
test('the market leaves out adults-only items and items whose effect is not in the game yet',()=>{
 const all=merge(snapshot,{products:[...feed.products,{handle:'frostlight-voice',variants:[{id:5,title:'Default Title',price:'0.99'}]}]});
 assert.ok(find(all,'frostlight-voice'));
 const m=marketItems(all);assert.equal(find(m,'frostlight-voice'),undefined);assert.equal(find(m,'frostlight-expansion'),undefined);
 for(const h of ['bloom','complete-studio','heavy-physical-rig','aeolian','bitdepth-audio-gift-card'])assert.ok(find(m,h),h);
});
test('loadShop reads the snapshot and the feed once, and falls back when the feed fails',async()=>{
 const calls=[],ok=b=>({ok:true,json:async()=>b});
 resetShop();
 let r=await loadShop({fetch:async u=>{calls.push(u);if(u.endsWith('catalog.json'))return ok(snapshot);throw TypeError('CORS')}});
 assert.equal(r.length,merge(snapshot,null).length);await loadShop();assert.equal(calls.length,2);
 resetShop();
 r=await loadShop({fetch:async u=>ok(u.endsWith('catalog.json')?snapshot:feed)});assert.equal(find(r,'bloom').price,'17.00');
 resetShop();
});
