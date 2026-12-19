// Frostlight passes: village shop, paid weather, the Frozen Lake expansion, Voice Pass, gifting and Santa's sack.
// Passes are signed links issued on the Shopify thank-you page (bitdepth.audio/holiday/#pass=...).
const world=document.querySelector('.world');
const base=(window.BITDEPTH_VOICE_URL||(['localhost','127.0.0.1'].includes(location.hostname)?'http://127.0.0.1:8767':'')).replace(/\/$/,'');
const SHOP='https://shop.bitdepth.audio';
const ITEMS={
 'frostlight-weather':{icon:'❄',name:'Weather Change',price:'0.99',blurb:'Change the sky for everyone in the village for 10 minutes. Your name appears in the sky.'},
 'frostlight-expansion':{icon:'⛸',name:'Frozen Lake',price:'2.99',blurb:'Unlock the Frozen Lake district forever: ice rink, lighthouse, skaters and fireworks. Every unlock fills the community meter.'},
 'frostlight-voice':{icon:'🎙',name:'Voice Pass',price:'0.99',blurb:'7 days of 1:1 voice calls with adults who accept. Receiving calls is always free.'}};
const WEATHER={blizzard:['🌨','Blizzard','Whiteout snow and howling wind'],starry:['✨','Starry night','Clear skies and a sea of stars'],aurora:['🌌','Aurora storm','The northern lights blaze overhead'],golden:['🌅','Golden hour','Warm sunset light over the snow']};
const KEY='frostlight-passes-v1';
const $q=(s,r=document)=>r.querySelector(s);
const el=(tag,text,cls)=>{let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,fn,cls='panel-btn')=>{let b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
const read=()=>{try{let v=JSON.parse(localStorage.getItem(KEY));return Array.isArray(v)?v:[]}catch{return []}};
const write=()=>{try{localStorage.setItem(KEY,JSON.stringify(passes))}catch{}};
const decode=t=>{try{let p=JSON.parse(atob(t.split('.')[0].replace(/-/g,'+').replace(/_/g,'/')));return ITEMS[p.p]?p:null}catch{return null}};
const toast=msg=>{let t=document.getElementById('toast');if(!t)return;t.textContent=msg;t.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display='none',3200)};
let passes=read(),status=new Map(),worldData=null,gw=()=>window.frostlightWorld;

async function api(path,data={}){
 if(!base)throw Error('The village service is not connected yet.');
 let r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
 let body=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(body.error||'Something went wrong. Please try again.'),{status:r.status,body});return body;
}
function addPass(t,from){
 let p=decode(t);if(!p)return null;
 if(!passes.some(x=>x.t===t)){passes.push({t,p:p.p,at:Date.now(),from});write()}
 return p;
}
// Capture a pass link: #pass=TOKEN (other hash params such as shared wish lists are preserved).
{
 let h=new URLSearchParams(location.hash.slice(1)),t=h.get('pass');
 if(t){let p=addPass(t,'link');h.delete('pass');history.replaceState(null,'',location.pathname+location.search+(h.toString()?'#'+h:''));
  if(p)setTimeout(()=>{toast(ITEMS[p.p].icon+' '+ITEMS[p.p].name+' added to your village');openShop(p.p)},600)}
}
async function verify(entry){
 try{let s=await api('/pass',{pass:entry.t});status.set(entry.t,{ok:true,...s});if(s.community)onWorld(s)}
 catch(e){status.set(entry.t,{ok:false,error:e.status===400?'This link has been given away or is not valid.':e.message})}
}
async function verifyAll(){await Promise.all(passes.map(verify));applyUnlocks();renderShop()}
function ok(product){return passes.filter(x=>x.p===product&&status.get(x.t)?.ok)}
function applyUnlocks(){
 let mine=ok('frostlight-expansion').length>0,all=!!worldData?.community?.unlocked;
 gw()?.setExpanded(mine||all);
}
window.frostlightPasses={voice:()=>ok('frostlight-voice').find(x=>status.get(x.t).active)?.t||null,open:k=>openShop(k)};

