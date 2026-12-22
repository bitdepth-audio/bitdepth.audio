import {elfTeam,guideElves} from './elves.js';
import {makeWorldRules} from './world-rules.js';
import {sleighProgress} from './season.js?v=1';
// Frostlight Village: a compact scene graph rendered with WebGL (Canvas 2D fallback).
export function createWorld(canvas, markerRoot, interact, free = false) {
 const elves=free?elfTeam():[];
 const keys=new Set(), player={x:0,z:6}, faces=[];
 let suspended=false,seed=71,w=1,h=1,dpr=1,clock=0,last=0,gps=null,target=null,yaw=0,pitch=-.03,overview=false,firstPerson=false,heading=Math.PI,vel={x:0,z:0},camFresh=true,celebrating=false,stepPhase=0,autoInteract=null,dragging=false,px=0,py=0,walk=0,visible=true,raf=0,updates=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,coarse=matchMedia('(pointer: coarse)').matches;
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const add=(pts,color)=>faces.push({pts,color});
 const rgb=hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
 function box(x,y,z,a,b,c,col){
  const p=[[x-a,y,z-c],[x+a,y,z-c],[x+a,y,z+c],[x-a,y,z+c],[x-a,y+b,z-c],[x+a,y+b,z-c],[x+a,y+b,z+c],[x-a,y+b,z+c]];
  for(const f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])add(f.map(i=>p[i]),col);
 }
 function ball(x,y,z,r,col){box(x,y-r,z,r,r*2,r,col)}
 function cone(x,y,z,r,height,col){for(let i=0;i<4;i++){let a=r*(1-i*.21);box(x,y+i*height/4,z,a,height/4,a,col)}}
 // Faceted mountain: rock flanks with a snow cap that follows the same slopes.
 function peak(x,z,r,ht,rot){
  const n=7,top=[x,ht-1,z],k=.42;
  for(let j=0;j<n;j++){
   let a=rot+j*2*Math.PI/n,b=rot+(j+1)*2*Math.PI/n,ra=r*(.8+.4*Math.abs(Math.sin(a*3.1))),rb=r*(.8+.4*Math.abs(Math.sin(b*3.1)));
   let A=[x+ra*Math.cos(a),-1,z+ra*Math.sin(a)],B=[x+rb*Math.cos(b),-1,z+rb*Math.sin(b)];
   let lerp=(p,t)=>[p[0]+(top[0]-p[0])*t,p[1]+(top[1]-p[1])*t,p[2]+(top[2]-p[2])*t],ta=1-k*(.75+.5*Math.abs(Math.sin(a*5))),tb=1-k*(.75+.5*Math.abs(Math.sin(b*5)));
   add([A,B,lerp(B,tb),lerp(A,ta)],j%2?'#36596b':'#3d6476');
   add([lerp(A,ta),lerp(B,tb),top],j%2?'#c9e0e3':'#dcecee');
  }
 }
 const solids=[];
 function tree(x,z,s){solids.push({x,z,r:.4+.28*s});
  box(x,0,z,.19*s,.85*s,.19*s,'#785740');
  for(let j=0;j<3;j++){let y=(.6+j*1.05)*s,r=(1.5-j*.28)*s;cone(x,y,z,r,2*s,'#32796a');cone(x,y+.42*s,z,r*.81,1.58*s,'#c4e5df')}
 }
 function gift(x,z,col,solid=true){if(solid)solids.push({x,z,r:.62});
  box(x,.02,z,.48,.76,.48,col);box(x,.73,z,.52,.15,.52,col);
  box(x,.03,z,.09,.87,.53,'#f5c675');box(x,.03,z,.53,.87,.09,'#f5c675');
  ball(x-.16,.98,z,.15,'#f5c675');ball(x+.16,.98,z,.15,'#f5c675');
 }
 // Snow field and far peaks.
 for(let x=-55;x<55;x+=5)for(let z=-65;z<42;z+=5){
  add([[x,0,z],[x+5,0,z],[x+5,0,z+5]],rand()>.65?'#a4cbd0':'#b5d4d6');
  add([[x,0,z],[x+5,0,z+5],[x,0,z+5]],'#b4d4d6');
 }
 for(let i=0;i<24;i++){
  let x=-95+i*8,z=-65-rand()*24,r=8+rand()*11,ht=10+rand()*21;
  peak(x,z,r,ht,rand()*6);
 }
 for(let i=0;i<70;i++){
  let x=(rand()-.5)*90,z=(rand()-.68)*80;
  if(Math.abs(x)<10&&z>-23&&z<8)continue;
  if(Math.hypot(x+15,z-13)<9.5)continue;
  if(free&&x>-22&&x<45&&z>-10&&z<7)continue;
  if(Math.hypot(x-36,z+10)<11||Math.hypot(x-44,z+1)<4)continue;
  const treeSize=.55+rand()*.85;
  if(x>2&&x<24&&z>6&&z<18)continue;
  tree(x,z,treeSize);
 }
 // Sledding hill: a smooth snow dome in the south-west.
 const HILL={x:-15,z:13,r:7.5,h:4.2};
 function hgt(x,z){let d=Math.hypot(x-HILL.x,z-HILL.z),t=Math.max(0,1-d/HILL.r);return HILL.h*t*t*(3-2*t)}
 {const N=24,RS=8;for(let i=0;i<RS;i++)for(let j=0;j<N;j++){let r0=HILL.r*i/RS,r1=HILL.r*(i+1)/RS,a0=j*2*Math.PI/N,a1=(j+1)*2*Math.PI/N;
  const P=(r,a)=>{let x=HILL.x+Math.cos(a)*r,z=HILL.z+Math.sin(a)*r;return [x,hgt(x,z)+.01,z]};
  let col=(i+j)%2?'#c9e2e4':'#bcd8db';if(i===0)add([P(r1,a0),P(r1,a1),P(0,0)],'#d6eaea');else add([P(r0,a0),P(r1,a0),P(r1,a1),P(r0,a1)],col)}
  // Flags marking the top and a little sign.
  box(HILL.x,hgt(HILL.x,HILL.z),HILL.z,.06,1.6,.06,'#694333');add([[HILL.x,hgt(HILL.x,HILL.z)+1.6,HILL.z],[HILL.x+.9,hgt(HILL.x,HILL.z)+1.35,HILL.z],[HILL.x,hgt(HILL.x,HILL.z)+1.1,HILL.z]],'#c44654');}
 // Santa's lodge with a steep snow roof and glowing windows.
 box(0,0,-15,4,3.1,2.8,'#9c5144');
 add([[-4.6,3,-18.2],[4.6,3,-18.2],[4.6,5.7,-15],[-4.6,5.7,-15]],'#d8e9e6');
 add([[-4.6,5.7,-15],[4.6,5.7,-15],[4.6,3,-11.8],[-4.6,3,-11.8]],'#ecf3e9');
 for(let x of [4,-4])add([[x,3.05,-17.8],[x,3.05,-12.2],[x,5.5,-15]],'#87483c');
 box(2.5,4.5,-16,.45,2,.45,'#835449');
 box(0,0,-12.05,.7,2.25,.12,'#593c35');
 for(let x of [-2.7,2.7]){box(x,1.1,-12,.64,1.25,.12,'#ffca72');box(x,1.1,-11.85,.045,1.25,.05,'#754633');}
 for(let x=-4;x<=4;x+=.55)ball(x,3.02,-11.8,.085,rand()>.5?'#ffc778':'#81efcf');
 const gold='#e6b86c',wood='#694333',red='#b83f42';
 function ring(x,y,z,r,th,col){
  for(let i=0;i<16;i++){let a=i*Math.PI/8,b=(i+1)*Math.PI/8;const p=(ang,rad)=>[x+Math.cos(ang)*rad,y+Math.sin(ang)*rad,z];add([p(a,r),p(b,r),p(b,r-th),p(a,r-th)],col)}
 }
 function trim(x,z,width){
  box(x,.08,z,width,.18,.14,wood);box(x,2.85,z,width,.19,.14,wood);
  for(let a=-width;a<=width;a+=width/2)box(x+a,.2,z,.10,2.7,.15,wood);
  box(x,1.02,z,width,.10,.17,gold);
 }
 trim(0,-11.89,3.95);
 for(let x of [-2.7,2.7]){box(x,.94,-11.78,.77,.14,.25,'#d8e9e5');box(x,2.35,-11.78,.75,.13,.20,wood);box(x,1.63,-11.75,.67,.07,.15,wood)}
 ring(0,2.48,-11.73,.32,.13,'#32796a');box(0,2.10,-11.71,.13,.13,.04,red);
 for(let x=-4.3;x<4.4;x+=.38)box(x,2.98,-11.72,.13,.13,.18,'#dcebe6');
 function lantern(x,z){solids.push({x,z,r:.3});
  box(x,0,z,.27,.22,.27,'#6d6552');box(x,.2,z,.075,2.1,.075,wood);
  box(x,2.2,z,.28,.12,.28,gold);box(x,2.32,z,.20,.45,.20,'#ffd588');
  cone(x,2.78,z,.38,.32,wood);ball(x,3.08,z,.09,gold);
 }
 for(let z=-11;z<=-3;z+=4){lantern(-2,z);lantern(3,z)}
 // Frostlight Market stall on the west side of the square: a counter, a striped awning and a lit sign.
 {const X=-10,Z=-1;solids.push({box:[X-1.7,X+1.7,Z-.55,Z+.55]});
  box(X,0,Z,1.6,.95,.5,'#8a5a3c');box(X,.95,Z,1.7,.1,.6,'#d8e9e6');
  for(let [a,c] of [[-1.55,-.45],[1.55,-.45],[-1.55,.45],[1.55,.45]])box(X+a,0,Z+c,.07,2.45,.07,wood);
  for(let i=0;i<8;i++)add([[X-1.8+i*.45,2.45,Z-.7],[X-1.35+i*.45,2.45,Z-.7],[X-1.35+i*.45,2.1,Z+.85],[X-1.8+i*.45,2.1,Z+.85]],i%2?'#f1e9d6':red);
  box(X,2.45,Z-.55,1.1,.5,.06,'#2d4339');box(X,2.6,Z-.48,.9,.2,.04,'#ffd588');
  for(let [a,col] of [[-1,'#ffc778'],[-.35,'#81efcf'],[.35,'#c44654'],[1,'#526dbd']])box(X+a,1.05,Z,.18,.3,.18,col);}
 for(let [x,z] of [[16,-9.7],[-17,-8.7]]){trim(x,z,2.8);ring(x,2.8,z+.17,.34,.14,'#32796a')}
 for(let i=0;i<24;i++){
  let x=-10+i*.85,y=4.4-Math.sin(i/23*Math.PI)*.75,z=-9.7;
  ball(x,y,z,.075,i%2?'#ffc778':'#81efcf');
  if(i%2===0)add([[x-.14,y,z],[x+.14,y,z],[x,y-.45,z]],i%4?red:gold);
 }
 for(let i=0;i<90;i++){
  let x=(rand()-.5)*48,z=rand()*48-32,r=.15+rand()*.8,pts=[];
  for(let j=0;j<7;j++){let a=j*2*Math.PI/7;pts.push([x+Math.cos(a)*r,.04,z+Math.sin(a)*r*.42])}
  add(pts,rand()>.5?'#c8e0dc':'#a5c7cc');
 }
 function person(x,z,kind,look={}){
  let start=faces.length,coat=kind==='santa'?'#b63837':kind==='snow'?'#e3ede5':kind==='skater'?'#9c537e':look.coat||'#427d76';
  if(kind==='snow'){ball(x,.62,z,.63,'#dfede6');ball(x,1.42,z,.43,'#edf3eb');cone(x,1.77,z,.38,.3,'#284352');box(x,1.42,z+.42,.06,.06,.12,'#e8894a')}
  else{
   box(x-.22,0,z,.17,.65,.22,'#30404a');box(x+.22,0,z,.17,.65,.22,'#30404a');
   cone(x,.55,z,.54,.85,coat);ball(x,1.55,z,.35,look.skin||'#f1bb91');
   cone(x,1.78,z,.42,.53,look.hat||coat);ball(x,2.28,z,.12,'#f0ebd9');
   if(kind==='player'){
    if(look.accessory==='crown'){
     box(x,2.06,z,.39,.15,.36,gold);
     for(const dx of [-.31,0,.31])box(x+dx,2.18,z+.30,.07,.22,.06,'#ffda7f');
    }else if(look.accessory==='fox'){
     for(const dir of [-1,1]){
      cone(x+dir*.32,2.03,z,.16,.46,'#d97336');
      box(x+dir*.32,2.09,z+.15,.085,.18,.025,'#ffdeb3');
     }
    }else if(look.accessory==='phones'){
     box(x,2.17,z,.50,.09,.1,'#222f46');
     for(const dir of [-1,1]){
      box(x+dir*.45,1.6,z,.06,.6,.10,'#222f46');
      box(x+dir*.46,1.42,z,.14,.36,.23,'#5ce2cd');
     }
    }
    box(x,1.17,z,.42,.15,.4,look.scarf||gold);
    box(x+.24, .84,z+.42,.085,.44,.05,look.scarf||gold);
    for(const dir of [-1,1]){
     box(x+dir*.15,1.54,z+.35,.036,.07,.03,'#302625');
     box(x+dir*.46,.78,z,.11,.42,.18,coat);
     box(x+dir*.46,.69,z,.115,.16,.19,look.hat||coat);
    }
   }
   if(kind==='santa')ball(x,1.35,z+.22,.29,'#f1e9d6');
  }
  return faces.splice(start);
 }
 function hall(x,z,studio){
  let width=studio?3:5;
  box(x,0,z,width,3.8,3,'#76504b');
  add([[x-width-.5,3.8,z+3.5],[x+width+.5,3.8,z+3.5],[x+width+.5,6.3,z],[x-width-.5,6.3,z]],'#d5e9e5');
  add([[x-width-.5,6.3,z],[x+width+.5,6.3,z],[x+width+.5,3.8,z-3.5],[x-width-.5,3.8,z-3.5]],'#c3ddd9');
  for(let s of [width,-width])add([[x+s,3.8,z-3],[x+s,3.8,z+3],[x+s,6.3,z]],'#745047');
  box(x,0,z+3.05,.8,2.5,.12,'#52372e');
  for(let a=-width+.8;a<width;a+=1.5){if(Math.abs(a)<1.2)continue;box(x+a,1.2,z+3.1,.48,1.6,.12,'#ffd18a');box(x+a,1.2,z+3.25,.04,1.6,.03,'#815841')}
  for(let a=-width;a<=width;a+=.5)ball(x+a,3.8,z+3.35,.10,a%1?'#81efcf':'#ffc778');
  box(x-width,2.1,z+3.35,.14,1.5,.08,'#aa3e40');box(x+width,2.1,z+3.35,.14,1.5,.08,'#aa3e40');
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
 const santa=person(-6,-5,'santa'),snow=person(7,-8,'snow'),avatar=person(0,0,'player'),skaterA=person(0,0,'skater'),skaterB=person(0,0,'santa');
 gift(-3,-3,'#b7474a');gift(4,-4,'#38877e');gift(2,-9,'#9c537e');gift(-5,-10,'#c15848');
 let avatarDirty=false;
 const sledMesh=(()=>{let a=faces.length;box(0,.05,0,.38,.12,.75,'#b83f42');box(-.3,0,0,.05,.08,.8,'#e6b86c');box(.3,0,0,.05,.08,.8,'#e6b86c');box(0,.17,.68,.38,.18,.07,'#b83f42');return faces.splice(a)})();
 // Santa's sleigh and three reindeer for the Christmas flyover, facing +z like the sled.
 const sleighMesh=(()=>{let a=faces.length;box(0,0,0,.6,.35,1,'#b83f42');box(0,.35,-.7,.6,.45,.3,'#b83f42');box(-.5,-.15,0,.06,.08,1.2,'#e6b86c');box(.5,-.15,0,.06,.08,1.2,'#e6b86c');
  box(0,.35,-.1,.28,.5,.25,'#b63837');ball(0,1,-.1,.2,'#f0bc91');box(0,1.17,-.1,.22,.12,.22,'#b63837');ball(0,1.36,-.1,.07,'#fff3d4');box(0,.35,.45,.38,.4,.3,'#c15848');box(0,.55,.45,.06,.25,.31,'#f5c675');
  for(let i=0;i<3;i++){let z=1.8+i*1.3;box(0,.1,z,.18,.3,.5,'#8a5a3c');box(0,.4,z+.5,.1,.35,.12,'#8a5a3c');box(0,.7,z+.6,.12,.14,.22,'#8a5a3c');box(-.1,.85,z+.5,.02,.25,.02,'#e6d3a8');box(.1,.85,z+.5,.02,.25,.02,'#e6d3a8');
   for(const dx of [-.12,.12])for(const dz of [-.35,.35])box(dx,-.25,z+dz,.04,.35,.04,'#5c3b28')}
  box(0,.25,1.2,.03,.03,2.2,'#f5c675');return faces.splice(a).map(f=>({...f,pts:f.pts.map(q=>q.map(v=>v*1.6))}))})();
 const sleighPos={x:0,y:0,z:0,k:0};
 let sleighT=-1,sleighK=null;
 // Worked out once per frame: the mesh and its glow share it.
 function sleighAt(){if(!festive)return null;if(clock!==sleighT){sleighT=clock;sleighK=sleighProgress(new Date())}let k=sleighK;if(k===null)return null;let o=sleighPos;o.x=-35+k*80;o.y=6.4+Math.sin(k*Math.PI)*1.2;o.z=-30+k*6;o.k=k;return o}
 // Collectible star shards: a spinning octahedron with a halo, bobbing above the snow.
 const starMesh=(()=>{let a=faces.length,t=[0,.42,0],b=[0,-.42,0],r=.3,ring=[[r,0,0],[0,0,r],[-r,0,0],[0,0,-r]];for(let i=0;i<4;i++){let p=ring[i],q=ring[(i+1)%4];add([t,p,q],i%2?'#ffd588':'#ffc778');add([b,q,p],i%2?'#ffc778':'#ffd588')}return faces.splice(a)})();
 // A footprint pressed into the snow, glowing gold (the guide's trail toward a goal).
 const printMesh=(()=>{let a=faces.length,pts=[];for(let j=0;j<10;j++){let an=j*2*Math.PI/10;pts.push([Math.cos(an)*.17,.05,Math.sin(an)*.3])}add(pts,'#ffb02e');return faces.splice(a)})();
 const shadowMesh=(()=>{let a=faces.length,pts=[];for(let j=0;j<14;j++){let an=j*2*Math.PI/14;pts.push([Math.cos(an)*.62,.05,Math.sin(an)*.5])}add(pts,'#8fb1b6');return faces.splice(a)})();
 const STARS=[[0,2],[-15,13],[-11,17],[-4,4],[6,1],[-9,-2],[10,-4],[-13,-6],[12,-18],[-12,-19],[0,-21],[5,-26],[-6,-27],[-21,-3],[-22,-24],[21,-25],[20,-2],[14,8],[-14,9],[0,15],[-20,16],[19,17],[8,-11],[-3,-11],[30,-8],[36,-14],[42,-9],[34,-4],[39,-17],[44,-12],[46,4],[28,2]].map(([x,z],i)=>({x,z,i}));
 solids.push({x:-6,z:-5,r:.6},{x:7,z:-8,r:.75},{x:44,z:-1,r:1.8},{x:-.95,z:-7.95,r:.28},{x:.95,z:-7.95,r:.28},{x:-.95,z:-6.05,r:.28},{x:.95,z:-6.05,r:.28},
  {box:[-4.1,4.1,-17.9,-12.1]},{box:[10.9,21.1,-16.1,-9.9]},{box:[-20.1,-13.9,-15.1,-8.9]},{box:[24.7,29.3,-18.9,-15.1]},{box:[-9.1,-6.9,-7.85,-6.15]});
 function collide(){const R=.35;for(const c of solids){if(c.box){let [x0,x1,z0,z1]=c.box;if(player.x>x0-R&&player.x<x1+R&&player.z>z0-R&&player.z<z1+R){let pen=[[player.x-(x0-R),-1,0],[(x1+R)-player.x,1,0],[player.z-(z0-R),0,-1],[(z1+R)-player.z,0,1]].sort((a,b)=>a[0]-b[0])[0];player.x+=pen[1]*pen[0];player.z+=pen[2]*pen[0];if(pen[1])vel.x*=-.2;else vel.z*=-.2}}
   else{let dx=player.x-c.x,dz=player.z-c.z,d=Math.hypot(dx,dz),m=c.r+R;if(d<m&&d>1e-4){player.x=c.x+dx/d*m;player.z=c.z+dz/d*m;let n=[dx/d,dz/d],vn=vel.x*n[0]+vel.z*n[1];if(vn<0){vel.x-=vn*n[0]*1.2;vel.z-=vn*n[1]*1.2}}}}}
 let balls=[];
 // Villagers wander between waypoints around the square and the lake.
 const NPC_LOOKS=[['Mira',{coat:'#526dbd',hat:'#e4eee6',scarf:'#ff889a',skin:'#9d6043'}],['Otto',{coat:'#d28a30',hat:'#287663',scarf:'#f7efd9',skin:'#f0bc91'}],['Juno',{coat:'#9c537e',hat:'#ffc25e',scarf:'#89e4cf',skin:'#673f31'}],['Pip',{coat:'#c44654',hat:'#383956',scarf:'#83bfea',skin:'#cd8f60'}],['Sven',{coat:'#338c80',hat:'#d24150',scarf:'#ffc25e',skin:'#ffe0bf'}]];
 const WAY=[[-3,0],[5,-2],[9,-4],[3,-10.5],[-6,-9.5],[-11,-4],[-14,3],[-4,9],[6,8],[13,2],[19,-6],[26,-6],[30,-12],[33,-2],[40,-3],[22,6],[12,-20],[-10,-20],[0,-24]];
 const npcs=NPC_LOOKS.map(([name,look],i)=>{let w=WAY[(i*4)%WAY.length];return {name,look,mesh:person(0,0,'player',look),x:w[0],z:w[1],to:(i*4+1)%WAY.length,h:0,walk:Math.random()*6,pause:0,wave:0}});
 // Burst particles come from a pool: collecting a star or trailing sparkles allocates nothing.
 const spare=[];
 function spark(x,y,z,vx,vy,vz,t,s,r,g,b){let o=spare.pop()||{};o.x=x;o.y=y;o.z=z;o.vx=vx;o.vy=vy;o.vz=vz;o.t=t;o.s=s;o.r=r;o.g=g;o.b=b;bursts.push(o)}
 const tickInfo={x:0,z:0,speed:0,ice:false,sled:false,dt:0};
 let festive=false,heavy=0,boom=null,booms=[],present=null,gotStars=new Set(),bursts=[],beacons=[],waypoint=null,goals=[],carrying=false,speedMul=1,trail=null,tick=null,trailT=0;
 const carryMesh=(()=>{let a=faces.length;gift(0,0,'#c44654',false);return faces.splice(a).map(f=>({...f,pts:f.pts.map(p=>[p[0]*.5,p[1]*.5,p[2]*.5])}))})();
 // Three open pavilions on the south path.
 if(free)for(const [x,light,k] of [[6,'#72fbd4',0],[13,'#acd9ff',1],[20,'#ffd58b',2]]){
  box(x,.01,10,2.85,.16,1.82,'#553939');
  box(x,.17,10,2.86,.07,1.83,'#d9f3ff');
  box(x,.24,10,2.5,.03,1.52,'#203949');
  box(x,.08,11.95,1.85,.072,.26,light);
  box(x,.26,8.68,2.43,2.85,.14,'#142943');
  solids.push({box:[x-2.45,x+2.45,8.51,8.84]});
  for(const s of [-1,1]){
   box(x+s*2.56,.2,9.2,.16,3.28,.18,'#96584a');
   box(x+s*2.56,.36,9.41,.055,2.68,.035,light);
   box(x+s*2.54,.23,11,.19,1.06,.19,'#684636');
   ball(x+s*2.54,1.45,11,.19,light);
  }
  box(x,3.23,9.25,2.98,.2,1.05,'#644445');
  box(x,3.43,9.25,3,.18,1.08,'#f2fcff');
  for(let l=-6;l<=6;l++)ball(x+l*.43,3.12-.36*Math.cos(l*.26),10.26,.067,l%2?light:'#ffe4a3');
  if(!k)for(let i=-8;i<=8;i++)box(x+.25*i,.46,8.9,.08,.4+Math.abs(Math.cos(i*.6))*1.36,.036,i%3?light:'#de9cff');
  if(k===1)for(let i=1;i<=3;i++)ring(x,1.65,8.9,i*.39,.065,light);
  if(k===2)for(let i=-2;i<=2;i++){
   let h=1.55-.4*Math.abs(i);
   box(x+i*.66,.27,9.35,.16,h,.15,'#fff1cf');
   cone(x+i*.66,h+.32,9.35,.14,.45,light);
  }
 }
 const statics=[...faces,...santa,...snow];
 // Frozen Lake district (expansion): always visible from the village; walkable once unlocked.
 faces.length=0;
 {
  const cx=36,cz=-10,n=28;
  const ringPts=(r,y,sx=1,sz=.72)=>Array.from({length:n},(_,j)=>{let a=j*2*Math.PI/n,wob=1+.05*Math.sin(a*5);return [cx+Math.cos(a)*r*sx*wob,y,cz+Math.sin(a)*r*sz*wob]});
  let shore=ringPts(10.2,.03),ice=ringPts(9,.06),inner=ringPts(5.5,.065);
  for(let j=0;j<n;j++){let k=(j+1)%n;add([shore[j],shore[k],ice[k],ice[j]],j%2?'#e3eff0':'#d6e7ea')}
  for(let j=0;j<n;j++){let k=(j+1)%n;add([ice[j],ice[k],inner[k],inner[j]],'#b9dfe8')}
  add(inner,'#a6d6e3');
  for(let j=0;j<n;j+=2){let p=shore[j];box(p[0],0,p[2],.32,.22,.28,j%4?'#8e9ea3':'#7d8e94')}
  for(let j=1;j<n;j+=4){let p=shore[j];lantern(p[0],p[2])}
  // Lighthouse.
  const lx=44,lz=-1;
  box(lx,0,lz,1.7,.5,1.7,'#7d8e94');
  for(let i=0;i<6;i++){let r=1.15-i*.1;box(lx,.5+i*1.15,lz,r,1.15,r,i%2?'#b83f42':'#eef1ea')}
  box(lx,7.4,lz,1.05,.18,1.05,gold);
  box(lx,7.58,lz,.6,.9,.6,'#ffd588');
  for(let s of [-1,1])for(let t of [-1,1])box(lx+s*.55,7.58,lz+t*.55,.06,.9,.06,wood);
  for(let i=0;i<4;i++){let a=.75-i*.17;box(lx,8.48+i*.22,lz,a,.22,a,'#9c3b3c')}
  ball(lx,9.5,lz,.12,gold);
  box(lx,.5,lz+1.12,.38,1.1,.08,'#52372e');
  // Benches and a warming hut.
  for(let [x,z] of [[28.5,-3.6],[43,-15.5]]){box(x,.42,z,1.1,.12,.35,'#8a5a3e');for(let s of [-.9,.9])box(x+s,0,z,.08,.42,.3,wood)}
  box(27,0,-17,2.2,2.4,1.8,'#76504b');
  add([[24.4,2.4,-15],[29.6,2.4,-15],[29.6,3.9,-17],[24.4,3.9,-17]],'#d5e9e5');add([[24.4,3.9,-17],[29.6,3.9,-17],[29.6,2.4,-19],[24.4,2.4,-19]],'#c3ddd9');
  for(let s of [2.2,-2.2])add([[27+s,2.4,-18.8],[27+s,2.4,-15.2],[27+s,3.9,-17]],'#745047');
  box(27,.9,-15.15,.5,.8,.08,'#ffd18a');
 }
 const lake=faces.splice(0);
 // Locked gate on the village edge.
 {
  for(let z=-9;z<=-3;z+=1.5)box(24,0,z,.12,1.2,.12,wood);
  box(24,.75,-6,.08,.12,3,wood);box(24,.35,-6,.08,.12,3,wood);
  box(24.2,1.2,-6,.06,1,.9,'#e6b86c');box(24.28,1.45,-6,.03,.5,.6,'#694333');
 }
 const gate=faces.splice(0);
 // Hats, striped mittens and two parcel states share the same few meshes.
 function elfModel(i,parcel){
  const start=faces.length,coat=['#ba333d','#318965','#5683c4','#cb692b'][i],trim=['#37b687','#e24d48','#ffca72','#87dbc9'][i],skin=['#efb185','#a96543','#ffcd99','#865136'][i];
  for(const dir of [-1,1]){
   box(.13*dir,.03,0,.085,.3,.09,'#313b48');
   box(.13*dir,.02,.04,.109,.12,.155,'#613e31');
   box(.285*dir,.34,.03,.07,.25,.1,coat);
   box(.285*dir,.32,.11,.08,.11,.1,trim);
  }
  box(0,.24,0,.224,.39,.17,coat);box(0,.26,0,.229,.07,.175,'#432e25');
  box(0,.55,0,.25,.11,.21,trim);box(0,.66,0,.236,.32,.216,skin);
  for(const dir of [-1,1]){
   box(.255*dir,.76,0,.055,.12,.07,skin);
   box(.096*dir,.76,.216,.027,.065,.014,'#222539');
  }
  box(0,.9,0,.275,.09,.25,'#fff5d0');cone(0,.99,0,.24,.39,coat);ball(0,1.38,0,.066,'#ffd588');
  if(parcel){box(0,.32,-.245,.195,.34,.12,trim);box(0,.32,-.37,.034,.35,.014,gold);box(0,.46,-.25,.2,.055,.134,gold)}
  return faces.splice(start);
 }
 const models=Array.from({length:8},(_,i)=>elfModel(i%4,i>3));
 const elfHeight=a=>.04+(a.skate?.10:a.delay>0||reduced?0:Math.abs(Math.sin(a.step))*.065);
 let evolved=[],evolutionEpoch=-1,evolvedDirty=true;
 const plots=new Map();
 function buildPlot(author,plan){
  if(!Number.isInteger(author)||author<0||author>4||plan.length>18)return;
  const cols=['#376477','#ffd78a','#90fcd9','#d4e9ff','#eba8ff'];
  const start=faces.length;
  for(const [dx,y,h,c] of plan)box(-6+6*author+dx*.5,y*.42,-23,.235,h*.42,.23,cols[c]);
  plots.set(author,faces.splice(start));evolvedDirty=true;
 }
 function updateVillage(){
  try{
   let v=makeWorldRules(Math.floor(Date.now()/90000));if(v.epoch===evolutionEpoch)return;
   let at=faces.length;
   for(let b of v.blocks){box(b.x,0,b.z,.35,b.height*.45,.35,b.color);box(b.x,b.height*.45,b.z,.43,.16,.43,'#d8e9e5')}
   evolved=faces.splice(at);evolutionEpoch=v.epoch;evolvedDirty=true;
  }catch{}
 }
 updateVillage();setInterval(updateVillage,15000);

 // Interactive points: [x,z,label height,label,kind].
 const points=[[0,-7,4.8,'♫ Town bells','bells'],[-8,-7,2.6,'🎧 Listening computer','computer'],[-6,-5,2.8,'🎅 Santa','santa'],[7,-8,2.3,'☃ Snow friend','snow'],[-3,-3,1.5,'🎁 Gift','gift'],[4,-4,1.5,'🎁 Gift','gift'],[0,-15,6.2,'Lodge','lodge'],[-10,.2,3.4,'🛍 Market','market'],[16,-13,6.8,'♫ Music hall','hall'],[-17,-12,6.8,'♫ Studio','studio'],[24,-6,2.7,'🔒 Frozen Lake','lake-locked','locked'],[36,-10,2.2,'⛸ Frozen Lake','lake','open'],[44,-1,10.3,'🗼 Lighthouse','lighthouse','open']];
 if(free)points.splice(points.findIndex(p=>p[5]==='locked'),1);
 if(free)points.push([6,10,4.2,'♫ Party','party'],[13,10,4.2,'◯ Meditate','meditate'],[20,10,4.2,'✧ Pray','pray']);
 const marks=points.map(p=>{let el=document.createElement('button');el.className='marker';el.textContent=p[3];el.onclick=()=>{mark(p[4]);interact(p[4])};markerRoot.append(el);return el});

 // Weather presets, eased toward the active target every frame.
 const WX={clear:{fog:[.69,.82,.83],tint:[1,1,1],fd:1,snow:1,sp:1.1,wind:0,aur:1,star:1,warm:0},
  blizzard:{fog:[.82,.87,.9],tint:[.96,.98,1.02],fd:2.8,snow:1,sp:3.6,wind:3,aur:.1,star:.15,warm:0},
  starry:{fog:[.3,.43,.52],tint:[.66,.74,.88],fd:.75,snow:.12,sp:.5,wind:0,aur:.5,star:2.6,warm:0},
  aurora:{fog:[.42,.62,.66],tint:[.8,.93,.94],fd:.8,snow:.3,sp:.7,wind:0,aur:3,star:1.6,warm:0},
  golden:{fog:[.96,.8,.63],tint:[1.12,.97,.84],fd:.95,snow:.35,sp:.7,wind:.4,aur:0,star:.25,warm:1}};
 let wx=structuredClone(WX.clear),wxTarget=WX.clear,expanded=free;
 function easeWeather(dt){let k=1-Math.exp(-dt*.9);heavy+=((festive?1:0)-heavy)*k;for(const key in wx){let v=wx[key],t=wxTarget[key];if(Array.isArray(v))for(let i=0;i<v.length;i++)v[i]+=(t[i]-v[i])*k;else wx[key]+=(t-v)*k}}
 const maxX=()=>expanded?47:23.4;
 // Camera: a pinhole projection shared by WebGL, Canvas 2D and the HTML labels.
 const C={cam:[0,1.65,0],right:[1,0,0],up:[0,1,0],forward:[0,0,-1],scale:1,cy:.52};
 const norm=v=>{let m=Math.hypot(...v);return v.map(x=>x/m)};
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 let camK=1;
 // Camera vectors are written in place: the frame loop allocates nothing.
 const camPos=[0,0,0],set3=(o,x,y,z)=>{o[0]=x;o[1]=y;o[2]=z;return o},unit=o=>{let m=Math.hypot(o[0],o[1],o[2])||1;o[0]/=m;o[1]/=m;o[2]/=m;return o};
 function camera(){
  const c=C.cam,F=C.forward,R=C.right;
  if(overview){set3(c,player.x+16,21,player.z+29);unit(set3(F,player.x-c[0],-c[1],player.z-4-c[2]));C.scale=Math.min(w*1.02,h*1.7);C.cy=.57}
  else if(firstPerson){set3(c,player.x,1.65+hgt(player.x,player.z)+Math.sin(walk)*.045,player.z);set3(F,Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));C.scale=Math.min(h*.86,w*1.1);C.cy=.52}
  else{
   // Chase camera: orbit behind the avatar; drag changes yaw and height.
   let el=Math.max(.08,Math.min(1.05,.32-pitch)),dist=w<h?7.6:6.4,lx=player.x,ly=1.35+hgt(player.x,player.z),lz=player.z;
   let wx0=lx-Math.sin(yaw)*Math.cos(el)*dist,wy=ly+Math.sin(el)*dist,wz=lz+Math.cos(yaw)*Math.cos(el)*dist;
   {let gy=hgt(wx0,wz)+.6;if(wy<gy)wy=gy}
   if(camFresh){set3(camPos,wx0,wy,wz);camFresh=false}
   else{let k=Math.min(1,camK);camPos[0]+=(wx0-camPos[0])*k;camPos[1]+=(wy-camPos[1])*k;camPos[2]+=(wz-camPos[2])*k}
   set3(c,camPos[0],camPos[1],camPos[2]);unit(set3(F,lx-c[0],ly-c[1],lz-c[2]));C.scale=Math.min(h*.9,w*1.15);C.cy=.56;
  }
  unit(set3(R,-F[2],0,F[0]));set3(C.up,R[1]*F[2]-R[2]*F[1],R[2]*F[0]-R[0]*F[2],R[0]*F[1]-R[1]*F[0]);
 }
 function project(p){let v=sub(p,C.cam),d=dot(v,C.forward);return [w*.5+dot(v,C.right)*C.scale/d,h*C.cy-dot(v,C.up)*C.scale/d,d]}
 // The same projection into an object's x, y, d: no allocation.
 function projectTo(x,y,z,o){let c=C.cam,F=C.forward,R=C.right,U=C.up,vx=x-c[0],vy=y-c[1],vz=z-c[2],d=vx*F[0]+vy*F[1]+vz*F[2];o.x=w*.5+(vx*R[0]+vy*R[1]+vz*R[2])*C.scale/d;o.y=h*C.cy-(vx*U[0]+vy*U[1]+vz*U[2])*C.scale/d;o.d=d}
 // Is a sphere at least partly on screen? Distance to each side plane of the same pinhole view.
 function onScreen(x,y,z,r){
  let c=C.cam,F=C.forward,R=C.right,U=C.up,vx=x-c[0],vy=y-c[1],vz=z-c[2],d=vx*F[0]+vy*F[1]+vz*F[2];
  if(d<-r)return false;
  let kx=w*.5/C.scale,kt=h*C.cy/C.scale,kb=h*(1-C.cy)/C.scale,sx=Math.abs(vx*R[0]+vy*R[1]+vz*R[2]),sy=vx*U[0]+vy*U[1]+vz*U[2];
  return sx-kx*d<=r*Math.sqrt(1+kx*kx)&&sy-kt*d<=r*Math.sqrt(1+kt*kt)&&-sy-kb*d<=r*Math.sqrt(1+kb*kb);
 }

 // Per-face lighting is baked into vertex colours; glowing colours are flagged.
 const glow={'#ffca72':1,'#ffd588':1,'#ffd18a':1,'#66cfbd':1,'#ffc778':2,'#81efcf':2};
 const L=norm([.35,.85,.4]);
 function mesh(list){
  let out=[];
  for(const f of list){
   let p=f.pts,n=cross(sub(p[1],p[0]),sub(p[2],p[0])),nl=Math.hypot(...n)||1,ground=Math.abs(n[1]/nl)>.95&&p[0][1]<.1;
   let light=.7+.3*Math.abs(dot(n,L)/nl),c=rgb(f.color),e=glow[f.color]||0;
   for(let i=1;i<p.length-1;i++)for(const v of [p[0],p[i],p[i+1]]){
    let ao=ground||e?1:.8+.2*Math.min(1,Math.max(0,v[1]/1.3));
    out.push(v[0],v[1],v[2],c[0]/255*light*ao,c[1]/255*light*ao,c[2]/255*light*ao,e);
   }
  }
  return new Float32Array(out);
 }
 // Static scenery in 16 m chunks, each with a bounding sphere, in one buffer: the frame draws only the runs on screen.
 function chunked(list){
  const cells=new Map(),parts=[],chunks=[];let at=0;
  for(const f of list){let x=0,z=0;for(const p of f.pts){x+=p[0];z+=p[2]}const k=Math.floor(x/f.pts.length/16)+','+Math.floor(z/f.pts.length/16);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(f)}
  for(const fs of cells.values()){
   const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const f of fs)for(const p of f.pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
   const m=mesh(fs),n=m.length/7;parts.push(m);
   chunks.push({first:at,n,x:(lo[0]+hi[0])/2,y:(lo[1]+hi[1])/2,z:(lo[2]+hi[2])/2,r:Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2});at+=n;
  }
  const data=new Float32Array(at*7);let o=0;for(const m of parts){data.set(m,o);o+=m.length}
  return {data,chunks};
 }
 const staticChunks=chunked(statics);
 const printData=new Float32Array(16*4);let nPrints=0,printsDirty=false;
 const instData=new Float32Array(64*4),copy=(i,x,y,z,rot)=>{i*=4;instData[i]=x;instData[i+1]=y;instData[i+2]=z;instData[i+3]=rot};
 const renderer=makeGL()||make2D();

 function makeGL(){
  // WebGL2 where there is one (native VAOs and instancing), WebGL1 with their extensions, then without them.
  const opts={antialias:!(coarse&&(devicePixelRatio||1)>=2),alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false};
  let gl,gl2=false;for(const k of ['webgl2','webgl']){try{gl=canvas.getContext(k,opts)}catch{}if(gl){gl2=k==='webgl2';break}}
  if(!gl)return null;
  const sh=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
  const prog=(vs,fs)=>{let p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   let u={},a={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){let n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}
   for(let i=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i--;){let n=gl.getActiveAttrib(p,i).name;a[n]=gl.getAttribLocation(p,n)}return {p,u,a}};
  const CAM='uniform vec3 cam,R,U,F;uniform float S,W,H,CY;\nvec4 proj(vec3 q){vec3 v=q-cam;float d=dot(v,F);return vec4(2.*S/W*dot(v,R),2.*S/H*dot(v,U)+(1.-2.*CY)*d,1.0012*d-.3,d);}\n';
  const NPCS=Math.max(1,npcs.length);
  let P,sky,snowP,fw,fwBuf,glowP,glowBuf,glowCap=0,bufs={},snowBuf,snowCount=reduced?300:1000,inst,vx,instBuf,printBuf,starBuf,starSet=null,starSize=-1,nStars=0,chunks=[],lay={};
  const npcO=new Float32Array(NPCS*4),starData=new Float32Array(STARS.length*8);
  const ELVES=Math.max(1,elves.length),elfData=new Float32Array(models.length*ELVES*5),elfN=new Int32Array(models.length);let elfBuf;
  // GL2 natively, else the WebGL1 extensions; without them each draw binds its attributes as before.
  const vao=()=>gl2?gl.createVertexArray():vx?vx.createVertexArrayOES():null;
  const bindVao=v=>gl2?gl.bindVertexArray(v):vx&&vx.bindVertexArrayOES(v);
  const divisor=(i,d)=>gl2?gl.vertexAttribDivisor(i,d):inst.vertexAttribDivisorANGLE(i,d);
  const drawInst=(n,count)=>gl2?gl.drawArraysInstanced(gl.TRIANGLES,0,n,count):inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,n,count);
  // A vertex layout is recorded once into a VAO; with no VAO it is replayed for each draw and undone after.
  function layout(attach){let l={attach,on:[],vao:vao()};if(l.vao){bindVao(l.vao);attach(l);bindVao(null)}return l}
  function attr(l,loc,buf,size,stride,off,div){if(loc===undefined||loc<0)return;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride,off);if(div)divisor(loc,1);l.on.push(loc,div?1:0)}
  function use(l){if(l.vao)bindVao(l.vao);else{l.on.length=0;l.attach(l)}}
  function done(l){if(l.vao)return;for(let i=0;i<l.on.length;i+=2){gl.disableVertexAttribArray(l.on[i]);if(l.on[i+1])divisor(l.on[i],0)}}
  const meshAttrs=(l,b)=>{attr(l,P.a.p,b,3,28,0);attr(l,P.a.c,b,3,28,12);attr(l,P.a.e,b,1,28,24)};
  const meshL=b=>lay[b.name]||(lay[b.name]=layout(l=>meshAttrs(l,b)));
  const fwShows=[[0,0,0,0],[1.4,40,0,-8]],fwCyc=[];
  function init(){
   P=prog(CAM+'attribute vec3 p;attribute vec3 c;attribute float e;attribute vec4 o;attribute float k,s;uniform vec4 npc['+NPCS+'];uniform float fd,ia,ta;varying vec3 vc;varying float ve,vf,vh;void main(){vec4 m=k<-.5?o:npc[int(k+.5)];if(ia>.5){m.y+=sin(ta*2.+m.w)*.18;m.w=ta*1.6+m.w;}float cr=cos(m.w),sr=sin(m.w);float z=p.z+(p.y<.24?sign(p.x)*s:0.);vec3 q=vec3(p.x*cr+z*sr,p.y,-p.x*sr+z*cr)+m.xyz;gl_Position=proj(q);vc=c;ve=e;float d=length(q-cam);vf=1.-exp(-pow(d*fd,1.55));vh=q.x*1.7+q.z*2.3+q.y*3.1;}',
    'precision mediump float;uniform vec3 fogc,tint;uniform float t;varying vec3 vc;varying float ve,vf,vh;void main(){vec3 c=vc;float f=vf;if(ve>1.5){c*=.8+.5*(.5+.5*sin(t*2.4+vh));f*=.45;}else if(ve>.5){c*=1.12;f*=.55;}else c*=tint;gl_FragColor=vec4(mix(c,fogc,f),1.);}');
   sky=prog('attribute vec2 p;void main(){gl_Position=vec4(p,.9999,1.);}',
    'precision highp float;uniform vec3 R,U,F,fogc;uniform float S,W,H,CY,D,t,aur,star,warm;\n'+
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+
    'void main(){float sx=gl_FragCoord.x/D,sy=H-gl_FragCoord.y/D;vec3 dir=normalize(F+R*(sx-W*.5)/S+U*(H*CY-sy)/S);float el=dir.y,az=atan(dir.x,-dir.z);\n'+
    'vec3 col=mix(fogc,vec3(.36,.6,.62),smoothstep(0.,.12,el));col=mix(col,vec3(.13,.3,.38),smoothstep(.08,.34,el));col=mix(col,vec3(.05,.12,.18),smoothstep(.3,.85,el));\n'+
    'if(el<0.)col=mix(fogc,vec3(.62,.78,.8),smoothstep(0.,-.4,el));\n'+
    'vec3 gold=mix(fogc,vec3(.98,.62,.46),smoothstep(0.,.1,el));gold=mix(gold,vec3(.52,.36,.5),smoothstep(.08,.32,el));gold=mix(gold,vec3(.14,.13,.27),smoothstep(.3,.85,el));col=mix(col,el<0.?col:gold,warm);\n'+
    'col=mix(col,col*vec3(.55,.62,.8),clamp(star-1.,0.,1.)*smoothstep(-.05,.2,el));\n'+
    'if(el>-.02&&el<.75&&aur>0.)for(int k=0;k<2;k++){float fk=float(k);float c=.3+fk*.09+.05*sin(az*2.3+t*.05+fk*2.)+.025*sin(az*6.1-t*.09);float b=exp(-pow((el-c)/(.045+fk*.02),2.));float st=.55+.45*sin(az*48.+sin(az*4.+t*.17)*5.+fk);\n'+
    'vec3 ac=mix(vec3(.42,.95,.74),vec3(.62,.6,.98),smoothstep(-.03,.07,el-c)+fk*.4);col+=ac*b*st*(.42-fk*.17)*aur*smoothstep(-.02,.1,el);}\n'+
    'if(el>.04){vec2 g=vec2(az*52.,el*104.);vec2 cl=floor(g);float hs=hash(cl);if(hs>1.-.028*max(star,.3)){vec2 o=fract(g)-.5-(vec2(hash(cl+3.),hash(cl+7.))-.5)*.6;float s=smoothstep(.16,0.,length(o))*(.55+.45*sin(t*(1.5+hs*3.)+hs*90.))*min(star,1.6);col+=vec3(.9,.97,1.)*s*smoothstep(.04,.25,el);}}\n'+
    'vec3 md=normalize(vec3(.62,.3,-.72));float m=dot(dir,md);col+=vec3(1.,.95,.82)*(smoothstep(.9997,.99982,m)*.9+pow(max(m,0.),500.)*.25+pow(max(m,0.),30.)*.06)*clamp(star*1.5,0.,1.);\n'+
    'gl_FragColor=vec4(col,1.);}');
   snowP=prog(CAM+'attribute vec4 p;uniform float t,D,sp,wind,am;varying float va;void main(){vec3 box=vec3(30.,14.,30.);vec3 q=p.xyz+vec3(sin(t*.6+p.w*20.)*.7+t*wind*(.6+p.w*.8),-t*sp*(.7+p.w*.8),cos(t*.4+p.w*13.)*.5);q=mod(q-cam+box*.5,box)-box*.5+cam;q.y=mod(q.y,14.)-1.;vec4 c=proj(q);gl_Position=c;float d=max(c.w,.3);gl_PointSize=clamp((.035+p.w*.04)*S/d*D,1.,9.*D);va=am*clamp(1.2-d/40.,0.,1.)*(.55+p.w*.45);}',
    'precision mediump float;varying float va;void main(){vec2 c=gl_PointCoord-.5;float a=smoothstep(.5,.15,length(c))*va;gl_FragColor=vec4(1.,1.,1.,a);}');
   fw=prog(CAM+'attribute vec4 a;uniform float t,D;varying vec3 vcol;varying float va;uniform vec3 fc;float h(float n){return fract(sin(n)*43758.5453);}void main(){float b=a.w,per=2.8,ph=t/per+b*.37,cyc=floor(ph),f=fract(ph),sd=cyc*7.13+b*3.1;vec3 c=vec3(fc.x+(h(sd)-.5)*12.,13.+h(sd+1.)*6.,fc.z+(h(sd+2.)-.5)*8.);float e=1.-pow(1.-min(f*1.6,1.),3.);vec3 q=c+a.xyz*e*(4.5+h(sd+3.)*2.5)-vec3(0.,f*f*3.5,0.);vec4 cp=proj(q);gl_Position=cp;gl_PointSize=clamp(.16*S/max(cp.w,1.)*D,1.,10.*D);float k=h(sd+4.);vcol=k<.25?vec3(1.,.78,.42):k<.5?vec3(.5,1.,.84):k<.75?vec3(1.,.45,.5):vec3(.75,.68,1.);va=pow(1.-f,1.4)*step(.04,f);}',
    'precision mediump float;varying vec3 vcol;varying float va;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vcol*va*smoothstep(.5,0.,d)*1.6,1.);}');
   glowP=prog(CAM+'attribute vec4 a;attribute vec4 c;uniform float D,sb,ta;varying vec4 vc;void main(){vec3 q=a.xyz;float s=a.w;vc=c;if(sb>.5){q.y+=sin(ta*2.+a.w)*.18;s=1.6;vc.a*=.75+.25*sin(ta*3.+a.w*1.7);}vec4 cp=proj(q);gl_Position=cp;gl_PointSize=clamp(s*S/max(cp.w,.5)*D,1.,90.*D);}',
    'precision mediump float;varying vec4 vc;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(vc.rgb*vc.a*g,1.);}');
   glowBuf=gl.createBuffer();glowCap=0;
   // Stars and shadows draw as instances: one call each, an offset and turn per copy.
   inst=gl2||gl.getExtension('ANGLE_instanced_arrays');vx=gl2?null:gl.getExtension('OES_vertex_array_object');lay={};starSet=null;
   instBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferData(gl.ARRAY_BUFFER,instData.byteLength,gl.DYNAMIC_DRAW);
   printBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,printBuf);gl.bufferData(gl.ARRAY_BUFFER,printData.byteLength,gl.DYNAMIC_DRAW);printsDirty=true;
   starBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,starBuf);gl.bufferData(gl.ARRAY_BUFFER,starData.byteLength,gl.DYNAMIC_DRAW);
   let fwd=[];for(let b=0;b<6;b++)for(let i=0;i<70;i++){let u=Math.random()*2-1,th=Math.random()*Math.PI*2,r=Math.sqrt(1-u*u);fwd.push(r*Math.cos(th),u,r*Math.sin(th),b)}
   fwBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,fwBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(fwd),gl.STATIC_DRAW);
   bufs={};
   const up=(name,data)=>{let b=bufs[name]||gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);bufs[name]=b;b.name=name;b.n=data.length/7};
   up('static',staticChunks.data);chunks=staticChunks.chunks;up('avatar',mesh(avatar));up('lake',mesh(lake));up('gate',mesh(gate));up('skaterA',mesh(skaterA));up('skaterB',mesh(skaterB));up('star',mesh(starMesh));up('carry',mesh(carryMesh));up('sled',mesh(sledMesh));up('sleigh',mesh(sleighMesh));up('shadow',mesh(shadowMesh));up('print',mesh(printMesh));
   // The villagers share one buffer; k picks each vertex's offset and turn from the npc uniforms, so they draw in one call.
   {let parts=npcs.map(n=>mesh(n.mesh)),all=new Float32Array(parts.reduce((a,m)=>a+m.length,0)),ks=new Float32Array(all.length/7),o=0;
    parts.forEach((m,i)=>{all.set(m,o);ks.fill(i,o/7,(o+m.length)/7);o+=m.length});up('npcs',all);let kb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,kb);gl.bufferData(gl.ARRAY_BUFFER,ks,gl.STATIC_DRAW);
    lay.npcs=layout(l=>{meshAttrs(l,bufs.npcs);attr(l,P.a.k,kb,1,0,0)})}
   // Shadows copy offsets from instBuf; stars from starBuf, which holds each star's rest position and index and changes only when one is picked up.
   if(inst){lay.print=layout(l=>{meshAttrs(l,bufs.print);attr(l,P.a.o,printBuf,4,0,0,true)});lay.shadow=layout(l=>{meshAttrs(l,bufs.shadow);attr(l,P.a.o,instBuf,4,0,0,true)});lay.star=layout(l=>{meshAttrs(l,bufs.star);attr(l,P.a.o,starBuf,4,32,0,true)})}
   // The couriers: eight models (four coats, with and without a parcel), one instanced call each. Per copy: offset and turn (o), leg stride (s).
   models.forEach((m,i)=>up('elf'+i,mesh(m)));
   elfBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,elfBuf);gl.bufferData(gl.ARRAY_BUFFER,elfData.byteLength,gl.DYNAMIC_DRAW);
   if(inst)for(let m=0;m<models.length;m++)lay['elf'+m]=layout(l=>{meshAttrs(l,bufs['elf'+m]);attr(l,P.a.o,elfBuf,4,20,m*ELVES*20,true);attr(l,P.a.s,elfBuf,1,20,m*ELVES*20+16,true)});
   lay.starGlow=layout(l=>{attr(l,glowP.a.a,starBuf,4,32,0);attr(l,glowP.a.c,starBuf,4,32,16)});evolvedDirty=true;bufs.up=up;
   bufs.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bufs.quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   let s=new Float32Array(snowCount*8),r=1;for(let i=0;i<s.length;i++){r=(r*16807)%2147483647;s[i]=(r/2147483647)*(i%4===3?1:i%4===1?14:30)}
   snowBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,snowBuf);gl.bufferData(gl.ARRAY_BUFFER,s,gl.STATIC_DRAW);
   lay.sky=layout(l=>attr(l,sky.a.p,bufs.quad,2,0,0));lay.snow=layout(l=>attr(l,snowP.a.p,snowBuf,4,0,0));lay.fw=layout(l=>attr(l,fw.a.a,fwBuf,4,0,0));
   lay.glow=layout(l=>{attr(l,glowP.a.a,glowBuf,4,32,0);attr(l,glowP.a.c,glowBuf,4,32,16)});
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  }
  init();
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);raf=0});
  canvas.addEventListener('webglcontextrestored',()=>{init();schedule()});
  function camU(pr){let u=pr.u;gl.uniform3fv(u.cam,C.cam);gl.uniform3fv(u.R,C.right);gl.uniform3fv(u.U,C.up);gl.uniform3fv(u.F,C.forward);gl.uniform1f(u.S,C.scale);gl.uniform1f(u.W,w);gl.uniform1f(u.H,h);gl.uniform1f(u.CY,C.cy)}
  // Glow points (stars, balls, beacons, bursts) go into one reused array: no per-frame allocation.
  let glowData=new Float32Array(1024),gn=0;
  function glow(x,y,z,size,r,g,b,a){if(gn+8>glowData.length){let d=new Float32Array(glowData.length*2);d.set(glowData);glowData=d}let o=gn;glowData[o]=x;glowData[o+1]=y;glowData[o+2]=z;glowData[o+3]=size;glowData[o+4]=r;glowData[o+5]=g;glowData[o+6]=b;glowData[o+7]=a;gn+=8}
  function drawMesh(b,x=0,y=0,z=0,rot=0){let l=meshL(b);use(l);gl.vertexAttrib4f(P.a.o,x,y,z,rot);gl.drawArrays(gl.TRIANGLES,0,b.n);done(l)}
  // n copies of b at the offsets in data (4 floats each, every `step`); one instanced call where the GPU can.
  function drawCopies(name,n,data,step=4){
   if(!n)return;
   if(!inst){for(let i=0;i<n*step;i+=step)drawMesh(bufs[name],data[i],data[i+1],data[i+2],data[i+3]);return}
   let l=lay[name];use(l);drawInst(bufs[name].n,n);done(l);
  }
  // The static chunks on screen, merged into runs of neighbouring ranges.
  function drawStatic(){
   let l=meshL(bufs.static);use(l);gl.vertexAttrib4f(P.a.o,0,0,0,0);
   let from=-1,to=0;
   for(let i=0;i<chunks.length;i++){const c=chunks[i];
    if(onScreen(c.x,c.y,c.z,c.r)){if(from<0)from=c.first;else if(c.first!==to){gl.drawArrays(gl.TRIANGLES,from,to-from);from=c.first}to=c.first+c.n}
   }
   if(from>=0)gl.drawArrays(gl.TRIANGLES,from,to-from);
   done(l);
  }
  // The uncollected stars: rest position and index, then the glow colour. Rebuilt only when the set changes.
  function syncStars(){
   if(starSet===gotStars&&starSize===gotStars.size)return;starSet=gotStars;starSize=gotStars.size;nStars=0;
   for(const st of STARS)if(!gotStars.has(st.i)){let o=nStars++*8;starData[o]=st.x;starData[o+1]=1.25+hgt(st.x,st.z);starData[o+2]=st.z;starData[o+3]=st.i;starData[o+4]=1;starData[o+5]=.8;starData[o+6]=.42;starData[o+7]=.55}
   gl.bindBuffer(gl.ARRAY_BUFFER,starBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,starData);
  }
  return {gl:true,draw(){
   if(gl.isContextLost())return;
   if(avatarDirty){bufs.up('avatar',mesh(avatar));avatarDirty=false}
   if(evolvedDirty){bufs.up('evolved',mesh(evolved.concat(...plots.values())));evolvedDirty=false}
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.DEPTH_BUFFER_BIT);
   // Scene.
   syncStars();
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.useProgram(P.p);camU(P);gl.uniform3fv(P.u.fogc,wx.fog);gl.uniform3fv(P.u.tint,wx.tint);gl.uniform1f(P.u.t,clock);gl.uniform1f(P.u.ta,clock);gl.uniform1f(P.u.ia,0);gl.uniform1f(P.u.fd,(overview?.0055:.0115)*wx.fd);gl.vertexAttrib1f(P.a.k,-1);gl.vertexAttrib1f(P.a.s,0);
   drawStatic();if(onScreen(35,4,-9,16))drawMesh(bufs.lake);if(!expanded)drawMesh(bufs.gate);if(bufs.evolved)drawMesh(bufs.evolved);
   let ns=0;for(let i=0;i<npcs.length;i++){let n=npcs[i],o=i*4;npcO[o]=n.x;npcO[o+1]=Math.abs(Math.sin(n.walk))*.06+(n.wave>0?Math.abs(Math.sin(n.wave*10))*.25:0);npcO[o+2]=n.z;npcO[o+3]=n.h;if(onScreen(n.x,1.2,n.z,1.6))copy(ns++,n.x,0,n.z,0)}
   if(ns){gl.uniform4fv(P.u['npc[0]'],npcO);use(lay.npcs);gl.drawArrays(gl.TRIANGLES,0,bufs.npcs.n);done(lay.npcs)}
   if(!firstPerson||overview){let py=hgt(player.x,player.z),sl=py>.05&&Math.hypot(vel.x,vel.z)>2.2,bob=sl?0:Math.abs(Math.sin(walk))*.07;copy(ns++,player.x,py,player.z,0);if(sl)drawMesh(bufs.sled,player.x,py,player.z,heading);drawMesh(bufs.avatar,player.x,bob+py+(sl?.2:0),player.z,heading);if(carrying)drawMesh(bufs.carry,player.x,2.55+bob+py+Math.sin(clock*4)*.06,player.z,heading+clock*.8)}
   if(ns){gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,instData,0,ns*4)}drawCopies('shadow',ns,instData);
   if(nPrints){if(printsDirty&&inst){gl.bindBuffer(gl.ARRAY_BUFFER,printBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,printData,0,nPrints*4);printsDirty=false}drawCopies('print',nPrints,printData)}
   // Stars bob and spin in the vertex shader (ia), from their rest positions.
   gl.uniform1f(P.u.ia,1);drawCopies('star',nStars,starData,8);gl.uniform1f(P.u.ia,0);
   if(expanded){let a=clock*.45;drawMesh(bufs.skaterA,36+Math.cos(a)*5.6,.06,-10+Math.sin(a)*3.4);drawMesh(bufs.skaterB,36+Math.cos(-a*.8+2)*3.2,.06,-10+Math.sin(-a*.8+2)*2.1)}
   if(elves.length){elfN.fill(0);
    for(const a of elves){if(!onScreen(a.x,.7,a.z,1.2))continue;let m=a.i%4+4*a.cargo,o=(m*ELVES+elfN[m]++)*5;elfData[o]=a.x;elfData[o+1]=elfHeight(a);elfData[o+2]=a.z;elfData[o+3]=a.yaw;elfData[o+4]=a.skate||a.delay>0||reduced?0:.104*Math.sin(a.step)}
    if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,elfBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,elfData);for(let m=0;m<models.length;m++)if(elfN[m]){let l=lay['elf'+m];use(l);drawInst(bufs['elf'+m].n,elfN[m]);done(l)}}
    else{for(let m=0;m<models.length;m++)for(let j=0;j<elfN[m];j++){let o=(m*ELVES+j)*5;gl.vertexAttrib1f(P.a.s,elfData[o+4]);drawMesh(bufs['elf'+m],elfData[o],elfData[o+1],elfData[o+2],elfData[o+3])}gl.vertexAttrib1f(P.a.s,0)}
   }
   {let sl=sleighAt();if(sl)drawMesh(bufs.sleigh,sl.x,sl.y,sl.z,Math.atan2(80,6))}
   if(present)drawMesh(bufs.carry,present.x,.15+Math.abs(Math.sin(clock*2))*.15,present.z,clock*.8);
   // Sky, after the scene: with the depth test a GPU skips every pixel the scene covers.
   gl.useProgram(sky.p);gl.depthMask(false);
   let u=sky.u;gl.uniform3fv(u.R,C.right);gl.uniform3fv(u.U,C.up);gl.uniform3fv(u.F,C.forward);gl.uniform3fv(u.fogc,wx.fog);gl.uniform1f(u.aur,wx.aur);gl.uniform1f(u.star,wx.star);gl.uniform1f(u.warm,wx.warm);gl.uniform1f(u.S,C.scale);gl.uniform1f(u.W,w);gl.uniform1f(u.H,h);gl.uniform1f(u.CY,C.cy);gl.uniform1f(u.D,dpr);gl.uniform1f(u.t,clock);
   use(lay.sky);gl.drawArrays(gl.TRIANGLES,0,3);done(lay.sky);
   // Snow.
   gl.useProgram(snowP.p);camU(snowP);gl.uniform1f(snowP.u.t,clock);gl.uniform1f(snowP.u.D,dpr);gl.uniform1f(snowP.u.sp,(reduced?.35:1)*wx.sp);gl.uniform1f(snowP.u.wind,reduced?wx.wind*.3:wx.wind);gl.uniform1f(snowP.u.am,Math.min(1,wx.snow*1.4));
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   let nSnow=Math.round(snowCount*Math.min(1,wx.snow+heavy*.5)*(1+heavy)*(lite?.5:1));
   if(nSnow){use(lay.snow);gl.drawArrays(gl.POINTS,0,nSnow);done(lay.snow)}
   // Star glows bob and twinkle in the vertex shader (sb) from the same buffer as the stars.
   gl.useProgram(glowP.p);camU(glowP);gl.uniform1f(glowP.u.D,dpr);gl.uniform1f(glowP.u.ta,clock);gl.blendFunc(gl.ONE,gl.ONE);
   if(nStars){gl.uniform1f(glowP.u.sb,1);use(lay.starGlow);gl.drawArrays(gl.POINTS,0,nStars);done(lay.starGlow)}
   {gn=0;
    for(const b of balls)glow(b.x,b.y,b.z,.7,.95,.98,1,.95);
    for(const be of beacons){let pul=.7+.3*Math.sin(clock*4+(be.ph||0));glow(be.x,be.y??1.2,be.z,be.s||2,be.r,be.g,be.b,(be.a??.7)*pul)}
    // Map waypoint: a mint column of light.
    if(waypoint)for(let y=0;y<6;y++)glow(waypoint.x,.5+y*1.2+hgt(waypoint.x,waypoint.z),waypoint.z,2.3-y*.22,.45,1,.85,.75*(.75+.25*Math.sin(clock*3-y)));
    {let sl=sleighAt();if(sl){let dx=80/Math.hypot(80,6),dz=6/Math.hypot(80,6),f=5.5*1.6;glow(sl.x+dx*f,sl.y+1.2,sl.z+dz*f,1.1,1,.25,.2,.95);for(let i=1;i<9;i++)glow(sl.x-dx*i*1.4,sl.y+.3+Math.sin(clock*3+i)*.3,sl.z-dz*i*1.4,1.2-i*.1,1,.85,.5,.6-i*.06)}}
    if(present)glow(present.x,1,present.z,2.2,1,.82,.4,.6*(.7+.3*Math.sin(clock*4)));
    for(const b of bursts){let k=b.t/1.1;glow(b.x,b.y,b.z,b.s*(1-k*.5),b.r,b.g,b.b,Math.max(0,1-k))}
    if(gn){gl.uniform1f(glowP.u.sb,0);gl.bindBuffer(gl.ARRAY_BUFFER,glowBuf);if(glowCap!==glowData.length){gl.bufferData(gl.ARRAY_BUFFER,glowData.byteLength,gl.DYNAMIC_DRAW);glowCap=glowData.length}gl.bufferSubData(gl.ARRAY_BUFFER,0,glowData,0,gn);
     use(lay.glow);gl.drawArrays(gl.POINTS,0,gn/8);done(lay.glow)}}
   // The Christmas finale adds a second show over the lake; each new burst reports its distance for a soft boom.
   if(expanded&&!reduced){let bound=false;
    for(let i=0;i<(festive?2:1);i++){let sh=fwShows[i],off=sh[0],fx=i?sh[1]:celebrating?player.x:36,fz=i?sh[3]:celebrating?player.z-10:-12;
     if(onScreen(fx,15,fz,15)){if(!bound){bound=true;gl.useProgram(fw.p);camU(fw);gl.uniform1f(fw.u.D,dpr);gl.blendFunc(gl.ONE,gl.ONE);use(lay.fw)}
      gl.uniform3f(fw.u.fc,fx,0,fz);gl.uniform1f(fw.u.t,clock+off);gl.drawArrays(gl.POINTS,0,420)}
     for(let b=0;b<6;b++){let cyc=Math.floor((clock+off)/2.8+b*.37),j=i*6+b;if(festive&&fwCyc[j]!==undefined&&cyc!==fwCyc[j])booms.push(Math.hypot(fx-player.x,fz-player.z));fwCyc[j]=cyc}}
    if(bound)done(lay.fw)}
   gl.disable(gl.BLEND);gl.depthMask(true);bindVao(null);
  }};
 }

 function make2D(){
  const ctx=canvas.getContext('2d'),shadeCache=new Map();
  const stars=Array.from({length:150},()=>[rand(),rand()*.54,rand()*1.6+.3]),flakes=Array.from({length:170},()=>[rand(),rand(),rand()*1.8+.5]);
  function shade(col,f){let q=Math.round(f*12)/12,key=col+q;if(!shadeCache.has(key))shadeCache.set(key,'rgb('+rgb(col).map(v=>Math.min(255,Math.round(v*q))).join(',')+')');return shadeCache.get(key)}
  return {gl:false,draw(){
   ctx.setTransform(dpr,0,0,dpr,0,0);
   let sk=ctx.createLinearGradient(0,0,0,h);sk.addColorStop(0,'#102b3b');sk.addColorStop(.42,'#39777e');sk.addColorStop(.7,'#91b8bc');sk.addColorStop(1,'#bddbda');ctx.fillStyle=sk;ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#ddf6e9';for(let s of stars){ctx.globalAlpha=.35+s[2]*.3;ctx.fillRect(s[0]*w,s[1]*h,s[2],s[2])}ctx.globalAlpha=1;
   let list=[...statics,...lake,...(expanded?[]:gate),...evolved,...Array.from(plots.values()).flat(),...((overview||!firstPerson)?avatar.map(f=>({...f,pts:f.pts.map(p=>[p[0]+player.x,p[1],p[2]+player.z])})):[])],out=[];
   if(carrying)for(const f of carryMesh)list.push({color:f.color,pts:f.pts.map(([x,y,z])=>[player.x+x,2.55+y,player.z+z])});
   for(const st of STARS)if(!gotStars.has(st.i)){
    list.push(...starMesh.map(f=>({color:f.color,pts:f.pts.map(([x,y,z])=>[st.x+x,1.25+hgt(st.x,st.z)+y+.18*Math.sin(clock*2+st.i),st.z+z])})));
   }
   for(const a of elves){
    const q=project([a.x,.7,a.z]);
    if(q[2]<.3||q[0]<-70||q[0]>w+70)continue;
    const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
    for(const f of models[a.i%4+4*a.cargo])
     list.push({color:f.color,pts:f.pts.map(([x,y,z])=>[a.x+c*x+s*z,elfHeight(a)+y,a.z+c*z-s*x])});
   }
   for(let f of list){
    let cl=[],near=.15;
    for(let j=0;j<f.pts.length;j++){let a=f.pts[j],b=f.pts[(j+1)%f.pts.length],da=dot(sub(a,C.cam),C.forward),db=dot(sub(b,C.cam),C.forward);if(da>=near)cl.push(a);if((da>=near)!==(db>=near)){let t=(near-da)/(db-da);cl.push(a.map((v,k)=>v+(b[k]-v)*t))}}
    if(cl.length<3)continue;let ps=cl.map(project);
    if(ps.every(p=>p[0]<-50)||ps.every(p=>p[0]>w+50)||ps.every(p=>p[1]<-50)||ps.every(p=>p[1]>h+50))continue;
    let n=cross(sub(f.pts[1],f.pts[0]),sub(f.pts[2],f.pts[0])),nl=Math.hypot(...n)||1;
    out.push({ps,z:ps.reduce((s,p)=>s+p[2],0)/ps.length,col:shade(f.color,.78+.22*Math.abs(dot(n,L)/nl))});
   }
   out.sort((a,b)=>b.z-a.z);
   for(let f of out){ctx.beginPath();ctx.moveTo(f.ps[0][0],f.ps[0][1]);for(let i=1;i<f.ps.length;i++)ctx.lineTo(f.ps[i][0],f.ps[i][1]);ctx.closePath();ctx.fillStyle=ctx.strokeStyle=f.col;ctx.fill();ctx.lineWidth=.6;ctx.stroke()}
   for(const b of beacons){
    const [x,y,d]=project([b.x,b.y??1.2,b.z]);
    if(d<.3)continue;
    const s=(b.s||2)*C.scale/d;
    ctx.globalAlpha=b.a??.7;ctx.strokeStyle='rgb('+[b.r,b.g,b.b].map(a=>Math.round(255*a)).join(',')+')';
    ctx.beginPath();ctx.arc(x,y,s*.35,0,Math.PI*2);ctx.lineWidth=Math.max(2,s*.06);ctx.stroke();
   }
   ctx.fillStyle='#fff';for(let n=Math.round(85*(1+heavy)),i=0;i<n;i++){let f=flakes[i];let x=(f[0]*w+Math.sin(clock*.5+f[1]*15)*20+w)%w,y=(f[1]*h+clock*(12+f[2]*12))%h;ctx.globalAlpha=.35+f[2]*.2;ctx.beginPath();ctx.arc(x,y,f[2],0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
  }};
 }

 // Quality. High draws at up to 2x (1.5x on touch screens: a 3x phone at 2x fills 1.8 times the pixels for
 // little visible gain); Low draws at up to 1x with half the snow. Either way the render scale steps down while
 // frames run over budget (30 fps on touch screens, 60 on desktop) and back up once they fit; at the bottom of
 // its range, the snow halves too.
 let quality='high';try{if(localStorage.getItem('frostlight-quality')==='low')quality='low'}catch{}
 const budget=coarse?1000/30:1000/60;
 let topDpr=1,floorDpr=1,lite=false,over=0,under=0,upWait=3000,lastUp=-1e9;
 function scaleRange(){let d=devicePixelRatio||1;topDpr=renderer.gl?Math.min(d,quality==='low'?1:coarse?1.5:2):Math.min(d,1.5);floorDpr=Math.min(topDpr,quality==='low'?.5:.75);dpr=topDpr;lite=quality==='low';over=under=0}
 scaleRange();
 function adapt(ms,now){
  if(ms>budget*1.35){under=0;if((over+=ms)>750){over=0;if(dpr>floorDpr+.01){dpr=Math.max(floorDpr,dpr*.85);if(now-lastUp<5000)upWait=Math.min(30000,upWait*2);resize()}else lite=true}}
  else if(ms<budget*1.1){over=Math.max(0,over-ms);if((under+=ms)>upWait){under=0;if(lite&&quality!=='low')lite=false;else if(dpr<topDpr-.01){dpr=Math.min(topDpr,dpr/.85);lastUp=now;resize()}}}
  else under=0;
 }
 function setQuality(q){quality=q==='low'?'low':'high';try{localStorage.setItem('frostlight-quality',quality)}catch{}scaleRange();resize();syncQuality()}
 function resize(){let r=canvas.getBoundingClientRect();w=r.width;h=r.height;let cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}}
 new ResizeObserver(resize).observe(canvas);resize();
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)schedule()}).observe(canvas);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
 // A modal dialog (the festival, the closet, progress) over the village: keep it moving, repaint less.
 let covered=false,peaGame=null;
 new MutationObserver(()=>{covered=!!document.querySelector('dialog[open]')}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 // schedule() starts the loop after a pause (dt restarts); next() continues it, keeping the frame clock.
 function schedule(){if(!suspended&&!raf&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(draw)}}
 function next(){if(!suspended&&!raf&&visible&&!document.hidden)raf=requestAnimationFrame(draw)}

 let markerHidden=points.map(()=>null),blockers=[],markW=[];
 const tags=points.map((p,i)=>({i,x:0,y:0,d:0,s:1,tx:NaN,ty:NaN,ts:NaN})),near=tags.slice(),placed=new Float64Array(points.length*4),byDepth=(a,b)=>a.d-b.d;
 let declutter=1;
 // Labels follow the camera every frame but only write a transform when they move. Which ones show
 // (nearest first, none over the HUD or a nearer label) is decided at most 10 times a second.
 function labels(dt){
  for(const g of tags){let p=points[g.i];projectTo(p[0],p[2],p[1],g);g.s=Math.round(Math.max(.78,Math.min(1.08,14/g.d))*200)/200}
  if((declutter+=dt)>=.1){declutter=0;near.sort(byDepth);let np=0;
   for(const g of near){let i=g.i,x=g.x,y=g.y,s=g.s,bw=(markW[i]||p0w(i))*s/2+4,bh=36*s;
    let hide=(p5(i)==='locked'&&expanded)||(p5(i)==='open'&&!expanded)||!(g.d>1&&x>bw&&x<w-bw&&y>56&&y<h-20);
    for(let k=0;!hide&&k<blockers.length;k++){let r=blockers[k];if(x>r[0]&&x<r[2]&&y>r[1]&&y<r[3])hide=true}
    for(let k=0;!hide&&k<np;k+=4)if(x+bw>placed[k]&&x-bw<placed[k+2]&&y>placed[k+1]&&y-bh<placed[k+3])hide=true;
    if(hide!==markerHidden[i]){marks[i].classList.toggle('off',hide);markerHidden[i]=hide;g.tx=NaN}
    if(!hide){placed[np]=x-bw;placed[np+1]=y-bh;placed[np+2]=x+bw;placed[np+3]=y;np+=4}
   }
  }
  for(const g of tags)if(!markerHidden[g.i]&&(Math.abs(g.x-g.tx)>.2||Math.abs(g.y-g.ty)>.2||g.s!==g.ts)){g.tx=g.x;g.ty=g.y;g.ts=g.s;marks[g.i].style.transform='translate3d('+g.x.toFixed(1)+'px,'+g.y.toFixed(1)+'px,0) translate(-50%,-100%) scale('+g.s+')'}
 }
 const p0w=i=>{let el=marks[i],off=el.classList.contains('off');if(off)el.classList.remove('off');let v=el.offsetWidth;if(off)el.classList.add('off');return markW[i]=v||p0wGuess(i)};
 const p0wGuess=i=>points[i][3].length*8+26,p5=i=>points[i][5];
 function measureHud(){let b=canvas.getBoundingClientRect();blockers=[...canvas.parentElement.querySelectorAll('.g-badge,.g-quest:not([hidden]),.map-mini,.map-arrow:not([hidden]),.g-menu,#toSlope,.quest-tracker,.game-controls,.hud-actions,.world-title h1,.world-bottom>*:not(.faded)')].map(e=>{let r=e.getBoundingClientRect();return [r.left-b.left-50,r.top-b.top-6,r.right-b.left+50,r.bottom-b.top+36]}).filter(r=>r[2]-r[0]>100)}
 function draw(t){
  raf=0;if(suspended||!visible||document.hidden)return;
  if(last&&!covered)adapt(t-last,t);
  // Behind a dialog the guest stands still and the game's clocks (deliveries, laps) stop; the village keeps moving.
  if(covered){keys.clear();vel.x=vel.z=0}
  let dt=last?Math.min(.05,(t-last)/1000):0.016;last=t;clock+=dt;easeWeather(dt);
  if(updates%30===0)measureHud();
  let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
  let dz=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
  if(dx||dz){target=null;autoInteract=null}
  if(!overview){let a=dx,b=dz;dx=a*Math.cos(yaw)-b*Math.sin(yaw);dz=a*Math.sin(yaw)+b*Math.cos(yaw)}
  if(target&&!dx&&!dz){dx=target.x-player.x;dz=target.z-player.z;if(Math.hypot(dx,dz)<.2){target=null;dx=dz=0;if(autoInteract){let kind=autoInteract;autoInteract=null;mark(kind);interact(kind)}}}
  let mag=Math.hypot(dx,dz),ice=((player.x-36)/9)**2+((player.z+10)/6.5)**2<1,py0=hgt(player.x,player.z),sled=py0>.05;
  if(!gps&&!covered){
   let ux=mag?dx/mag:0,uz=mag?dz/mag:0;
   if(sled){let e=.05,gx=(hgt(player.x+e,player.z)-hgt(player.x-e,player.z))/(2*e),gz=(hgt(player.x,player.z+e)-hgt(player.x,player.z-e))/(2*e);
    let up=mag&&(ux*gx+uz*gz)>0?.25:1;vel.x+=(-gx*11*up+ux*6*speedMul)*dt;vel.z+=(-gz*11*up+uz*6*speedMul)*dt;let f=Math.exp(-dt*(mag?.6:.45));vel.x*=f;vel.z*=f;let sp=Math.hypot(vel.x,vel.z);if(sp<5.5*speedMul&&mag){vel.x+=(ux*5.2*speedMul-vel.x)*Math.min(1,dt*3);vel.z+=(uz*5.2*speedMul-vel.z)*Math.min(1,dt*3)}if(sp>13){vel.x*=13/sp;vel.z*=13/sp}}
   else if(ice){vel.x+=ux*dt*10*speedMul;vel.z+=uz*dt*10*speedMul;let f=Math.exp(-dt*(mag?.5:.9));vel.x*=f;vel.z*=f;let sp=Math.hypot(vel.x,vel.z);let cap=8.5*speedMul;if(sp>cap){vel.x*=cap/sp;vel.z*=cap/sp}}
   else{let k=1-Math.exp(-dt*14);vel.x+=(ux*5.2*speedMul-vel.x)*k;vel.z+=(uz*5.2*speedMul-vel.z)*k}
   let nx=Math.max(-24,Math.min(maxX(),player.x+vel.x*dt)),nz=Math.max(-30,Math.min(20,player.z+vel.z*dt));
   if(nx!==player.x+vel.x*dt)vel.x*=-.3;if(nz!==player.z+vel.z*dt)vel.z*=-.3;
   player.x=nx;player.z=nz;collide();
   let sp=Math.hypot(vel.x,vel.z);
   if(sp>.25){let want=Math.atan2(vel.x,vel.z),d=((want-heading+Math.PI*3)%(Math.PI*2))-Math.PI;heading+=d*Math.min(1,dt*10)}
   if(sp>.4&&(!ice||mag)&&!(sled&&sp>2.2)){walk+=dt*(ice?5:9)*Math.min(1.4,sp/5);let ph=Math.floor(walk/Math.PI);if(ph!==stepPhase){stepPhase=ph;window.dispatchEvent(new CustomEvent('frostlight-step',{detail:{ice,speed:sp}}))}}
   if(target&&ice&&Math.hypot(target.x-player.x,target.z-player.z)<.8){target=null;vel.x*=.4;vel.z*=.4}
  }
  // Star shards.
  for(const st of STARS)if(!gotStars.has(st.i)&&Math.hypot(st.x-player.x,st.z-player.z)<1.3){
   gotStars.add(st.i);
   for(let k=0;k<26;k++){let a=Math.random()*Math.PI*2,u=Math.random()*2-1,r=Math.sqrt(1-u*u),s=2+Math.random()*3;spark(st.x,1.3,st.z,r*Math.cos(a)*s,u*s+2,r*Math.sin(a)*s,0,.35+Math.random()*.3,1,.75+Math.random()*.25,.4+Math.random()*.4)}
   window.dispatchEvent(new CustomEvent('frostlight-star',{detail:{count:gotStars.size,total:STARS.length,ids:[...gotStars]}}));
  }
  for(const b of bursts){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vy-=6*dt;b.vx*=.97;b.vz*=.97}
  {let j=0;for(let i=0;i<bursts.length;i++){let b=bursts[i];if(b.t<1.1)bursts[j++]=b;else spare.push(b)}bursts.length=j}
  for(const n of npcs){
   if(n.wave>0)n.wave-=dt;
   if(n.pause>0){n.pause-=dt;continue}
   let w=WAY[n.to],dx=w[0]-n.x,dz=w[1]-n.z,d=Math.hypot(dx,dz);
   if(d<.4){n.to=(n.to+1+Math.floor(Math.random()*3))%WAY.length;n.pause=Math.random()<.4?1+Math.random()*3:0;continue}
   let near=Math.hypot(player.x-n.x,player.z-n.z)<1.4;if(near){n.h=Math.atan2(player.x-n.x,player.z-n.z);continue}
   let sp=1.4;n.x+=dx/d*sp*dt;n.z+=dz/d*sp*dt;n.walk+=dt*6;let want=Math.atan2(dx,dz),dh=((want-n.h+Math.PI*3)%(Math.PI*2))-Math.PI;n.h+=dh*Math.min(1,dt*6);
  }
  for(const b of balls){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vy-=9.5*dt;
   if(b.y<.1+hgt(b.x,b.z)||b.t>3||solids.some(c=>c.box?(b.x>c.box[0]&&b.x<c.box[1]&&b.z>c.box[2]&&b.z<c.box[3]&&b.y<4):(Math.hypot(b.x-c.x,b.z-c.z)<c.r&&b.y<2.2))){b.dead=true;for(let k=0;k<10;k++)spark(b.x,Math.max(.2,b.y),b.z,(Math.random()-.5)*3,Math.random()*3,(Math.random()-.5)*3,.4,.25,.95,.98,1)}}
  {let j=0;for(let i=0;i<balls.length;i++)if(!balls[i].dead)balls[j++]=balls[i];balls.length=j}
  {let sp=Math.hypot(vel.x,vel.z);
   if(trail&&sp>1.2&&!reduced){trailT+=dt;while(trailT>.035){trailT-=.035;spark(player.x-vel.x*.05+(Math.random()-.5)*.3,.35+Math.random()*.5,player.z-vel.z*.05+(Math.random()-.5)*.3,(Math.random()-.5)*.6,.8+Math.random(),(Math.random()-.5)*.6,.35,.28,trail[0],trail[1],trail[2])}}
   if(tick&&!covered)try{tickInfo.x=player.x;tickInfo.z=player.z;tickInfo.speed=sp;tickInfo.ice=ice;tickInfo.sled=hgt(player.x,player.z)>.05;tickInfo.dt=dt;tick(tickInfo)}catch(e){console.error(e)}}
  camK=dt*6;
  if(updates++%30===0)window.dispatchEvent(new CustomEvent('holiday-position',{detail:{x:player.x,z:player.z}}));
  if(w&&h){
   guideElves(elves,reduced?dt*.45:dt,player);
   // Behind a dialog the village keeps moving but repaints every third frame, behind the arcade one frame in 45.
   if(covered&&updates%((peaGame??=document.getElementById('peaGame'))&&!peaGame.hidden?45:3)!==1){next();return}
   camera();renderer.draw();
   if(booms.length){if(boom)for(const d of booms)try{boom(d)}catch{}booms.length=0}
   labels(dt);
  }
  next();
 }

 // HUD: title + quests (top left), view tools (top right), guide + walk pad (bottom left), actions (bottom right).
 const worldEl=canvas.parentElement;
 const crosshair=document.createElement('div');crosshair.className='crosshair';crosshair.setAttribute('aria-hidden','true');worldEl.append(crosshair);
 const quest=document.createElement('div');quest.className='quest-tracker';
 quest.innerHTML='<strong role="button" tabindex="0" aria-label="Toggle village quests">✦ Village quests <span class="quest-count">0/3</span></strong><button data-quest="santa">○ Meet Santa</button><button data-quest="hall">○ Visit the music hall</button><button data-quest="gift">○ Discover a gift</button>';
 worldEl.append(quest);
 quest.querySelector('strong').onclick=()=>{quest.classList.toggle('collapsed');measureHud()};
 quest.querySelector('strong').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();quest.querySelector('strong').click()}};
 if(innerWidth<760||innerHeight<520)quest.classList.add('collapsed');
 const controls=document.createElement('div');controls.className='game-controls';
 controls.innerHTML='<button id="viewToggle" aria-pressed="false" aria-label="Map view"><span aria-hidden="true">◱</span><span class="lbl"> Map view</span></button><button id="useWorld" aria-label="Interact"><span aria-hidden="true">✦</span><span class="lbl"> Interact</span><kbd>E</kbd></button><button id="quality" aria-pressed="true"><span aria-hidden="true"></span><span class="lbl"> graphics</span></button><button id="fullGame" aria-label="Fullscreen">⛶</button>';
 worldEl.append(controls);
 const actions=document.createElement('div');actions.className='hud-actions';worldEl.append(actions);
 const guide=document.createElement('div');guide.className='game-guide';guide.setAttribute('role','status');
 const say=(msg,sticky)=>{guide.textContent=msg;guide.classList.remove('faded');clearTimeout(say.t);if(!sticky)say.t=setTimeout(()=>guide.classList.add('faded'),6000)};
 worldEl.querySelector('.world-bottom')?.prepend(guide);
 say(matchMedia('(pointer: coarse)').matches?'Tap the snow to walk · Drag to look':'Click the snow or use WASD to walk · Drag to look');
 const done=new Set();
 function mark(kind){if(kind==='studio')kind='hall';if(!['santa','hall','gift'].includes(kind))return;done.add(kind);
  let row=quest.querySelector('[data-quest="'+kind+'"]');if(row&&!row.classList.contains('done')){row.classList.add('done');row.textContent='✓ '+row.textContent.slice(2);window.dispatchEvent(new CustomEvent('frostlight-quest',{detail:kind}))}
  quest.querySelector('.quest-count').textContent=done.size+'/3';
  if(done.size===3){quest.classList.add('complete');say('All three quests complete ✦ The sky fills with light.')}
 }
 quest.querySelectorAll('[data-quest]').forEach(b=>b.onclick=()=>{
  let kind=b.dataset.quest,p=points.find(v=>v[4]===kind);if(!p)return;
  let dx=p[0]-player.x,dz=p[1]-player.z,d=Math.hypot(dx,dz)||1;
  yaw=Math.atan2(dx,-dz);pitch=0;setOverview(false);
  target={x:p[0]-dx/d*2,z:p[1]-dz/d*2};autoInteract=kind;say('Walking to '+p[3].replace(/^\S+ /,'')+'…');
 });
 const qualityBtn=controls.querySelector('#quality');
 function syncQuality(){let hi=quality==='high';qualityBtn.firstChild.textContent=hi?'◐ High':'◑ Low';qualityBtn.setAttribute('aria-pressed',String(hi));qualityBtn.setAttribute('aria-label','High graphics');qualityBtn.title=hi?'High graphics · select for Low, for slower devices':'Low graphics · select for High'}
 qualityBtn.onclick=()=>{setQuality(quality==='high'?'low':'high');say(quality==='high'?'High graphics':'Low graphics · lighter on slower devices')};
 syncQuality();
 const viewBtn=controls.querySelector('#viewToggle');
 function setOverview(on){overview=on;if(on)firstPerson=false;syncView()}
 function syncView(){let mode=overview?'map':firstPerson?'first':'chase',next={chase:['◱',' Map view','Map view'],map:['◉',' First person','First person view'],first:['☃',' Follow cam','Follow camera']}[mode];
  viewBtn.firstChild.textContent=next[0];viewBtn.querySelector('.lbl').textContent=next[1];viewBtn.setAttribute('aria-label',next[2]);viewBtn.setAttribute('aria-pressed',String(mode!=='chase'));
  worldEl.classList.toggle('overview',overview);worldEl.classList.toggle('first-person',firstPerson&&!overview);camFresh=true}
 viewBtn.onclick=()=>{if(!overview&&!firstPerson)overview=true;else if(overview){overview=false;firstPerson=true}else firstPerson=false;syncView()};
 const fullBtn=controls.querySelector('#fullGame');
 fullBtn.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await worldEl.requestFullscreen()}catch{say('Fullscreen is unavailable in this browser.')}};
 if(!document.fullscreenEnabled)fullBtn.hidden=true;
 document.addEventListener('fullscreenchange',()=>{fullBtn.setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Fullscreen')});
 function useNearby(){
  let ranked=points.filter((p,i)=>!(p[5]==='locked'&&expanded)&&!(p[5]==='open'&&!expanded)).map(p=>({p,d:Math.hypot(p[0]-player.x,p[1]-player.z)})).sort((a,b)=>a.d-b.d);
  if(ranked[0].d<12){mark(ranked[0].p[4]);interact(ranked[0].p[4]);if(document.pointerLockElement)document.exitPointerLock()}
  else say('Walk toward a glowing label, then select Interact.');
 }
 controls.querySelector('#useWorld').onclick=useNearby;
 if(free){
  worldEl.classList.add('expanded');
  const action=document.createElement('button');action.textContent='Character';action.id='wardrobe';
  controls.prepend(action);
 }
 const typing=e=>suspended||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open]');
 const inView=()=>{let r=worldEl.getBoundingClientRect();return r.top<innerHeight*.5&&r.bottom>innerHeight*.5};
 function key(e,on){let k=e.key.toLowerCase();if(!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return;if(!on){keys.delete(k);return}if(typing(e)||e.metaKey||e.ctrlKey||e.altKey||!inView())return;e.preventDefault();keys.add(k)}
 window.addEventListener('keydown',e=>{key(e,true);if(e.key.toLowerCase()==='e'&&!typing(e)&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)useNearby()});window.addEventListener('keyup',e=>key(e,false));window.addEventListener('blur',()=>keys.clear());
 document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key);b.oncontextmenu=e=>e.preventDefault()});
 canvas.tabIndex=0;
 // Project a tap onto the snow. Dragging turns the camera without locking the cursor.
 let origin=null;
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  origin={x:e.clientX,y:e.clientY,id:e.pointerId};px=e.clientX;py=e.clientY;
  canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==origin?.id)return;
  if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>5)dragging=true;
  if(!dragging||overview)return;
  worldEl.classList.add('dragging');
  const k=e.pointerType==='touch'?.0075:.005;
  yaw+=(e.clientX-px)*k;pitch=Math.max(-1.1,Math.min(1.1,pitch-(e.clientY-py)*k));
  px=e.clientX;py=e.clientY;
 });
 function stop(){origin=null;dragging=false;worldEl.classList.remove('dragging')}
 canvas.addEventListener('pointerup',e=>{
  if(e.pointerId!==origin?.id)return;
  if(!dragging){
   const r=canvas.getBoundingClientRect();
   // A tap on a villager says hi: they wave back instead of the player walking off.
   let hi=null,best=Infinity;
   for(const n of npcs){let q=project([n.x,1+hgt(n.x,n.z),n.z]),dd=Math.hypot(q[0]-e.clientX+r.left,q[1]-e.clientY+r.top);if(q[2]>.5&&dd<Math.max(28,C.scale*.6/q[2])&&dd<best){best=dd;hi=n}}
   if(hi){hi.wave=1.2;say(hi.name+': “Hi there!” 👋');window.dispatchEvent(new CustomEvent('frostlight-hi',{detail:hi.name}));stop();return}
   const u=(e.clientX-r.left-w/2)/C.scale,v=(h*C.cy-e.clientY+r.top)/C.scale;
   const ray=C.forward.map((f,i)=>f+u*C.right[i]+v*C.up[i]);
   if(ray[1]<-.01){
    const dist=Math.min(95,-C.cam[1]/ray[1]);
    target={x:Math.max(-24,Math.min(maxX(),C.cam[0]+dist*ray[0])),z:Math.max(-30,Math.min(20,C.cam[2]+dist*ray[2]))};
    autoInteract=null;
   }
  }
  stop();
 });
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,stop);
 window.addEventListener('blur',stop);
 schedule();
 return {position:player,say,setOverview,buildPlot,
  suspend(on){suspended=on;keys.clear();last=0;if(!on)schedule()},
  stars:{total:STARS.length,get count(){return gotStars.size}},
  setStars(ids){gotStars=new Set((Array.isArray(ids)?ids:[]).filter(i=>i>=0&&i<STARS.length))},
  celebrate(on=true){celebrating=on},
  setBeacons(list){beacons=list||[]},
  // Footprints: up to 16 spots {x,z,r} (r: the turn of the print), drawn as one instanced call.
  setPrints(list){nPrints=0;for(const p of list||[]){if(nPrints>=16)break;let o=nPrints++*4;printData[o]=p.x;printData[o+1]=hgt(p.x,p.z);printData[o+2]=p.z;printData[o+3]=p.r||0}printsDirty=true},setCarry(on){carrying=!!on},setSpeed(m){speedMul=m||1},setTrail(rgb){trail=rgb||null},onTick(cb){tick=cb},
  // Map support: the waypoint column, mission goals, open quests, remaining stars and the camera's ground direction.
  setWaypoint(p){waypoint=p?{x:Math.max(-24,Math.min(maxX(),+p.x)),z:Math.max(-30,Math.min(20,+p.z))}:null;return waypoint},get waypoint(){return waypoint},
  setGoals(list){goals=list||[]},get goals(){return goals},
  get quests(){return ['santa','hall','gift'].filter(k=>!done.has(k)).map(k=>{let p=points.find(v=>v[4]===k);return {kind:'quest',label:quest.querySelector('[data-quest="'+k+'"]').textContent.slice(2),x:p[0],z:p[1]}})},
  starsLeft(){return STARS.filter(st=>!gotStars.has(st.i))},
  get view(){let m=Math.hypot(C.forward[0],C.forward[2])||1;return [C.forward[0]/m,C.forward[2]/m]},
  burst(x,z,rgb=[1,.8,.4],n=30){for(let k=0;k<n;k++){let a=Math.random()*Math.PI*2,u=Math.random()*2-1,r=Math.sqrt(1-u*u),s=2+Math.random()*3;spark(x,1.4,z,r*Math.cos(a)*s,u*s+2,r*Math.sin(a)*s,0,.35+Math.random()*.3,rgb[0],rgb[1],rgb[2])}},
  get velocity(){return Math.hypot(vel.x,vel.z)},
  get facing(){let f=firstPerson||overview?[Math.sin(yaw),-Math.cos(yaw)]:[C.forward[0],C.forward[2]],m=Math.hypot(...f)||1;return [f[0]/m,f[1]/m]},
  get balls(){return balls},
  get npcs(){return npcs},wave(n){n.wave=1.2},
  throwBall(dx,dz,speed=15,lift=3.2){if(balls.length>12)return;let m=Math.hypot(dx,dz)||1;heading=Math.atan2(dx,dz);balls.push({x:player.x+dx/m*.5,y:1.9+hgt(player.x,player.z),z:player.z+dz/m*.5,vx:dx/m*speed,vy:lift,vz:dz/m*speed,t:0})},
  popBall(b){b.dead=true;for(let k=0;k<14;k++)spark(b.x,b.y,b.z,(Math.random()-.5)*4,Math.random()*4,(Math.random()-.5)*4,.3,.3,1,1,1)},
  goTo(x,z){target={x:Math.max(-24,Math.min(maxX(),x)),z:Math.max(-30,Math.min(20,z))};autoInteract=null;setOverview(false)},
  // Where a world point (y above the ground) is on screen, in CSS px; d<=0 is behind the camera.
  screen(x,y,z){if(!C.cam)return null;let v=project([x,y+hgt(x,z),z]);return {x:v[0],y:v[1],d:v[2],w,h}},
  nearestStar(){let best=null;for(const st of STARS)if(!gotStars.has(st.i)){let d=Math.hypot(st.x-player.x,st.z-player.z);if(!best||d<best.d)best={...st,d}}return best},
  dress(look){avatar.splice(0,avatar.length,...person(0,0,'player',look));avatarDirty=true},
  get quality(){return quality},setQuality,get render(){return {quality,dpr,lite,canvas:[canvas.width,canvas.height]}},
  setGPS(v){gps=v;target=null},setPosition(x,z){player.x=Math.max(-24,Math.min(maxX(),x));player.z=Math.max(-30,Math.min(20,z))},
  setFestive(on){festive=!!on},onBoom(cb){boom=cb},setPresent(at){present=at||null},
  setWeather(kind){wxTarget=WX[kind]||WX.clear;worldEl.dataset.weather=WX[kind]?kind:'clear'},
  setExpanded(on){if(free||expanded===!!on)return;expanded=!!on;worldEl.classList.toggle('expanded',expanded);if(expanded)say('The Frozen Lake is open! Head east past the music hall.')},
  walkTo(kind){let p=points.find(v=>v[4]===kind);if(!p)return;let dx=p[0]-player.x,dz=p[1]-player.z,d=Math.hypot(dx,dz)||1;yaw=Math.atan2(dx,-dz);pitch=0;setOverview(false);autoInteract=kind;target={x:Math.min(maxX(),p[0]-dx/d*2.5),z:p[1]-dz/d*2.5};say('Walking to '+p[3].replace(/^\S+ /,'')+'…')}};
}
