// Frostlight map: an always-on minimap and a full map (M, or tap the minimap) showing landmarks, villagers,
// star shards, goals and a waypoint that the world marks with a column of light and the HUD with an arrow.
// North is -z. The minimap repaints four times a second from a cached base layer; nothing here runs per frame
// except the waypoint arrow, which only writes when its angle or distance changes.
import {store} from './store.js';
import {spots,KINDS} from './vehicles.js?v=1';
import {tip} from './guide.js';
import {createScheduler} from './scheduler.js';
export const AREA={x0:-26,x1:49,z0:-32,z1:22};
const WALK={x0:-24,x1:47,z0:-30,z1:20};
// x,z is a spot the player can stand on (a door, a stage front); box is a building footprint.
// short and tiny are the labels on the full map and on a narrow one (an empty tiny label is left off).
export const LANDMARKS=[
 {id:'square',name:'Town square',tiny:'Square',x:0,z:-4.6,icon:'♫'},
 {id:'market',name:'Frostlight Market',short:'Market',tiny:'',x:-10,z:.6,icon:'◆',box:[-11.7,-8.3,-1.55,-.45]},
 {id:'lodge',name:'Santa’s lodge',tiny:'Lodge',x:0,z:-10.6,icon:'⌂',box:[-4,4,-18,-12]},
 {id:'hall',name:'Music hall',tiny:'Hall',x:16,z:-8.8,icon:'♫',box:[11,21,-16,-10]},
 {id:'studio',name:'Studio',x:-17,z:-7.8,icon:'♫',box:[-20,-14,-15,-9]},
 {id:'bridge',name:'Footbridge',short:'Bridge',tiny:'',x:23,z:-9.2,icon:'≡'},
 {id:'hut',name:'Warming hut',tiny:'Hut',x:27,z:-14,icon:'⌂',box:[24.8,29.2,-18.8,-15.2]},
 {id:'builds',name:'Villager builds',short:'Builds',tiny:'',x:0,z:-21,icon:'▦'},
 {id:'lake',name:'Frozen Lake',tiny:'Lake',x:36,z:-10,icon:'⛸'},
 {id:'lighthouse',name:'Lighthouse',x:44,z:1.6,icon:'▲',box:[42.6,45.4,-2.4,.4]},
 {id:'hill',name:'Sledding hill',tiny:'Hill',x:-15,z:13,icon:'▲'},
 {id:'party',name:'Party stage',short:'Party',tiny:'♫',x:6,z:11.8,icon:'♫',box:[3.2,8.8,8.5,11.8]},
 {id:'meditate',name:'Meditate stage',short:'Meditate',tiny:'◯',x:13,z:11.8,icon:'◯',box:[10.2,15.8,8.5,11.8]},
 {id:'pray',name:'Pray stage',short:'Pray',tiny:'✧',x:20,z:11.8,icon:'✧',box:[17.2,22.8,8.5,11.8]},
 {id:'arcade',name:'Snow Pea Arcade',short:'Arcade',tiny:'',x:9.5,z:14,icon:'✦',play:'#arcade'}];
const DIRS=['north','north-east','east','south-east','south','south-west','west','north-west'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function toMap(x,z,w,h){return [(x-AREA.x0)/(AREA.x1-AREA.x0)*w,(z-AREA.z0)/(AREA.z1-AREA.z0)*h]}
export function fromMap(u,v,w,h){return {x:clamp(AREA.x0+u/w*(AREA.x1-AREA.x0),WALK.x0,WALK.x1),z:clamp(AREA.z0+v/h*(AREA.z1-AREA.z0),WALK.z0,WALK.z1)}}
export function compass(dx,dz){let a=Math.atan2(dx,-dz);return DIRS[(Math.round(a/(Math.PI/4))+8)%8]}
// Clockwise screen angle from straight ahead (the camera's ground direction) to a target.
export function turn(view,dx,dz){return Math.atan2(-view[1]*dx+view[0]*dz,view[0]*dx+view[1]*dz)}
export function nearest(x,z,list=LANDMARKS){let best=null,bd=1/0;for(const l of list){let d=Math.hypot(l.x-x,l.z-z);if(d<bd){bd=d;best=l}}return best}
export function away(from,to){let dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);return d<2?'here':Math.round(d)+' m '+compass(dx,dz)}
// A tap within 3 m of a landmark snaps to it, so small labels are easy to hit.
export function pick(x,z){let l=nearest(x,z);return l&&Math.hypot(l.x-x,l.z-z)<3?{x:l.x,z:l.z,name:l.name}:{x,z,name:'your waypoint'}}
// Parked vehicles, nearest first, leaving out the one being ridden.
export function rideList(p,list=spots){return list.filter(s=>!s.riding).map(s=>({...s,d:Math.hypot(s.x-p.x,s.z-p.z)})).sort((a,b)=>a.d-b.d)}
export function describe({player,found,total,goals=[],waypoint}){
 let s=['You are near '+nearest(player.x,player.z).name+'.',found+' of '+total+' star shards found, '+(total-found)+' to go.'];
 for(const g of goals.slice(0,4))s.push(g.label+': '+away(player,g)+'.');
 if(waypoint)s.push('Waypoint, '+waypoint.name+': '+away(player,waypoint)+'.');
 return s.join(' ');
}

