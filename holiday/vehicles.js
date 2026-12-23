// Frostlight vehicles: free snow bikes and kick sleds parked around the village. One button (E, or the ride button
// on touch) hops on and off. A ride doesn't move the guest itself: world.js keeps its one movement model (walking,
// skating, the sledding hill's slope physics) and reads the ride's numbers: a speed factor, how quickly it grips
// (low grip glides), and a hard speed cap. This module loads with the first key or tap; the meshes are built on
// first approach.
export const KINDS={
 bike:{name:'Snow bike',icon:'🚲',model:2,mul:1.75,ice:1.2,grip:5,cap:10,lift:.35},
 sled:{name:'Kick sled',icon:'🛷',model:3,mul:1.3,ice:1.1,grip:6,cap:13,lift:.45}
};
// Home spots: x, z and the way the vehicle faces. Each is clear of trees and buildings.
export const HOMES=[
 {id:'bike-square',kind:'bike',x:3.5,z:2.5,h:2.4},
 {id:'bike-stages',kind:'bike',x:24.5,z:11.5,h:-1.6},
 {id:'bike-lake',kind:'bike',x:27.5,z:-1,h:1.8},
 {id:'sled-hill',kind:'sled',x:-8,z:10,h:-2},
 {id:'sled-lake',kind:'sled',x:31,z:3,h:3}
];
export const REACH=3,HOME_AFTER=90;
// The live vehicles, shared with the map (same module URL).
export const spots=HOMES.map(s=>({...s,home:{x:s.x,z:s.z,h:s.h},left:0}));
export function createRides(list=spots){return {spots:list,ride:null}}
export function nearestFree(st,x,z,reach=REACH){
 let best=null,bd=reach;
 for(const s of st.spots){if(s===st.ride)continue;let d=Math.hypot(s.x-x,s.z-z);if(d<=bd){bd=d;best=s}}
 return best;
}
// Hop on: the nearest free vehicle in reach, or why not.
export function board(st,x,z){
 if(st.ride)return {ok:false,reason:'riding'};
 const s=nearestFree(st,x,z);
 if(!s)return {ok:false,reason:'none'};
 st.ride=s;s.riding=true;return {ok:true,spot:s,params:params(s.kind)};
}
// Hop off: the vehicle stays where you left it, facing your way, and goes home later if nobody rides it.
export function leave(st,x,z,h=0){
 const s=st.ride;if(!s)return {ok:false};
 st.ride=null;s.riding=false;s.x=x;s.z=z;s.h=h;s.left=0;return {ok:true,spot:s};
}
// Vehicles left away from home for HOME_AFTER seconds, with the guest 20 m or more away, park at home again.
export function settle(st,x,z,dt){
 let moved=false;
 for(const s of st.spots){
  if(s===st.ride||(s.x===s.home.x&&s.z===s.home.z))continue;
  s.left+=dt;
  if(s.left>=HOME_AFTER&&Math.hypot(s.x-x,s.z-z)>=20&&Math.hypot(s.home.x-x,s.home.z-z)>=20){s.x=s.home.x;s.z=s.home.z;s.h=s.home.h;s.left=0;moved=true}
 }
 return moved;
}
// Clamp a velocity to a speed cap, in place.
export function limit(vel,cap){let s=Math.hypot(vel.x,vel.z);if(s>cap){vel.x*=cap/s;vel.z*=cap/s}return vel}
export function params(kind){const k=KINDS[kind];return {kind,model:k.model,mul:k.mul,ice:k.ice,grip:k.grip,cap:k.cap,lift:k.lift,limit:v=>limit(v,k.cap)}}

// Low-poly meshes, facing +z like world.js's sled: faces of {pts,color}.
function boxes(list){
 const out=[];
 for(const [x,y,z,a,b,c,col] of list){
  const p=[[x-a,y,z-c],[x+a,y,z-c],[x+a,y,z+c],[x-a,y,z+c],[x-a,y+b,z-c],[x+a,y+b,z-c],[x+a,y+b,z+c],[x-a,y+b,z+c]];
  for(const f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])out.push({pts:f.map(i=>p[i]),color:col});
 }
 return out;
}
const tyre='#2e3a44',frame='#2f8f83',gold='#e6b86c',red='#b83f42',wood='#8a5a3c';
export const MODELS={
 // Fat tyres, a teal frame, a seat, handlebars and a gold bell.
 bike:boxes([[0,0,.62,.13,.56,.28,tyre],[0,0,-.62,.13,.56,.28,tyre],[0,.22,.62,.15,.12,.12,'#9fb3bd'],[0,.22,-.62,.15,.12,.12,'#9fb3bd'],
  [0,.48,0,.06,.08,.62,frame],[0,.3,.5,.05,.55,.05,frame],[0,.3,-.25,.05,.45,.05,frame],[0,.74,-.25,.13,.06,.2,'#3a2f33'],
  [0,.82,.5,.36,.05,.05,'#3a2f33'],[.3,.8,.5,.06,.08,.07,gold],[-.3,.8,.5,.06,.08,.07,gold],[.18,.87,.5,.05,.07,.05,gold]]),
 // A kick sled: wooden seat on long runners and a tall handle at the back.
 sled:boxes([[-.28,0,0,.04,.06,.95,gold],[.28,0,0,.04,.06,.95,gold],[0,.06,.1,.32,.08,.55,wood],[0,.38,.1,.3,.06,.38,red],
  [-.22,.06,.48,.04,.32,.04,wood],[.22,.06,.48,.04,.32,.04,wood],[-.24,.06,-.55,.04,1.05,.04,wood],[.24,.06,-.55,.04,1.05,.04,wood],[0,1.05,-.55,.3,.06,.06,red]])
};
// The parked vehicles as one list of world-space faces (one draw), leaving out the one being ridden.
export function parkedFaces(st){
 const out=[];
 for(const s of st.spots){
  if(s===st.ride)continue;
  const c=Math.cos(s.h),n=Math.sin(s.h);
  for(const f of MODELS[s.kind])out.push({color:f.color,pts:f.pts.map(([x,y,z])=>[s.x+c*x+n*z,y,s.z+c*z-n*x])});
 }
 return out;
}

