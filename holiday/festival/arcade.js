import {store} from '../store.js';
import {act,makeRound,result,tick} from './minigames.mjs';
const $=s=>document.getElementById(s);
const gold='#ffdd83',mint='#95ffda',ink='#112443',rose='#ff93ab',violet='#bcb4ff';
const tau=Math.PI*2, pulse=60/72;
const colors=[rose,gold,mint],chimes=[523.25,659.26,783.99];
export function arcade({world,music,startSong}){
 const zone=$('peaGame'),c=$('peaScreen'),g=c.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const heading=$('peaTitle'),hint=$('peaHint'),counts=$('peaCount'),panel=$('peaKeys');
 const stars=Array.from({length:86},()=>[Math.random()*600,Math.random()*243,Math.random()*2+.5]);
 let mode='idle',score=0,clock=0,raf=0,last=0,ship=1,target=1,notes=[],next=0,show=0,lit=-1,litUntil=0,drop=0,flash=[],ctx,best=0,waiting=false,hitId=-1,tally=0,round=null;
 best=Number(store.get('frostlight-pea-medals'))||0;
 const card=()=>{$('peaMedal').textContent=best>=3?'✦ Aurora champion':best?best+' / 3 stars earned':'Three games inside one ship'};
 card();
 const say=s=>{hint.textContent=s};
 function chime(index){
  if(!ctx||ctx.state!=='running'||!Number($('fVol').value))return;
  const now=ctx.currentTime,o=ctx.createOscillator(),gain=ctx.createGain();
  o.frequency.value=chimes[index%3];o.type='sine';
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.105*Number($('fVol').value)/100,now+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,now+.29);o.connect(gain).connect(ctx.destination);o.start(now);o.stop(now+.31);
 }
 function ellipse(x,y,w,h,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
 }
 function star(x,y,r,color){
  g.fillStyle=color;g.beginPath();for(let j=0;j<10;j++){let a=j*tau/10-Math.PI/2,k=j%2?r*.46:r;g.lineTo(x+k*Math.cos(a),y+k*Math.sin(a))}g.closePath();g.fill();
 }
 function label(text,x,y,size,color){
  g.font='800 '+size+'px system-ui';g.textAlign='center';g.fillStyle=color;g.fillText(text,x,y);
 }
 function pea(x,y,k){
  g.save();g.translate(x,y);g.scale(k,k);
  ellipse(0,18,58,17,'#41b8b5');ellipse(0,-6,38,32,ink);ellipse(0,-6,34,30,mint);
  g.fillStyle='#ff536d';g.beginPath();g.moveTo(-28,-26);g.lineTo(10,-54);g.lineTo(41,-41);g.lineTo(20,-42);g.lineTo(28,-24);g.fill();
  ellipse(40,-41,6,6,'#fff7eb');ellipse(0,-26,31,6,'#fff7eb');
  for(const h of [-1,1]){
   ellipse(h*34,-6,7,12,'#fc546b');ellipse(h*14,-9,4,6,ink);ellipse(h*14-1,-11,1.6,1.6,'white');ellipse(h*20,1,5,2,rose);
  }
  g.beginPath();g.strokeStyle=ink;g.lineWidth=2.5;g.arc(0,-1,6,0,Math.PI);g.stroke();
  ellipse(0,15,62,10,ink);ellipse(0,14,60,8,gold);
  for(let j=-2;j<=2;j++)ellipse(20*j,14,3,3,j%2?'#ff758b':'white');
  g.restore();
 }
 function burst(x,y){
  if(!reduced)for(let j=0;j<16;j++)flash.push({x,y,a:j*tau/16,t:clock,color:colors[j%3]});
 }
 function keys(list){
  panel.replaceChildren();
  for(const [text,fn] of list){
   const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;panel.append(b);
  }
 }
 function setup(type,title,msg){
  mode=type;zone.dataset.game=type;zone.focus({preventScroll:true});heading.textContent=title;say(msg);counts.textContent='';clock=0;score=0;flash=[];lit=-1;litUntil=0;last=0;
 }
 function gameMenu(){
  setup('menu','Frostlight Arcade','Pick a quick game. Tap or use the buttons below.');
  keys([['Carol Hero · 3 lanes',()=>startMini('carol')],['Gift Wrap Rush · fold, tape, bow',()=>startMini('wrap')],['Ice Fishing · reel on the glow',()=>startMini('fishing')],['Snow Pea games',catchStars]]);
 }
 function miniAct(value){
  if(!round||round.done)return;
  act(round,value);score=round.score;if(round.kind==='carol')target=(round.seed+round.step*2)%3;counts.textContent=score+' points · '+round.step+' steps';
  if(round.done)finishMini();
 }
 function startMini(kind){
  const title={carol:'Carol Hero',wrap:'Gift Wrap Rush',fishing:'Ice Fishing'}[kind];
  setup(kind,title,kind==='carol'?'Follow the falling notes. Choose a lane with ← → or tap.':kind==='wrap'?'Build each gift: fold, tape, then bow. Tap or press 1, 2, 3.':'Wait for the glow, then reel with Space or tap.');
  round=makeRound(kind,(Math.random()*0xffffffff)>>>0);clock=0;target=round.seed%3;
  if(kind==='carol')keys([['← Lane 1',()=>miniAct(0)],['Lane 2',()=>miniAct(1)],['Lane 3 →',()=>miniAct(2)]]);
  else if(kind==='wrap')keys([['Fold',()=>miniAct(0)],['Tape',()=>miniAct(1)],['Bow',()=>miniAct(2)]]);
  else keys([['Cast',()=>{say('Line in the water. Reel when the bobber shines!');next=clock+1.6}],['♫ Reel · Space',()=>miniAct(Math.sin(clock*2.7)*.3)]]);
 }
 function finishMini(){
  const r=result(round),kind=round.kind,labels={carol:['First Carol','Carol Star'],wrap:['Neat Fold','Gift Artist'],fishing:['First Catch','Lake Legend']};
  const key='frostlight-minigame-'+kind,prior=store.get(key,{best:0,rounds:0,achievements:[]}),ach=[...prior.achievements];
  if(r.steps>=1&&!ach.includes(labels[kind][0]))ach.push(labels[kind][0]);
  const second=kind==='carol'?900:kind==='wrap'?1170:600;
  if(r.score>=second&&!ach.includes(labels[kind][1]))ach.push(labels[kind][1]);
  store.set(key,{best:Math.max(prior.best||0,r.score),rounds:(prior.rounds||0)+1,achievements:ach});
  setup('won',r.won?'Round complete!':'Time’s up!',r.score+' points · '+r.steps+' steps · '+r.misses+' misses · Achievements: '+ach.join(', '));
  counts.textContent=r.score+' points';
  try{fetch('https://frostlight-world.fly.dev/scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({board:'minigame-'+kind,value:r.score,name:'Snow Pea',id:'local-'+crypto.randomUUID()}),signal:AbortSignal.timeout(3500)}).catch(()=>{})}catch{}
  keys([['Play again',()=>startMini(kind)],['Today’s leaders',()=>showRanks(kind,'today')],['All-time leaders',()=>showRanks(kind,'all')],['Choose another game',gameMenu],['Exit arcade',close]]);
 }
 async function showRanks(kind,range){
  say('Loading '+range+' scores…');
  try{
   const r=await fetch('https://frostlight-world.fly.dev/scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({board:'minigame-'+kind}),signal:AbortSignal.timeout(4000)});
   if(!r.ok)throw Error('offline');const data=await r.json(),rows=data.boards?.['minigame-'+kind]?.[range]||[];
   say((range==='today'?'Today':'All time')+' · '+(rows.length?rows.slice(0,5).map((x,i)=>(i+1)+'. '+(x.name||'Snow Pea')+' — '+x.v).join('   '):'No scores yet. Be the first!'));
  }catch{say('Leaderboard unavailable right now. Your score is saved on this device.')}
 }
 function move(i){target=Math.max(0,Math.min(2,i))}
 function catchStars(){
  setup('catch','01 · Star catcher','Pick a lane to catch five stars. Use the arrows or tap the sky.');
  target=ship=1;drop=0;notes=[];next=0;
  keys([['← Left',()=>move(0)],['Middle',()=>move(1)],['Right →',()=>move(2)]]);
 }
 function showEcho(){
  setup('echo','02 · Echo cabin','Watch the lights. Play them back in order.');
  notes=[0,1,2,0].map(()=>Math.floor(Math.random()*3));if(notes.every(n=>n===notes[0]))notes[1]=(notes[0]+1)%3;
  keys([['1   Rose',()=>echo(0)],['2   Gold',()=>echo(1)],['3   Mint',()=>echo(2)],['Repeat',replay]]);
  replay();
 }
 function replay(){
  clock=0;show=0;score=0;next=.55;lit=-1;litUntil=0;say('Watch four notes. Each number has a sound.');
  for(let i=0;i<3;i++)panel.children[i].disabled=true;
 }
 function glow(i){lit=i;litUntil=clock+.37;chime(i)}
 function echo(i){
  if(show<=notes.length)return;
  glow(i);
  if(i!==notes[score]){score=0;say('Try again from the first note, or tap Repeat.');return}
  burst(100+i*200,129);score++;say(score+' of 4 notes matched.');
  if(score===4)win(2);
 }
 function beat(){
  const seconds=(!music.paused&&music.readyState>=3)?music.currentTime:performance.now()/1000;
  return seconds/pulse;
 }
 function rhythm(){
  setup('beat','03 · Ring the sky','Tap on the beat when the rings meet. Light up six bells.');
  hitId=-1;tally=0;
  keys([['♫   Ring   ·   Space',ring]]);
 }
 function ring(){
  const b=beat(),j=Math.round(b);
  if(hitId===j)return;
  const delta=Math.abs(b-j);
  if(delta>.255){say('Almost! Tap as the ring turns gold.');return}
  hitId=j;glow(score%3);burst(300,115);score++;tally+=delta<.12?2:1;
  say(delta<.12?'Right on the beat!':'You got it!');
  if(score===6)win(3);
 }
 function win(n){
  best=Math.max(n,best,store.update('frostlight-pea-medals',s=>Math.max(Number(s)||0,n)));card();
  setup('won',['','A hatch opens!','A hidden dance floor!','Aurora champion'][n],['','Five stars power the saucer. A tune is waiting inside.','You cracked the code. Now light the bells on the dance floor.','The Snow Peas light the sky for you. You earned '+tally+' of 12 beat points.'][n]);
  counts.textContent='★'.repeat(n)+'☆'.repeat(3-n);burst(300,104);
  world.burst(6,12,[.5,.94,.98],n*7);
  if(n===3)world.setWeather('aurora');
  keys([[['','Enter the saucer →','Play the bonus round →','Play again'][n],[null,showEcho,rhythm,catchStars][n]],['Exit arcade',close]]);
  panel.firstChild.focus({preventScroll:true});
 }
 function paint(dt){
  const sky=g.createLinearGradient(0,0,0,250);
  sky.addColorStop(0,'#091735');sky.addColorStop(.65,'#174566');sky.addColorStop(1,'#458b90');g.fillStyle=sky;g.fillRect(0,0,600,250);
  for(const [x,y,r] of stars)ellipse(x,reduced?y:(y+clock*r*3)%250,r*.7,r*.7,'#c5e8fc');
  for(let k=0;k<14;k++){
   const x=k*49-22,y=187+18*Math.sin(k*4.9);
   g.fillStyle='#15395a';g.beginPath();g.moveTo(x-50,251);g.lineTo(x,y);g.lineTo(x+65,251);g.fill();
   g.fillStyle='#275c73';g.fillRect(x+5,y+24,27,32);g.fillStyle=gold;g.fillRect(x+11,y+31,5,6);
  }
  ellipse(315,271,398,39,'#d0effd');
  const bob=reduced?0:Math.cos(clock*4)*3;
  if(mode==='catch'){
   if(clock>=next){let lane=(drop===0?1:(notes.at(-1)?.lane+1+Math.floor(Math.random()*2))%3);if(!Number.isInteger(lane))lane=drop%3;notes.push({lane,birth:clock});drop++;next=clock+(reduced?1.65:1.15)}
   ship+=(target-ship)*(reduced?1:1-Math.exp(-dt*23));
   for(let i=0;i<3;i++){
    if(i===target){g.fillStyle='#8eeed915';g.fillRect(i*200+3,0,194,236)}
    label(['1','2','3'][i],100+i*200,30,21,i===target?mint:'#90a8bc');
   }
   for(const a of notes){
    let x=a.lane*200+100,y=33+(clock-a.birth)*(reduced?79:105);
    if(y>172&&y<221&&target===a.lane&&Math.abs(ship-target)<.35){a.gone=true;score++;burst(x,165);chime(score%3)}
    else if(y>240)a.gone=true;
    else {star(x,y,25,'#ffda7930');star(x,y,18,gold)}
   }
   notes=notes.filter(a=>!a.gone);pea(100+200*ship,202+bob,.98);
   counts.textContent=score+' / 5 ★';
   if(score>=5)win(1);
  }else if(mode==='echo'){
   if(clock>next&&show<=4){
    if(show<4){glow(notes[show]);say('Listen · '+(notes[show]+1)+'  '+['Rose','Gold','Mint'][notes[show]])}
    else{say('Your turn. Tap the four notes in order.');for(let i=0;i<3;i++)panel.children[i].disabled=false}
    show++;next=clock+.76;
   }
   for(let j=0;j<3;j++){
    const on=lit===j&&clock<litUntil,x=100+j*200;
    if(on)ellipse(x,127,78,78,colors[j]+'51');
    ellipse(x,127,on?62:47,on?62:47,on?colors[j]:'#0a2645');
    label(String(j+1),x,142,43,on?ink:colors[j]);
    panel.children[j].classList.toggle('lit',on);
   }
   for(let j=0;j<4;j++)ellipse(246+j*36,30,8,8,j<(show<5?show:score)?gold:'#44627e');
   counts.textContent=show<5?'Listen':score+' / 4';
  }else if(mode==='beat'){
   const d=Math.abs(beat()-Math.round(beat())),on=d<=.255;
   g.lineWidth=4;g.strokeStyle=on?gold:'#7899bd';g.beginPath();g.arc(300,122,70+(reduced?0:d*82),0,tau);g.stroke();
   g.strokeStyle=mint;g.beginPath();g.arc(300,122,71,0,tau);g.stroke();
   label(on?'RING':'···',300,133,32,on?gold:mint);
   for(let j=0;j<6;j++)star(100+400*(j%2),55+65*Math.floor(j/2),19,j<score?gold:'#506f88');
   counts.textContent=score+' / 6';
  }else if(['carol','wrap','fishing'].includes(mode)){
   if(mode==='carol'){
    for(let i=0;i<3;i++){const x=100+i*200,correct=(round.seed+round.step*2)%3===i;ellipse(x,205,70,20,i===target?mint:'#284d68');label(['←','♫','→'][i],x,155+Math.sin(clock*4+i)*24,46,correct?gold:colors[i]);if(correct)star(x,80+Math.sin(clock*4)*10,20,gold)}
    label('♫  CAROL HERO  ♫',300,38,24,gold);
   }else if(mode==='wrap'){
    let gifts=Array.from({length:3},(_,i)=>i<round.step%3);
    ellipse(300,144,82,63,'#d94f69');g.fillStyle=gold;g.fillRect(287,82,26,125);g.fillRect(245,130,110,24);
    label(gifts.every(Boolean)?'✦ GIFT READY ✦':['Fold','Tape','Bow'][round.step%3]+' the gift',300,55,24,gold);
   }else{
    ellipse(300,175,250,42,'#347b91');ellipse(300,158,13,22,Math.abs(Math.sin(clock*2.7))<.22?gold:'#f4fbff');
    label(Math.abs(Math.sin(clock*2.7))<.22?'REEL NOW!':'Wait for the glow',300,60,24,gold);
   }
   counts.textContent=round.score+' points · '+round.step+' / '+(mode==='carol'?12:mode==='wrap'?9:4);
  }else if(mode==='won'){
   for(let i=-1;i<=1;i++)pea(300+176*i,129+bob*(i||-1),i===0?1.54:.86);
   label(counts.textContent,300,211,32,gold);
  }
  for(const p of flash){const t=clock-p.t;if(t>=0&&t<.64)star(p.x+157*t*Math.cos(p.a),p.y+166*t*Math.sin(p.a)+61*t*t,7*(1-t/.65),p.color)}
  flash=flash.filter(p=>clock-p.t<.65);
 }
 function frame(now){
  if(mode==='idle')return;
  const dt=last?Math.min(.085,(now-last)/1000):0;last=now;clock+=dt;
  if(round&&!round.done){tick(round,dt);if(round.kind==='fishing')panel.children[1].textContent=Math.abs(Math.sin(clock*2.7))<.22?'♫ Reel · Space · NOW':'♫ Reel · Space';if(round.done)finishMini()}
  paint(dt);raf=requestAnimationFrame(frame);
 }
 function close(){
  if(mode==='idle')return;
  waiting=false;mode='idle';cancelAnimationFrame(raf);zone.hidden=true;$('peaLaunch').hidden=false;$('fScene').hidden=false;
  round=null;ctx?.suspend().catch(()=>{});if(location.hash==='#arcade')history.replaceState(null,'','#festival');
 }
 function open(event){
  if(mode!=='idle')return;
  try{if(window.AudioContext){ctx??=new AudioContext();ctx.resume().catch(()=>{})}}catch{}
  waiting=!event&&music.paused;
  if(!waiting&&music.paused)startSong();
  $('peaLaunch').hidden=true;$('fScene').hidden=true;zone.hidden=false;
  history.replaceState(null,'','#arcade');gameMenu();raf=requestAnimationFrame(frame);
  zone.focus({preventScroll:true});zone.scrollIntoView({block:'nearest'});
 }
 function activate(e){
  if(mode==='idle'||e.target===$('peaBack')||e.key==='Escape'||e.key==='Tab')return;
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  if(!waiting)return;
  waiting=false;
  if(music.paused)startSong();
 }
 for(const type of ['pointerdown','keydown','click'])zone.addEventListener(type,activate,true);
 $('fPlay').addEventListener('click',()=>{waiting=false},true);
 c.onpointerdown=e=>{
  e.preventDefault();const box=c.getBoundingClientRect();const i=Math.max(0,Math.min(2,Math.floor((e.clientX-box.left)*3/box.width)));
  if(mode==='catch')move(i);else if(mode==='echo')echo(i);else if(mode==='beat')ring();else if(mode==='carol')miniAct(i);
 };
 zone.onkeydown=e=>{
  if(e.repeat)return;
  let key=e.key.toLowerCase();
  if(key==='escape'){e.preventDefault();close();$('peaPlay').focus();return}
  if(mode==='catch'&&['arrowleft','a','arrowright','d'].includes(key))move(target+(['a','arrowleft'].includes(key)?-1:1));
  else if(['1','2','3'].includes(key)&&['catch','echo'].includes(mode))(mode==='catch'?move:echo)(Number(key)-1);
  else if(['1','2','3'].includes(key)&&mode==='wrap')miniAct(Number(key)-1);
  else if(['arrowleft','a','arrowright','d'].includes(key)&&mode==='carol')miniAct(['arrowleft','a'].includes(key)?0:2);
  else if(e.code==='Space'&&mode==='fishing')miniAct(Math.sin(clock*2.7)*.3);
  else if(mode==='beat'&&e.code==='Space')ring();
  else return;
  e.preventDefault();e.stopPropagation();
 };
  $('peaPlay').onclick=open;$('peaBack').onclick=()=>{close();$('peaPlay').focus()};
 return {open,close};
}
