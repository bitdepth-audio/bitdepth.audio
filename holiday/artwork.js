// Frostlight trail artwork. All coordinates below are in the local space of each painted object.
import {seeded} from './sled.js';
export function polygon(c,color,xy){
 c.beginPath();c.moveTo(xy[0],xy[1]);
 for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
 c.closePath();c.fillStyle=color;c.fill();
}
export function stroke(c,color,width,xy){
 c.beginPath();c.moveTo(xy[0],xy[1]);c.lineJoin='round';c.lineCap='round';
 for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
export function ellipse(c,x,y,rx,ry,fill){
 c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
export function rect(c,x,y,w,h,color,r=0){
 c.fillStyle=color;
 if(!r)c.fillRect(x,y,w,h);
 else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
}
export function gradient(c,y1,y2,...colors){
 const g=c.createLinearGradient(0,y1,0,y2);
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
export function shine(c,x,y,r,color,s=1){
 c.save();c.translate(x,y);c.scale(1,s);
 const g=c.createRadialGradient(0,0,0,0,0,r);
 for(const [k,a] of [[0,'ef'],[.16,'83'],[.4,'35'],[1,'00']])g.addColorStop(k,color+a);
 rect(c,-r,-r,r*2,r*2,g);c.restore();
}
export function flake(c,x,y,r,col){
 polygon(c,col,[x,y-r,x+r*.18,y-r*.2,x+r*.78,y,x+r*.18,y+r*.2,x,y+r,x-r*.18,y+r*.2,x-r*.78,y,x-r*.18,y-r*.2]);
}
export function starShape(c,x,y,r,fill,strokeColor,width=1){
 const p=[];for(let i=0;i<10;i++){
  const a=i*Math.PI/5-Math.PI/2,s=i%2?.53*r:r;
  p.push(x+Math.cos(a)*s,y+Math.sin(a)*s);
 }
 c.lineJoin='round';polygon(c,fill,p);
 if(strokeColor){c.strokeStyle=strokeColor;c.lineWidth=width;c.stroke()}
}
function sprite(w,h,x,y,paint){
 const b=document.createElement('canvas');b.width=w;b.height=h;
 const c=b.getContext('2d');c.translate(x,y);paint(c);
 return {b,x,y,w,h};
}
export function stamp(c,p,x,y,size,flip=1){
 const k=size/p.h;
 c.save();c.translate(x,y);c.scale(k*flip,k);c.drawImage(p.b,-p.x,-p.y);c.restore();
}
function spruce(seed,festive){
 return sprite(400,600,200,577,c=>{
  const rand=seeded(seed);
  rect(c,-19,-182,38,182,'#283353');
  rect(c,-14,-160,8,155,'#725261');
  for(let j=0;j<6;j++){
   const y=-35-j*76,w=180-j*24,h=196-j*7;
   // Branch silhouettes are generated once and reused at perspective scale.
   const xs=[],teeth=[];
   for(let q=-5;q<=5;q++){
    const dx=q*w/5,dy=y-Math.abs(q)*8+(rand()-.5)*23;
    xs.push(dx,dy);teeth.push(dx,dy+18,dx+w*.05,dy+4);
   }
   polygon(c,'#0a203d',[0,y-h,...teeth]);
   polygon(c,gradient(c,y-h,y,'#42838f','#135268','#103453'),[0,y-h,...xs]);
   for(let s=-1;s<=1;s+=2){
    for(let i=0;i<5;i++){
     const f=i/5,dx=s*w*f,dy=y-f*40;
     polygon(c,s>0?'#0d3651':'#20707a',[dx,dy+3,dx+s*w*.24,dy-3,dx*.68,dy-h*.48]);
    }
   }
   const base=y-35;
   c.beginPath();c.moveTo(-w*.98,base-12);c.quadraticCurveTo(-w*.5,base-36,0,y-h-10);
   c.quadraticCurveTo(w*.38,base-46,w*.99,base-21);
   for(let i=5;i> -5;i--){
    const dx=(i-1)*w/5,dy=base-Math.abs(i-1)*5;
    c.quadraticCurveTo(dx+w*.05,dy+20*rand(),dx,dy-5-rand()*13);
   }
   c.closePath();c.fillStyle=gradient(c,y-h,y,'#effcff','#a6d6f8','#6493cc');c.fill();
   polygon(c,'#daeeff99',[0,y-h-8,-w*.47,y-72,-w*.95,y-50,-w*.63,y-87]);
   if(festive){
    const n=8-j;
    for(let i=0;i<n;i++){
     const a=2*(i+.4)/n-1,x=w*a*.93,sy=y-9-a*a*40;
     const color=['#ffd673','#ff765b','#79ffdf','#ffd7a3'][(i+j)%4];
     shine(c,x,sy,21,color);ellipse(c,x,sy,3.8,4.1,'#fffadd');
    }
   }
  }
  if(festive){shine(c,0,-557,43,'#ffca3c');starShape(c,0,-557,19,'#ffed92','#ffeabe',3)}
 });
}
function lodge(seed,palette){
 return sprite(600,520,300,493,c=>{
  const r=seeded(seed);
  const body=['#8e4351','#225e72','#974f36'][palette],wall=['#4d2940','#143655','#552e35'][palette];
  // Side elevation, clapboard front, eaves and brick chimney.
  rect(c,-182,-401,44,130,'#694354');rect(c,-189,-405,59,17,'#422539',3);
  rect(c,-195,-411,73,13,'#cfebff',6);
  polygon(c,wall,[-249,-222,-78,-253,-78,-3,-249,-19]);
  polygon(c,body,[-84,-2,-84,-245,70,-409,232,-245,232,-2]);
  for(let i=0;i<12;i++)rect(c,-83,-232+i*20,315,4,'#16163847');
  for(const x of [-86,219])rect(c,x,-260,16,254,'#392037');
  rect(c,-96,-154,337,14,'#45273d',3);rect(c,-96,-158,338,6,'#acdbf7',3);
  const windowPane=(x,y,w,h)=>{
   shine(c,x,y,w*1.7,'#ff9545');rect(c,x-w/2-6,y-h/2-5,w+12,h+11,'#38243a',3);
   rect(c,x-w/2,y-h/2,w,h,gradient(c,y-h/2,y+h/2,'#ff9647','#ffe489','#fff9b7'),2);
   rect(c,x-2,y-h/2,4,h,'#884134');rect(c,x-w/2,y-6,w,4,'#8e463d');
   rect(c,x-w/2-10,y+h/2+2,w+20,9,'#c7e9ff',4);
   shine(c,x,y,w*.89,'#ffb342');
  };
  for(const x of [-27,157]){
   windowPane(x,-87,55,67);windowPane(x,-203,42,46);
  }
  for(const x of [-210,-134])windowPane(x,-104,34,50);
  rect(c,36,-124,74,122,'#3c2136');rect(c,43,-115,60,114,'#63353a');
  windowPane(73,-88,31,32);
  ellipse(c,92,-35,4,4,'#ffd971');
  for(let i=0;i<3;i++)rect(c,20-i*8,-14+i*6,105+16*i,8,'#a9cceb',3);
  rect(c,64,-375,14,144,'#4c2433');
  ellipse(c,71,-288,29,29,'#32253b');ellipse(c,71,-288,23,23,'#ffcc71');
  stroke(c,'#853841',5,[71,-310,71,-265]);stroke(c,'#853841',5,[49,-288,94,-288]);
  shine(c,71,-287,54,'#ffc059');
  polygon(c,'#294677',[-278,-241,-106,-421,72,-442,-112,-226]);
  polygon(c,gradient(c,-434,-208,'#d5f6ff','#78a3e1','#4b73b6'),[-279,-250,-109,-435,72,-449,-113,-236]);
  for(let i=0;i<13;i++){
   const x=-266+13*i;ellipse(c,x,-245,14,9+r()*15,'#afd2f3');
  }
  stroke(c,'#281e39',38,[-110,-219,72,-425,255,-219]);
  stroke(c,'#89463e',17,[-110,-219,72,-425,255,-219]);
  stroke(c,'#8cb8e6',32,[-120,-234,72,-447,263,-234]);
  stroke(c,'#e2f7ff',18,[-124,-244,72,-455,268,-244]);
  for(const s of [-1,1])for(let i=0;i<11;i++){
   const x=72+s*(i*17),y=-402+i*19.1;
   shine(c,x,y,20,i%3?'#ffd071':'#f57949');
   ellipse(c,x,y,4,5,'#fff4b3');
   if(i%2)polygon(c,'#dbf7ff',[x+s*16,y-22,x+s*25,y-17,x+s*17,y+15*r()]);
  }
  for(let i=0;i<32;i++){
   const x=-92+i*10.5,y=-141+12*Math.sin(i*.31);
   ellipse(c,x,y,10,8,'#12403f');
   if(i%2===0){ellipse(c,x,y,4,4,'#ffca61');shine(c,x,y,13,'#ffb44b')}
  }
  for(const x of [-234,-140,-53,190,226])ellipse(c,x,-10,32+r()*29,6+r()*17,'#a5cceb');
 });
}
function lamppost(){
 return sprite(290,420,145,416,c=>{
  rect(c,-8,-263,16,260,'#132744');rect(c,-6,-263,4,260,'#376280');
  for(const y of [-275,-242,-48,-30])rect(c,-13,y,26,8,'#9f6946',3);
  rect(c,-22,-30,44,30,'#1b2b49',6);
  for(const i of [-1,1]){polygon(c,'#b83139',[0,-215,33*i,-232,29*i,-188,0,-202]);polygon(c,'#eb4c38',[0,-212,28*i,-193,23*i,-161,0,-200])}
  rect(c,-36,-321,72,74,'#2a2635',7);
  rect(c,-29,-316,58,61,'#ffde74',3);
  rect(c,-4,-316,8,61,'#993f1c');
  polygon(c,'#283452',[-55,-316,0,-371,55,-316]);
  stroke(c,'#c7eaff',10,[-50,-327,0,-371,49,-327]);ellipse(c,0,-374,6,8,'#d19e58');
  shine(c,0,-283,142,'#ff9d24');shine(c,0,-283,49,'#ffdc63');
 });
}
function snowman(){
 return sprite(240,268,120,260,c=>{
  const snow=gradient(c,-245,0,'#ffffff','#d2edff','#80a8dc');
  for(const s of [-1,1]){stroke(c,'#563744',9,[0,-80,s*70,-107,s*105,-146]);stroke(c,'#563744',5,[s*95,-135,s*89,-161])}
  ellipse(c,0,-68,80,69,snow);ellipse(c,0,-154,58,55,snow);
  rect(c,-62,-129,124,25,'#de3540',11);rect(c,13,-113,25,73,'#bf203d',6);
  rect(c,-68,-199,136,16,'#223051',5);rect(c,-46,-248,92,59,'#233653',8);rect(c,-46,-216,92,17,'#dd3741');
  for(const x of [-20,20])ellipse(c,x,-161,5,6,'#1b2049');
  polygon(c,'#ff822c',[-4,-155,-3,-141,35,-147]);
  for(const y of [-85,-57])ellipse(c,-4,y,6,6,'#15233d');
 });
}
export function makeScenery(){
 return {trees:[spruce(77,true),spruce(91,false),spruce(9,false)],houses:[lodge(6,0),lodge(30,1),lodge(91,2)],
  lamp:lamppost(),snowman:snowman(),
  coin:sprite(160,160,80,80,c=>{
   shine(c,0,0,80,'#ffbf30');shine(c,0,0,54,'#ffac16');
   starShape(c,0,5,38,'#f69120','#df6c21',6);
   starShape(c,0,-1,39,gradient(c,-37,26,'#fffbb7','#ffdf41','#ffa720'),'#fff4ab',4);
   polygon(c,'#ffffce',[0,-34,1,0,-13,-11]);flake(c,-20,-12,9,'white');
  })
 };
}
