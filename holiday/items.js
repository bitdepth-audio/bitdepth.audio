import {loadShop,openMarket,priceOf,dollars} from './shop.js?v=1';
// Frostlight village items: Name a Star, Song Request, Gifts for Everyone, Sweater & Sled Patterns and
// Lantern on the Lake (shopify-frostlight-products.csv). Each one is a pass link from the Shopify
// thank-you page (#pass=..., which pass.html sends back here as #item=; README "Village items"); the world service (items.mjs) spends it.
// Nothing here shows or runs until the live products feed lists the item (shop.js).
export const ITEMS={
 'frostlight-name-a-star':{icon:'★',name:'Name a Star',use:'star'},
 'frostlight-song-request':{icon:'♫',name:'Song Request',use:'song'},
 'frostlight-gifts-for-everyone':{icon:'🎁',name:'Gifts for Everyone',use:'gift'},
 'frostlight-patterns':{icon:'🧶',name:'Sweater & Sled Patterns'},
 'frostlight-lantern':{icon:'🏮',name:'Lantern on the Lake',use:'lantern'}};
export const HANDLES=Object.keys(ITEMS);
export const GIFT_WINDOW=2*60e3,GIFT_MS=24*3600e3;
export const SONGS={house:'Holiday house',riddim:'Riddim',breaks:'Breaks',ambient:'Ambient'};
// Cosmetic only: colours and shapes over the coat (sweater() below) and the sled's paint.
export const PATTERNS={
 candy:{name:'Candy Stripe',style:'stripes',a:'#f4f1ea',coat:'#c44654'},
 snowflake:{name:'Snowflake',style:'dots',a:'#f7fbff',coat:'#35749c'},
 fairisle:{name:'Fair Isle',style:'band',a:'#f2e6cf',b:'#c44654',coat:'#287663'},
 giftwrap:{name:'Gift Wrap',style:'ribbon',a:'#ffc25e',coat:'#c44654'}};
export const SLEDS={gold:{name:'Gold',body:'#d9a43a',runner:'#7a5a2a'},midnight:{name:'Midnight',body:'#2b3566',runner:'#c9d6ff'},mint:{name:'Mint',body:'#5fcfb2',runner:'#f4f1ea'}};

