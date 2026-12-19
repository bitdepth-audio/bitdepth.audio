import {makeWorldRules} from './world-rules.js';
// A compact scene graph: terrain, props, characters and interactive markers.
export function createWorld(canvas, markerRoot, interact) {
 const ctx=canvas.getContext('2d'), keys=new Set(), player={x:0,z:0}, faces=[], marks=[];
 let updates=0,seed=71, w=1,h=1, frame=0,last=0,clock=0,gps=null,target=null,yaw=0,pitch=-.08,overview=false,autoInteract=null,dragging=false,px=0,py=0;
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const add=(pts,color,glow=0)=>faces.push({pts,color,glow});
 const rgb=(hex)=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
 function box(x,y,z,a,b,c,col) {
  const p=[[x-a,y,z-c],[x+a,y,z-c],[x+a,y,z+c],[x-a,y,z+c],[x-a,y+b,z-c],[x+a,y+b,z-c],[x+a,y+b,z+c],[x-a,y+b,z+c]];
  for(const f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])add(f.map(i=>p[i]),col);
 }
 function cone(x,y,z,r,height,col,n=8) {
  for(let j=0;j<n;j++){let a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n;
   add([[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x,y+height,z]],col);
  }
 }
 function ball(x,y,z,r,col){box(x,y-r,z,r,r*2,r,col)}
 function cone(x,y,z,r,height,col,n=8){
  for(let i=0;i<4;i++){let a=r*(1-i*.21);box(x,y+i*height/4,z,a,height/4,a,col)}
 }
 function tree(x,z,s){
  box(x,0,z,.19*s,.85*s,.19*s,'#785740');
  for(let j=0;j<3;j++){let y=(.6+j*1.05)*s,r=(1.5-j*.28)*s;
   cone(x,y,z,r,2*s,'#32796a');cone(x,y+.42*s,z,r*.81,1.58*s,'#c4e5df');
  }
 }
 function gift(x,z,col){
  box(x,.02,z,.48,.76,.48,col);box(x,.73,z,.52,.15,.52,col);
  box(x,.03,z,.09,.87,.50,'#f5c675');box(x,.03,z,.50,.87,.09,'#f5c675');
  ball(x-.16,.95,z,.15,'#f5c675');ball(x+.16,.95,z,.15,'#f5c675');
 }
 // Triangulated snow field and far peaks.
 for(let x=-55;x<55;x+=5)for(let z=-65;z<42;z+=5){
  let col=rand()>.65?'#a4cbd0':'#b5d4d6';
  add([[x,0,z],[x+5,0,z],[x+5,0,z+5]],col);
  add([[x,0,z],[x+5,0,z+5],[x,0,z+5]],'#b4d4d6');
 }
 for(let i=0;i<24;i++){
  let x=-95+i*8,z=-65-rand()*24,r=8+rand()*11,ht=10+rand()*21;
  cone(x,-1,z,r,ht,'#385e70',5);cone(x,ht*.54-1,z,r*.46,ht*.46,'#a9cbd1',5);
 }
 for(let i=0;i<70;i++){
  let x=(rand()-.5)*90,z=(rand()-.68)*80;
  if(Math.abs(x)<10&&z>-23&&z<8)continue;
  tree(x,z,.55+rand()*.85);
 }
 // Santa's lodge with a steep snow roof and glowing windows.
 box(0,0,-15,4,3.1,2.8,'#9c5144');
 add([[-4.6,3,-18.2],[4.6,3,-18.2],[4.6,5.7,-15],[-4.6,5.7,-15]],'#d8e9e6');
 add([[-4.6,5.7,-15],[4.6,5.7,-15],[4.6,3,-11.8],[-4.6,3,-11.8]],'#ecf3e9');
 add([[4,3,-18],[4,3,-12],[4,5.5,-15]],'#87483c');
 box(2.5,4.5,-16,.45,2,.45,'#835449');
 box(0,0,-12.05,.7,2.25,.12,'#593c35');
 for(let x of [-2.7,2.7]){box(x,1.1,-12,.64,1.25,.12,'#ffca72');box(x,1.1,-11.85,.045,1.25,.05,'#754633');}
 for(let x=-4;x<=4;x+=.55)ball(x,3.02,-11.8,.085,rand()>.5?'#ffc778':'#81efcf');

 // Timber framing, wreaths, lanterns and festive garlands.
 const gold='#e6b86c',wood='#694333',red='#b83f42';
 function ring(x,y,z,r,th,col){
  for(let i=0;i<16;i++){let a=i*Math.PI/8,b=(i+1)*Math.PI/8;
   const p=(ang,rad)=>[x+Math.cos(ang)*rad,y+Math.sin(ang)*rad,z];
   add([p(a,r),p(b,r),p(b,r-th),p(a,r-th)],col);
  }
 }
 function trim(x,z,width){
  box(x,.08,z,width,.18,.14,wood);
  box(x,2.85,z,width,.19,.14,wood);
  for(let a=-width;a<=width;a+=width/2)box(x+a,.2,z,.10,2.7,.15,wood);
  box(x,1.02,z,width,.10,.17,gold);
 }
 trim(0,-11.89,3.95);
 for(let x of [-2.7,2.7]){
  box(x,.94,-11.78,.77,.14,.25,'#d8e9e5');
  box(x,2.35,-11.78,.75,.13,.20,wood);
  box(x,1.63,-11.75,.67,.07,.15,wood);
 }
 ring(0,2.48,-11.73,.32,.13,'#32796a');box(0,2.10,-11.71,.13,.13,.04,red);
 for(let x=-4.3;x<4.4;x+=.38)box(x,2.98,-11.72,.13,.13,.18,'#dcebe6');
 function lantern(x,z){
  box(x,0,z,.27,.22,.27,'#6d6552');box(x,.2,z,.075,2.1,.075,wood);
  box(x,2.2,z,.28,.12,.28,gold);box(x,2.32,z,.20,.45,.20,'#ffd588');
  cone(x,2.78,z,.38,.32,wood,4);ball(x,3.08,z,.09,gold);
 }
 for(let z=-11;z<=-3;z+=4){lantern(-2,z);lantern(3,z)}
 for(let [x,z] of [[16,-9.7],[-17,-8.7]]){
  trim(x,z,2.8);ring(x,2.8,z+.17,.34,.14,'#32796a');
 }
 // Strings of festive pennants over the village square.
 for(let i=0;i<24;i++){
  let x=-10+i*.85,y=4.4-Math.sin(i/23*Math.PI)*.75,z=-9.7;
  ball(x,y,z,.075,i%2?gold:'#81efcf');
  if(i%2===0)add([[x-.14,y,z],[x+.14,y,z],[x,y-.45,z]],i%4?red:gold);
 }
 // Soft snow patches and footprints give the ground depth.
 for(let i=0;i<90;i++){
  let x=(rand()-.5)*48,z=rand()*48-32,r=.15+rand()*.8,pts=[];
  for(let j=0;j<7;j++){let a=j*2*Math.PI/7;pts.push([x+Math.cos(a)*r,.025,z+Math.sin(a)*r*.42])}
  add(pts,rand()>.5?'#c8e0dc':'#a5c7cc');
 }
 // Characters use a separate scene layer so the player can move.
 function person(x,z,kind) {
  let start=faces.length, coat=kind==='santa'?'#b63837':kind==='snow'?'#e3ede5':'#427d76';
  if(kind==='snow'){ball(x,.62,z,.63,'#dfede6');ball(x,1.42,z,.43,'#edf3eb');cone(x,1.77,z,.38,.3,'#284352');}
  else {
   box(x-.22,0,z,.17,.65,.22,'#30404a');box(x+.22,0,z,.17,.65,.22,'#30404a');
   cone(x,.55,z,.54,.85,coat);ball(x,1.55,z,.35,'#f1bb91');
   cone(x,1.72,z,.42,.53,coat);ball(x,2.22,z,.12,'#f0ebd9');
   if(kind==='santa')ball(x,1.35,z+.22,.29,'#f1e9d6');
  }
  let out=faces.splice(start);return out;
 }
 // The village music hall and recording studio.
 function hall(x,z,studio){
  let width=studio?3:5;
  box(x,0,z,width,3.8,3,'#76504b');
  add([[x-width-.5,3.8,z+3.5],[x+width+.5,3.8,z+3.5],[x+width+.5,6.3,z],[x-width-.5,6.3,z]],'#d5e9e5');
  add([[x-width-.5,6.3,z],[x+width+.5,6.3,z],[x+width+.5,3.8,z-3.5],[x-width-.5,3.8,z-3.5]],'#c3ddd9');
  add([[x+width,3.8,z-3],[x+width,3.8,z+3],[x+width,6.3,z]],'#745047');
  box(x,0,z+3.05,.8,2.5,.12,'#52372e');
  for(let a=-width+.8;a<width;a+=1.5){if(Math.abs(a)<1.2)continue;box(x+a,1.2,z+3.1,.48,1.6,.12,'#ffd18a');box(x+a,1.2,z+3.25,.04,1.6,.03,'#815841')}
  for(let a=-width;a<=width;a+=.5)ball(x+a,3.8,z+3.35,.10,'#f5c675');
  box(x-width,2.1,z+3.35,.14,1.5,.08,'#aa3e40');
  box(x+width,2.1,z+3.35,.14,1.5,.08,'#aa3e40');
 }
 hall(16,-13,false);hall(-17,-12,true);
 box(0,.01,-7,1.35,.22,1.35,'#8e7257');
 for(let x of [-.95,.95])for(let z of [-7.95,-6.05])box(x,.23,z,.16,3.3,.16,'#865239');
 box(0,3.5,-7,1.35,.22,1.35,'#c79758');
 for(let i=0;i<4;i++)box(0,3.72+i*.23,-7,1.38-i*.27,.23,1.38-i*.27,'#d4e6df');
 box(0,1.7,-7,.52,.85,.52,'#e7b557');box(0,1.6,-7,.67,.16,.67,'#f6cc6d');
 box(-8,.02,-7,1.05,.24,.8,'#79614b');box(-8,.26,-7,.23,1,.23,'#637b78');
 box(-8,1.25,-7,1.05,.18,.72,'#956d48');box(-8,1.43,-7.3,.74,.91,.13,'#273e48');
 box(-8,1.58,-7.15,.60,.60,.025,'#66cfbd');box(-8,1.44,-6.7,.61,.07,.27,'#b4c9bf');
 for(let x of [-9,-7])box(x,1.44,-6.8,.13,.42,.17,'#e4ae5e');
 box(-8,1.84,-6.8,1.12,.12,.13,'#e4ae5e');

 let santa=person(-6,-5,'santa'), snow=person(7,-8,'snow');
 gift(-3,-3,'#b7474a');gift(4,-4,'#38877e');gift(2,-9,'#9c537e');gift(-5,-10,'#c15848');
 const points=[[0,-7,4.8,'♫ Town bells','bells'],[-8,-7,2.6,'🎧 Listening computer','computer'],[-6,-5,2.8,'Santa','santa'],[7,-8,2.3,'Snow friend','snow'],[-3,-3,1.5,'Gift','gift'],[4,-4,1.5,'Gift','gift'],[0,-15,6.2,'Lodge','lodge'],[16,-13,6.8,'♫ Music hall','hall'],[-17,-12,6.8,'♫ Studio','studio']];
 for(const p of points){let el=document.createElement('button');el.className='marker';el.textContent=p[3];el.onclick=()=>interact(p[4]);markerRoot.append(el);marks.push(el);}
 let evolved=[],evolutionEpoch=-1;
 function updateVillage(){
  try{
   let v=makeWorldRules(Math.floor(Date.now()/90000));
   if(v.epoch===evolutionEpoch)return;
   let at=faces.length;
   for(let b of v.blocks){box(b.x,0,b.z,.35,b.height*.45,.35,b.color);box(b.x,b.height*.45,b.z,.43,.16,.43,'#d8e9e5')}
   evolved=faces.splice(at);evolutionEpoch=v.epoch;
  }catch{}
 }
 updateVillage();setInterval(updateVillage,15000);
 const stars=Array.from({length:150},()=>[rand(),rand()*.54,rand()*1.6+.3]);
 const flakes=Array.from({length:85},()=>[rand(),rand(),rand()*1.8+.5]);
 const shadeCache=new Map();
 function shade(col,f){let q=Math.round(f*12)/12,key=col+q;if(!shadeCache.has(key)){let c=rgb(col).map(v=>Math.min(255,Math.round(v*q)));shadeCache.set(key,'rgb('+c.join(',')+')')}return shadeCache.get(key)}
 let cam, right,up,forward,scale;
 const norm=v=>{let m=Math.hypot(...v);return v.map(x=>x/m)};
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 function project(p){let v=sub(p,cam),d=dot(v,forward);return [w*.5+dot(v,right)*scale/d,h*(overview?.57:.52)-dot(v,up)*scale/d,d]}
 function draw(t){
  let dt=Math.min(.05,(t-last)/1000||0);last=t;clock+=dt;
  let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
  let dz=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
  if(dx||dz){target=null;autoInteract=null;}
  if(!overview){let a=dx,b=dz;dx=a*Math.cos(yaw)-b*Math.sin(yaw);dz=a*Math.sin(yaw)+b*Math.cos(yaw)}
  if(target&&!dx&&!dz){dx=target.x-player.x;dz=target.z-player.z;if(Math.hypot(dx,dz)<.2){target=null;dx=dz=0;
   if(autoInteract){let kind=autoInteract;autoInteract=null;mark(kind);interact(kind)}
  }}
  let mag=Math.hypot(dx,dz);if(mag&&!gps){player.x=Math.max(-24,Math.min(24,player.x+dx/mag*dt*5));player.z=Math.max(-30,Math.min(20,player.z+dz/mag*dt*5))}
  if(updates++%30===0)window.dispatchEvent(new CustomEvent('holiday-position',{detail:{x:player.x,z:player.z}}));
  let rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  w=rect.width;h=rect.height;if(!w||!h){requestAnimationFrame(draw);return}
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  let sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#102b3b');sky.addColorStop(.42,'#39777e');sky.addColorStop(.7,'#91b8bc');sky.addColorStop(1,'#bddbda');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  // Aurora ribbons and stars.
  for(let k=0;k<3;k++){
   ctx.beginPath();ctx.moveTo(-20,h*.32+k*12);
   for(let x=0;x<=w+20;x+=18)ctx.lineTo(x,h*.27+k*13+Math.sin(x/w*7+clock*.12+k*.3)*h*.065);
   for(let x=w+20;x>=-20;x-=18)ctx.lineTo(x,h*.33+k*13+Math.sin(x/w*7+clock*.12+k*.3)*h*.065);
   ctx.closePath();ctx.fillStyle=['#6ce6bd22','#72f3c529','#a0a5ef19'][k];ctx.fill();
  }
  ctx.fillStyle='#ddf6e9';for(let s of stars){ctx.globalAlpha=.35+s[2]*.3;ctx.fillRect(s[0]*w,s[1]*h,s[2],s[2])}ctx.globalAlpha=1;
  if(overview){
   cam=[player.x+16,21,player.z+29];forward=norm(sub([player.x,0,player.z-4],cam));scale=Math.min(w*1.02,h*1.7);
  }else{
   cam=[player.x,1.65,player.z];forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];scale=h*.86;
  }
  right=norm(cross(forward,[0,1,0]));up=cross(right,forward);
  let live=overview?person(player.x,player.z,'player'):[];
  let dynamic=[...faces,...evolved,...santa,...snow,...live], projected=[];
  for(let f of dynamic){
   // Clip polygons against the camera plane so nearby walls and snow remain visible.
   let clipped=[],near=.15;
   for(let j=0;j<f.pts.length;j++){
    let a=f.pts[j],b=f.pts[(j+1)%f.pts.length],da=dot(sub(a,cam),forward),db=dot(sub(b,cam),forward);
    if(da>=near)clipped.push(a);
    if((da>=near)!==(db>=near)){let t=(near-da)/(db-da);clipped.push(a.map((v,k)=>v+(b[k]-v)*t))}
   }
   if(clipped.length<3)continue;
   let ps=clipped.map(project);
   if(ps.every(p=>p[0]<-50)||ps.every(p=>p[0]>w+50)||ps.every(p=>p[1]<-50)||ps.every(p=>p[1]>h+50))continue;
   let n=cross(sub(f.pts[1],f.pts[0]),sub(f.pts[2],f.pts[0]));let nl=Math.hypot(...n)||1;
   let light=.78+.22*Math.abs(dot(n,[.35,.85,.4])/nl);
   projected.push({ps,z:ps.reduce((s,p)=>s+p[2],0)/ps.length,col:shade(f.color,light)});
  }
  projected.sort((a,b)=>b.z-a.z);
  for(let f of projected){ctx.beginPath();ctx.moveTo(f.ps[0][0],f.ps[0][1]);for(let p of f.ps.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fillStyle=f.col;ctx.fill();ctx.strokeStyle=f.col;ctx.lineWidth=.6;ctx.stroke()}
  for(let i=0;i<points.length;i++){let p=points[i],v=project([p[0],p[2],p[1]]),el=marks[i];el.style.display=v[2]>1&&v[0]>20&&v[0]<w-20&&v[1]>30&&v[1]<h-30&&!(v[0]<260&&v[1]<110)&&!(v[0]>w-340&&v[1]<110)?'block':'none';el.style.left=v[0]+'px';el.style.top=v[1]+'px'}
  ctx.fillStyle='#fff';for(let f of flakes){let x=(f[0]*w+Math.sin(clock*.5+f[1]*15)*20+w)%w,y=(f[1]*h+clock*(12+f[2]*12))%h;ctx.globalAlpha=.35+f[2]*.2;ctx.beginPath();ctx.arc(x,y,f[2],0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
  frame++;frame=requestAnimationFrame(draw);
 }
 function key(e,on){if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();on?keys.add(e.key.toLowerCase()):keys.delete(e.key.toLowerCase())}}
 window.addEventListener('keydown',e=>key(e,true));window.addEventListener('keyup',e=>key(e,false));window.addEventListener('blur',()=>keys.clear());
 document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key)});
 const crosshair=document.createElement('div');crosshair.className='crosshair';crosshair.setAttribute('aria-hidden','true');canvas.parentElement.append(crosshair);
 const quest=document.createElement('div');quest.className='quest-tracker';quest.innerHTML='<strong>✦ Village quests</strong><button data-quest="santa">○ Meet Santa</button><button data-quest="hall">○ Visit the music hall</button><button data-quest="gift">○ Discover a gift</button>';canvas.parentElement.append(quest);
 const done=new Set();
 function mark(kind){if(kind==='studio')kind='hall';if(!['santa','hall','gift'].includes(kind))return;done.add(kind);
  let row=quest.querySelector('[data-quest="'+kind+'"]');if(row&&!row.textContent.startsWith('✓')){row.textContent='✓ '+row.textContent.slice(2);window.dispatchEvent(new CustomEvent('frostlight-quest',{detail:kind}))}
  if(done.size===3)guide.textContent='Quest complete! Explore the village or sing in the choir.';
 }
 quest.querySelectorAll('[data-quest]').forEach(b=>b.onclick=()=>{
  let kind=b.dataset.quest,p=points.find(v=>v[4]===kind);if(!p)return;
  let dx=p[0]-player.x,dz=p[1]-player.z,d=Math.hypot(dx,dz)||1;
  yaw=Math.atan2(dx,-dz);pitch=0;overview=false;
  controls.querySelector('#viewToggle').textContent='Map view';
  target={x:p[0]-dx/d*2,z:p[1]-dz/d*2};autoInteract=kind;
  guide.textContent='Walking to '+p[3]+'…';
 });
 for(let i=0;i<points.length;i++){let old=marks[i].onclick;marks[i].onclick=()=>{mark(points[i][4]);old()}}
 const controls=document.createElement('div');controls.className='game-controls';
 controls.innerHTML='<button id="viewToggle">Map view</button><button id="fullGame">⛶ Fullscreen</button><button id="useWorld">✦ Interact</button>';
 canvas.parentElement.append(controls);
 const guide=document.createElement('div');guide.className='game-guide';
 guide.textContent='Welcome! Drag to look · WASD or arrows to walk · Select a glowing label to interact';
 canvas.parentElement.append(guide);
 const worldEl=canvas.parentElement;
 controls.querySelector('#viewToggle').onclick=()=>{overview=!overview;controls.querySelector('#viewToggle').textContent=overview?'First person':'Map view'};
 controls.querySelector('#fullGame').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await worldEl.requestFullscreen()}catch{guide.textContent='Fullscreen is unavailable in this browser.'}};
 document.addEventListener('fullscreenchange',()=>{controls.querySelector('#fullGame').textContent=document.fullscreenElement?'Exit fullscreen':'⛶ Fullscreen'});
 function useNearby(){
  let ranked=points.map(p=>({p,d:Math.hypot(p[0]-player.x,p[1]-player.z)})).sort((a,b)=>a.d-b.d);
  if(ranked[0].d<12){mark(ranked[0].p[4]);interact(ranked[0].p[4]);if(document.pointerLockElement)document.exitPointerLock()}
  else guide.textContent='Walk toward a glowing label, then select Interact.';
 }
 controls.querySelector('#useWorld').onclick=useNearby;
 window.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!document.querySelector('dialog[open]'))useNearby()});
 canvas.addEventListener('pointerdown',e=>{if(overview)return;dragging=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{
  if(overview||document.pointerLockElement===canvas)return;
  if(dragging){yaw+=(e.clientX-px)*.005;pitch=Math.max(-1.25,Math.min(1.25,pitch-(e.clientY-py)*.005));px=e.clientX;py=e.clientY}
 });
 canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&!overview){yaw+=e.movementX*.003;pitch=Math.max(-1.25,Math.min(1.25,pitch-e.movementY*.003))}});
 canvas.addEventListener('dblclick',()=>{if(!overview&&canvas.requestPointerLock)try{canvas.requestPointerLock()}catch{}});
 document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===canvas)guide.textContent='Mouse look active · E to interact · Esc to release mouse'});
 frame=requestAnimationFrame(draw);
 return {position:player,setGPS(v){gps=v;target=null},setPosition(x,z){player.x=Math.max(-24,Math.min(24,x));player.z=Math.max(-30,Math.min(20,z))}};
}
