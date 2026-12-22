import {newRide,startRide,pauseRide,jump,advanceRide,pistes} from './sled.js';
import {makeView} from './run-view.js';
import {store} from './store.js';

const icons={
 village:'<path d="M3 21V10l9-7 9 7v11H3Zm5 0v-7h6v7M1 11l11-9 11 9M17 5V2h3v6"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
 quiet:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
 pause:'<path stroke-width="5" d="M8 5v14M16 5v14"/>',
 play:'<path d="M6 4v16l14-8z" fill="currentColor"/>',
 next:'<path d="m9 5 7 7-7 7"/>',prev:'<path d="m15 5-7 7 7 7"/>',
 outfit:'<path d="M8 3q4 6 8 0l7 4-3 6-3-2v10H7V11l-3 2-3-6z"/>',
 jump:'<path d="M12 20V4M4 12l8-8 8 8"/>',
 heart:'<path fill="#ff6378" stroke="#ffabb0" stroke-width="1.4" d="M12 21C-10 7 6-3 12 6 18-3 34 7 12 21Z"/><path d="M5 9q.1-2 2-2" stroke="#ffe6cf"/>',
 star:'<path fill="#ffd74a" stroke="#ffec9a" stroke-width="1.4" d="m12 1 3.4 6.8 7.4 1.1-5.4 5.3 1.2 7.6-6.6-3.6-6.6 3.6 1.2-7.6-5.4-5.3 7.4-1.1Z"/><path d="m12 3-.1 9L9 9Z" stroke="none" fill="#fff7d1"/>'
};
const glyph=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';

