// Frostlight guidance for players who can't read yet: glowing footprints toward the goal, a nudge when the
// player stands still, an optional spoken hint, and small one-time tips. The tips seen and the speaker setting
// stay on this device; nothing is sent anywhere.

const store=()=>{try{return globalThis.localStorage}catch{return null}};

// Footprints on the snow from the player toward a goal. Spots are counted back from the goal, so they stay put
// while the player walks; they alternate left and right, and only the stretch from `near` to `far` metres ahead
// shows. Each spot: x, z, its count k from the goal, and r, the turn that points it at the goal. Reuses the
// objects in `out`.
export function footprints(from,to,{step=1.3,near=1.6,far=15,side=.3}={},out=[]){
 let dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz),n=0;
 if(d>=near+step){
  let ux=dx/d,uz=dz/d,r=Math.atan2(ux,uz);
  for(let k=Math.max(1,Math.ceil((d-far)/step));d-k*step>=near;k++){
   let s=k*step,o=k%2?side:-side,p=out[n]||(out[n]={});n++;
   p.x=to.x-ux*s-uz*o;p.z=to.z-uz*s+ux*o;p.k=k;p.r=r;
  }
 }
 out.length=n;return out;
}

// True each time the player has stood still for `after` seconds, at most `times` times until they move again.
export function stillness(after=8,times=3,eps=.05){
 let still=0,count=0,x=NaN,z=NaN;
 return (pos,dt)=>{
  if(Math.hypot(pos.x-x,pos.z-z)>eps||x!==x){x=pos.x;z=pos.z;still=0;count=0;return false}
  if((still+=dt)<after||count>=times)return false;
  still=0;count++;return true;
 };
}

// Spoken hints: an English voice on the device where there is one, never a novelty voice.
const ODD=/albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox/i;
export function pickVoice(voices,lang='en'){
 let ok=(voices||[]).filter(v=>String(v.lang).toLowerCase().startsWith(lang)&&!ODD.test(v.name));
 return ok.find(v=>v.localService&&v.default)||ok.find(v=>v.localService)||ok.find(v=>v.default)||ok[0]||null;
}
export function speaker(storage=store()){
 const synth=globalThis.speechSynthesis,KEY='frostlight-speak';
 let on=false;try{on=storage?.getItem(KEY)==='1'}catch{}
 return {
  supported:!!synth&&!!globalThis.SpeechSynthesisUtterance,
  get on(){return on},
  set(v){on=!!v;try{storage?.setItem(KEY,on?'1':'0')}catch{}if(!on)synth?.cancel()},
  say(text){
   if(!on||!synth||!text)return;
   let u=new SpeechSynthesisUtterance(text),v=pickVoice(synth.getVoices());
   if(v)u.voice=v;u.lang=v?.lang||'en-US';u.rate=.9;u.pitch=1.05;
   synth.cancel();synth.speak(u);
  }
 };
}

// One-time tips: each shows once per device, one at a time, for 4 s, without blocking anything; a tap or × skips it.
export function tipsSeen(storage=store()){
 const KEY='frostlight-tips-v1';let seen=new Set();
 try{let a=JSON.parse(storage?.getItem(KEY)||'[]');if(Array.isArray(a))seen=new Set(a)}catch{}
 return {has:id=>seen.has(id),add(id){seen.add(id);try{storage?.setItem(KEY,JSON.stringify([...seen]))}catch{}}};
}
const seen=globalThis.document?tipsSeen():null;
export function tip(id,text,host=document.querySelector('.world')){
 if(!seen||seen.has(id)||!host||host.querySelector(':scope>.g-tip'))return false;
 seen.add(id);
 let box=document.createElement('div'),x=document.createElement('button');
 box.className='g-tip';box.setAttribute('role','status');box.textContent=text;
 x.type='button';x.textContent='×';x.setAttribute('aria-label','Skip tip');box.append(x);
 const done=()=>{clearTimeout(t);box.remove()},t=setTimeout(done,4000);
 box.onclick=done;host.append(box);return true;
}
