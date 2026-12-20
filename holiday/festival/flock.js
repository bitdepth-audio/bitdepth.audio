// A little sky shared by starlings. Each bird only responds to nearby birds.
export function starlings(field){
 const ctx=field.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!ctx||reduced.matches)return;
 const W=720,H=270;
 field.width=W;field.height=H;
 const birds=Array.from({length:28},(_,i)=>({x:35+Math.random()*290,y:10+Math.random()*170,vx:1,vy:.1*Math.sin(i),a:i*1.6}));
 let frame=0,last=0,raf=0;
 function animate(now){
  if(!field.closest('dialog').open||document.hidden){raf=0;return}
  raf=requestAnimationFrame(animate);if(now-last<40)return;last=now;frame++;
  const x=182+119*Math.sin(frame*.021),y=126+74*Math.cos(frame*.034);
  ctx.clearRect(0,0,W,H);
  for(const b of birds){
   let dx=0,dy=0,n=0,cx=0,cy=0,ax=0,ay=0;
   for(const v of birds){
    if(v===b)continue;
    const a=b.x-v.x,d=b.y-v.y,dist=a*a+d*d;
    if(dist>2600)continue;
    if(dist<170){dx+=a/(dist+1);dy+=d/(dist+1)}
    n++;cx+=v.x;cy+=v.y;ax+=v.vx;ay+=v.vy;
   }
   b.vx+=dx*.52+(x-b.x)*.0014;b.vy+=dy*.52+(y-b.y)*.0014;
   if(n){b.vx+=(cx/n-b.x)*.002+(ax/n-b.vx)*.035;b.vy+=(cy/n-b.y)*.002+(ay/n-b.vy)*.035}
   const m=Math.max(1,Math.hypot(b.vx,b.vy)/2.9);b.vx/=m;b.vy/=m;b.x+=b.vx;b.y+=b.vy;
   ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));
   const h=1.6+3.3*Math.sin(frame*.32+b.a);
   ctx.beginPath();ctx.moveTo(-h,-4);ctx.lineTo(2,0);ctx.lineTo(-h,4);
   ctx.strokeStyle=b.a%5<1?'#ffc788':'#dbfff6';ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
  }
 }
 const start=()=>{if(!raf)raf=requestAnimationFrame(animate)};
 new MutationObserver(start).observe(field.closest('dialog'),{attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',start);
 field.parentElement.addEventListener('pointerdown',()=>{for(const b of birds){b.vx+=Math.cos(b.a)*3;b.vy+=Math.sin(b.a)*3}});
 start();
}
