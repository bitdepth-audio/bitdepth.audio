import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {merge,marketItems,priceOf} from './shop.js';
import {HANDLES,liveItems,wardrobe,resolveLook,signsFor,freshGifts,lanternSpot,starSpot,passProduct,PATTERNS,lanterns,sweater} from './items.js';
import {createItems,STAR_MS,SEASON_END,GIFT_WINDOW,PRODUCTS} from './items.mjs';
import {createRoom} from './festival-room.mjs';
import {signPass,verifyPass} from './passes.mjs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const json=f=>JSON.parse(read(f));
const snapshot=json('./catalog.json'),feed=json('./shop-feed.fixture.json');
const NOW=Date.parse('2026-12-23T18:00:00Z');
// The feed once the owner has imported the rows (variant IDs are made up).
const imported={products:[...feed.products,...HANDLES.map((handle,i)=>({handle,variants:[{id:900+i,title:'Default Title',price:snapshot.find(s=>s.handle===handle).price,available:true}]}))]};
const all=new Set(HANDLES);
const pass=(p,q=1,o='1001')=>({o,p,q,iat:NOW/1000,g:0});

test('nothing shows or runs until the live feed lists an item',()=>{
 const state={stars:[{name:'Sam',until:NOW+1}],lanterns:[{name:'Ana',spot:0,until:NOW+1}],gifts:[{id:'1-1',by:'Kim',at:NOW}]};
 for(const shop of [merge(snapshot,null),merge(snapshot,feed),merge(snapshot,{error:'blocked'})]){
  const live=liveItems(shop);
  assert.equal(live.size,0);
  for(const h of HANDLES)assert.equal(marketItems(shop).find(i=>i.handle===h),undefined,h);
  assert.deepEqual(signsFor(state,live),[]);assert.deepEqual(freshGifts(state,live,new Set(),NOW),[]);
  assert.deepEqual(wardrobe({live,owned:all,giftUntil:NOW+1,now:NOW}),{patterns:[],sleds:[]});
 }
 const shop=merge(snapshot,imported),live=liveItems(shop);
 assert.deepEqual([...live.keys()].sort(),[...HANDLES].sort());
 for(const h of HANDLES)assert.ok(marketItems(shop).find(i=>i.handle===h),h+' is on the stalls');
 assert.equal(signsFor(state,live).length,2);assert.equal(freshGifts(state,live,new Set(),NOW).length,1);
 // One item live, one not: only the live one shows.
 const one=liveItems(merge(snapshot,{products:[imported.products.find(p=>p.handle==='frostlight-lantern')]}));
 assert.deepEqual(signsFor(state,one).map(s=>s.text),['🏮 Ana']);
});
test('the shop copy states the price, the effect and how long it lasts',()=>{
 const rows=read('./shopify-frostlight-products.csv').trim().split('\n').slice(1);
 for(const h of HANDLES){
  const item=snapshot.find(s=>s.handle===h),row=rows.find(r=>r.startsWith(h+','));
  assert.ok(row,h+' has a CSV row');assert.ok(item.gets&&item.lasts&&item.seen,h);
  assert.ok(row.includes('$'+item.price),h+' body states the price');
  assert.ok(row.includes(','+item.price+','),h+' variant price matches the catalog');
  assert.ok(Number(item.price)>=0.99&&Number(item.price)<=2.99,h);
  assert.match(row,/30 days|30-second round|24 hours|yours to keep|January 6, 2027/i,h+' says how long');
  assert.doesNotMatch(row,/mystery|surprise|loot|gacha|limited time|hurry|only \d+ left/i,h);
  assert.equal(priceOf({...item,options:[{price:item.price}]}).sale,null,h+' has no HOLIDAY25 price');
 }
 assert.equal(new Set(rows.map(r=>r.split(',').find(c=>c.startsWith('FROSTLIGHT-')))).size,rows.length,'SKUs are unique');
});
test('no randomness in what an item does',()=>{
 for(const f of ['./items.js','./items.mjs','./festival-room.mjs'])assert.doesNotMatch(read(f),/Math\.random|getRandomValues|randomBytes/,f);
 const a=createItems({}),b=createItems({});
 for(const x of [a,b])x.use(pass('frostlight-lantern',3),{name:'Ana'},NOW);
 assert.deepEqual(a.state(NOW),b.state(NOW));
});
test('Name a Star: a named star for everyone, for 30 days, one per star bought',()=>{
 const data={},items=createItems(data),p=pass('frostlight-name-a-star',2);
 assert.deepEqual(items.status(p),{product:'frostlight-name-a-star',remaining:2});
 assert.equal(items.use(p,{name:'  '},NOW).code,400,'a name is needed');assert.equal(items.status(p).remaining,2,'nothing spent');
 const r=items.use(p,{name:'Grandma Jo'},NOW);assert.equal(r.ok,true);assert.equal(r.until,NOW+STAR_MS);assert.equal(r.remaining,1);
 items.use(p,{name:'Rex'},NOW+1);
 assert.equal(items.use(p,{name:'More'},NOW+2).code,409);
 assert.deepEqual(items.state(NOW+5).stars.map(s=>s.name),['Grandma Jo','Rex']);
 const signs=signsFor(items.state(NOW+5),new Set(['frostlight-name-a-star']));
 assert.deepEqual(signs.map(s=>s.text),['★ Grandma Jo','★ Rex']);
 assert.deepEqual(items.state(NOW+STAR_MS).stars.map(s=>s.name),['Rex'],'gone after 30 days');
 for(let i=0;i<200;i++){const s=starSpot(i),el=Math.asin(s.y/70)*180/Math.PI;assert.ok(el>=4.99&&el<=16.01,'star '+i+' sits in the sky')}
});
test('Lantern on the Lake: on the lake until January 6, in the next free spot',()=>{
 const items=createItems({}),p=pass('frostlight-lantern',3);
 assert.deepEqual([items.use(p,{name:'Ana'},NOW).spot,items.use(p,{name:'Bo'},NOW).spot],[0,1]);
 assert.equal(items.state(NOW).lanterns[0].until,SEASON_END);assert.equal(SEASON_END,Date.parse('2027-01-07T06:59:00Z'));
 const sign=signsFor(items.state(NOW),new Set(['frostlight-lantern']))[0];assert.equal(sign.mesh,'lantern');assert.equal(sign.text,'🏮 Ana');
 // Every lantern goes into one mesh (one draw call), each standing at its own spot.
 const parts=[],shapes={box:(x,y,z)=>parts.push(['box',x,z]),ball:(x,y,z)=>parts.push(['ball',x,z])};
 lanterns(signsFor(items.state(NOW),new Set(['frostlight-lantern'])))(shapes);
 assert.equal(parts.length,8);assert.deepEqual(new Set(parts.slice(0,4).map(q=>q[1])),new Set([lanternSpot(0).x]));assert.equal(parts[4][1],lanternSpot(1).x);
 assert.deepEqual(items.state(SEASON_END).lanterns,[]);
 assert.equal(items.use(p,{name:'Late'},SEASON_END).code,410);assert.equal(items.status(p).remaining,1);
 const spots=new Set();
 for(let i=0;i<300;i++){const {x,z}=lanternSpot(i);assert.ok(((x-36)/9)**2+((z+10)/6.5)**2<1,'lantern '+i+' is on the ice');spots.add(x.toFixed(2)+','+z.toFixed(2))}
 assert.equal(spots.size,300,'no two lanterns share a spot');
});
test('Gifts for Everyone: every village checking in within 2 minutes gets the Gift Wrap sweater for 24 hours',()=>{
 const items=createItems({},{clean:s=>String(s||'').trim()}),p=pass('frostlight-gifts-for-everyone',2),live=new Set(HANDLES);
 assert.equal(items.use(p,{name:''},NOW).id,'1001-1');items.use(p,{name:'Kim'},NOW+10);
 const gifts=items.state(NOW+GIFT_WINDOW-1).gifts;
 assert.deepEqual(gifts.map(g=>g.by),['A kind visitor','Kim']);assert.equal(gifts[0].until,NOW+24*3600e3);
 assert.deepEqual(items.state(NOW+GIFT_WINDOW+10).gifts,[],'a late arrival gets no stale gift');
 const seen=new Set(['1001-1']);assert.deepEqual(freshGifts({gifts},live,seen,NOW+20).map(g=>g.id),['1001-2'],'each gift once');
 const w=wardrobe({live,owned:new Set(),giftUntil:NOW+1,now:NOW});assert.deepEqual(w,{patterns:['giftwrap'],sleds:[]});
 assert.deepEqual(wardrobe({live,owned:new Set(),giftUntil:NOW,now:NOW}).patterns,[],'gone after 24 hours');
});
test('Sweater & Sled Patterns: cosmetic, kept, and worn only with a valid pass',()=>{
 const items=createItems({}),p=pass('frostlight-patterns');
 assert.deepEqual(items.status(p),{product:'frostlight-patterns',unlocked:true});
 assert.equal(items.use(p,{},NOW).code,400);
 const live=new Set(HANDLES),look={coat:'#338c80',hat:'#d24150',pattern:'candy',sled:'gold'};
 assert.deepEqual(resolveLook(look,wardrobe({live,owned:new Set(),now:NOW})),{...look,pattern:undefined,sled:undefined});
 const worn=resolveLook(look,wardrobe({live,owned:new Set(['frostlight-patterns']),now:NOW}));
 assert.equal(worn.pattern,PATTERNS.candy);assert.equal(worn.sled.name,'Gold');
 assert.equal(worn.coat,PATTERNS.candy.coat);assert.equal(typeof worn.wear,'function');
 for(const pat of Object.values(PATTERNS)){let n=0;sweater(pat)({box:()=>n++,ball:()=>n++});assert.ok(n>0,pat.name)}
 assert.equal(resolveLook({pattern:'giftwrap'},wardrobe({live,owned:new Set(['frostlight-patterns']),now:NOW})).pattern,undefined,'Gift Wrap comes only as a gift');
 for(const pat of Object.values(PATTERNS))assert.deepEqual(Object.keys(pat).filter(k=>!['name','style','a','b','coat'].includes(k)),[],'colours only');
});
test('Song Request: the next free round plays the request, with the name on the stage board',()=>{
 const requests={},room=createRoom(requests),items=createItems({},{request:room.request}),p=pass('frostlight-song-request',3),id='b'.repeat(32);
 const t=30000*1000+5000;room({id,round:1000,vote:'riddim'},t);
 assert.equal(items.use(p,{name:'Mo'},t).code,400,'a song is needed');
 const a=items.use(p,{genre:'ambient',name:'Mo'},t),b=items.use(p,{genre:'breaks'},t+1);
 assert.deepEqual([a.round,a.startsAt,b.round],[1001,1001*30000,1002]);assert.equal(b.remaining,1);
 const now=room({},1001*30000);
 assert.equal(now.winner,'ambient','the request beats the vote');assert.deepEqual(now.request,{genre:'ambient',by:'Mo'});
 assert.deepEqual(now.next,{genre:'breaks',by:'A kind visitor'});assert.equal(now.board,'♫ Now: Ambient · requested by Mo');assert.equal(now.waiting,1);
 assert.equal(room({},1003*30000).winner,null,'votes take over again');room({},1004*30000);assert.deepEqual(Object.keys(requests),[]);
 assert.equal(items.use(p,{genre:'polka'},t).code,400);assert.equal(items.status(p).remaining,1);
});
test('the pass links: the world service accepts the new items and the game reads their product',()=>{
 for(const h of HANDLES)assert.ok(PRODUCTS.includes(h),h);
 const tok=signPass({v:1,o:'1001',p:'frostlight-lantern',q:2,iat:1},'s');
 assert.equal(verifyPass(tok,'s').p,'frostlight-lantern');assert.equal(passProduct(tok),'frostlight-lantern');
 assert.equal(passProduct(signPass({v:1,o:'1',p:'frostlight-weather',q:1,iat:1},'s')),null,'older passes stay on pass.html');
 const redirect=read('./pass.html').match(/\/\^frostlight-\(([^)]*)\)\$\//)[1].split('|');
 assert.deepEqual(redirect,['weather','expansion','voice']);
});
test('the world service: /item spends a pass and /world-stats shows it to everyone',async()=>{
 const port=18900+process.pid%500;
 const srv=spawn(process.execPath,['voice-server.mjs'],{cwd:new URL('.',import.meta.url).pathname,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',VOICE_ORIGINS:'http://t'},stdio:['ignore','pipe','inherit']});
 try{
  await new Promise((ok,no)=>{srv.stdout.on('data',d=>String(d).includes('listening')&&ok());srv.on('exit',no)});
  const post=(path,body)=>fetch('http://127.0.0.1:'+port+path,{method:'POST',headers:{Origin:'http://t','Content-Type':'application/json'},body:JSON.stringify(body)}).then(async r=>({code:r.status,...await r.json()}));
  const tok=signPass({v:1,o:'77',p:'frostlight-name-a-star',q:1,iat:1},'dev-only-frostlight-secret');
  assert.equal((await post('/pass',{pass:tok})).remaining,1);
  const r=await post('/item',{pass:tok,name:'Nana <b>http://x.com'});assert.equal(r.code,400,'a name with a link is refused');
  const ok=await post('/item',{pass:tok,name:'Nana'});assert.equal(ok.code,200);assert.equal(ok.remaining,0);
  assert.deepEqual((await post('/world-stats',{})).stars.map(s=>s.name),['Nana']);
  assert.equal((await post('/item',{pass:tok,name:'Again'})).code,409);
  const song=signPass({v:1,o:'78',p:'frostlight-song-request',q:1,iat:1},'dev-only-frostlight-secret');
  const q=await post('/item',{pass:song,genre:'house',name:'Lu'});assert.equal(q.code,200);
  assert.equal((await post('/festival',{})).next?.by??(await post('/festival',{})).request?.by,'Lu');
 }finally{srv.kill()}
});
