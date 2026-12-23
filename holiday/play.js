import {createWorld} from './world.js?v=ride1';
import {walletState,transact,rewards,styles} from './snowflakes.js';
import {mountFestival} from './festival/stages.js?v=10';
import {watchSeason,fireworkGain} from './season.js?v=1';
import {store} from './store.js';
const $=id=>document.getElementById(id);
// The Market loads on first use, so it stays out of the first load (perf-budget.json).
const openMarket=(...a)=>import('./shop.js?v=1').then(m=>m.openMarket(...a)).catch(e=>console.error(e));
const world=createWorld($('scene'),$('markers'),interact,true);window.frostlightWorld=world;
const hud=document.querySelector('.hud-actions');
function action(id,label,run){
 const b=document.createElement('button');
 b.id=id;b.textContent=label;b.onclick=run;hud.append(b);return b;
}
const skies={clear:'Snow',aurora:'Aurora',golden:'Sunset',starry:'Stars',blizzard:'Blizzard'};
const weather=action('sky','',()=>{
 const keys=Object.keys(skies);
 sky(keys[(keys.indexOf(document.querySelector('.world').dataset.weather)+1)%keys.length]);
});
function sky(key){
 world.setWeather(key);weather.textContent='✧  '+skies[key];
 weather.setAttribute('aria-label','Change sky · '+skies[key]);
}
sky('aurora');
action('market','🛍  Market',()=>openMarket());
action('travel','⛸  Frozen Lake',()=>{
 const near=world.position.x>24;
 world.setPosition(near?0:36,near?6:1);
 world.setOverview(true);
 world.say(near?'Town square':'Frozen Lake · Skaters under the northern lights');
});
window.addEventListener('holiday-position',e=>{
 const label=e.detail.x>24?'⌂  Village':'⛸  Frozen Lake';
 if($('travel').textContent!==label)$('travel').textContent=label;
});
const song=document.createElement('audio');
song.loop=true;song.preload='none';song.src='audio/light-on-the-lake.mp3';song.volume=.65;
let muted=false,first=true,ctx;
const music=action('tune','♫  Music',()=>{
 first=false;
 if(!song.paused){song.pause();muted=true}
 else play();
});
music.title='Light on the Lake · New Life with AI vocals using Ryan Bahan’s voice';
function play(){
 if($('fest').open)return;
 muted=false;
 song.play().catch(()=>{if(song.paused)music.textContent='♫  Play music'});
}
song.onplaying=()=>{music.textContent='Ⅱ  Light on the Lake';music.setAttribute('aria-label','Pause music')};
song.onpause=()=>{music.textContent='♫  Music';music.setAttribute('aria-label','Play music')};
function wake(e){
 if(!first||document.querySelector('.riding')||e.target.closest('button,dialog')||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.type==='keydown'&&!/^(w|a|s|d|e|arrow(up|left|right|down))$/i.test(e.key))return;
 first=false;play();
}
window.addEventListener('keydown',wake);
$('scene').addEventListener('pointerdown',wake);
function ring(notes){
 if(muted||!window.AudioContext)return;
 try{
  ctx??=new AudioContext();ctx.resume().catch(()=>{});
  notes.forEach((hz,i)=>{
   const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.16;
   o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.08,t+.012);
   g.gain.exponentialRampToValueAtTime(.0001,t+1.4);o.connect(g).connect(ctx.destination);
   o.start(t);o.stop(t+1.5);
  });
 }catch{}
}
let celebrate=false;
window.addEventListener('frostlight-quest',()=>{if(document.querySelectorAll('[data-quest].done').length===3)celebrate=true});
function interact(kind){
 if(['party','meditate','pray'].includes(kind)){festival.open(kind);return}
 if(kind==='market'){openMarket();return}
 const scenes={
  gift:['A handful of starlight spills over the rooftops.','starry'],
  snow:['The snowman shakes up a blizzard.','blizzard'],
  santa:['Santa lights the sky over the village.','aurora'],
  lodge:['Warm light spills out of the lodge.','golden'],
  lighthouse:['The lighthouse beams through the snowfall.','clear'],
  bells:['Four notes ring across the square.'],
  lake:['Fireworks over the ice.','starry'],
  studio:['Studio · Light on the Lake · AI vocals in Ryan Bahan’s voice'],
  computer:['Now playing · Light on the Lake'],
  hall:['Music Hall · Light on the Lake · AI vocals in Ryan Bahan’s voice']
 };
 const [msg,preset]=scenes[kind]||['Frostlight Village'];
 if(['studio','hall','computer'].includes(kind)){first=false;play()}
 else if(first){first=false;play()}
 if(celebrate){
  sky('aurora');ring([587,740,880,1109,1319,1760]);
  world.say('✦ All three quests complete · The northern lights are dancing!');
  celebrate=false;
 }else{
  if(preset)sky(preset);
  if(kind==='bells'||preset)ring(kind==='bells'?[587,740,880,1175]:[880,1175]);
  world.say(msg);
 }
}