export function downhill({world,outfit,sound,startAudio,mute,muted,finish,trail}){
 const host=document.querySelector('.world'),dialog=document.querySelector('#closet'),covered=()=>!!document.querySelector('dialog[open]');
 const section=document.createElement('section');section.id='downhill';
 section.setAttribute('aria-label','Frostlight Star Run');
 section.innerHTML=`
 <canvas id="slope" tabindex="0" aria-label="Downhill sledding. Move with arrows or A and D. Jump with Space. Escape pauses. On touch screens drag to steer and tap to jump."></canvas>
 <div class="run-bar">
  <div class="tally glass"><div title="Stars collected">${glyph('star')} <b id="coins">0</b></div>
  <div id="lives">${glyph('heart').repeat(3)}</div></div>
  <div class="run-tools">
   <button id="toTown" class="glass" aria-label="Explore village">${glyph('village')} Village</button>
   <button class="glass" id="runMusic"></button>
   <button class="glass" id="halt" aria-label="Pause" hidden>${glyph('pause')}</button>
  </div>
 </div>
 <div id="runTitle"><h1>Frostlight</h1><div><i></i>✦ <span>Star Run</span> ✦<i></i></div></div>
 <div id="route" class="glass">
  <button id="prevTrail" aria-label="Previous course">${glyph('prev')}</button>
  <div aria-live="polite"><b id="courseName"></b><small id="courseInfo"></small></div>
  <button id="nextTrail" aria-label="Next course">${glyph('next')}</button>
 </div>
 <button id="runOutfit" class="glass">${glyph('outfit')} Character</button>
 <div id="go">
  <button id="launch" class="gold">${glyph('play')} Start Run</button>
  <div class="run-hint"><span><kbd>←</kbd> <kbd>→</kbd> Steer &nbsp;&nbsp; <kbd>Space</kbd> Jump</span><span>Drag to steer &nbsp; · &nbsp; Tap to jump</span></div>
 </div>
 <div id="progress" hidden><div><span id="points"></span><span id="distance"></span></div><div class="run-meter"><i></i></div></div>
 <div id="callout" role="status"></div>
 <button id="leap" class="glass" aria-label="Jump" hidden>${glyph('jump')} Jump</button>
 <div id="recap" class="glass" hidden>
  <div class="run-label" id="resultCourse"></div><h2 id="result"></h2>
  <div id="stats"></div><div id="earned"></div><p id="best"></p>
  <button id="again" class="gold"></button>
  <div class="secondary"><button id="retry">Restart</button><button id="routes">Courses</button></div>
 </div>`;
 host.append(section);
 const parts=new Map([...section.querySelectorAll('[id]')].map(node=>[node.id,node]));
 const el=id=>parts.get(id),canvas=el('slope'),paint=makeView(canvas);
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const meter=el('progress').querySelector('i');
 const sparks=[],down=new Set(),control={steer:0,aim:null};
 let r=newRide(),active=false,raf=0,prev=0,time=0,finger=null,message='',until=0,record=false;
 const bests=pistes.map((_,i)=>{
  return Math.max(0,Number(store.get('frostlight-run-'+i))||0)
 });
 function note(text,seconds=1){message=text;until=time+seconds}
 function updateMute(){
  const b=el('runMusic');b.innerHTML=glyph(muted()?'quiet':'sound');
  b.title=muted()?'Turn on sound':'Mute music and effects';b.setAttribute('aria-label',b.title);
 }
 function toggle(on){
  active=on;section.hidden=!on;host.classList.toggle('riding',on);world.suspend(on);
  document.querySelector('#wear').textContent=on?'Back to the sled':'See my character on the map';
  if(!on){
   pause();cancelAnimationFrame(raf);raf=0;document.querySelector('#scene').focus({preventScroll:true});
   return;
  }
  prev=0;refresh();updateMute();schedule();
 }
 function reset(index){
  r=newRide((index+pistes.length)%pistes.length);sparks.length=0;record=false;
  message='';until=0;prev=0;clearInput();refresh();schedule();
 }
 function begin(){
  startRide(r);prev=0;startAudio();refresh();
  canvas.focus({preventScroll:true});schedule();
 }
 function clearInput(){down.clear();finger=null;control.aim=null;control.steer=0}
 function pause(){
  clearInput();
  if(r.phase==='running'){pauseRide(r);refresh()}
 }
 function effect(event){
  const notes={gate:[659,988,1319],heart:[784,1175],jump:[392],hit:[164,110],clear:[988,1319]};
  if(event==='end'){
   const won=r.phase==='finished';
   if(won)label('earned',finish(r));
   record=won&&r.score>bests[r.level];
   if(record){
    bests[r.level]=r.score;
    store.update('frostlight-run-'+r.level,s=>Math.max(Number(s)||0,r.score));
   }
   clearInput();refresh();sound(won?[523,659,784,1047,1319]:[392,329,262]);return;
  }
  if(event==='star'){
   sound([[523,587,659,784,880,1047,1175,1319][(r.combo-1)%8]]);
   if(r.combo%5===0)note(r.combo+' in a row   ×'+Math.min(5,1+r.combo/5),.85);
  }else if(notes[event])sound(notes[event]);
  if(event==='gate')note('Star magnet + speed!',1.7);
  if(event==='heart')note('♥  +50');
  if(event==='clear')note('Clean jump!  +75');
  if(event==='hit')note('Ouch!  −1 ♥',.8);
  if(!['hit','star','gate','heart','clear'].includes(event))return;
  for(let i=0;i<14;i++)sparks.push({x:(Math.random()-.5)*280,y:Math.random()*270,t:time,col:event==='hit'?'#ff5677':i%2?'#ffb30a':'#fffde1'});
 }
 function label(id,value){
  const node=el(id),str=String(value);
  if(node.textContent!==str)node.textContent=str;
 }
 function refresh(){
  const ready=r.phase==='ready',moving=r.phase==='running',paused=r.phase==='paused',won=r.phase==='finished';
  for(const key of ['runTitle','route','go','runOutfit'])el(key).hidden=!ready;
  for(const key of ['progress','leap','halt','callout'])el(key).hidden=!moving;
  el('recap').hidden=ready||moving;
  section.dataset.phase=r.phase;
  const best=bests[r.level];
  label('courseName',r.course.name);
  label('courseInfo',r.course.length+' m  ·  '+['Easy','Brisk','Expert'][r.level]+(best?'  ·  Best '+best:''));
  if(!ready&&!moving){
   const medal=won&&r.stars>=r.course.goal;
   el('earned').hidden=!won;
   label('resultCourse',r.course.name+'   ·   '+Math.floor(r.z)+' m');
   label('result',paused?'Paused':won?medal?'Gold run!':'Trail complete':'Snowed in!');
   label('stats',r.score.toLocaleString()+' pts   ·   ★ '+r.stars+'   ·   '+r.seconds.toFixed(1)+' s');
   label('best',paused?'Follow stars, fly through green gates and jump over logs and snowmen.':
    (record?'New personal best!':best?'Best '+best.toLocaleString()+' pts':'Finish to set a personal best.')+
    (medal?'   ✦   '+r.peak+' star streak':'   Gold at '+r.course.goal+' stars.'));
   label('again',paused?'Resume':won?(r.level===pistes.length-1?'First course':'Next course'):'Try again');
   el('retry').hidden=!won&&!paused;
  }
  updateHud();
 }
 function updateHud(){
  label('coins',r.stars);
  if(el('lives').dataset.n!==String(r.lives)){
   el('lives').dataset.n=r.lives;el('lives').setAttribute('aria-label',r.lives+(r.lives===1?' life':' lives'));
   Array.from(el('lives').children).forEach((node,i)=>node.style.opacity=i>=r.lives?.2:1);
  }
  if(r.phase!=='running')return;
  label('points',r.score.toLocaleString()+' pts');
  label('distance',Math.floor(r.z)+' / '+r.course.length+' m');
  meter.style.transform='scaleX('+r.z/r.course.length+')';
  const log=r.items.find(a=>!a.used&&a.kind==='log'&&a.z>r.z);
  const warn=log&&log.z-r.z<(r.course.speed+4)*.78&&!r.y;
  label('callout',warn?'Jump!':time<until?message:r.boost?'✦  Boost':r.z<24?'Follow the stars':r.z>r.course.length-22?'Finish!':'');
 }
 function schedule(){if(active&&!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
 new ResizeObserver(()=>{prev=0;schedule()}).observe(canvas);
 for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>{prev=0;schedule()});
 function frame(ms){
  raf=0;if(!active||document.hidden||covered())return;
  const dt=prev?(ms-prev)/1000:0;
  if(r.phase!=='running'&&prev&&dt<1/30){schedule();return}
  prev=ms;
  if(r.phase==='running'||!calm&&['ready','finished'].includes(r.phase))time+=Math.min(.1,dt);
  control.steer=Number(down.has('arrowright')||down.has('d'))-Number(down.has('arrowleft')||down.has('a'));
  advanceRide(r,control,dt,effect);
  while(sparks.length&&time-sparks[0].t>.5)sparks.shift();
  if(r.phase==='running')updateHud();
  paint(r,time,outfit(),sparks,calm,trail());
  if(r.phase==='running'||!calm&&['ready','finished'].includes(r.phase))schedule();
 }
 el('toTown').onclick=()=>toggle(false);
 el('runMusic').onclick=()=>{mute();updateMute();if(r.phase==='running')canvas.focus({preventScroll:true})};
 el('runOutfit').onclick=()=>dialog.showModal();
 el('nextTrail').onclick=()=>reset(r.level+1);
 el('prevTrail').onclick=()=>reset(r.level-1);
 el('launch').onclick=begin;el('halt').onclick=pause;
 el('routes').onclick=()=>reset(r.level);
 el('retry').onclick=()=>{reset(r.level);begin()};
 el('again').onclick=()=>{
  if(r.phase!=='paused')reset(r.phase==='finished'?r.level+1:r.level);
  begin();
 };
 el('leap').onpointerdown=e=>{e.preventDefault();jump(r)};
 el('leap').onclick=e=>{if(e.detail===0)jump(r)};
 window.addEventListener('keydown',e=>{
  if(!active||covered()||e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.key.toLowerCase();
  if((k===' '||k==='enter')&&e.target.closest('button'))return;
  if(k==='escape'||k==='p'){
   if(!e.repeat){if(r.phase==='paused')begin();else pause()}
   return;
  }
  if(!['a','d','w','arrowleft','arrowright','arrowup',' ','enter'].includes(k))return;
  e.preventDefault();
  if(k==='enter'&&!e.repeat&&r.phase!=='ready'&&r.phase!=='running'){el('again').click();return}
  if(r.phase==='ready'&&!e.repeat)begin();
  if(r.phase!=='running')return;
  down.add(k);if(!e.repeat&&[' ','arrowup','w'].includes(k))jump(r);
 });
 window.addEventListener('keyup',e=>down.delete(e.key.toLowerCase()));
 window.addEventListener('blur',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{prev=0;schedule()}});
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  if(r.phase==='ready')begin();
  if(r.phase!=='running')return;
  if(finger){jump(r);return}
  finger={id:e.pointerId,x:e.clientX,start:r.x,moved:false};canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  if(finger?.id!==e.pointerId)return;
  const dx=e.clientX-finger.x;
  if(Math.abs(dx)>4)finger.moved=true;
  if(finger.moved)control.aim=finger.start+dx*9/Math.min(600,canvas.clientWidth);
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(finger?.id!==e.pointerId)return;
  if(!finger.moved&&e.type==='pointerup')jump(r);
  finger=null;control.aim=null;
 };
 return ()=>toggle(true);
}
