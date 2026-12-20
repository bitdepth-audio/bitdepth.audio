// Coordinates are metres along and across the track. Only geometry ahead is drawn.
export const pistes=[
 {name:'Lantern Lane',length:600,speed:11,seed:417,span:32,goal:25},
 {name:'Bluebell Pass',length:800,speed:13,seed:918,span:28,goal:35},
 {name:'Comet Ridge',length:1000,speed:15,seed:572,span:26,goal:45}
];
export function seeded(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function newRide(level=0){
 const course=pistes[level],rng=seeded(course.seed),items=[];
 const add=(kind,z,x)=>items.push({kind,x,z,used:false});
 for(const z of [6,10,14,18,22])add('star',z,0);
 let prev=0;
 for(let z=29,i=0;z<course.length-16;z+=course.span,i++){
  const lane=(Math.floor(rng()*3)-1)*2.45;
  const safe=lane===prev?(lane===0?-2.45:0):lane;
  const alternate=safe===0?(rng()>.5?-2.45:2.45):0;
  const gate=i%4===2,bar=i%5===3;
  for(let j=0;j<4;j++){
   const x=prev+(safe-prev)*Math.min(1,(j+1)*.39);
   add('star',z+4*j,x);
  }
  if(gate)add('gate',z+17,safe);
  else if(bar)add('log',z+17,0);
  else{
   add('frost',z+15,alternate);
   if(i>3&&(i%3===0||level===2))add('frost',z+15,-alternate-safe);
  }
  if(i%4===1)add('heart',z+21,-safe||2.45);
  prev=safe;
 }
 return {level,course,items:items.sort((a,b)=>a.z-b.z),phase:'ready',z:0,x:0,vx:0,y:0,vy:0,
  lives:3,hits:0,stars:0,score:0,combo:0,peak:0,boost:0,hurt:0,grace:0,seconds:0,bypassed:0,leaps:0,buffer:0};
}
export function startRide(r){
 if(r.phase==='ready'||r.phase==='paused')r.phase='running';
}
export function pauseRide(r){
 if(r.phase==='running')r.phase='paused';
}
export function jump(r){
 if(r.phase==='running')r.buffer=.16;
}
export function advanceRide(r,input,seconds,emit=()=>{}){
 if(r.phase!=='running'||!Number.isFinite(seconds)||seconds<=0)return;
 const dt=Math.min(.1,seconds);
 const steps=Math.ceil(dt*120);
 for(let k=0;k<steps&&r.phase==='running';k++)advance(r,input,dt/steps,emit);
}
function advance(r,input,dt,emit){
 r.seconds+=dt;
 for(const key of ['hurt','boost','grace'])r[key]=Math.max(0,r[key]-dt);
 // The sled is spring-damped toward the touch target. Keyboard steering has a short skid.
 const desired=input.aim==null?input.steer*8.6:Math.min(11,Math.max(-11,(input.aim-r.x)*8));
 r.vx+=(desired-r.vx)*(1-Math.exp(-dt*(input.aim==null?12:18)));
 r.x+=r.vx*dt;
 if(Math.abs(r.x)>3.65){r.x=Math.sign(r.x)*3.65;r.vx=0}
 if(r.buffer>0&&r.y===0){r.vy=7.6;r.buffer=0;emit('jump')}
 r.buffer=Math.max(0,r.buffer-dt);
 r.vy-=dt*19;r.y+=dt*r.vy;
 if(r.y<=0){if(r.vy< -3)emit('land');r.y=0;r.vy=0}
 const speed=(r.course.speed+4.5*r.z/r.course.length)*(r.boost>0?1.47:1)*(r.hurt>0?.6:1);
 r.z=Math.min(r.course.length,r.z+dt*speed);
 for(const item of r.items){
  if(item.z>r.z+.55)break;
  if(item.used)continue;
  const dx=Math.abs(r.x-item.x);
  if(item.kind==='star'||item.kind==='heart'){
   if(dx<(r.boost?2:1.05)){
    item.used=true;
    if(item.kind==='star'){
     r.stars++;r.combo++;r.peak=Math.max(r.peak,r.combo);
     const n=10*Math.min(5,1+Math.floor(r.combo/5));
     r.score+=n;emit('star',n);
    }else{r.lives=Math.min(3,r.lives+1);r.score+=50;emit('heart',50)}
   }else if(r.z>item.z+.65){item.used=true;if(item.kind==='star')r.combo=0}
  }else if(item.z<=r.z){
   item.used=true;
   if(item.kind==='gate'){
    if(dx<1.45){r.boost=2.8;r.score+=150;r.bypassed++;emit('gate',150)}
   }else if(dx<(item.kind==='log'?3.05:1.12)){
    if(r.y>(item.kind==='log'?.44:.99)){r.score+=75;r.leaps++;emit('clear',75)}
    else if(!r.grace){
     r.lives--;r.hits++;r.boost=0;r.combo=0;r.grace=1.4;r.hurt=.55;emit('hit');
     if(!r.lives){r.phase='crashed';emit('end');return}
    }
   }
  }
 }
 if(r.z===r.course.length){
  r.score+=100*r.lives+Math.round(1000*Math.max(0,1-r.seconds*r.course.speed/r.course.length));
  r.phase='finished';emit('end');
 }
}