// A trade runs again on the stored ledger inside the store's write, so two tabs can't spend one snowflake twice.
const saveKey='frostlight-snowflakes-v1',temporary=store.mode==='memory';
let wallet=walletState(store.get(saveKey,null));
function trade(op,id){
 const previous=wallet;
 wallet=walletState(store.update(saveKey,s=>{const w=transact(s,op,id);return {ledger:w.ledger,wearing:w.wearing}},{now:true}));
 if(op==='reward'&&wallet.balance>previous.balance)world.say((wallet.earned.length===3?'All three quests complete ✦':rewards[id])+' · +1 ❄');
 if(op==='trade'&&wallet.balance<previous.balance)$('receipt').textContent=styles[id]+' equipped · −1 ❄';
 if(op==='wear')$('receipt').textContent=id?styles[id]+' equipped':'Accessory removed';
 showWallet();dress();
}
function showWallet(){
 $('balance').textContent=wallet.balance+' ❄';
 $('wardrobe').textContent='Character'+(wallet.balance?' · '+wallet.balance+' ❄':'');
 $('ledger').replaceChildren();
 for(const id of wallet.ledger.slice().reverse()){
  const item=document.createElement('li');
  item.textContent=Object.hasOwn(rewards,id)?rewards[id]+'   +1 ❄':styles[id]+'   −1 ❄';
  $('ledger').append(item);
 }
 if(!wallet.ledger.length)$('ledger').textContent='No trades or rewards yet.';
 $('goods').replaceChildren();
 for(const [key,name] of Object.entries(styles)){
  const row=document.createElement('div'),b=document.createElement('button');
  const owned=wallet.owned.includes(key),wearing=wallet.wearing===key;
  row.textContent=name;
  b.textContent=wearing?'Remove':owned?'Equip':'Trade 1 ❄';
  b.disabled=!owned&&wallet.balance<1;
  b.setAttribute('aria-label',b.textContent+' · '+name);
  b.onclick=()=>trade(owned?'wear':'trade',wearing?'':key);
  row.append(b);$('goods').append(row);
 }
 if(temporary)$('receipt').textContent='Wallet available for this session only.';
}
store.on(saveKey,v=>{wallet=walletState(v);showWallet();dress()});
window.addEventListener('frostlight-quest',e=>trade('reward',e.detail));
showWallet();
const wardrobe={
 coat:['Coat',['Spruce','#338c80'],['Cranberry','#c44654'],['Cobalt','#526dbd'],['Honey','#d28a30'],['Plum','#9c537e']],
 hat:['Hat',['Berry','#d24150'],['Snow','#e4eee6'],['Ocean','#35749c'],['Pine','#287663'],['Night','#383956']],
 scarf:['Scarf',['Amber','#ffc25e'],['Mint','#89e4cf'],['Sky','#83bfea'],['Rose','#ff889a'],['Cream','#f7efd9']],
 skin:['Skin',['Sand','#f0bc91'],['Umber','#673f31'],['Bronze','#9d6043'],['Caramel','#cd8f60'],['Peach','#ffe0bf']]
};
let look=store.get('frostlight-look',{}),items=null;
function dress(){
 for(const key of Object.keys(wardrobe))$('portrait').style.setProperty('--'+key,look[key]);
 for(const b of $('palette').querySelectorAll('button'))b.setAttribute('aria-pressed',String(look[b.dataset.part]===b.value));
 $('extras').setAttribute('data-style',wallet.wearing);
 world.dress(items?.look({...look,accessory:wallet.wearing})||{...look,accessory:wallet.wearing});
 store.set('frostlight-look',{...look});if(store.mode==='memory')$('saveNote').textContent='Your outfit stays until you leave this page.';
}
for(const [key,[label,...colors]] of Object.entries(wardrobe)){
 if(!colors.some(([,c])=>look[key]===c))look[key]=colors[0][1];
 const row=document.createElement('fieldset'),legend=document.createElement('legend');
 legend.textContent=label;row.append(legend);
 for(const [name,c] of colors){
  const b=document.createElement('button');b.title=name+' '+label.toLowerCase();
  b.setAttribute('aria-label',b.title);b.value=c;b.dataset.part=key;
  b.style.background=c;b.onclick=()=>{look[key]=c;dress()};row.append(b);
 }
 $('palette').append(row);
}
dress();
store.on('frostlight-look',v=>{look=v;dress()});
$('wardrobe').onclick=()=>$('closet').showModal();
$('back').onclick=()=>$('closet').close();
$('wear').onclick=()=>{$('closet').close();if(document.querySelector('.riding'))return;world.setOverview(true);world.say('Your character · Tap a patch of snow to walk there.')};
$('verification').ontoggle=()=>{
 if($('verification').open)import('./badge.js?v=1').then(m=>m.checkBadge()).catch(()=>{});
};
if(location.hash==='#badge'){
 history.replaceState(null,'',location.pathname+location.search);
 $('closet').showModal();$('verification').open=true;
}