// Live weather banner.
const banner=el('div',null,'weather-banner');banner.setAttribute('role','status');banner.hidden=true;world.append(banner);
function onWorld(d){
 worldData={...worldData,...d};
 let w=worldData.weather;gw()?.setWeather(w&&w.endsAt>Date.now()?w.kind:'clear');
 applyUnlocks();drawBanner();if(shop.open)renderMeter();
}
function drawBanner(){
 let w=worldData?.weather;if(!w||w.endsAt<=Date.now()){banner.hidden=true;return}
 let left=Math.max(0,Math.round((w.endsAt-Date.now())/1000)),info=WEATHER[w.kind]||['✦',w.kind];
 banner.hidden=false;banner.replaceChildren(el('span',info[0]+' '+info[1],'wb-kind'),el('span','gift from '+w.by,'wb-by'),el('span',Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),'wb-time'));
}
setInterval(drawBanner,1000);
window.addEventListener('frostlight-world',e=>onWorld(e.detail));

// Shop dialog.
const shop=el('dialog',null,'world-stats-dialog shop-dialog');shop.setAttribute('aria-labelledby','shopTitle');
shop.innerHTML='<div class="dialog-head"><div><p class="eyebrow">FROSTLIGHT VILLAGE</p><h2 id="shopTitle">Village shop</h2></div><button class="stats-close" aria-label="Close village shop">×</button></div><div class="shop-body"></div>';
document.body.append(shop);$q('.stats-close',shop).onclick=()=>shop.close();
shop.addEventListener('click',e=>{if(e.target===shop)shop.close()});
const open=el('button','✦ Village shop','shop-open');open.setAttribute('aria-haspopup','dialog');open.onclick=()=>openShop();
($q('.hud-actions',world)||world).prepend(open);

