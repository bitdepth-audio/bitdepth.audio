import {createWorld} from './world.js';
const $=id=>document.getElementById(id);
let audioCtx,node,gain,products=[],wish=[],shared=null,watch=null,origin=null,world,toastTimer;
const notify=msg=>{let e=$('toast');e.textContent=msg;e.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.style.display='none',2600)};
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
const save=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{}};
wish=read('holiday-wishes',[]);
function spark(){node?.port.postMessage({spark:true})}
function panel(title,tag){$('panelTitle').textContent=title;$('panelEyebrow').textContent=tag;$('panelBody').replaceChildren();if(!$('panel').open)$('panel').showModal();return $('panelBody')}
function el(tag,text,cls){let e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function button(text,fn,cls='panel-btn'){let b=el('button',text,cls);b.onclick=fn;return b}
$('close').onclick=()=>$('panel').close();
$('panel').addEventListener('click',e=>{if(e.target===$('panel')){let r=$('panel').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('panel').close()}});
function count(){$('count').textContent=wish.length}
function toggle(id){wish=wish.includes(id)?wish.filter(x=>x!==id):[...wish,id];save('holiday-wishes',wish);count();spark();notify(wish.includes(id)?'Added to your wish list':'Removed from your wish list')}
function card(p,root,refresh){let c=el('article',undefined,'product');c.append(el('div',p.type.toUpperCase(),'type'),el('h3',p.name),el('p',p.description),el('div','$'+p.price,'price'));
 c.append(button(wish.includes(p.id)?'♥ Wished':'♡ Wish',()=>{toggle(p.id);refresh()},'product-btn'),button('Gift / buy',()=>checkout(p),'product-btn'));root.append(c)}
function listing(list,title,tag,extra){let root=panel(title,tag);if(extra)extra(root);if(!list.length){root.append(el('p','No gifts yet. Explore the market to add a wish.','subtle'));return}let grid=el('div',undefined,'products');root.append(grid);for(let p of list)card(p,grid,()=>listing(list.filter(q=>q),title,tag,extra))}
function makeGift(occasion='Winter magic'){
 if($('panel').open)$('panel').close();
 window.dispatchEvent(new CustomEvent('make-free-gift',{detail:occasion}));
}
function market(){
 let root=panel('Free holiday gifts','GIVE SOMEONE A MOMENT');
 root.append(el('p','Make a personal art and sound gift, save the artwork or share a link for free.','subtle'),
  button('Make a free gift ↗',()=>makeGift()),button('Gift ideas',()=>{$('panel').close();document.querySelector('#gift-guide').scrollIntoView({behavior:'smooth'})}),
  el('p','Optional Bitdepth products are available in the shop catalog below.','subtle'),
  button('✦ Village shop: weather, Frozen Lake, Voice Pass',()=>{$('panel').close();window.frostlightPasses?.open()}),
  button('Browse optional shop catalog',()=>listing(products,'Bitdepth shop catalog','OPTIONAL SHOPPING')));
}
function wishes(){listing(products.filter(p=>wish.includes(p.id)),'Your wish list','PERSONAL COLLECTION',root=>{
 let name=el('input');name.placeholder='Your display name';name.maxLength=40;name.value=read('holiday-name','');
 let label=el('label','Name on shared list','field');label.append(name);root.append(label);
 let share=button('Share wish list ↗',async()=>{save('holiday-name',name.value);let u=new URL(location.href);u.search='';u.hash=new URLSearchParams({name:name.value||'A wanderer',w:wish.join(',')}).toString();try{await navigator.clipboard.writeText(u.href);notify('Wish list link copied')}catch{let a=el('a','Open share link');a.href=u.href;root.append(a)}});share.disabled=!wish.length;root.append(share);
 })}
function checkout(p){if(p.type==='frostlight'){$('panel').close();window.frostlightBuy?.(p);return}let root=panel('Send a gift','SHOPIFY CHECKOUT');root.append(el('p',p.name+' · $'+p.price,'subtle'));
 let mode=el('select');for(let [v,t] of [['self','For myself'],['gift','For someone else']]){let o=el('option',t);o.value=v;mode.append(o)}
 let l=el('label','Purchase for','field');l.append(mode);root.append(l);
 let fields=el('div');root.append(fields);
 let email=el('input');email.type='email';email.placeholder='recipient@example.com';let note=el('textarea');note.placeholder='A holiday message';note.maxLength=300;
 for(let [t,e] of [['Recipient email',email],['Gift message (optional)',note]]){let l=el('label',t,'field');l.append(e);fields.append(l)}
 fields.hidden=true;mode.onchange=()=>fields.hidden=mode.value!=='gift';
 root.append(el('p','Checkout opens at Bitdepth Shop. Gift details are included in the order note for the shop to fulfill.','subtle'));
 root.append(button('Continue to Shopify ↗',()=>{if(mode.value==='gift'&&(!email.value||!email.reportValidity()))return;
 let u=new URL('https://shop.bitdepth.audio/cart/'+p.id+':1');if(mode.value==='gift'){u.searchParams.set('note','Holiday gift for '+email.value+(note.value?' — '+note.value:''))}
 location.href=u.href}));
}
$('market').onclick=$('marketNav').onclick=market;$('wishNav').onclick=wishes;count();
window.frostlightWish={has:id=>wish.includes(id),toggle};
function interact(kind){if(kind==='bells'||kind==='computer'){window.dispatchEvent(new CustomEvent('open-sound-station',{detail:kind}));return}spark();if(kind==='hall'||kind==='studio'){let root=panel(kind==='hall'?'Christmas Music Hall':'Holiday Recording Studio','MUSIC WORLD');root.append(el('p',kind==='hall'?'Gather for a holiday carol. Start the music and sing along together.':'Play a live Bloom instrument or start the holiday soundtrack.','subtle'));root.append(el('p',kind==='hall'?'Dashing through the snow, in a one horse open sleigh…':'Create a melody with a MIDI keyboard.','subtle'),button('♫ Sing a carol',()=>window.dispatchEvent(new Event('open-carol'))),button('▶ Play music',()=>$('audio').click()),button('MIDI controls',()=>{ $('panel').close();let m=document.querySelector('.midi-panel');if(m)m.open=true }));return}if(kind==='santa'||kind==='snow'||kind==='gift'){
 let title=kind==='santa'?'Santa has a gift for you':kind==='snow'?'Snow friend’s gift studio':'You found a holiday gift';
 let root=panel(title,'FREE HOLIDAY GIFT');
 root.append(el('p','Create a free art and sound card for someone. Share the link or save the artwork.','subtle'),
  button('Make a free gift ↗',()=>makeGift(kind==='santa'?'Winter magic':'Family celebration')),
  button('Sing a carol',()=>window.dispatchEvent(new Event('open-carol'))));
 if(kind==='santa'){
  root.append(button('⭐ Put a free star in Santa’s bag',()=>{
   let stars=read('frostlight-santa-stars',0)+1;save('frostlight-santa-stars',stars);
   notify('Santa’s bag has '+stars+' stars');spark();
  }));
  let support=el('a','Optional $0.99 support for Bitdepth Audio ↗','panel-btn');
  support.href='https://shop.bitdepth.audio/products/frostlight-community-support';
  support.target='_blank';support.rel='noopener noreferrer';root.append(support);
  window.dispatchEvent(new CustomEvent('frostlight-santa-panel',{detail:root}));
 }
}else if(kind==='lodge')market();
else if(kind==='lake-locked')window.dispatchEvent(new CustomEvent('frostlight-shop',{detail:{key:'frostlight-expansion'}}));
else if(kind==='lake'||kind==='lighthouse'){let root=panel(kind==='lake'?'The Frozen Lake':'Frostlight Lighthouse','FROZEN LAKE DISTRICT');root.append(el('p',kind==='lake'?'Skaters glide under the fireworks. Thanks to everyone who helped open the lake.':'The lighthouse lamp guides wanderers home across the ice.','subtle'),button('❄ Change the weather',()=>{$('panel').close();window.frostlightPasses?.open('frostlight-weather')}),button('🎁 Gift the lake to a friend',()=>{$('panel').close();window.dispatchEvent(new CustomEvent('frostlight-shop',{detail:{key:'frostlight-expansion',mode:'gift'}}))}))}
}

world=createWorld($('scene'),$('markers'),interact);window.frostlightWorld=world;
async function loadCatalog(){
 try{let r=await fetch('./catalog.json');if(r.ok)products=await r.json()}catch{}
 let hash=new URLSearchParams(location.hash.slice(1));if(hash.has('w')){shared={name:hash.get('name')||'A wanderer',ids:hash.get('w').split(',')};listing(products.filter(p=>shared.ids.includes(p.id)),shared.name+'’s wish list','SHARED HOLIDAY WISHES')}
 // The public Shopify feed can be unavailable or blocked by browser CORS.
 try{let data=await (window.__shopFeed||=fetch('https://shop.bitdepth.audio/products.json?limit=250',{signal:AbortSignal.timeout(5000)}).then(r=>r.ok?r.json():Promise.reject(r.status)));
 if(!Array.isArray(data.products))return;
 let live=new Map(data.products.flatMap(p=>(p.variants||[]).map(v=>[String(v.id),v])));
 products=products.filter(p=>!live.has(p.id)||live.get(p.id).available!==false).map(p=>live.has(p.id)?{...p,price:Number(live.get(p.id).price).toFixed(2)}:p);
 }catch{}

}
loadCatalog();
$('gps').onclick=()=>{
 if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null;origin=null;world.setGPS(false);$('gps').textContent='Enable location ↗';$('mode').textContent='Explore mode';$('gpsStatus').textContent='Location stopped. Walk with keys or enable GPS.';return}
 if(!navigator.geolocation){notify('Geolocation is unavailable');return}
 $('gpsStatus').textContent='Requesting location permission…';
 watch=navigator.geolocation.watchPosition(pos=>{
  let {latitude,longitude,accuracy}=pos.coords;if(!origin)origin={latitude,longitude};
  let dx=(longitude-origin.longitude)*111320*Math.cos(origin.latitude*Math.PI/180),dz=-(latitude-origin.latitude)*110540;
  if(Math.hypot(dx,dz)>20){origin={latitude,longitude};dx=0;dz=0}
  world.setGPS(true);world.setPosition(dx,dz);$('mode').textContent='GPS world';$('gps').textContent='Stop location';$('gpsStatus').textContent='Location active · accuracy ±'+Math.round(accuracy)+' m. Coordinates stay in this browser.';
 },err=>{if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;world.setGPS(false);$('gpsStatus').textContent='Location unavailable. Keyboard and touch still work.';notify('Location permission unavailable')},{enableHighAccuracy:true,maximumAge:3000,timeout:12000});
};
let playing=false,scene=[17,0],audioReady;
window.addEventListener('bloom-scene',e=>{scene=e.detail;node?.port.postMessage({scene})});
async function ensureBloom(){
 if(audioReady)return audioReady;
 audioReady=initBloom().catch(e=>{audioReady=null;throw e});return audioReady;
}
async function initBloom(){
 if(audioCtx&&audioCtx.state==='suspended')await audioCtx.resume();
 if(node)return node;
 audioCtx=new AudioContext();
 let [module]=await Promise.all([WebAssembly.compileStreaming(fetch('./bloom-mini.wasm')),audioCtx.audioWorklet.addModule('./bloom-worklet.js')]);
 node=new AudioWorkletNode(audioCtx,'bloom-mini',{numberOfOutputs:1,outputChannelCount:[2],processorOptions:{module}});
 gain=audioCtx.createGain();gain.gain.value=Number($('volume').value)/100;node.connect(gain).connect(audioCtx.destination);
 node.port.postMessage({music:playing?1:0,scene});$('volumeWrap').hidden=false;return node;
}
window.addEventListener('bloom-midi',async e=>{try{let n=await ensureBloom();n.port.postMessage({midi:e.detail})}catch{notify('Bloom audio could not start')}});
$('audio').onclick=async()=>{try{playing=!playing;let n=await ensureBloom();n.port.postMessage({music:playing?1:0});
 $('audio').textContent=playing?'Ⅱ  Pause soundtrack':'▶  Play soundtrack';$('audioStatus').textContent=playing?'Live synthesis · Bloom Mini WASM':'Soundtrack paused.';
}catch{playing=false;audioCtx=null;node=null;audioReady=null;notify('Audio could not start in this browser')}};
$('volume').oninput=()=>{if(gain)gain.gain.value=Number($('volume').value)/100};