// The village glue: markers, the ride button, sounds and speed lines.
export function mountVehicles(world,{ring=()=>{},root=document.querySelector('.world')}={}){
 const st=createRides(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let built=false,pending=null,pendingT=0,lastNear=null;
 const btn=document.createElement('button');btn.className='g-ride';btn.hidden=true;root.append(btn);
 const lines=document.createElement('div');lines.className='speed-lines';lines.setAttribute('aria-hidden','true');root.append(lines);
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('vehicles.css?v=1',import.meta.url).href;document.head.append(css);
 const marks=st.spots.map(s=>{const k=KINDS[s.kind],p=[s.x,s.z,1.6,k.icon+' '+k.name,'ride'];p.use=()=>go(s);return world.addMarker(p)});
 const sync=()=>{st.spots.forEach((s,i)=>{let p=marks[i];p[0]=s.x;p[1]=s.z;p.off=s.riding});if(built)world.setModel('parked',parkedFaces(st))};
 function build(){if(built)return;built=true;for(const k in KINDS)world.setModel('ride'+KINDS[k].model,MODELS[k]);sync()}
 function hopOn(s){
  const p=world.position,r=board(st,s?s.x:p.x,s?s.z:p.z);
  if(!r.ok)return false;
  build();pending=null;world.setPosition(r.spot.x,r.spot.z);world.setRide(r.params);sync();
  ring(r.spot.kind==='bike'?[1568,2093]:[523,659]);
  world.say(KINDS[r.spot.kind].icon+' '+(r.spot.kind==='bike'?'Snow bike':'Kick sled')+' · steer as you walk · E or Hop off to get down');
  show();return true;
 }
 function hopOff(){
  const p=world.position,r=leave(st,p.x,p.z,world.heading);if(!r.ok)return false;
  world.setRide(null);sync();ring([659,523]);world.say('Hopped off · the '+KINDS[r.spot.kind].name.toLowerCase()+' waits here');
  show();return true;
 }
 // E and the Interact button: off when riding, on when a vehicle is in reach; else the world's own points.
 function use(){if(st.ride)return hopOff();const p=world.position,s=nearestFree(st,p.x,p.z);return s?hopOn(s):false}
 // A marker press: hop on in reach, else walk there and hop on when you arrive.
 function go(s){if(st.ride===s)return;if(st.ride)hopOff();const p=world.position;if(Math.hypot(s.x-p.x,s.z-p.z)<=REACH){hopOn(s);return}
  pending=s;pendingT=0;world.goTo(s.x,s.z);world.say('Walking to the '+KINDS[s.kind].name.toLowerCase()+'…')}
 function show(){
  const p=world.position,near=st.ride?null:nearestFree(st,p.x,p.z),label=st.ride?'Hop off':near?'Hop on':'';
  if(near!==lastNear||btn.dataset.l!==label){lastNear=near;btn.dataset.l=label;btn.hidden=!label;
   btn.textContent=st.ride?'⤓':near?KINDS[near.kind].icon:'';btn.setAttribute('aria-label',st.ride?'Hop off the '+KINDS[st.ride.kind].name.toLowerCase():near?'Hop on the '+KINDS[near.kind].name.toLowerCase():'');btn.setAttribute('aria-keyshortcuts','E')}
 }
 btn.onclick=use;
 world.onUse(use);
 // Ten times a second: build on first approach, the ride button, a walk to a vehicle, vehicles going home, speed lines.
 let shown=-1;
 setInterval(()=>{
  if(document.hidden)return;
  const p=world.position;
  if(!built&&st.spots.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<18))build();
  if(pending){pendingT+=.1;if(Math.hypot(pending.x-p.x,pending.z-p.z)<=REACH-.5)hopOn(pending);else if(pendingT>25)pending=null}
  if(settle(st,p.x,p.z,.1))sync();
  show();
  const v=st.ride&&!reduced?Math.max(0,Math.min(1,(world.velocity-5)/5)):0,q=Math.round(v*10)/10;
  if(q!==shown){shown=q;lines.style.opacity=String(q)}
 },100);
 return {state:st,use,hopOn,hopOff,build,
  // perf.mjs --ride: a bike at the guest's feet, ridden.
  spawnNear(){const p=world.position,s=st.spots[0];s.x=p.x+.5;s.z=p.z;build();sync();hopOn(s)}};
}
