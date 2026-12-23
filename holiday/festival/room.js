// The festival dialog: its stages, music, votes, replay, lessons and guides. stages.js loads it on first use.
import {season} from '../season.js?v=1';
const $=id=>document.getElementById(id);
const endpoint='https://frostlight-world.fly.dev/festival';
const invite='https://bitdepth.audio/holiday/#festival';
const modes={
 party:[6,'01   /   PARTY','New Life','Six holiday sounds. A new stop every 30 seconds.','Dance'],
 meditate:[13,'02   /   MEDITATE','Snowlight','Follow the light at your own pace.','Send a star'],
 pray:[20,'03   /   PRAY','The hearth','A place for any faith or none.','Light a candle']
};
const titles={riddim:'Riddim',ambient:'Ambient',breaks:'Breaks',house:'Holiday house'};
const set=Array(12).fill('house');
const tour=['Christmas house','Parang lights','Festival of lights','New Year bells','Posada dance','Hogmanay reel'];
// From Dec 26 the first stop is the Winter house, so no Christmas copy is left after the day.
const stop=i=>i===0&&!season().christmas?'Winter house':tour[i];
export function festivalRoom(world,quiet){
 const box=$('fest'),film=$('fFilm'),song=new Audio(),lesson=new Audio();
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
 const votes=[...box.querySelectorAll('[data-genre]')],tabs=[...box.querySelectorAll('[data-stage]')];
 let began=0;let mode,genre,playing=false,room=null,localEnd=0,choice='',region='',timer,refresh,lessonNo=10,busy=false,generation=0;
 // The replay player loads when the festival first opens; until then it has nothing to stop.
 let replay={off(){},close(){}},replayLoad=null;
 const openReplay=()=>(replayLoad??=import('./replay.js?v=3').then(m=>replay=m.setupReplay(pause,()=>lesson.pause()))).then(r=>{if(box.open)r.open()}).catch(e=>console.error(e));
 $('fFull').hidden=!document.fullscreenEnabled;
 $('fFull').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('.world').requestFullscreen()}catch{text('fNote','Full screen is unavailable in this browser.')}};
 document.addEventListener('fullscreenchange',()=>text('fFull',document.fullscreenElement?'Exit full screen':'Full screen'));
 const sparks=new Set();
 const text=(k,v)=>$(k).textContent=v;
 const vol=()=>{lesson.volume=$('fVol').value/100;song.volume=lesson.volume*(mode==='party'?1:.52)*(lesson.paused?1:.15)};
 song.loop=true;lesson.onpause=lesson.onplaying=()=>{vol();text('fLesson',lesson.paused?'▶ Sample lesson':'Ⅱ Pause lesson')};
 $('fVol').oninput=vol;
 function pause(){song.pause();playing=false;text('fPlay','▶ Listen')}
 async function play(){
  replay.off();playing=true;vol();
  try{await song.play();text('fPlay','Ⅱ Pause')}catch(err){if(err.name!=='AbortError'){pause();text('fNote','Playback paused. Tap Listen to try again.')}}
 }
 function tune(k){
  if(genre!==k){if(mode==='party'){text('fName',modes.party[2]);text('fDesc',k==='house'?modes.party[3]:'Selected by the crowd.')}genre=k;song.src='festival/'+(k==='house'?'holiday-world':k)+'.mp3';if(playing)play()}
  if(mode==='party')text('fStage','01   /   PARTY   ·   '+titles[k].toUpperCase());
 }
 $('fPlay').onclick=()=>playing?pause():play();
 // The arcade and the starlings load when the festival first opens, not with the village.
 let games=null,extras=null;
 const loadExtras=()=>extras??=Promise.all([import('./arcade.js?v=2'),import('./flock.js')]).then(([a,f])=>{
  games=a.arcade({world,music:song,startSong:play});f.starlings($('fFlock'));return games;
 });
 $('peaPlay').onclick=e=>loadExtras().then(g=>g.open(e));
 function stage(name){
  if(mode===name&&box.open)return;
  games?.close();
  const [x,head,title,desc,action]=modes[name];
  began=Date.now();replay.off();mode=box.dataset.mode=name;
  lesson.pause();if(mode==='pray')pause();
  world.setPosition(x,15.5);world.setOverview(true);
  for(const t of tabs)t.setAttribute('aria-pressed',String(t.dataset.stage===mode));
  for(const [k,v] of Object.entries({fStage:head,fName:title,fDesc:desc,fAct:action,fNote:'',fQuiet:name==='pray'?'Keep a thought for someone in silence. Your candle stays with you.':'Let the light expand and settle. Rest here as long as you like.'}))text(k,v);
  $('fParty').hidden=name!=='party';$('fRest').hidden=name==='party';
  tune(name==='party'?(room?.winner||set[(room?.round||0)%12]):'ambient');vol();
  if(name==='party'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   // The poster loads with the party stage, not with the village.
   film.poster||='festival/cells.jpg';if(!film.src)film.src='festival/cells.mp4';film.play().catch(()=>{});
  }else film.pause();
 }
 function scatter(n){
  world.burst(modes[mode][0],12,[.79,.93,1],n);
  for(let i=0;i<n;i++){
   let p=document.createElement('i');p.textContent=mode==='pray'?'✧':'✦';p.style.left=Math.random()*96+'%';p.style.animationDelay=Math.random()*.65+'s';
   box.querySelector('.f-flames').append(p);setTimeout(()=>p.remove(),4300);
  }
 }
 $('fAct').onclick=()=>{
  sparks.add(mode);scatter(12);
  text('fNote',({party:'The snow is dancing with you.',meditate:'One more star over the lake.',pray:'A candle glows for your intention.'})[mode]);
  if(sparks.size===3){sparks.clear();scatter(25);world.setWeather('aurora');text('fNote','✦ Three lights found. A hidden aurora opens above the village.');film.src='festival/portal.mp4';if(mode==='party')film.play().catch(()=>{})}
 };
 async function send(payload,keepalive=false){
  const r=await fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive,signal:keepalive?undefined:AbortSignal.timeout(5500)});
  if(!r.ok)throw Error('Festival unavailable');
  return r.json();
 }
 function update(d){
  if(!box.open||d.now<(room?.now||0))return;
  if(room?.round!==d.round){
   choice='';if(mode==='party')tune(d.winner||set[d.round%12]);
   text('fBallot',d.winner?'The crowd chose '+titles[d.winner]+'. Vote for the next passage.':'Choose the next 30 seconds. Change your vote anytime.');
  }
  if($('fRequest').textContent!==(d.board||''))text('fRequest',d.board||'');
  room=d;localEnd=Date.now()+d.until-d.now;
  for(const el of votes){el.disabled=false;el.querySelector('i').textContent=d.votes[el.dataset.genre];el.setAttribute('aria-pressed',String(choice===el.dataset.genre))}
  text('fPlaces',Object.entries(d.places).map(([s,n])=>s+' · '+n).join('    ')||'No regions shared yet.');
  tick();
 }
 function tick(){
  if(!box.open)return;
  const sec=Math.ceil((30000-Date.now()%30000)/1000);
  text('fNextBuild','Next village build in '+sec+'s');
  if(mode==='party'&&genre==='house'&&!song.paused){
   const i=Math.floor(song.currentTime/30)%6;
   text('fName',stop(i));text('fDesc','Next · '+stop((i+1)%6)+' in '+Math.ceil(30-song.currentTime%30)+'s');
  }
  const elapsed=Math.floor((Date.now()-began)/1000);
  if(mode==='meditate')text('fBreathe','Light cycle · '+(10-elapsed%10)+'s');
  if(mode==='pray')text('fBreathe','Quiet minute · '+(60-elapsed%60)+'s');
  text('fCountdown',!lesson.paused&&Number.isFinite(lesson.duration)?' · '+Math.ceil(lesson.duration-lesson.currentTime)+'s left':'');
  if(room)text('fClock','Next pick · '+Math.max(0,Math.ceil((localEnd-Date.now())/1000))+'s');
 }
 setInterval(tick,1000);tick();
 async function sync(){
  if(busy||!box.open)return;busy=true;
  const g=generation;
  try{const d=await send({});if(g===generation)update(d)}
  catch{if(g===generation){room=null;text('fClock','Offline');votes.forEach(b=>b.disabled=true);text('fBallot','Voting will reconnect automatically. Music is still available.')}}
  finally{busy=false}
 }
 for(const el of votes){
  el.disabled=true;
  el.onclick=async()=>{
   if(!room)return;
   let vote=el.dataset.genre;
   try{const d=await send({id,vote,round:room.round});if(d.now<(room?.now||0))return;choice=vote;update(d);text('fBallot','Your vote for '+titles[vote]+' is in. Tap another sound to change it.')}
   catch{await sync();text('fBallot','That vote didn’t go through. Try the current round.')}
  };
 }
 async function shareRegion(next){
  const g=generation;
  try{
   const d=await send({id,region:next});
   if(g!==generation||!box.open){if(next)send({id,region:''},true).catch(()=>{});return}
   region=next;update(d);$('fRemove').hidden=!region;
   text('fPrivate',next?'Sharing '+next+' in the public count.':'Your region is private.');
  }catch{text('fPrivate','Region change could not be confirmed. Counts expire after 90 seconds.')}
 }
 $('fShareRegion').onclick=()=>{const next=$('fRegion').value;if(next)shareRegion(next);else text('fPrivate','Choose a region first.')};
 $('fRemove').onclick=()=>{region='';$('fRegion').value='';shareRegion('')};
 function disconnect(){
  games?.close();replay.close();generation++;clearInterval(timer);clearInterval(refresh);
  if(region)send({id,region:''},true).catch(()=>{});
  region='';$('fRegion').value='';$('fRemove').hidden=true;text('fPrivate','Your region is private.');
  pause();film.pause();lesson.pause();mode=null;
 }
 function open(name='party'){
  if(box.open)return stage(name);
  quiet();box.showModal();openReplay();stage(name);box.scrollTop=0;loadExtras().catch(e=>console.error(e));
  if(!['#festival','#arcade'].includes(location.hash))history.replaceState(null,'','#festival');
  sync();let check=0;
  timer=setInterval(()=>{if(++check%5===0||(room&&Date.now()>=localEnd))sync()},1000);
  refresh=setInterval(()=>{if(region)shareRegion(region)},40000);
 }
 tabs.forEach(el=>el.onclick=()=>stage(el.dataset.stage));
 $('fLeave').onclick=()=>box.close();
 box.onclose=()=>{disconnect();if(location.hash==='#festival')history.replaceState(null,'',location.pathname+location.search)};
 window.addEventListener('pagehide',()=>{if(box.open)box.close();disconnect()});
 function route(){
  if(!['#festival','#arcade'].includes(location.hash))return;
  open();if(location.hash==='#arcade')loadExtras().then(g=>g.open());else games?.close();
 }
 $('fInvite').onclick=async()=>{
  try{if(navigator.share)await navigator.share({title:'Frostlight Winter Festival',url:invite});else{await navigator.clipboard.writeText(invite);text('fNote','Festival link copied.')}}
  catch(e){if(e.name!=='AbortError')text('fNote',invite)}
 };
 const lessons=['Sound into numbers','Make a drum machine','Rotate a pattern','Assemble a computation','A spark becomes a pattern','Mutate a beat','A conversation in melody','Three rules for a flock','Four against three','Let the crowd play','Find the offbeat','Count around a circle','Make an echo','Grow a snowflake','Follow a melody','Count the lights','Make space for the kick','Connect the stars'];
 function selectLesson(step){
  const resume=!lesson.paused;lesson.pause();lessonNo=(lessonNo+lessons.length+step)%lessons.length;
  lesson.removeAttribute('src');lesson.load();text('fSubject',(lessonNo+1)+' / '+lessons.length+' · '+lessons[lessonNo]);
  if(resume)$('fLesson').click();
 }
 $('fNext').onclick=()=>selectLesson(1);$('fPrev').onclick=()=>selectLesson(-1);
 $('fLesson').onclick=()=>{replay.off();if(!lesson.paused)return lesson.pause();if(!lesson.getAttribute('src'))lesson.src='festival/lesson-'+lessonNo+'.mp3';vol();lesson.play().catch(()=>text('fReply','Tap the lesson to retry.'))};
 let bits=[1,0,1,1];
 function draw(){
  const row=$('fSteps');row.replaceChildren();
  bits.forEach((bit,i)=>{const b=document.createElement('button');b.textContent=bit;b.setAttribute('aria-pressed',String(!!bit));b.setAttribute('aria-label','Beat '+(i+1));b.onclick=()=>{bits[i]^=1;draw()};row.append(b)});
  const b=document.createElement('button');b.textContent='Rotate →';b.onclick=()=>{bits.unshift(bits.pop());draw();if(bits.join('')==='1110'){scatter(18);text('fReply','✦ You found the three-beat comet. The empty beat is now last.')}};row.append(b);
 }
 draw();
 const guides=[
 ['Computing',/flock|bird|boid|life|emerge/i,'Each bird keeps some distance from its neighbors, matches their direction and turns toward their center. Try tapping the stage to scatter them. Lesson 8 explains the three rules.'],
 ['Music',/polyrhythm|four against three/i,'Count 12 equal ticks. Tap on ticks 1, 4, 7 and 10 with one hand. Tap on 1, 5 and 9 with the other. Both hands meet at the next 1.'],
 ['Music',/bass|synth|oscillat|voice|vocal/i,'Loop one cycle of a vowel. Repeat it 44 times a second for a low note. Double the speed and hear it climb an octave. The sub and the brighter talking bass here start with the same idea.'],
 ['Music',/beat|rhythm|music|drum|bpm|tempo|genre|remix/i,'This set runs at 144 beats a minute. Four beats last about 1.67 seconds. Try tapping the lit steps below and resting on the dark ones. Rotate the pattern and try it again.'],
 ['Computing',/comput|discrete|sample|number|code|bit|universe|program|pattern|rotate/i,'Pick a signal, such as loudness. Measure it at regular intervals. Write 1 above a threshold and 0 below it. Each 1 can light a window or trigger a kick. Try flipping the four bits below.'],
 ['Village',/where|game|play|walk|move|stage|gift|star|how do i|village/i,'Close this panel and tap the ground or use WASD. Look for stars over the snow. The three stages are on the south path. Try each stage’s action to uncover a secret.'],
 ['Village',/vote|choose|location|privacy|region|share/i,'Voting is on the Party stage. Change your choice until the timer ends. Location is optional. Lights around the world shares just a region count, which expires when you leave.'],
 ['Reflection',/alone|lost|pray|peace|sad|rest|lonely|quiet|meditat|feel/i,'Take a quiet minute by the light. You can sit in silence, hold someone in mind or choose a sound to listen for. You don’t have to share anything.']
 ];
 const model=globalThis.LanguageModel;let session;
 if(model?.availability)model.availability().then(a=>{$('fLocal').hidden=a!=='available'}).catch(()=>{});
 $('fLocal').onclick=async()=>{try{session=await model.create();text('fLocal','On-device AI ready');$('fAnswer').click()}catch{text('fReply','On-device AI is unavailable. The four guides still work.')}};
 $('fAnswer').onclick=async()=>{
  const q=$('fAsk').value.trim(),topic=$('fTutor').value;
  if(!q){text('fReply','Try “How does a voice become bass?” or “What is a bit?”');return}
  if(session){
   try{text('fReply','Thinking…');text('fReply',await session.prompt('You are a patient '+topic+' teacher. Briefly answer this question with a concrete example. Say when unsure. '+q));return}catch{}
  }
  const row=guides.find(([k,re])=>(topic==='Auto'||topic===k)&&re.test(q));
  text('fReply',row?row[0]+' guide · '+row[2]:'My offline lessons cover sound, computing, the village and reflection. Try asking about rhythm, bits, stars or a quiet place.');
 };
 $('fAsk').onkeydown=e=>{if(e.key==='Enter')$('fAnswer').click()};
 return {open,route};
}
