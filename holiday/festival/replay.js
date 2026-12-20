export function setupReplay(stopMusic,stopLesson){
 const $=id=>document.getElementById(id),audio=new Audio(),range=$('fSeek'),root='https://frostlight-world.fly.dev/replay/';
 let files=[],index=-1,active=false,live=false,timer;
 const clock=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');
 const status=t=>$('fTime').textContent=t;
 function update(){
  const pos=index<0?0:index*30+audio.currentTime;
  if(document.activeElement!==range)range.value=pos;
  status((live?'Live mix · ':'Replay · ')+clock(pos)+' / '+clock(files.length*30)+(active?' · Next in '+Math.max(0,Math.ceil(30-audio.currentTime))+'s':''))
 }
 const off=()=>{active=false;audio.pause();live=false;$('fRewindPlay').textContent='▶ Replay'};
 function load(pos,edge=false){
  if(!files.length)return;
  stopMusic();stopLesson();active=true;live=edge;
  pos=Math.min(files.length*30-.2,Math.max(0,pos));
  index=Math.floor(pos/30);
  audio.src=root+files[index];audio.currentTime=pos%30;audio.volume=$('fVol').value/100;
  audio.play().catch(e=>{if(e.name!=='AbortError'){off();status('Tap Replay to resume.')}});
 }
 $('fVol').addEventListener('input',()=>audio.volume=$('fVol').value/100);
 audio.ontimeupdate=update;
 audio.onplaying=()=>{$('fRewindPlay').textContent='Ⅱ Pause';update()};
 audio.onended=()=>{if(!active)return;if(index+1<files.length)load((index+1)*30,live);else{status('Waiting for the next passage…');live=true}};
 $('fRewindPlay').onclick=()=>{if(!audio.paused)off();else load(Number(range.value))};
 $('fBack').onclick=()=>load(Number(range.value)-30);
 $('fEdge').onclick=()=>load((files.length-1)*30,true);
 range.oninput=()=>status('Seek to '+clock(Number(range.value)));
 range.onchange=()=>{load(Number(range.value));range.blur()};
 async function sync(){
  try{
   const req=await fetch(root+'list',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(!req.ok)throw Error();
   const data=await req.json();if(!data.length||!data.every(f=>/^\d{10}\.mp3$/.test(f)))throw Error();
   const last=files[index];files=data;range.max=files.length*30;
   if(last){index=files.indexOf(last);if(index<0){off();index=-1}}
   if(active&&audio.ended&&index+1<files.length)load((index+1)*30,true);
   else if(!active)update();
   for(const b of $('fArchive').querySelectorAll('button,input'))b.disabled=false;
  }catch{if(!files.length)status('Replay reconnecting…')}
 }
 return {off,open(){sync();clearInterval(timer);timer=setInterval(sync,9000)},close(){off();clearInterval(timer)}};
}
