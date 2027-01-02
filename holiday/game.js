// Frostlight game layer: a guided start, gift deliveries, ice races, sparks, levels, unlocks and achievements.
// Everything is free and saved on this device.
import {store} from './store.js';
import {dayKey, dailyFor as selectDaily} from './daily.mjs';
import * as Q from './quests.js';
import {footprints,stillness,speaker,tip} from './guide.js';
const KEY='frostlight-progress-v1';
const DEST=[
 {name:'the Lodge',x:0,z:-11},{name:'the Music Hall',x:16,z:-9.2},{name:'the Studio',x:-17,z:-8.2},{name:'the Snow friend',x:7,z:-6.2},
 {name:'the Bell tower',x:0,z:-4.6},{name:'the Listening computer',x:-8,z:-5.2},{name:'the Warming hut',x:27,z:-14.4},{name:'the Lighthouse',x:44,z:1.6},
 {name:'the far pines',x:-21,z:12},{name:'the east gate',x:22,z:14}];
const SANTA={x:-6,z:-4};
// Race: checkpoints around the frozen lake, two laps.
const RING=Array.from({length:8},(_,i)=>{let a=Math.PI+i*Math.PI/4;return {x:36+Math.cos(a)*6.6,z:-10+Math.sin(a)*4.4}});
const LAPS=2,MEDALS=[['Gold',17,'#ffd36a'],['Silver',22,'#d9e4ea'],['Bronze',30,'#e3a06b']];
const LEVELS=[0,40,110,210,340,500,700,940,1220,1540,1900,2300,2750,3250,3800,4400,5050,5750,6500,7300];
const TITLES=['Snow Wanderer','Lantern Lighter','Gift Runner','Ice Glider','Bell Ringer','Star Seeker','Frost Courier','Aurora Chaser','Lake Legend','Village Hero','Northern Light','Midwinter Master','Snow Sovereign','Starlight Sage','Frostlight Legend','Polar Phenomenon','Winter Wizard','Eternal Snowfall','Cosmic Skater','Keeper of Frostlight'];
const UNLOCKS={2:'Sparkle trail',3:'Swift boots (+10% speed)',4:'Rose trail',5:'Firework launcher',6:'Mint trail',7:'Racing skates (+20% speed)',8:'Aurora trail',10:'Golden trail',12:'Comet boots (+30% speed)',15:'Rainbow trail'};
const TRAILS=[[2,'Sparkle',[1,.85,.5]],[4,'Rose',[1,.5,.65]],[6,'Mint',[.5,1,.85]],[8,'Aurora',[.55,.7,1]],[10,'Golden',[1,.75,.25]],[15,'Rainbow','rainbow']];
// The Christmas gift: a candy-cane trail, kept for good once unwrapped.
const GIFT_TRAIL=[0,'Candy cane','candy'],CAROL_TRAIL=[0,'Village carol',[.85,.72,1]],PRESENT={x:1.5,z:-1.5};
const ACH=[
 ['star-run','Downhill debut','Finish a Star Run',p=>p.sleds>=1],
 ['trails','Triple gold','Earn gold on all three sled trails',p=>p.goldRuns===7],
 ['flawless','Fresh powder','Finish a Star Run without a hit',p=>p.flawless],
 ['first-star','First light','Find a star shard',p=>p.stars>=1],
 ['ten-stars','Stargazer','Find 10 star shards',p=>p.stars>=10],
 ['all-stars','Constellation','Find every star shard',p=>p.stars>=(p.starTotal||32)],
 ['first-gift','Special delivery','Deliver your first gift',p=>p.gifts>=1],
 ['ten-gifts','Busy elf','Deliver 10 gifts',p=>p.gifts>=10],
 ['fifty-gifts','Santa’s right hand','Deliver 50 gifts',p=>p.gifts>=50],
 ['streak-5','On a roll','Deliver 5 gifts in a row',p=>p.bestStreak>=5],
 ['streak-15','Unstoppable','Deliver 15 gifts in a row',p=>p.bestStreak>=15],
 ['race','Off the line','Finish an ice race',p=>p.races>=1],
 ['bronze','Bronze blades','Win a bronze medal',p=>p.bestLap&&p.bestLap<30],
 ['silver','Silver streak','Win a silver medal',p=>p.bestLap&&p.bestLap<22],
 ['gold','Golden glide','Win a gold medal',p=>p.bestLap&&p.bestLap<17],
 ['skate-1k','Kilometre on ice','Skate 1,000 m',p=>p.iceDist>=1000],
 ['walk-5k','Long winter walk','Travel 5,000 m',p=>p.dist>=5000],
 ['frenzy','Snow day','Play a snowball frenzy',p=>p.frenzies>=1],
 ['sniper','Snow sniper','Hit 15 wisps in one frenzy',p=>p.bestFrenzy>=15],
 ['ace','Frenzy ace','Hit 30 wisps in one frenzy',p=>p.bestFrenzy>=30],
 ['first-page','Page turner','Return a lost carol page',p=>Q.verses(p.quests).length>=1],
 ['carols','The Lost Carols','Return all eight carol pages',p=>Q.verses(p.quests).length>=8],
 ['daily','Daily devotee','Complete all three daily challenges',p=>p.dailyDays>=1],
 ['daily7','Week of wonder','Complete the daily challenges on 7 days',p=>p.dailyDays>=7],
 ['villager','Neighbourly','Deliver 10 gifts to villagers',p=>p.villagerGifts>=10],
 ['sled','Downhill daredevil','Reach 10 m/s on a sled',p=>p.topSled>=10],
 ['level-5','Rising star','Reach level 5',p=>level(p.xp)>=5],
 ['level-10','Village hero','Reach level 10',p=>level(p.xp)>=10],
 ['level-20','Keeper of Frostlight','Reach level 20',p=>level(p.xp)>=20]];