export function mountMap(world,root){
 const el=(t,c,txt)=>{let e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const mini=el('button','map-mini'),mc=el('canvas');
 mc.setAttribute('aria-hidden','true');mini.setAttribute('aria-haspopup','dialog');mini.setAttribute('aria-keyshortcuts','M');
 // Its styles load with it, and the minimap shows once they have.
 const css=el('link');css.rel='stylesheet';css.href=new URL('map.css?v=3',import.meta.url).href;mini.hidden=true;css.onload=css.onerror=()=>{mini.hidden=false};document.head.append(css);
 mini.append(mc,el('span','map-key','Map · M'));root.append(mini);
 // On phones the minimap starts as a small Map chip; the first tap unfolds it, the next opens the full map.
 let folded=matchMedia('(max-width: 760px), (max-height: 510px)').matches;mini.classList.toggle('folded',folded);
 const dlg=el('dialog','g-dialog map-dialog');dlg.setAttribute('aria-labelledby','mapTitle');
 dlg.innerHTML='<div class="g-dhead"><h2 id="mapTitle">Village map</h2><button class="g-close" aria-label="Close map">×</button></div>'+
  '<p class="g-sub" id="mapSum"></p><div class="map-tip"></div><canvas class="map-big" role="img"></canvas>'+
  '<p class="map-legend" aria-hidden="true"><span class="you">▲ You</span><span class="star">◆ Star shard</span><span class="goal">◎ Goal</span><span class="quest">◎ Quest</span><span>● Villager</span><span class="way">⚑ Waypoint</span><span class="ride">🚲 Bike · 🛷 Sled</span></p>'+
  '<p class="map-hint">Tap the map or pick a place to set a waypoint. Esc closes.</p>'+
  '<p id="mapNote" role="status"></p><div class="map-way" hidden><button id="mapWalk">Walk there</button><button id="mapClear">Clear waypoint</button></div>'+
  '<h3>Goals</h3><ul class="map-list" id="mapGoals"></ul><h3>Places</h3><ul class="map-list" id="mapPlaces"></ul><h3>Free rides</h3><ul class="map-list" id="mapRides"></ul>';
 document.body.append(dlg);
 const $=s=>dlg.querySelector(s),big=$('.map-big');
 const arrow=el('div','map-arrow');arrow.setAttribute('aria-hidden','true');arrow.hidden=true;
 const needle=el('i',null,'➤'),far=el('span');arrow.append(needle,far);root.append(arrow);
 let way=null,bases=new Map(),miniLabel='',bigLabel='';

 // Base layer: snow, lake, hill, buildings and stages, cached per canvas size.
 function base(w,h,dpr,labels){
  let key=w+'x'+h+'x'+dpr+labels;if(bases.has(key))return bases.get(key);if(bases.size>5)bases.clear();
  let c=document.createElement('canvas');c.width=w*dpr;c.height=h*dpr;let g=c.getContext('2d');g.scale(dpr,dpr);
  const P=(x,z)=>toMap(x,z,w,h),sx=w/(AREA.x1-AREA.x0),sz=h/(AREA.z1-AREA.z0);
  g.fillStyle='#a9c8cd';g.fillRect(0,0,w,h);
  g.fillStyle='#e2eff0';{let [a,b]=P(-24,-30),[c2,d]=P(47,20);g.fillRect(a,b,c2-a,d-b)}
  g.fillStyle='#e9f4f3';for(let i=0;i<4;i++){let [x,y]=P(-15,13);g.beginPath();g.ellipse(x,y,(7.5-i*1.8)*sx,(7.5-i*1.8)*sz,0,0,7);g.fill();g.fillStyle=['#f2f8f7','#fbfdfc','#ffffff'][i]||'#fff'}
  {let [x,y]=P(36,-10);g.fillStyle='#eef5f5';g.beginPath();g.ellipse(x,y,10.2*sx,10.2*.72*sz,0,0,7);g.fill();g.fillStyle='#8fc9da';g.beginPath();g.ellipse(x,y,9*sx,9*.72*sz,0,0,7);g.fill();g.fillStyle='#73b6cb';g.beginPath();g.ellipse(x,y,5.5*sx,5.5*.72*sz,0,0,7);g.fill()}
  g.strokeStyle='#b9a58a';g.lineWidth=Math.max(1.5,sx*1.4);g.lineCap='round';g.beginPath();
  for(const [a,b] of [[[0,-4.6],[0,8]],[[-17,-7.8],[16,-8.8]],[[16,-8.8],[36,-10]],[[0,8],[20,11]],[[0,8],[-15,13]],[[0,-12],[0,-21]]]){let p=P(...a),q=P(...b);g.moveTo(...p);g.lineTo(...q)}g.stroke();
  for(const l of LANDMARKS)if(l.box){let [a,b]=P(l.box[0],l.box[2]),[c2,d]=P(l.box[1],l.box[3]);g.fillStyle=l.id.match(/party|meditate|pray/)?'#5b3f3f':'#9c5144';g.fillRect(a,b,c2-a,d-b);g.fillStyle='#f4f8f6';g.fillRect(a,b,c2-a,Math.max(1,(d-b)*.35))}
  g.fillStyle='#6f8f9c';for(let x=-6;x<=18;x+=6){let [a,b]=P(x-1.4,-24.2);g.fillRect(a,b,2.8*sx,2*sz)}
  if(labels){let narrow=w<520;g.font='600 '+(narrow?10:Math.round(clamp(w/62,11,14)))+'px Inter,system-ui,sans-serif';g.textAlign='center';g.textBaseline='top';
   for(const l of LANDMARKS){let [x,y]=P(l.x,l.z),t=narrow?l.tiny??l.short??l.name:l.short||l.name;if(!t)continue;let tw=g.measureText(t).width+8,ty=y+6;if(l.box){x=P((l.box[0]+l.box[1])/2,0)[0];ty=P(0,(l.box[2]+l.box[3])/2)[1]-8}x=clamp(x,tw/2+2,w-tw/2-2);
    g.fillStyle='#0d2630d9';g.beginPath();if(g.roundRect)g.roundRect(x-tw/2,ty-2,tw,17,6);else g.rect(x-tw/2,ty-2,tw,17);g.fill();g.fillStyle='#fff1cc';g.fillText(t,x,ty)}}
  g.strokeStyle='#a88d5c';g.lineWidth=2;g.strokeRect(1,1,w-2,h-2);
  bases.set(key,c);return c;
 }
 function paint(cv,full){
  let r=cv.getBoundingClientRect(),w=Math.round(r.width),h=Math.round(r.height);if(!w||!h)return;
  let dpr=Math.min(2,devicePixelRatio||1);if(cv.width!==w*dpr||cv.height!==h*dpr){cv.width=w*dpr;cv.height=h*dpr}
  let g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.drawImage(base(w,h,dpr,full),0,0,w,h);
  const P=(x,z)=>toMap(x,z,w,h),k=full?1.6:1,t=performance.now()/1000;
  g.lineWidth=1.2;g.strokeStyle='#5a3d0a';g.fillStyle='#ffc13b';
  for(const s of world.starsLeft()){let [x,y]=P(s.x,s.z),r2=2.6*k;g.beginPath();g.moveTo(x,y-r2*1.4);g.lineTo(x+r2,y);g.lineTo(x,y+r2*1.4);g.lineTo(x-r2,y);g.closePath();g.fill();g.stroke()}
  for(const n of world.npcs){let [x,y]=P(n.x,n.z);g.fillStyle=n.look.coat;g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(x,y,3*k,0,7);g.fill();g.stroke();
   if(full&&w>=520){g.font='600 11px Inter,system-ui,sans-serif';g.fillStyle='#0d2630';g.textAlign='left';g.textBaseline='middle';g.fillText(n.name,x+6,y)}}
  for(const q of world.goals){let [x,y]=P(q.x,q.z),pul=reduced?0:Math.sin(t*4)*1.2;
   g.strokeStyle=q.kind==='quest'?'#b23a8a':'#c8293f';g.lineWidth=2.4;g.beginPath();g.arc(x,y,(5+pul)*k,0,7);g.stroke();g.fillStyle=g.strokeStyle;g.beginPath();g.arc(x,y,1.8*k,0,7);g.fill()}
  // Free vehicles where they are parked (the one you ride moves with you).
  g.font=Math.round(11*k)+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(const s of spots){if(s.riding)continue;let [x,y]=P(s.x,s.z);g.fillStyle='#fffdf4';g.strokeStyle='#2f8f83';g.lineWidth=1.5;g.beginPath();g.arc(x,y,6*k,0,7);g.fill();g.stroke();g.fillText(KINDS[s.kind].icon,x,y+.5)}
  if(way){let [x,y]=P(way.x,way.z);g.strokeStyle='#0b5e4b';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-11*k);g.stroke();g.fillStyle='#15a383';g.beginPath();g.moveTo(x,y-11*k);g.lineTo(x+8*k,y-8*k);g.lineTo(x,y-5*k);g.fill()}
  {let p=world.position,[x,y]=P(p.x,p.z),v=world.view,a=Math.atan2(v[0],-v[1]);g.save();g.translate(x,y);g.rotate(a);
   g.fillStyle='#ff5a36';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(0,-7*k);g.lineTo(5*k,5*k);g.lineTo(0,2.5*k);g.lineTo(-5*k,5*k);g.closePath();g.stroke();g.fill();g.restore()}
 }
 const state=()=>({player:world.position,found:world.stars.count,total:world.stars.total,goals:world.goals,waypoint:way});
 function update(){
  if(document.hidden)return;
  if(dlg.open){paint(big,true);let d=describe(state());if(d!==bigLabel){bigLabel=d;big.setAttribute('aria-label','Map of Frostlight Village. '+d)}return}
  if(root.classList.contains('menu-open'))return;
  if(folded){if(miniLabel!=='folded'){miniLabel='folded';mini.setAttribute('aria-label','Show the village map')}return}
  paint(mc,false);
  let s=state(),lbl='Open the village map. Near '+nearest(s.player.x,s.player.z).name+'. '+(s.total-s.found)+' star shards to find.'+(way?' Waypoint: '+way.name+', '+away(s.player,way)+'.':'');
  if(lbl!==miniLabel){miniLabel=lbl;mini.setAttribute('aria-label',lbl)}
  if(way&&Math.hypot(way.x-s.player.x,way.z-s.player.z)<2.2){let at=way.name;setWay(null);world.say('✦ You reached '+at+'.')}
 }
 const background=createScheduler();let updateCancel=null;
 function queueUpdate(){updateCancel=background.schedule(()=>{updateCancel=null;update();queueUpdate()},{delay:250})}
 queueUpdate();
 document.addEventListener('visibilitychange',()=>{updateCancel?.();updateCancel=null;if(!document.hidden)queueUpdate()});
 document.addEventListener('freeze',()=>{updateCancel?.();updateCancel=null});
 document.addEventListener('resume',()=>{updateCancel?.();updateCancel=null;if(!document.hidden)queueUpdate()});
 // Waypoint arrow: points from the camera's view toward the waypoint, updated at most 15 times a second.
 let lastA=null,lastD=null;
 function steer(){
  if(!way){arrow.hidden=true;return}
  requestAnimationFrame(steer);let now=performance.now();if(document.hidden||dlg.open||now-steer.at<66)return;steer.at=now;
  let p=world.position,dx=way.x-p.x,dz=way.z-p.z,a=Math.round(turn(world.view,dx,dz)*36)/36,d=Math.round(Math.hypot(dx,dz));
  if(a!==lastA){lastA=a;needle.style.transform='rotate('+(a-Math.PI/2).toFixed(3)+'rad)'}
  if(d!==lastD){lastD=d;far.textContent=way.name+' · '+d+' m'}
 }
 function setWay(p){
  let was=way;way=p?{...world.setWaypoint(p),name:p.name}:(world.setWaypoint(null),null);
  $('.map-way').hidden=!way;lastA=lastD=null;arrow.hidden=!way;if(way&&!was)steer();
  let msg=way?'Waypoint set: '+way.name+', '+away(world.position,way)+'. Follow the arrow and the mint light.':'Waypoint cleared.';
  $('#mapNote').textContent=msg;if(dlg.open)lists();
  store.set('frostlight-waypoint',way&&{x:way.x,z:way.z,name:way.name});
 }
 function row(list,label,detail,fn,extra){let li=el('li'),b=el('button',null,label);b.append(el('small',null,detail));b.onclick=fn;li.append(b);if(extra)li.append(extra);list.append(li)}
 function lists(){
  let p=world.position,s=state(),goals=$('#mapGoals'),places=$('#mapPlaces');goals.innerHTML='';places.innerHTML='';
  $('#mapSum').textContent='✦ '+s.found+' of '+s.total+' star shards found · '+(s.total-s.found)+' to go';
  for(const q of s.goals)row(goals,q.label,away(p,q),()=>setWay({x:q.x,z:q.z,name:q.label}));
  {let st=world.starsLeft().map(t=>({...t,d:Math.hypot(t.x-p.x,t.z-p.z)})).sort((a,b)=>a.d-b.d)[0];if(st)row(goals,'Nearest star shard',away(p,st),()=>setWay({x:st.x,z:st.z,name:'the nearest star shard'}))}
  if(!goals.children.length)goals.append(el('li',null,'Every goal done. Free roam!'));
  for(const l of LANDMARKS){let extra=null;if(l.play){extra=el('button','map-play','Play now');extra.onclick=()=>{dlg.close();if(location.hash===l.play)dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=l.play}}
   row(places,l.icon+' '+l.name,away(p,l),()=>setWay({x:l.x,z:l.z,name:l.name}),extra)}
  let rides=$('#mapRides');rides.innerHTML='';
  for(const s of rideList(p))row(rides,KINDS[s.kind].icon+' '+KINDS[s.kind].name,away(p,s),()=>setWay({x:s.x,z:s.z,name:'the '+KINDS[s.kind].name.toLowerCase()}));
 }
 function open(){if(dlg.open)return;lists();$('#mapNote').textContent='';dlg.showModal();bigLabel='';update();tip('map',(matchMedia('(pointer: coarse)').matches?'🗺 Tap':'🗺 Click')+' a place, then Walk there',$('.map-tip'))}
 mini.onclick=()=>{if(!folded)return open();folded=false;mini.classList.remove('folded');miniLabel='';update()};
 $('.g-close').onclick=()=>dlg.close();
 $('#mapWalk').onclick=()=>{if(way){world.goTo(way.x,way.z);dlg.close()}};
 $('#mapClear').onclick=()=>setWay(null);
 // Tap outside the panel closes; tap the map sets a waypoint.
 dlg.addEventListener('click',e=>{let r=dlg.getBoundingClientRect();if(e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dlg.close()});
 big.addEventListener('click',e=>{let r=big.getBoundingClientRect(),q=fromMap(e.clientX-r.left,e.clientY-r.top,r.width,r.height);setWay(pick(q.x,q.z));update()});
 dlg.addEventListener('close',()=>{if(way)world.say('Waypoint: '+way.name+' · '+away(world.position,way));update()});
 window.addEventListener('keydown',e=>{
  if(e.key!=='m'&&e.key!=='M'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
  if(dlg.open){e.preventDefault();dlg.close()}else if(!document.querySelector('dialog[open]')){e.preventDefault();open()}
 });
 // The waypoint stays set across visits.
 {let w=store.get('frostlight-waypoint');if(w&&isFinite(w.x)&&isFinite(w.z))setWay({x:+w.x,z:+w.z,name:String(w.name||'your waypoint')})}
 update();
 return {open,setWaypoint:setWay,get waypoint(){return way}};
}