// The items the shop has live: shop.js already drops anything the feed does not list.
export const liveItems=shop=>new Map(shop.filter(i=>ITEMS[i.handle]).map(i=>[i.handle,i]));
// Which patterns and sleds this player may wear: the pack once its pass is valid, Gift Wrap while a gift lasts.
export function wardrobe({live,owned,giftUntil=0,now=Date.now()}){
 let pack=live.has('frostlight-patterns')&&owned.has('frostlight-patterns'),gift=live.has('frostlight-gifts-for-everyone')&&giftUntil>now;
 return {patterns:[...(pack?['candy','snowflake','fairisle']:[]),...(gift?['giftwrap']:[])],sleds:pack?Object.keys(SLEDS):[]};
}
// The look world.dress() draws: pattern and sled names become their colours, or go away when not allowed.
export function resolveLook(look,allowed){
 let out={...look,pattern:undefined,sled:undefined};
 if(allowed.patterns.includes(look.pattern)){let p=out.pattern=PATTERNS[look.pattern];out.coat=p.coat;out.wear=sweater(p)}
 if(allowed.sleds.includes(look.sled))out.sled=SLEDS[look.sled];
 return out;
}
// A pattern drawn over the player's coat (world.js person(): four coat tiers from y .55), as world.dress() look.wear.
export const sweater=pat=>({box,ball})=>{
 for(let i=0;i<4;i++){
  let a=.54*(1-i*.21)+.012,y=.55+i*.2125,hh=.2125;
  if(pat.style==='stripes')box(0,y+.07,0,a,.07,a,pat.a);
  else if(pat.style==='ribbon'){box(0,y,0,.07,hh,a+.004,pat.a);box(0,y,0,a+.004,hh,.07,pat.a)}
  else if(pat.style==='band'&&i===1){box(0,y,0,a,hh,a,pat.a);for(let d=-1;d<=1;d++)box(d*.2,y+.07,a,.04,.07,.012,pat.b)}
  else if(pat.style==='dots'&&i<3)for(let d=-1;d<=1;d+=2-(i%2)){box(d*a*.55,y+.08,a,.035,.05,.012,pat.a);box(d*a*.55,y+.08,-a,.035,.05,.012,pat.a)}
 }
 if(pat.style==='ribbon')ball(0,1.05,.42,.08,pat.a);
};
// Paper lanterns on the Frozen Lake (wooden base and cap around a warm glow), all in one mesh for world.setProp.
export const lanterns=spots=>({box,ball})=>{for(const {x,z} of spots){box(x,.02,z,.3,.1,.3,'#6b4a35');box(x,.12,z,.25,.44,.25,'#ffd27a');box(x,.56,z,.3,.08,.3,'#6b4a35');ball(x,.72,z,.06,'#ffe9b0')}};
// Lantern `spot` floats on rings across the Frozen Lake (centre 36,-10; radii 9 by 6.5), 20 to a ring.
export function lanternSpot(spot){
 let ring=Math.floor(spot/20)%4,i=spot%20,r=.8-ring*.18,a=i/20*Math.PI*2+ring*.4+Math.floor(spot/80)*.08;
 return {x:36+Math.cos(a)*9*r,z:-10+Math.sin(a)*6.5*r};
}
// Named star `i` hangs 70 m out, spread around the horizon by the golden angle, 5 to 16 degrees up.
export function starSpot(i){
 let a=i*2.39996,el=(5+(i*7)%12)*Math.PI/180,d=70;
 return {x:Math.sin(a)*Math.cos(el)*d,y:Math.sin(el)*d,z:-6-Math.cos(a)*Math.cos(el)*d};
}
// The world's signs for what the village shows everyone, only for items the feed has live.
export function signsFor(state,live){
 let out=[];
 if(live.has('frostlight-name-a-star'))(state?.stars||[]).forEach((s,i)=>out.push({...starSpot(i),text:'★ '+s.name}));
 if(live.has('frostlight-lantern'))for(const l of state?.lanterns||[])out.push({...lanternSpot(l.spot),y:1.25,text:'🏮 '+l.name,mesh:'lantern'});
 return out;
}
// Gifts this player has not had yet and that are still being handed out.
export function freshGifts(state,live,seen,now=Date.now()){
 if(!live.has('frostlight-gifts-for-everyone'))return [];
 return (state?.gifts||[]).filter(g=>!seen.has(g.id)&&now-g.at<GIFT_WINDOW);
}
// A pass link's product, read from its (signed) payload. The world service checks the signature.
export function passProduct(token){
 try{let p=JSON.parse(atob(String(token).split('.')[0].replace(/-/g,'+').replace(/_/g,'/')));return ITEMS[p.p]?p.p:null}catch{return null}
}
export const when=ms=>{let s=Math.max(0,Math.round(ms/1000));return s<60?s+' s':Math.floor(s/60)+' min '+String(s%60).padStart(2,'0')+' s'};