function variantFor(handle){return (window.__shopFeed||Promise.reject()).then(f=>{let p=f.products.find(p=>p.handle===handle);let v=p?.variants?.find(v=>v.available!==false);return v?String(v.id):null}).catch(()=>null)}
async function buy(product,mode,who,note){
 let v=await variantFor(product),u;
 if(v){u=new URL(SHOP+'/cart/'+v+':1');if(mode==='gift')u.searchParams.set('note',('Frostlight gift for '+(who||'a friend')+(note?' — '+note:'')).slice(0,300))}
 else u=new URL(SHOP+'/products/'+product);
 window.open(u.href,'_blank','noopener');
}
window.frostlightBuy=(p,mode='self')=>openShop(p.id||p.handle,mode);
function itemCard(key,focusMode){
 let it=ITEMS[key],card=el('article',null,'shop-item'+(focus===key?' focus':''));card.id='shop-'+key;
 let head=el('div',null,'si-head');head.append(el('span',it.icon,'si-icon'),el('h3',it.name),el('span','$'+it.price,'si-price'));
 card.append(head,el('p',it.blurb,'subtle'));
 let row=el('div',null,'si-actions');
 let wish=window.frostlightWish;
 row.append(btn('Buy for me',()=>buy(key,'self'),'panel-btn primary'),btn('🎁 Gift it',()=>giftForm(card,key)));
 if(wish)row.append(btn(wish.has(key)?'♥ On wish list':'♡ Wish for it',e=>{wish.toggle(key);e.target.textContent=wish.has(key)?'♥ On wish list':'♡ Wish for it'}));
 card.append(row);
 if(focusMode==='gift'&&focus===key)setTimeout(()=>giftForm(card,key));
 return card;
}
function giftForm(card,key){
 if($q('.gift-form',card))return;
 let f=el('form',null,'gift-form'),who=el('input'),msg=el('input');who.placeholder='Their name';who.maxLength=40;msg.placeholder='A short message (optional)';msg.maxLength=160;
 let l1=el('label','Gift for','field'),l2=el('label','Message','field');l1.append(who);l2.append(msg);
 f.append(l1,l2,el('p','After checkout, your thank-you page shows their pass link. Send it to them any way you like.','subtle'),btn('Continue to checkout ↗',()=>buy(key,'gift',who.value.trim(),msg.value.trim()),'panel-btn primary'));
 f.onsubmit=e=>e.preventDefault();card.append(f);who.focus();
}
let focus=null;
function renderMeter(){
 let m=$q('.meter',shop);if(!m)return;let c=worldData?.community;
 if(!c){m.replaceChildren(el('p','Community meter connects when the village service is online.','subtle'));return}
 let pct=Math.min(100,Math.round(c.count/c.goal*100)),bar=el('div',null,'meter-bar'),fill=el('i');fill.style.width=pct+'%';bar.append(fill);
 m.replaceChildren(el('p',c.unlocked?'⛸ The Frozen Lake is open for everyone. Thank you!':'⛸ Frozen Lake community unlock: '+c.count+' of '+c.goal+' villagers','meter-label'),bar);
 bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuenow',String(c.count));bar.setAttribute('aria-valuemax',String(c.goal));
}
function renderShop(mode){
 let body=$q('.shop-body',shop);if(!body)return;body.replaceChildren();
 // Your passes.
 let mine=passes.filter(x=>ITEMS[x.p]);
 if(mine.length){
  let sec=el('section',null,'shop-mine');sec.append(el('h3','Your passes'));
  for(let x of mine){
   let s=status.get(x.t),it=ITEMS[x.p],row=el('div',null,'pass-row'+(s&&!s.ok?' spent':''));
   let info=el('div');info.append(el('strong',it.icon+' '+it.name));
   let detail=!s?'Checking…':!s.ok?s.error:x.p==='frostlight-weather'?(s.remaining?s.remaining+' weather change'+(s.remaining>1?'s':'')+' left':'All used. Thank you!'):x.p==='frostlight-voice'?(s.active?'Active until '+new Date(s.until).toLocaleDateString(undefined,{month:'short',day:'numeric'}):'Expired'):'Unlocked forever';
   info.append(el('span',detail,'subtle'));row.append(info);
   let acts=el('div',null,'pass-acts');
   if(s?.ok&&x.p==='frostlight-weather'&&s.remaining)acts.append(btn('Change weather',()=>weatherForm(row,x)));
   if(s?.ok&&x.p==='frostlight-voice'&&s.active)acts.append(btn('Open 1:1 calls',()=>{shop.close();let v=$q('.voice-ui');if(v){v.open=true;let m=$q('#voiceMode');if(m){m.value='direct';m.dispatchEvent(new Event('change'))}}}));
   if(s?.ok&&x.p==='frostlight-expansion')acts.append(btn('Walk to the lake',()=>{shop.close();gw()?.walkTo('lake')}));
   if(s?.ok&&!(x.p==='frostlight-weather'&&!s.remaining)&&!(x.p==='frostlight-voice'&&!s.active))acts.append(btn('Give away',()=>giveForm(row,x)));
   row.append(acts);sec.append(row);
  }
  body.append(sec);
 }
 let meter=el('div',null,'meter');body.append(meter);renderMeter();
 let grid=el('div',null,'shop-grid');for(let k of Object.keys(ITEMS))grid.append(itemCard(k,mode));body.append(grid);
 // Redeem.
 let red=el('details',null,'redeem');red.append(el('summary','Have a pass link? Redeem it'));
 let inp=el('input');inp.placeholder='Paste a bitdepth.audio/holiday/#pass=… link';inp.setAttribute('aria-label','Pass link');
 red.append(inp,btn('Redeem',async()=>{let m=/pass=([A-Za-z0-9_\-.]+)/.exec(inp.value)||[0,inp.value.trim()];let p=addPass(m[1],'redeem');if(!p){toast('That does not look like a Frostlight pass link.');return}let entry=passes.find(x=>x.t===m[1]);await verify(entry);applyUnlocks();renderShop();toast(status.get(entry.t)?.ok?'Pass redeemed!':status.get(entry.t)?.error)}));
 body.append(red);
 body.append(el('p','Payments are handled by Shopify at shop.bitdepth.audio. Weather changes are shared with everyone online, and they queue if another one is already running. Voice calls are adults only, need the other person to accept, and are never recorded.','subtle fine'));
}
function weatherForm(row,x){
 if($q('.weather-form',row))return;
 let f=el('div',null,'weather-form'),name=el('input');name.placeholder='Your name in the sky (optional)';name.maxLength=24;
 try{name.value=JSON.parse(localStorage.getItem('holiday-name'))||''}catch{}
 let l=el('label','Shown as','field');l.append(name);f.append(l);
 let grid=el('div',null,'weather-grid');
 for(let [k,[icon,label,desc]] of Object.entries(WEATHER)){let b=btn('',async()=>{
   grid.querySelectorAll('button').forEach(z=>z.disabled=true);
   try{let r=await api('/weather',{pass:x.t,kind:k,name:name.value});status.set(x.t,{...status.get(x.t),remaining:r.remaining});onWorld(r);shop.close();toast(r.position?icon+' '+label+' is queued (#'+r.position+')':icon+' '+label+' is rolling in for everyone!');renderShop()}
   catch(e){toast(e.message);grid.querySelectorAll('button').forEach(z=>z.disabled=false)}
  },'weather-choice');b.append(el('span',icon,'wc-icon'),el('strong',label),el('span',desc,'subtle'));grid.append(b)}
 f.append(grid);row.after(f);
}
function giveForm(row,x){
 if(row.nextElementSibling?.classList.contains('give-form'))return;
 let f=el('div',null,'give-form');
 let link=location.origin+location.pathname+'#pass='+x.t;
 f.append(el('p','Send this link to a friend, or drop the pass in Santa’s sack for a stranger to find.','subtle'));
 f.append(btn(navigator.share?'Share link':'Copy link',async()=>{try{if(navigator.share)await navigator.share({title:'A Frostlight Village gift',text:'I got you something in Frostlight Village 🎁',url:link});else{await navigator.clipboard.writeText(link);toast('Gift link copied')}}catch{}}),
  btn('🎅 Put in Santa’s sack',async()=>{if(!confirm('Give this pass away to a stranger? Your copy of the link stops working.'))return;try{let r=await api('/sack/give',{pass:x.t});passes=passes.filter(y=>y.t!==x.t);write();onWorld(r);toast('Santa thanks you! Someone will find your gift.');renderShop()}catch(e){toast(e.message)}}));
 row.after(f);
}
function openShop(key,mode){focus=key||null;renderShop(mode);if(!shop.open)shop.showModal();if(key)setTimeout(()=>$q('#shop-'+key,shop)?.scrollIntoView({block:'center',behavior:'smooth'}),60);verifyAll()}

// Santa's sack inside Santa's dialog.
window.addEventListener('frostlight-santa-panel',e=>{
 let root=e.detail,sec=el('div',null,'sack');
 let n=worldData?.sack;
 sec.append(el('h3','🎅 Santa’s sack'),el('p',n?'Kind visitors left '+n+' pass'+(n>1?'es':'')+' for strangers. Take one, and leave some for others.':'Kind visitors leave passes here for strangers to find.','subtle'));
 sec.append(btn('Reach into the sack',async()=>{try{let r=await api('/sack/claim');addPass(r.pass,'sack');onWorld(r);toast('You found a '+(ITEMS[decode(r.pass)?.p]?.name||'gift')+'!');document.getElementById('panel')?.close();openShop(decode(r.pass)?.p)}catch(err){toast(err.message)}}),btn('Give a pass',()=>{document.getElementById('panel')?.close();openShop()}));
 root.append(sec);
});
window.addEventListener('frostlight-shop',e=>openShop(e.detail?.key,e.detail?.mode));
if(passes.length)verifyAll();
