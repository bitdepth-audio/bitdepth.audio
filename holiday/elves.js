// Independent parcel runs with staggered starts. Neighbours separate on shared paths.
const lanes=[
 [[-5,-3.6],[-4.1,-8.5],[-1,-10.3],[1.9,-10.2],[1.8,-5.1],[.6,-3.5],[-.4,.2],[-5.5,.4]],
 [[5,-6.8],[9,-7.3],[16,-8.3],[20,-6.8],[17,-3],[11,-3],[6,.7],[2,.9]],
 [[-6,-6],[-11,-6.5],[-17,-7.6],[-19,-4],[-15,-1.3],[-9,-1.1],[-5,2.5],[0,2.7]],
 [[19,-7],[23,-7],[26,-6.5],[30,-3],[33,-2],[38,-2],[42,-2],[40,1],[33,0],[24,-2],[19,-3]],
 [[29,-10],[32,-14],[36,-15],[40,-13],[42,-10],[40,-6.5],[36,-5.5],[32,-6.5]]
];
export function elfTeam(){
 const group=[];
 for(const [line,n] of [8,6,6,6,6].entries()){
  const path=lanes[line];
  for(let j=0;j<n;j++){
   const i=group.length,k=Math.floor(j*path.length/n),[x,z]=path[k];
   group.push({i,x,z,path,k,step:0,pace:1.2+i%5*.14,yaw:0,delay:0,cargo:i%2,deliveries:0,skate:line===4});
  }
 }
 return group;
}
export function guideElves(group,dt,player){
 for(const a of group){
  if(a.delay>0){a.delay-=dt;continue}
  const [x,z]=a.path[(a.k+1)%a.path.length];
  let dx=x-a.x,dz=z-a.z;
  const d=Math.hypot(dx,dz);
  if(d<.32){
   a.k=(a.k+1)%a.path.length;
   if(a.k%3===0){
    a.delay=.45+.14*(a.i%6);
    if(a.cargo)a.deliveries++;
    a.cargo=1-a.cargo;
   }
   continue;
  }
  dx/=d;dz/=d;
  for(const b of group){
   if(a===b)continue;
   const u=a.x-b.x,v=a.z-b.z,r=Math.hypot(u,v);
   if(r<1.3&&r>.001){
    const k=(1.3-r)*.72/r;
    dx+=(u-v*.38)*k;dz+=(v+u*.38)*k;
   }
  }
  const u=a.x-player.x,v=a.z-player.z,r=Math.hypot(u,v);
  if(r<1.5&&r>.001){dx+=u*(1.5-r)/r;dz+=v*(1.5-r)/r}
  const angle=Math.atan2(dx,dz)-a.yaw;
  a.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,6*dt);
  const speed=dt*(a.skate?2.4:a.pace)/Math.max(1,Math.hypot(dx,dz));
  a.x+=dx*speed;a.z+=dz*speed;a.step+=speed*5;
 }
}