const DAILY=[['gifts5','Deliver 5 gifts',5],['villager2','Deliver 2 gifts to villagers',2],['streak4','Reach a 4-gift streak',4],['wisps20','Pop 20 frost wisps',20],['race1','Finish an ice race',1],['skate300','Skate 300 m',300],['walk800','Travel 800 m',800],['medal','Win a silver or gold medal',1]];
const today=()=>dayKey();
const dailyFor=date=>selectDaily(date,DAILY);
function level(xp){let l=1;for(let i=1;i<LEVELS.length;i++)if(xp>=LEVELS[i])l=i+1;return l}

// Where the "go here" pointer sits for a target at screen point s (world.screen): over the target
// when it is on screen, else on the screen edge toward it. m: margins kept clear of the HUD.
export function pointAt(s,m={top:150,side:44,bottom:130}){
 let {x,y,d,w,h}=s;
 if(d>1&&x>=m.side&&x<=w-m.side&&y>=m.top&&y<=h-m.bottom)return {on:true,x,y,angle:Math.PI/2};
 let cx=w/2,cy=(m.top+h-m.bottom)/2,dx=x-cx,dy=y-cy;
 // Behind the camera the projection flips: point the other way, and down toward the player.
 if(d<=0){dx=-dx;dy=Math.abs(dy)+h}
 let t=Math.min(dx?(w/2-m.side)/Math.abs(dx):Infinity,dy?(dy>0?h-m.bottom-cy:cy-m.top)/Math.abs(dy):Infinity);
 if(!isFinite(t))t=0;
 return {on:false,x:cx+dx*t,y:cy+dy*t,angle:Math.atan2(dy,dx)};
}

// Two tabs playing at once: counts and bests never go backwards, achievements and gold trails add up, the rest
// is the newest write's, and the save keeps the first id it stored.
const GROW=['sleds','xp','sparks','gifts','bestStreak','races','dist','iceDist','frenzies','bestFrenzy','dailyDays','villagerGifts','topSled','xmasGift','tutorial'];
export function mergeProgress(stored,mine){
 if(!stored||typeof stored!=='object')return {...mine};
 const m={...stored,...mine};
 for(const k of GROW)if(typeof stored[k]==='number'&&typeof mine[k]==='number')m[k]=Math.max(stored[k],mine[k]);
 m.goldRuns=(stored.goldRuns|0)|(mine.goldRuns|0);m.flawless=!!(stored.flawless||mine.flawless);
 m.carolReward=!!(stored.carolReward||mine.carolReward);
 m.ach=[...new Set([...(Array.isArray(stored.ach)?stored.ach:[]),...(Array.isArray(mine.ach)?mine.ach:[])])];
 if(stored.bestLap>0&&!(mine.bestLap>0&&mine.bestLap<stored.bestLap))m.bestLap=stored.bestLap;
 m.quests=Q.merge(stored.quests,mine.quests);
 if(stored.id)m.id=stored.id;
 return m;
}