// The game side: the 🎁 Village items dialog, the wardrobe rows, the signs and gift notes.
const KEY='frostlight-items-v1',SEEN='frostlight-gifts-seen',GIFT='frostlight-gift-until';
const el=(tag,text,cls)=>{let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,fn,cls='m-btn')=>{let b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
export async function mountItems({world,look,setLook,openCloset}){
 let live=liveItems(await loadShop());
 if(!live.size)return null;
 const base=(window.BITDEPTH_VOICE_URL||(['localhost','127.0.0.1'].includes(location.hostname)?'http://127.0.0.1:8767':'https://frostlight-world.fly.dev')).replace(/\/$/,'');
 let saved=load(KEY,[]),passes=saved.filter(x=>live.has(x.p)),status=new Map(),seen=new Set(load(SEEN,[])),giftUntil=+load(GIFT,0)||0,state=null,key='';
 const api=async(path,data={},headers={})=>{
  let r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
  let body=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(body.error||'Something went wrong. Please try again.'),{status:r.status});return body;
 };
 for(const f of ['shop.css?v=1','items.css?v=1']){let css=el('link');css.rel='stylesheet';css.href=new URL(f,import.meta.url).href;document.head.append(css)}
 const say=msg=>world.say(msg);
 const owned=()=>new Set(passes.filter(x=>status.get(x.t)?.ok).map(x=>x.p));
 const allowed=()=>wardrobe({live,owned:owned(),giftUntil});
 function redress(){drawWardrobe();setLook({})}
 // A pass link for one of these items comes back from pass.html as #item= (index.html sends every #pass= there).
 function add(t){let p=passProduct(t);if(!p||!live.has(p))return null;if(!passes.some(x=>x.t===t)){passes.push({t,p});saved.push({t,p});keep(KEY,saved)}return p}
 {
  let h=new URLSearchParams(location.hash.slice(1)),t=h.get('item');
  if(t&&add(t)){h.delete('item');history.replaceState(null,'',location.pathname+location.search+(h.toString()?'#'+h:''));setTimeout(()=>open(),400)}
 }
 async function verify(x){
  try{status.set(x.t,{ok:true,...await api('/pass',{pass:x.t})})}
  catch(e){status.set(x.t,{ok:false,error:e.status===400?'This link has been given away or is not valid.':'The village service is not answering. Try again soon.'})}
 }
 // Each pass is checked until the service has said it is valid once (spending updates it after that):
 // the service allows about 20 calls a minute per address, shared by every route.
 async function verifyAll(){let before=JSON.stringify([...status]);await Promise.all(passes.filter(x=>!status.get(x.t)?.ok).map(verify));redress();if(dlg.open&&JSON.stringify([...status])!==before)drawMine()}
 function onState(d){
  state=d;let list=signsFor(d,live);setSigns(list);
  let lit=list.filter(s=>s.mesh==='lantern'),key=lit.map(s=>s.x+','+s.z).join(' ');
  if(key!==litKey){litKey=key;world.setProp('lanterns',lanterns(lit))}
  for(const g of freshGifts(d,live,seen)){
   seen.add(g.id);giftUntil=Math.max(giftUntil,g.at+GIFT_MS);
   world.burst(world.position.x,world.position.z,[1,.76,.37],40);
   say('🎁 '+g.by+' sent everyone a gift: the Gift Wrap sweater for 24 hours. Wear it in Character.');
   if(!look().pattern)setLook({pattern:'giftwrap'});
  }
  keep(SEEN,[...seen].slice(-100));keep(GIFT,giftUntil);drawWardrobe();
  if(dlg.open)drawVillage();
 }
 // The signs (named stars, lantern names) follow the camera from world.screen(), writing a transform only when they move.
 let signs=[],signed='',raf=0,litKey='';
 function setSigns(list){
  let sig=JSON.stringify(list);if(sig===signed)return;signed=sig;
  for(const s of signs)s.el.remove();
  signs=list.map(s=>{let e=el('span',s.text,'marker sign off');e.setAttribute('aria-hidden','true');document.getElementById('markers')?.append(e);return {...s,el:e,hidden:true,t:''}});
  if(signs.length&&!raf)raf=requestAnimationFrame(place);
 }
 function place(){
  raf=0;if(!signs.length)return;
  for(const s of signs){
   let v=world.screen(s.x,s.y,s.z),k=v?Math.max(.7,Math.min(1,10/v.d)):1,bw=(s.w||=s.el.offsetWidth||s.text.length*7+16)*k/2+4;
   let hide=!v||!(v.d>1&&v.x>bw&&v.x<v.w-bw&&v.y>56&&v.y<v.h-20);
   if(hide!==s.hidden){s.el.classList.toggle('off',hide);s.hidden=hide}
   if(!hide){let t='translate3d('+v.x.toFixed(1)+'px,'+v.y.toFixed(1)+'px,0) translate(-50%,-100%) scale('+k.toFixed(2)+')';if(t!==s.t)s.el.style.transform=s.t=t}
  }
  raf=requestAnimationFrame(place);
 }
 // The village check-in, every 15 seconds while the tab is visible (README "Village live").
 async function checkIn(){
  if(document.hidden)return;
  try{let d=await api('/world-stats',{},key?{Authorization:'Bearer '+key}:{});key=d.key;onState(d)}catch{}
 }
 checkIn();setInterval(checkIn,15000);
 setInterval(()=>{if(giftUntil&&giftUntil<=Date.now()){giftUntil=0;keep(GIFT,0);redress()}},60e3);

 // The wardrobe rows in Character, only with something to choose.
 let drawn='';
 function drawWardrobe(){
  let pal=document.getElementById('palette'),a=allowed(),sig=JSON.stringify(a);if(!pal||sig===drawn)return;
  drawn=sig;pal.querySelectorAll('.item-row').forEach(n=>n.remove());
  for(const [part,label,list,table,none] of [['pattern','Sweater',a.patterns,PATTERNS,'Plain'],['sled','Sled',a.sleds,SLEDS,'Classic']]){
   if(!list.length)continue;
   let row=el('fieldset',null,'item-row');row.append(el('legend',label));
   for(const k of ['',...list]){
    let b=btn(k?table[k].name:none,()=>setLook({[part]:k||undefined}),'item-choice');
    b.dataset.part=part;b.value=k;b.setAttribute('aria-pressed',String((look()[part]||'')===k));row.append(b);
   }
   pal.append(row);
  }
 }

 // The dialog: your items and what to do with them, what the village shows, and the items for sale.
 const dlg=el('dialog',null,'market village-items');dlg.setAttribute('aria-labelledby','itemsTitle');
 let head=el('div',null,'m-head'),titles=el('div');titles.append(el('p','FROSTLIGHT VILLAGE','m-eyebrow'),el('h2','Village items'));titles.lastChild.id='itemsTitle';
 let close=btn('×',()=>dlg.close(),'m-close');close.setAttribute('aria-label','Close village items');head.append(titles,close);
 const mine=el('section'),village=el('section'),shelf=el('section');
 dlg.append(head,el('p','Small extras for the village, each with a fixed price and exactly what it does. Everything else in Frostlight stays free.','m-note'),mine,village,shelf);
 dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
 document.body.append(dlg);
 function field(label,max=24){let l=el('label',label,'item-field'),i=el('input');i.maxLength=max;i.autocomplete='off';l.append(i);return [l,i]}
 function action(x,s,row){
  let it=ITEMS[x.p],box=el('div',null,'item-act'),out=el('p',null,'m-status');out.setAttribute('role','status');
  // Spending updates this row in place, so what was typed elsewhere in the dialog stays.
  const spend=async(data,go,done)=>{go.disabled=true;try{let r=await api('/item',{pass:x.t,...data});s=Object.assign(status.get(x.t),{remaining:r.remaining});onState(r);out.textContent=done(r);row.querySelector('.item-left').textContent=left(s);go.disabled=!r.remaining}catch(e){out.textContent=e.message;go.disabled=false}};
  if(it.use==='star'||it.use==='lantern'){
   let [l,name]=field(it.use==='star'?'The star’s name':'The name on the lantern');
   let go=btn(it.use==='star'?'Name the star':'Light the lantern',()=>{if(!name.value.trim()){out.textContent='Type a name first.';return}
    spend({name:name.value},go,r=>it.use==='star'?'★ '+name.value.trim()+' shines in the sky until '+new Date(r.until).toLocaleDateString(undefined,{month:'long',day:'numeric'})+'.':'🏮 Your lantern floats on the Frozen Lake until January 6.')},'m-btn m-go');
   box.append(l,go);
  }else if(it.use==='gift'){
   let [l,name]=field('Your name on the note (optional)');
   let go=btn('Send gifts to everyone',()=>spend({name:name.value},go,()=>'🎁 Everyone in the village gets the Gift Wrap sweater. Thank you!'),'m-btn m-go');
   box.append(l,go);
  }else if(it.use==='song'){
   let pick=el('fieldset',null,'m-options'),song='house';pick.append(el('legend','Song'));
   for(const [k,v] of Object.entries(SONGS)){let lb=el('label'),r=el('input');r.type='radio';r.name='item-song-'+x.t.slice(-8);r.checked=k===song;r.onchange=()=>song=k;lb.append(r,' '+v);pick.append(lb)}
   let [l,name]=field('Your name on the stage board (optional)');
   let go=btn('Request it',()=>spend({genre:song,name:name.value},go,r=>'♫ '+SONGS[song]+' plays on the Party stage at '+new Date(r.startsAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit',second:'2-digit'})+', in '+when(r.startsAt-Date.now())+'.'),'m-btn m-go');
   box.append(pick,l,go);
  }else box.append(btn('Choose them in Character',()=>{dlg.close();openCloset()},'m-btn m-go'));
  box.append(out);row.append(box);
 }
 const left=s=>!s?'Checking…':!s.ok?s.error:s.unlocked?'Yours to keep on this device':s.remaining?s.remaining+' left to use':'All used. Thank you!';
 function drawMine(){
  mine.replaceChildren();if(!passes.length)return;
  mine.append(el('h3','Your items'));
  for(const x of passes){
   let s=status.get(x.t),it=ITEMS[x.p],row=el('article',null,'m-item item-mine');
   row.append(el('h4',it.icon+' '+it.name));
   row.append(el('p',left(s),'m-fine item-left'));
   if(s?.ok&&(s.unlocked||s.remaining))action(x,s,row);
   mine.append(row);
  }
 }
 function drawVillage(){
  village.replaceChildren();
  let stars=live.has('frostlight-name-a-star')?state?.stars||[]:[],lanterns=live.has('frostlight-lantern')?state?.lanterns||[]:[];
  if(!stars.length&&!lanterns.length)return;
  village.append(el('h3','In the village now'));
  if(stars.length)village.append(el('p','★ Named stars: '+stars.map(s=>s.name).join(', '),'m-fine'));
  if(lanterns.length)village.append(el('p','🏮 Lanterns on the lake: '+lanterns.map(s=>s.name).join(', '),'m-fine'));
 }
 function drawShelf(){
  shelf.replaceChildren(el('h3','Get an item'));
  let grid=el('div',null,'m-stalls');
  for(const [h,item] of live){
   let stall=el('button',null,'m-stall');stall.type='button';stall.onclick=()=>{dlg.close();openMarket(h)};
   stall.append(el('strong',ITEMS[h].icon+' '+ITEMS[h].name),el('span',dollars(priceOf(item).pay),'m-price'),el('span',item.gets,'m-gets'),el('span',item.lasts+' · '+item.seen,'m-gets'));
   grid.append(stall);
  }
  shelf.append(grid,el('p','Buying always needs a grown-up and opens the Bitdepth shop in a new tab. After checkout, the thank-you page has a link that brings the item here.','m-fine'));
  let red=el('details',null,'redeem'),[l,inp]=field('Pass link',600);red.append(el('summary','Have a pass link? Add it here'),l);
  red.append(btn('Add',async()=>{let m=/(?:pass|item)=([A-Za-z0-9_\-.]+)/.exec(inp.value)||[0,inp.value.trim()];if(!add(m[1])){inp.setCustomValidity('That is not a link for one of these items.');inp.reportValidity();return}inp.setCustomValidity('');inp.value='';await verifyAll()}));
  shelf.append(red);
 }
 function draw(){drawMine();drawVillage();drawShelf()}
 function open(){draw();if(!dlg.open)dlg.showModal();verifyAll()}
 let hud=document.querySelector('.hud-actions'),b=el('button','🎁  Village items');b.id='villageItems';b.setAttribute('aria-haspopup','dialog');b.onclick=open;hud?.append(b);
 if(passes.length)verifyAll();
 return {open,get live(){return live},look:l=>resolveLook(l,allowed())};
}