// Star shards: collect all 30 for a finale. Progress stays on this device.
const starBtn=action('stars','',()=>{
 const n=world.nearestStar();
 if(!n){world.say('✦ Every star found. The sky is yours.');return}
 world.goTo(n.x,n.z);world.say('✦ Heading to the nearest star · '+Math.round(n.d)+' m');
});
const toast=document.createElement('div');toast.className='star-toast';toast.setAttribute('aria-live','polite');document.querySelector('.world').append(toast);
world.setStars(store.get('frostlight-stars',[]));
function starLabel(n,t){starBtn.textContent=(n>=t?'★  ':'✦  ')+n+' / '+t+' stars';starBtn.classList.toggle('done',n>=t);starBtn.setAttribute('aria-label',n+' of '+t+' stars found. Walk to the nearest star.')}
starLabel(world.stars.count,world.stars.total);
// A star found in another tab disappears here too.
store.on('frostlight-stars',v=>{world.setStars(v);starLabel(world.stars.count,world.stars.total)});
if(world.stars.count>=world.stars.total)world.celebrate(true);
const scale=[523,587,659,784,880,1047,1175,1319,1568,1760];
window.addEventListener('frostlight-star',e=>{
 const {count,total,ids}=e.detail;
 store.update('frostlight-stars',s=>[...new Set([...(Array.isArray(s)?s:[]),...ids])],{now:true});
 starLabel(count,total);starBtn.classList.remove('pop');void starBtn.offsetWidth;starBtn.classList.add('pop');
 const i=Math.min(scale.length-3,Math.floor(count/total*(scale.length-3)));
 ring([scale[i],scale[i+1],scale[i+2]]);
 toast.textContent=count>=total?'★ All '+total+' stars!':'✦ '+count+' / '+total;toast.classList.remove('show');void toast.offsetWidth;toast.classList.add('show');
 if(count>=total){
  world.celebrate(true);sky('aurora');
  setTimeout(()=>ring([523,659,784,1047,1319,1568,2093]),500);
  world.say('★ You found every star in Frostlight Village. Fireworks for you!',true);
  if(song.paused&&!muted)play();
 }else if(count===1)world.say('✦ A star shard! '+(total-1)+' more hidden around the village and the lake.');
});
// Footsteps: crunchy snow, swishing ice. Only after the player has unlocked audio.
let noise;
window.addEventListener('frostlight-step',e=>{
 if(muted||!ctx||ctx.state!=='running')return;
 try{
  if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate*.4,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime,ice=e.detail.ice,ride=e.detail.ride;
  src.buffer=noise;src.playbackRate.value=.8+Math.random()*.4;
  // On a vehicle, a soft tyre or runner hiss.
  f.type=ice||ride==='sled'?'highpass':'bandpass';f.frequency.value=ride==='bike'?450:ice?3800:ride?2400:900+Math.random()*500;f.Q.value=ice?.7:1.4;
  const len=ride?.22:ice?.32:.09,vol=ice?.03:.05;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+(ice?.08:.008));g.gain.exponentialRampToValueAtTime(.0001,t+len);
  src.connect(f).connect(g).connect(ctx.destination);src.start(t,Math.random()*.2);src.stop(t+len+.02);
 }catch{}
});
// Unlock the audio context on the first gesture so footsteps can play.
window.addEventListener('pointerdown',()=>{if(!ctx&&window.AudioContext){try{ctx=new AudioContext()}catch{}}else if(!$('fest').open)ctx?.resume?.().catch(()=>{})},{once:false,passive:true});
window.addEventListener('keydown',()=>{if(!ctx&&window.AudioContext){try{ctx=new AudioContext()}catch{}}},{passive:true});
// Holiday calendar on the player's own clock: a live countdown, then the Christmas finale, then the Winter Festival.
const seasonLabel=document.createElement('small');seasonLabel.id='seasonClock';$('festOpen').append(seasonLabel);
let current=null,sleighOn=false,lastBoom=0,boomNoise;
watchSeason(s=>{
 current=s;
 if(seasonLabel.textContent!==s.hud)seasonLabel.textContent=s.hud;seasonLabel.hidden=!s.hud;
 if($('fSeason').textContent!==s.note)$('fSeason').textContent=s.note;$('fSeason').hidden=!s.note;
 if(s.changed){world.setFestive(s.finale);window.dispatchEvent(new CustomEvent('frostlight-season',{detail:s}))}
 const flying=s.sleigh!==null;
 if(flying&&!sleighOn){world.say('🎅 Santa’s sleigh is flying over Frostlight. Look up!');ring([1319,1568,1760,2093])}
 sleighOn=flying;
});
// Finale fireworks: a soft, low boom per burst, only with sound on and quieter the further you are from the lake.
world.onBoom(distance=>{
 const now=performance.now(),gain=fireworkGain({muted:muted||$('fest').open,volume:song.volume/.65,distance});
 if(!gain||!ctx||ctx.state!=='running'||now-lastBoom<400)return;
 lastBoom=now;
 try{
  if(!boomNoise){boomNoise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=boomNoise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const t=ctx.currentTime,src=ctx.createBufferSource(),lp=ctx.createBiquadFilter(),g=ctx.createGain();
  src.buffer=boomNoise;lp.type='lowpass';lp.frequency.value=180+Math.random()*80;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.9);
  src.connect(lp).connect(g).connect(ctx.destination);src.start(t);src.stop(t+1);
 }catch{}
});
import('./game.js?v=ride1').then(m=>{
 const village=m.startGame({world,ring,sky,play,season:()=>current});
 // Star Run's code and styles load on the first press, keeping them out of the first load.
 let openRun=null,loading=false;
 document.querySelector('.world').append(action('toSlope','★  Star Run',async()=>{
  if(!openRun&&!loading){
   loading=true;
   try{
    const css=document.createElement('link');css.rel='stylesheet';css.href='run.css?v=wallet1';
    const styled=new Promise(r=>{css.onload=css.onerror=r});document.head.append(css);
    const [{downhill}]=await Promise.all([import('./downhill.js?v=store1'),styled]);
    openRun=downhill({
     finish:village.finish,trail:village.trail,
     world,outfit:()=>({...look,accessory:wallet.wearing}),sound:ring,
     muted:()=>muted,
     mute(){first=false;if(muted)play();else{muted=true;song.pause()}},
     startAudio(){if(first){first=false;play()}}
    });
   }catch(e){console.error(e)}
   loading=false;
  }
  openRun?.();
 }));
}).catch(e=>console.error(e));
// The map loads on the guest's first key or tap, so it stays out of the first load (perf-budget.json). A first M opens it.
let itemsLoad=null,mapLoad=null;
const loadItems=()=>itemsLoad??=import('./items.js?v=1').then(m=>m.mountItems({world,look:()=>look,setLook:p=>{Object.assign(look,p);dress()},openCloset:()=>$('closet').showModal()})).then(m=>{if(items=m)dress()},e=>console.error(e));
if(location.hash.includes('item='))loadItems();
const loadMap=e=>{loadItems();mapLoad??=import('./map.js?v=6').then(m=>{let map=m.mountMap(world,document.querySelector('.world'));if((e.key==='m'||e.key==='M')&&!document.querySelector('dialog[open]'))map.open();return map}).catch(err=>console.error(err))};
for(const t of ['keydown','pointerdown'])window.addEventListener(t,loadMap,{once:true,passive:true});
// Vehicles load with the first key or tap too.
let rides;
for(const t of ['keydown','pointerdown'])window.addEventListener(t,()=>{rides??=import('./vehicles.js?v=1').then(m=>window.frostlightRides=m.mountVehicles(world,{ring})).catch(e=>console.error(e))},{once:true,passive:true});
// A saved waypoint shows its light at once; the map, with its arrow, loads once the page is idle.
{let w=store.get('frostlight-waypoint');if(w&&isFinite(w.x)&&isFinite(w.z)){world.setWaypoint(w);if(window.requestIdleCallback)requestIdleCallback(()=>loadMap({}),{timeout:3000});else setTimeout(()=>loadMap({}),1000)}}
for(const a of document.querySelectorAll('#fest a.kit'))a.onclick=e=>{e.preventDefault();$('fest').close();openMarket('new-life-frostlight-remix-kit')};
// Ambient wind: a soft, slowly breathing bed of filtered noise once audio is unlocked.
const festival=mountFestival(world,()=>{
 first=false;song.pause();muted=true;
 if(ctx?.state==='running')ctx.suspend().catch(()=>{});
});
let windOn=false;
function startWind(){
 if(windOn||!ctx||muted)return;windOn=true;
 try{
  const len=ctx.sampleRate*4,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);let last=0;
  for(let i=0;i<len;i++){last=(last+(Math.random()*2-1)*.02)/1.02;d[i]=last*3.5}
  const src=ctx.createBufferSource(),lp=ctx.createBiquadFilter(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();
  src.buffer=buf;src.loop=true;lp.type='lowpass';lp.frequency.value=650;g.gain.value=.05;
  lfo.frequency.value=.07;lg.gain.value=.03;lfo.connect(lg).connect(g.gain);
  src.connect(lp).connect(g).connect(ctx.destination);src.start();lfo.start();
 }catch{}
}
window.addEventListener('pointerdown',()=>setTimeout(startWind,300),{passive:true});
window.addEventListener('keydown',()=>setTimeout(startWind,300),{passive:true});