export function startGame({world,ring,sky,play,season=()=>null}){
 const $=id=>document.getElementById(id),worldEl=document.querySelector('.world');
  let p={sleds:0,goldRuns:0,flawless:false,xp:0,sparks:0,stars:0,gifts:0,streak:0,bestStreak:0,races:0,bestLap:0,dist:0,iceDist:0,ach:[],trail:null,tutorial:0,frenzies:0,bestFrenzy:0,daily:null,dailyDays:0,villagerGifts:0,topSled:0,id:'',name:'',xmasGift:0,carolReward:false,quests:null};
 Object.assign(p,store.get(KEY,{}));p.quests=Q.load(p.quests);
 if(!p.id)p.id=Math.random().toString(36).slice(2,12)+Date.now().toString(36);if(!p.name)p.name='Wanderer '+p.id.slice(0,4).toUpperCase();
 p.stars=world.stars.count;p.starTotal=world.stars.total;
 let saveT=0,questsReady=false;const save=()=>{store.update(KEY,s=>mergeProgress(s,p))};
 store.on(KEY,v=>{Object.assign(p,mergeProgress(v,p),{stars:world.stars.count,starTotal:world.stars.total});drawBadge();if(questsReady){beacons();drawQuests()}});
 const el=(t,c,txt)=>{let e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};

 // HUD: level badge (top left), mission card (top centre), menu (top right).
 const badge=el('button','g-badge');badge.setAttribute('aria-label','Progress and achievements');
 // The quest: a big icon and one line, a speaker for spoken hints (off until pressed).
 const quest=el('div','g-quest'),mission=el('div','g-mission');mission.setAttribute('role','status');
 const voice=speaker(),speak=el('button','g-speak');speak.type='button';speak.setAttribute('aria-label','Read the quest aloud');speak.hidden=!voice.supported;
 const drawSpeak=()=>{speak.textContent=voice.on?'🔊':'🔈';speak.setAttribute('aria-pressed',String(voice.on))};drawSpeak();
 speak.onclick=()=>{voice.set(!voice.on);drawSpeak();if(voice.on)voice.say(goalSpeech)};
 quest.append(mission,speak);
 const pop=el('div','g-pop');pop.setAttribute('aria-live','polite');
 const menuBtn=el('button','g-menu','☰');menuBtn.setAttribute('aria-label','Menu');menuBtn.setAttribute('aria-expanded','false');
 worldEl.append(badge,quest,pop,menuBtn);
 worldEl.classList.add('game-mode');
 menuBtn.onclick=()=>{let open=!worldEl.classList.contains('menu-open');worldEl.classList.toggle('menu-open',open);menuBtn.setAttribute('aria-expanded',String(open));menuBtn.textContent=open?'×':'☰'};
 // Progress dialog.
 const dlg=el('dialog','g-dialog');document.body.append(dlg);
 badge.onclick=()=>{renderProgress();dlg.showModal()};
 dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});

 function drawBadge(){
  let l=level(p.xp),lo=LEVELS[l-1]||0,hi=LEVELS[l]??lo,pct=hi>lo?Math.min(100,(p.xp-lo)/(hi-lo)*100):100;
  badge.innerHTML='';let n=el('span','g-lvl',String(l)),info=el('span','g-info'),bar=el('span','g-bar'),fill=el('i');fill.style.width=pct+'%';bar.append(fill);
  info.append(el('b',null,TITLES[l-1]),el('small',null,'✦ '+p.sparks+' sparks'+(hi>lo?' · '+(hi-p.xp)+' to next':'')),bar);badge.append(n,info);
 }
 function popText(txt,cls=''){pop.textContent=txt;pop.className='g-pop '+cls;void pop.offsetWidth;pop.classList.add('show')}
 function earn(n,why,x,z){
  let before=level(p.xp);p.xp+=n;p.sparks+=n;drawBadge();save();
  popText('+'+n+' ✦ '+why);
  let after=level(p.xp);
  if(after>before){
   setTimeout(()=>{popText('Level '+after+' · '+TITLES[after-1]+(UNLOCKS[after]?' · Unlocked: '+UNLOCKS[after]:''),'big');ring([523,659,784,1047,1319]);world.burst(x??world.position.x,z??world.position.z,[.6,1,.85],60)},900);
   applyUnlocks();scores('level',after);
  }
  checkAch();
 }
 function applyUnlocks(){
  let l=level(p.xp);world.setSpeed(l>=12?1.3:l>=7?1.2:l>=3?1.1:1);
  let have=TRAILS.filter(t=>l>=t[0]).concat(p.xmasGift?[GIFT_TRAIL]:[],p.carolReward?[CAROL_TRAIL]:[]);
  if(!p.trail&&have.length)p.trail=have[have.length-1][1];
  let t=have.find(x=>x[1]===p.trail);
  world.setTrail(t&&typeof t[2]!=='string'?t[2]:null);pattern=t&&typeof t[2]==='string'?t[2]:null;
  fwBtn.hidden=l<5;
 }
 let pattern=null,hue=0;
 function checkAch(){
  for(const [id,name,desc,test] of ACH)if(!p.ach.includes(id)&&test(p)){p.ach.push(id);save();setTimeout(()=>{popText('🏆 '+name+' · '+desc,'ach');ring([784,988,1175,1568])},1600)}
 }
 function daily(){if(!p.daily||p.daily.date!==today())p.daily={date:today(),prog:{},done:[]};return p.daily}
 function bump(id,n=1,max=false){let d=daily(),set=dailyFor(d.date).find(c=>c[0]===id);if(!set||d.done.includes(id))return;
  d.prog[id]=max?Math.max(d.prog[id]||0,n):(d.prog[id]||0)+n;
  if(d.prog[id]>=set[2]){d.done.push(id);setTimeout(()=>{earn(50,'Daily: '+set[1]);ring([659,784,988,1319])},1200);
   if(d.done.length===3){p.dailyDays++;setTimeout(()=>{earn(100,'All daily challenges done!');popText('🌟 Daily challenges complete · come back tomorrow','big')},3600)}}
  save()}
 function nextDaily(){let d=daily();let c=dailyFor(d.date).find(c=>!d.done.includes(c[0]));return c?c[1]+' ('+Math.floor(Math.min(c[2],d.prog[c[0]]||0))+'/'+c[2]+')':null}
 const API='https://frostlight-world.fly.dev';let boards=null,boardTab='race',boardRange='today';
 async function scores(board,value){try{let r=await fetch(API+'/scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(board?{board,value,name:p.name,id:p.id}:{}),signal:AbortSignal.timeout(6000)});if(r.ok){boards=(await r.json()).boards;if(dlg.open)renderBoard()}}catch{}}
 function renderBoard(){let box=dlg.querySelector('.g-board');if(!box)return;box.innerHTML='';
  let tabs=el('div','g-tabs');for(const [k,l] of [['race','⛸ Race'],['frenzy','☃ Frenzy'],['streak','🎁 Streak'],['level','✦ Level']]){let b=el('button',boardTab===k?'on':'',l);b.onclick=()=>{boardTab=k;renderBoard()};tabs.append(b)}
  let rng=el('div','g-tabs small');for(const [k,l] of [['today','Today'],['all','All time']]){let b=el('button',boardRange===k?'on':'',l);b.onclick=()=>{boardRange=k;renderBoard()};rng.append(b)}
  box.append(tabs,rng);let list=boards?.[boardTab]?.[boardRange]||[];
  if(!boards)box.append(el('p','g-sub','Loading the village leaderboard…'));else if(!list.length)box.append(el('p','g-sub','No scores yet. Be the first!'));
  let ol=el('ol','g-lb');list.forEach((e,i)=>{let li=el('li',e.id===p.id?'me':'');li.append(el('span','g-rank',String(i+1)),el('span','g-name',e.name),el('b',null,boardTab==='race'?e.v.toFixed(2)+'s':String(e.v)));ol.append(li)});box.append(ol);
 }
 function renderProgress(){
  let l=level(p.xp);dlg.innerHTML='';
  let head=el('div','g-dhead');head.append(el('h2',null,TITLES[l-1]),el('button','g-close','×'));head.lastChild.onclick=()=>dlg.close();head.lastChild.setAttribute('aria-label','Close');
  dlg.append(head,el('p','g-sub','Level '+l+' · ✦ '+p.sparks+' sparks · '+p.ach.length+'/'+ACH.length+' achievements'));
  let stats=el('div','g-stats');
  for(const [k,v] of [['Stars',p.stars+'/'+world.stars.total],['Gifts',p.gifts],['Star Runs',p.sleds],['Gold trails',[1,2,4].filter(i=>p.goldRuns&i).length+'/3'],['Best star streak',p.sledStreak||0],['Best streak',p.bestStreak],['Best race',p.bestLap?p.bestLap.toFixed(2)+'s':'—'],['Best frenzy',p.bestFrenzy||'—'],['Skated',Math.round(p.iceDist)+' m']]){let s=el('div');s.append(el('b',null,String(v)),el('span',null,k));stats.append(s)}
  dlg.append(stats);
  {let d=daily(),box=el('div','g-daily');box.append(el('h3',null,'Today’s challenges'));
   for(const [id,name,goal] of dailyFor(d.date)){let row=el('div',d.done.includes(id)?'done':''),v=Math.min(goal,d.prog[id]||0),bar=el('span','g-bar'),fill=el('i');fill.style.width=(v/goal*100)+'%';bar.append(fill);row.append(el('b',null,(d.done.includes(id)?'✓ ':'')+name),el('small',null,Math.floor(v)+' / '+goal+' · +50 ✦'),bar);box.append(row)}
   dlg.append(box)}
  {let h=el('h3',null,'Village leaderboard'),nm=el('input','g-nameinput');nm.value=p.name;nm.maxLength=24;nm.setAttribute('aria-label','Your leaderboard name');nm.onchange=()=>{p.name=nm.value.trim().slice(0,24)||p.name;save();if(p.bestLap)scores('race',p.bestLap);if(p.bestFrenzy)scores('frenzy',p.bestFrenzy);if(p.bestStreak)scores('streak',p.bestStreak);scores('level',level(p.xp))};
   let lab=el('label','g-namelab','Your name ');lab.append(nm);dlg.append(h,lab,el('div','g-board'));renderBoard();scores()}
  // Trails.
  let tr=el('div','g-trails');tr.append(el('h3',null,'Trails'));
  for(const [lv,name,c] of TRAILS.concat(p.xmasGift?[GIFT_TRAIL]:[],p.carolReward?[CAROL_TRAIL]:[])){let b=el('button',p.trail===name?'on':'',(l>=lv?'':'🔒 ')+(c==='candy'?'🎁 ':'')+name+(l>=lv?'':' · Lv '+lv));b.disabled=l<lv;b.onclick=()=>{p.trail=p.trail===name?'none':name;save();applyUnlocks();renderProgress()};tr.append(b)}
  dlg.append(tr);
  let ul=el('div','g-next');let nextLv=Object.keys(UNLOCKS).map(Number).find(n=>n>l);if(nextLv)ul.textContent='Next unlock at level '+nextLv+': '+UNLOCKS[nextLv];dlg.append(ul);
  let ach=el('ul','g-ach');for(const [id,name,desc] of ACH){let li=el('li',p.ach.includes(id)?'got':'');li.append(el('b',null,(p.ach.includes(id)?'🏆 ':'○ ')+name),el('span',null,desc));ach.append(li)}
  dlg.append(el('h3',null,'Achievements'),ach);
 }
 // Firework launcher (level 5).
 const fwBtn=el('button','g-fw','🎆');fwBtn.setAttribute('aria-label','Launch fireworks');fwBtn.hidden=true;worldEl.append(fwBtn);
 fwBtn.onclick=()=>{world.celebrate(true);ring([392,523,659,784]);clearTimeout(fwBtn.t);fwBtn.t=setTimeout(()=>{if(p.stars<world.stars.total)world.celebrate(false)},12000)};

 // Missions.
 let job=null,race=null,frenzy=null,tutorialHint=0;
 const SNOWMAN={x:7,z:-6.4};
 // The mission card only touches the DOM when its text changes, and timed cards refresh at most 5 times a second.
 let shown=null,hudT=0;const due=dt=>(hudT+=dt)>=.2?(hudT=0,true):false;
 function setMission(html,timer,icon){if(html&&icon)html='<span class="g-qicon" aria-hidden="true">'+icon+'</span>'+html;if(html===shown)return;shown=html;mission.innerHTML=html;mission.classList.toggle('timed',!!timer);mission.classList.toggle('iconic',!!icon);quest.hidden=!html}
 // A new goal rings a soft chime and, with the speaker on, says what to do.
 let goalKey='',goalSpeech='';
 function newGoal(key,words){if(key===goalKey)return;goalKey=key;goalSpeech=words;ring([1175,1568]);voice.say(words)}
 const step=()=>p.stars<1?0:p.gifts<1?1:p.races<1?2:3;
 function tutorial(){p.tutorial=step();
  if(p.tutorial===0){setMission('<b>Grab the glowing star</b><span>'+(touch?'Tap the big arrow, or tap the snow to walk':'Click the big arrow, or walk with the arrow keys')+'</span>',false,'⭐');newGoal('star','Find the glowing star. '+(touch?'Tap':'Click')+' the big arrow, or follow the shining footprints.')}
  else if(p.tutorial===1){setMission('<b>Santa needs a helper</b><span>'+(touch?'Tap the big arrow':'Click the big arrow')+' to walk over to Santa</span>',false,'🎅');newGoal('santa','Santa needs a helper. '+(touch?'Tap':'Click')+' the big arrow to walk to Santa.')}
  else if(p.tutorial===2){setMission('<b>Try the ice race</b><span>Head east to the Frozen Lake and skate into the gold ring</span>',false,'⛸️');newGoal('race','Go to the frozen lake and skate into the gold ring.')}
  else setMission('');
 }
 // Beacon objects are reused: frenzy and walking villagers refresh them every frame.
 const pool=[],lights=[],prints=[];
 function beacon(x,y,z,s,r,g,b2,a,ph=0){let o=pool[lights.length]||(pool[lights.length]={});o.x=x;o.y=y;o.z=z;o.s=s;o.r=r;o.g=g;o.b=b2;o.a=a;o.ph=ph;lights.push(o)}
 function beacons(){
  const b=lights;b.length=0;
  if(job){let d=job.t;for(let y=0;y<6;y++)beacon(d.x,.6+y*1.1,d.z,2.4-y*.25,1,.78,.35,.75,y)}
  else beacon(SANTA.x,3.2,SANTA.z,1.6,1,.45,.45,.6);
  // Glowing footprints toward the goal, rippling toward it.
  for(const f of prints)beacon(f.x,.2,f.z,.9,1,.8,.4,.8,-f.k*.8);
  if(present)for(let y=0;y<4;y++)beacon(PRESENT.x,1.4+y*1.1,PRESENT.z,2-y*.3,1,.4,.45,.6,y);
  if(frenzy)for(const w of frenzy.wisps)beacon(w.x,w.y,w.z,2.6,w.c[0],w.c[1],w.c[2],.95,w.ph);
  else if(!job&&!race)beacon(SNOWMAN.x,2.8,SNOWMAN.z-1.6,1.5,.55,.9,1,.6);
  if(race){let r=RING[race.next%RING.length];beacon(r.x,1,r.z,3.4,.5,1,.85,.9);let n=RING[(race.next+1)%RING.length];beacon(n.x,1,n.z,2,.5,1,.85,.35)}
  else if(!race)beacon(RING[0].x,1,RING[0].z,3,1,.82,.4,.7);
  // The tracked quest step: a violet column, set aside while a gift, race or frenzy is on.
  let tq=Q.tracked(p.quests),ts=tq&&Q.step(p.quests,tq);
  if(ts&&!job&&!race&&!frenzy)for(let y=0;y<5;y++)beacon(ts.x,.8+y*1.2,ts.z,2.2-y*.3,.78,.62,1,.7,y);
  world.setBeacons(b);
  // The same goals, named for the village map.
  let g=[];
  if(job){let d=job.t;g.push({kind:'gift',label:'Deliver to '+d.name,get x(){return d.x},get z(){return d.z}})}
  else if(!race)g.push({kind:'santa',label:'Santa · pick up a gift',x:SANTA.x,z:SANTA.z});
  if(race){let r=RING[race.next%RING.length];g.push({kind:'race',label:'Next race ring',x:r.x,z:r.z})}
  else if(!job)g.push({kind:'race',label:'Ice race start',x:RING[0].x,z:RING[0].z});
  if(!frenzy&&!job&&!race)g.push({kind:'frenzy',label:'Snowball frenzy',x:SNOWMAN.x,z:SNOWMAN.z});
  g.push(...Q.goals(p.quests));
  world.setGoals(g);
 }
 function startJob(){
  let from=world.position,i;do{i=Math.floor(Math.random()*DEST.length)}while(job&&i===job.dest);
  let t;if(Math.random()<.4){let n=world.npcs[Math.floor(Math.random()*world.npcs.length)];t={name:n.name,npc:n,get x(){return n.x},get z(){return n.z}}}else{let d=DEST[i];t={name:d.name,x:d.x,z:d.z}}
  let dist=Math.hypot(t.x-from.x,t.z-from.z);
  job={dest:i,t,left:Math.round(11+dist/3)+(t.npc?4:0),total:0};job.total=job.left;newGoal('gift'+p.gifts+t.name,'Take the gift to '+t.name+'. Follow the shining footprints.');
  world.setCarry(true);ring([659,880]);
  if(p.tutorial===1){p.tutorial=2;save()}
  beacons();
 }
 function drawJob(){
  let d=job.t,dist=Math.round(Math.hypot(d.x-world.position.x,d.z-world.position.z));
  setMission('<b>Deliver to '+d.name+(d.npc?' (walking around!)':'')+'</b><span>'+dist+' m · follow the golden light'+(p.streak?' · streak ×'+p.streak:'')+'</span><i style="width:'+Math.max(0,job.left/job.total*100)+'%"></i><em>'+Math.ceil(job.left)+'s</em>',true,'🎁');
 }
 function finishRace(time){
  let medal=MEDALS.find(m=>time<m[1]);p.races++;bump('race1');if(medal&&medal[0]!=='Bronze')bump('medal');let best=!p.bestLap||time<p.bestLap;if(best)p.bestLap=time;save();
  earn(medal?(medal[0]==='Gold'?60:medal[0]==='Silver'?40:25):10,medal?medal[0]+' medal · '+time.toFixed(2)+'s':'Race finished · '+time.toFixed(2)+'s');
  if(best){setTimeout(()=>popText('New best lap '+time.toFixed(2)+'s','big'),2600);scores('race',time)}
  world.burst(RING[0].x,RING[0].z,medal?[1,.85,.4]:[.6,1,.85],70);
  race=null;if(p.tutorial===2){p.tutorial=3;save()}
 }

const touch=matchMedia('(pointer: coarse)').matches;
 const COLS=[[.55,1,.95],[1,.55,.75],[.7,.65,1],[1,.85,.45]];
 function spawnWisp(){let a=Math.random()*Math.PI*2,r=7+Math.random()*9,x=world.position.x,z=world.position.z;
  let bx=Math.max(-22,Math.min(22,x+Math.cos(a)*r)),bz=Math.max(-28,Math.min(18,z+Math.sin(a)*r));
  frenzy.wisps.push({bx,bz,x:bx,z:bz,y:2,h:Math.random()*1.4,ph:Math.random()*6,sp:.6+Math.random()*.9,amp:1+Math.random()*2,c:COLS[Math.floor(Math.random()*COLS.length)]})}
 function startFrenzy(){frenzy={left:45,wisps:[],hits:0,score:0,combo:0,last:0};for(let i=0;i<4;i++)spawnWisp();ring([523,659,784]);popText('☃ Snowball frenzy!','big');throwBtn.classList.add('hot');beacons();newGoal('frenzy'+p.frenzies,'Snowball time! '+(touch?'Tap the snowflake button':'Press space')+' to throw at the sparkly lights.');tip('throw',touch?'❄ Tap ❄ to throw':'❄ Press Space to throw')}
 function aimThrow(){
  let [fx,fz]=world.facing,px=world.position.x,pz=world.position.z,best=null;
  for(const w of frenzy?frenzy.wisps:[]){let dx=w.x-px,dz=w.z-pz,d=Math.hypot(dx,dz);if(d>26||d<.5)continue;let c=(dx*fx+dz*fz)/d;if(c<.55)continue;let sc=d*(1.6-c);if(!best||sc<best.sc)best={w,dx,dz,d,sc}}
  if(best){let sp=17,t=best.d/sp,w=best.w;let tx=w.x+(Math.cos((w.ph+t)*w.sp*.8)*0),dy=w.y-1.9;let vy=(dy+.5*9.5*t*t)/t;world.throwBall(best.dx,best.dz,sp,vy)}
  else world.throwBall(fx,fz,15,3.4);
  ring([1500]);
 }
 const throwBtn=el('button','g-throw','❄');throwBtn.setAttribute('aria-label','Throw a snowball');worldEl.append(throwBtn);
 throwBtn.onpointerdown=e=>{e.preventDefault();aimThrow()};
 window.addEventListener('keydown',e=>{if((e.code==='Space'||e.key==='f'||e.key==='F')&&!e.repeat&&!document.querySelector('dialog[open]')&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();aimThrow()}});
 // The first things to do: a big arrow over the nearest star, then over Santa. Tap it to walk there.
 const point=el('button','g-point');point.hidden=true;
 const arrow=el('span','g-arrow','➜'),pointLabel=el('span','g-plabel');arrow.setAttribute('aria-hidden','true');point.append(arrow,pointLabel);worldEl.append(point);
 let pointT=1,pointFor=null,pointKey='';
 const still=stillness(8,3),GIFTS=[{x:-3,z:-3},{x:4,z:-4}],near=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z)<r;
 point.onclick=()=>{if(!pointFor)return;if(pointFor.use)world.walkTo(pointFor.use,pointFor);else world.goTo(pointFor.x,pointFor.z);world.say(pointFor.say)};
 function guide(dt){
  if((pointT+=dt)<.1)return;pointT=0;
  let st=job||race||frenzy?3:step(),n=st===0?world.nearestStar():null,me=world.position;
  pointFor=n?{x:n.x,z:n.z,y:1.9,label:'Star',aria:'Walk to the nearest star',say:'✦ Off to the star!'}
   :st===1?{x:SANTA.x+1.2,z:SANTA.z+1.2,y:3.4,label:'Santa',aria:'Walk to Santa',say:'🎅 Off to see Santa!'}
   :st===3&&!job&&!race&&!frenzy?questPoint():null;
  let goal=pointFor||job?.t;
  footprints(me,goal||me,undefined,prints);
  if(!frenzy)beacons();
  if(still(me,.1)&&goal&&!document.querySelector('dialog[open]')){point.classList.remove('nudge');void point.offsetWidth;point.classList.add('nudge');ring([1175,1568]);voice.say(goalSpeech)}
  if(GIFTS.some(g=>near(me,g,4)))tip('gift',touch?'🎁 Tap the gift to pick it up':'🎁 Click the gift to pick it up');
  if(world.npcs.some(v=>near(me,v,3.5)))tip('hi',touch?'👋 Tap a villager to say hi':'👋 Click a villager to say hi');
  let s=pointFor&&!worldEl.classList.contains('menu-open')&&!document.querySelector('dialog[open]')&&world.screen(pointFor.x,pointFor.y,pointFor.z);
  if(!s||!s.w){if(!point.hidden)point.hidden=true;return}
  // The pointer stays below the quest card (its box rises about 90 px above the point it marks).
  let at=pointAt(s,{top:Math.max(150,quest.hidden?0:quest.offsetTop+quest.offsetHeight+92),side:44,bottom:130});
  if(point.hidden)point.hidden=false;
  if(pointKey!==pointFor.label){pointKey=pointFor.label;pointLabel.textContent=pointFor.label;point.setAttribute('aria-label',pointFor.aria)}
  point.classList.toggle('edge',!at.on);
  point.style.transform='translate3d('+at.x.toFixed(0)+'px,'+at.y.toFixed(0)+'px,0) translate(-50%,'+(at.on?'-100%':'-50%')+')';
  arrow.style.transform='rotate('+at.angle.toFixed(2)+'rad)';
 }
 let lastPos=null,sledPop=false,questT=0;
 world.onTick(({x,z,speed,ice,sled,ride,dt})=>{
  guide(dt);
  if(sled&&speed>(p.topSled||0)){p.topSled=speed;if(speed>8&&!sledPop){sledPop=true;popText('Wheee! '+speed.toFixed(1)+' m/s')}}if(!sled)sledPop=false;
  let jumped=false;if(lastPos){let d=Math.hypot(x-lastPos.x,z-lastPos.z);if(d<3){p.dist+=d;if(ice)p.iceDist+=d;if(d>0)bump('walk800',d);if(ice&&d>0)bump('skate300',d)}else jumped=true}else lastPos={x:0,z:0};lastPos.x=x;lastPos.z=z;
  if(jumped&&race){race=null;popText('Race cancelled · no shortcuts!','miss');beacons()}
  if(pattern&&speed>1.2){hue=(hue+dt*.6)%1;let w=.5+.5*Math.sin(hue*25.1);world.setTrail(pattern==='candy'?[1,.25+.75*w,.3+.7*w]:[.5+.5*Math.cos(6.28*hue),.5+.5*Math.cos(6.28*(hue-.33)),.5+.5*Math.cos(6.28*(hue-.67))])}
  if(present&&Math.hypot(x-PRESENT.x,z-PRESENT.z)<1.6)unwrap();
  if((questT+=dt)>=.2){questT=0;questEvent({x,z})}
  // Deliveries.
  if(!job&&!race&&Math.hypot(x-SANTA.x,z-SANTA.z)<2.4&&!startJob.cool){startJob();startJob.cool=true}
  if(Math.hypot(x-SANTA.x,z-SANTA.z)>4)startJob.cool=false;
  if(job){
   job.left-=dt;let d=job.t;
   if(Math.hypot(x-d.x,z-d.z)<(d.npc?1.8:2.2)){
    p.gifts++;p.streak++;if(p.streak>p.bestStreak){p.bestStreak=p.streak;clearTimeout(scores.st);scores.st=setTimeout(()=>scores('streak',p.bestStreak),4000)}
    let reward=Math.round((10+job.left*1.5)*(d.npc?1.5:1))*Math.min(5,1+Math.floor(p.streak/3));
    bump('gifts5');bump('streak4',p.streak,true);if(d.npc){p.villagerGifts++;bump('villager2');world.wave(d.npc);setTimeout(()=>popText(d.name+': “Thank you!” 💛'),900)}
    world.burst(d.x,d.z,[1,.8,.45],50);ring([784,988,1175]);
    job=null;world.setCarry(false);earn(reward,'Gift delivered'+(p.streak>2?' · ×'+Math.min(5,1+Math.floor(p.streak/3))+' streak':''),d.x,d.z);
    // Chain: Santa hands you the next one straight away after a streak starts.
    if(p.streak>=2)setTimeout(()=>{if(!job&&!race){startJob();popText('Next gift! Keep the streak going','big')}},1200);
    beacons();
   }else if(job.left<=0){
    job=null;world.setCarry(false);popText(p.streak>2?'Too slow · streak of '+p.streak+' ended':'Too slow · the gift melted into snow','miss');p.streak=0;save();ring([330,262]);beacons();
   }else{if(d.npc)beacons();if(due(dt))drawJob()}
  }
  // Race.
  let r0=RING[0];
  // The ice race is a skating race: no vehicles.
  if(!race&&!job&&Math.hypot(x-r0.x,z-r0.z)<2&&!finishRace.cool){finishRace.cool=true;if(ride)popText('Hop off to race on skates');else{race={next:1,lap:1,t:-3,count:3};popText('3','big');ring([440]);beacons()}}
  if(ride&&race){race=null;popText('Race cancelled · skates only','miss');beacons()}
  if(Math.hypot(x-r0.x,z-r0.z)>4)finishRace.cool=false;
  if(race){
   race.t+=dt;
   if(race.t<0){let c=Math.ceil(-race.t);if(c!==race.count){race.count=c;popText(String(c),'big');ring([440])}}
   else{
    if(race.count>0){race.count=0;popText('GO!','big');ring([880])}
    let r=RING[race.next%RING.length];
    if(Math.hypot(x-r.x,z-r.z)<2.3){
     ring([660+race.next*40]);
     if(race.next%RING.length===0){if(race.lap>=LAPS){finishRace(race.t);beacons();return}race.lap++}
     race.next++;beacons();
    }
    if(race.t>90){race=null;popText('Race timed out','miss');beacons()}
    else if(due(dt))setMission('<b>Lap '+race.lap+'/'+LAPS+' · ring '+((race.next-1)%RING.length+1)+'/'+RING.length+'</b><span>Skate through the bright rings · best '+(p.bestLap?p.bestLap.toFixed(2)+'s':'—')+'</span><em>'+race.t.toFixed(1)+'s</em>',true,'⛸️');
   }
  }
  // Snowball frenzy.
  if(!frenzy&&!job&&!race&&Math.hypot(x-SNOWMAN.x,z-SNOWMAN.z)<2.2&&!startFrenzy.cool){startFrenzy();startFrenzy.cool=true}
  if(Math.hypot(x-SNOWMAN.x,z-SNOWMAN.z)>4)startFrenzy.cool=false;
  if(frenzy){
   frenzy.left-=dt;
   for(const w of frenzy.wisps){w.ph+=dt;w.x=w.bx+Math.sin(w.ph*w.sp)*w.amp;w.z=w.bz+Math.cos(w.ph*w.sp*.8)*w.amp;w.y=1.6+Math.sin(w.ph*1.7)*.6+w.h}
   for(const b of world.balls)for(const w of frenzy.wisps)if(!b.dead&&!w.dead&&Math.hypot(b.x-w.x,b.y-w.y,b.z-w.z)<1.15){
    w.dead=true;world.popBall(b);frenzy.combo=(performance.now()-frenzy.last<2500)?frenzy.combo+1:1;frenzy.last=performance.now();frenzy.hits++;
    world.burst(w.x,w.z,w.c,26);ring([700+Math.min(12,frenzy.combo)*60]);popText((frenzy.combo>2?'×'+frenzy.combo+' ':'')+'Pop!'+(frenzy.combo>2?' combo':''));
    frenzy.score+=1+Math.min(4,Math.floor(frenzy.combo/3));bump('wisps20');
   }
   if(frenzy.wisps.some(w=>w.dead)){frenzy.wisps=frenzy.wisps.filter(w=>!w.dead);}
   while(frenzy.wisps.length<4+Math.min(3,Math.floor(frenzy.hits/8)))spawnWisp();
   if(due(dt))setMission('<b>Snowball frenzy · '+frenzy.hits+' hits</b><span>'+(touch?'Tap ❄':'Press Space')+' to throw · it aims for you · best '+(p.bestFrenzy||0)+'</span><i style="width:'+Math.max(0,frenzy.left/45*100)+'%"></i><em>'+Math.ceil(frenzy.left)+'s</em>',true,'☃️');
   beacons();
   if(frenzy.left<=0){let f=frenzy;frenzy=null;p.frenzies++;let best=f.hits>(p.bestFrenzy||0);if(best)p.bestFrenzy=f.hits;save();throwBtn.classList.remove('hot');
    earn(10+f.score*3,'Frenzy over · '+f.hits+' hits');if(best&&f.hits>0){setTimeout(()=>popText('New frenzy best: '+f.hits,'big'),2600);scores('frenzy',f.hits)}beacons()}
  }
  if(!job&&!race&&!frenzy&&Math.random()<dt*2){
   if(step()<3)tutorial();
   else{let nd=nextDaily(),tq=Q.tracked(p.quests);
    if(tq)setMission('<b>📜 '+tq.title+'</b><span>'+Q.step(p.quests,tq).text+' · follow the violet light'+(nd?' · 🌟 '+nd:'')+'</span>');
    else setMission('<b>'+(nd?'🌟 Daily: '+nd:'✦ Free roam')+'</b><span>🎅 gifts · ⛸ race · ☃ frenzy · 🛷 sled hill · ✦ '+(world.stars.total-p.stars)+' stars left</span>')}
  }
  if((saveT+=dt)>5){saveT=0;save();checkAch()}
 });
 window.addEventListener('frostlight-star',e=>{
  p.stars=e.detail.count;
  if(p.tutorial===0){p.tutorial=1;save()}
  earn(e.detail.count>=e.detail.total?100:8,e.detail.count>=e.detail.total?'Every star found!':'Star shard '+e.detail.count+'/'+e.detail.total);
 });
 // Quests (quests.js): the log, a beacon and the map goals follow the catalog. A used thing comes from world.js
 // (frostlight-interact); places reached are checked 5 times a second from the tick.
 const qBtn=el('button','g-quests');qBtn.setAttribute('aria-haspopup','dialog');worldEl.append(qBtn);
 const qDlg=el('dialog','g-dialog g-qlog');qDlg.setAttribute('aria-labelledby','qlogTitle');document.body.append(qDlg);
 qBtn.onclick=()=>renderLog().then(()=>{if(!qDlg.open)qDlg.showModal()}).catch(e=>console.error(e));
 qDlg.addEventListener('click',e=>{if(e.target===qDlg)qDlg.close()});
 function drawQuests(){
  let c=Q.count(p.quests),t=Q.tracked(p.quests),txt='📜 Quests '+c.done+'/'+c.total;
  if(qBtn.textContent!==txt)qBtn.textContent=txt;
  qBtn.setAttribute('aria-label','Quest log · '+c.done+' of '+c.total+' done'+(t?' · Now: '+Q.step(p.quests,t).text:''));
  if(qDlg.open)renderLog().catch(()=>{});
 }
 function questPoint(){
  let q=Q.tracked(p.quests),st=q&&Q.step(p.quests,q);
  if(!st||Math.hypot(st.x-world.position.x,st.z-world.position.z)<4)return null;
  return {x:st.x,z:st.z,y:1.8,label:q.line==='carols'?'📜 '+(q.verse?'Page':'Juno'):'📜 Quest',aria:'Walk to: '+st.text,say:'📜 '+st.text,use:st.use?.[0]};
 }
 function follow(q){
  p.quests=Q.track(p.quests,q.id);save();beacons();drawQuests();
  let st=Q.step(p.quests,q);if(!st)return;qDlg.close();
  if(st.use)world.walkTo(st.use[0],st);else{world.goTo(st.x,st.z);world.say('📜 '+st.text)}
 }
 // The log's code loads on its first open (quest-log.js), keeping it out of the first load.
 let questLog=null;
 function renderLog(){return (questLog??=import('./quest-log.js').then(m=>m.renderLog,e=>{questLog=null;throw e})).then(r=>r(qDlg,{s:p.quests,el,follow}))}
 function questEvent(ev){
  let r=Q.advance(p.quests,ev);if(!r.news.length)return;
  p.quests=r.state;save();
  for(const {quest:q,step:i,done} of r.news){
   if(!done){let next=q.steps[i+1].text;popText('📜 Found it!');world.say('📜 '+q.title+' · '+next);ring([659,784,988]);continue}
   earn(q.line==='carols'?40:20,q.title);
   if(q.event)window.dispatchEvent(new CustomEvent('frostlight-quest',{detail:q.event}));
   if(q.event==='choir-finale'){p.carolReward=true;save();applyUnlocks();sky('aurora');ring([523,659,784,880,988,1175,1319,1760]);setTimeout(()=>world.say('🎶 The whole village sings the carol together! · Village carol trail unlocked'),2400)}
   if(q.verse)setTimeout(()=>{world.say('🎶 “'+q.verse+'”');ring([523,659,784,659,880,784])},1200);
   else if(q.story)world.say('📜 '+q.giver+': “'+q.story+'”');
   if(q.line==='village'&&Q.count(p.quests,'village').done===Q.count(p.quests,'village').total){sky('aurora');ring([587,740,880,1109,1319,1760]);setTimeout(()=>world.say('✦ All three village quests complete · The northern lights are dancing!'),2400)}
   if(q.verse&&!Q.open(p.quests).some(o=>o.line==='carols'))setTimeout(()=>popText('🎶 Every carol page is home!','big'),3200);
  }
  checkAch();beacons();drawQuests();
 }
 window.addEventListener('frostlight-interact',e=>questEvent({use:e.detail}));
 questsReady=true;drawQuests();
 // Christmas Eve 5 pm to the end of Christmas Day: one wrapped gift for every player in the village.
 let present=false;
 const giftBtn=el('button','g-gift','🎁 Open your gift');giftBtn.hidden=true;worldEl.append(giftBtn);
 giftBtn.onclick=()=>unwrap();
 function offerGift(s){
  let due=!!s?.finale&&p.xmasGift!==s.year;
  if(due===present)return;
  present=due;world.setPresent(due?PRESENT:null);giftBtn.hidden=!due;beacons();
  if(due)setTimeout(()=>popText('🎁 A wrapped gift is waiting for you in the square','big'),2500);
 }
 function unwrap(){
  let s=season();if(!present||!s?.finale)return;
  p.xmasGift=s.year;p.trail=GIFT_TRAIL[1];save();present=false;
  world.setPresent(null);giftBtn.hidden=true;world.burst(PRESENT.x,PRESENT.z,[1,.4,.45],50);world.burst(PRESENT.x,PRESENT.z,[1,1,1],30);
  ring([784,988,1175,1568]);applyUnlocks();beacons();
  popText('🎁 You unwrapped a Candy cane trail! It’s yours to keep','big');
 }
 window.addEventListener('frostlight-season',e=>offerGift(e.detail));
 drawBadge();applyUnlocks();beacons();tutorial();checkAch();offerGift(season());
 // Title fades away once you start moving.
 setTimeout(()=>worldEl.classList.add('title-gone'),6000);
 window.addEventListener('pagehide',save);
 return {
  trail(){return TRAILS.find(t=>t[1]===p.trail&&t[0]<=level(p.xp))?.[2]},
  finish(r){
   const gold=r.stars>=r.course.goal,bonus=20+r.level*10+(gold?20:0);
   p.sleds++;p.sledStreak=Math.max(p.sledStreak||0,r.peak);
   if(gold)p.goldRuns|=1<<r.level;
   if(!r.hits)p.flawless=true;
   const before=level(p.xp);
   earn(bonus,'Star Run');
   return '+'+bonus+' sparks'+(before!==level(p.xp)?' · Level '+level(p.xp)+' · '+TITLES[level(p.xp)-1]:'');
  }
 };
}
