import {seeded} from './sled.js';
import {polygon,stroke,ellipse,rect,gradient,shine,flake,starShape,stamp,makeScenery} from './artwork.js';

function skyDome(c,w,h,level){
 const rand=seeded(127+level),end=.43*h;
 const lights=['#00ffad','#9858ff','#ff659c'][level];
 rect(c,0,0,w,h,gradient(c,0,end,'#081534','#142e61','#246797','#ffcaab'));
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<2;i++){
  const low=x=>h*(.143+.042*i+.052*Math.sin(x*8+3*i)+.035*Math.sin(x*16+3));
  for(let x=-h*.04;x<w;x+=2){
   const a=x/w,top=low(a)-h*(.145+rand()*.014);
   c.globalAlpha=(.067+rand()*.019)*(.59+.39*Math.sin(a*10+1));
   const y=low(a),g=gradient(c,top,y+.019*h,lights+'00',lights+'19',lights+'68',lights+'d8',lights,lights+'00');
   const drift=h*.044;
   polygon(c,g,[x+drift,top,x+drift+14,top,x+14,y+.019*h,x,y+.019*h]);
  }
 }
 c.restore();
 for(let i=0;i<Math.ceil(w*h*.00032);i++){
  const x=rand()*w,y=rand()*end,s=rand();
  if(s>.95){shine(c,x,y,9,'#deeaff');flake(c,x,y,3+rand()*2,'white')}
  else ellipse(c,x,y,s+.3,s+.3,'#ebf8ffbc');
 }
 const mx=w*(w>h?.733:.848),my=h*(w>h?.157:.229),mr=Math.min(w*.057,h*.044);
 shine(c,mx,my,mr*3.6,'#ffd99a');
 ellipse(c,mx,my,mr,mr,gradient(c,my-mr,my+mr,'#fffef0','#ffdf9c'));
 for(const [dx,dy,r] of [[.4,.3,.21],[-.5,.3,.13],[.2,-.53,.12],[.44,-.33,.09]])ellipse(c,mx+dx*mr,my+dy*mr,r*mr,r*mr,'#edb97748');
 // Ice ridges with irregular snow lines, receding into the lit valley.
 for(let j=0;j<2;j++){
  for(let x=-h*.14;x<w+h*.2;x+=h*(.095+rand()*.14)){
   const y=h*(.204+.118*rand()+j*.04),p=(end-y)*1.07;
   polygon(c,j?'#345a8e':'#6184ac',[x-p*1.5,end,x-p*.4,y+p*.34,x-p*.22,y+p*.24,x,y,x+p*.64,y+p*.48,x+p*1.42,end]);
   polygon(c,j?'#213f70':'#476794',[x,y,x+p*.64,y+p*.48,x+p*1.42,end,x+p*.19,end,x+p*.22,y+p*.51,x-p*.04,y+p*.41]);
   polygon(c,j?'#99c4eb':'#c2d5ee',[x-p*.4,y+p*.34,x-p*.22,y+p*.24,x,y,x+p*.33,y+p*.25,x+p*.12,y+p*.16,x+p*.15,y+p*.34,x-p*.015,y+p*.16,x-p*.2,y+p*.4,x-p*.2,y+p*.28]);
  }
 }
 rect(c,0,h*.32,w,h*.11,gradient(c,.32*h,.43*h,'#ffe4c000','#ffcfad80'));
 for(let j=0;j<2;j++)for(let x=-5;x<w+8;x+=2+rand()*4){
  const y=h*(.38+j*.022+.012*Math.cos(x/h*15+j)+.02*Math.sin(x/h*8.1)+.03*rand()),r=h*.012;
  polygon(c,j?'#264778':'#456495',[x-r,end,x,y-r,x+r,end]);
  if(rand()<.22)ellipse(c,x,y+r,1.5,1.2,'#ffd283');
 }
 rect(c,0,end,w,h,gradient(c,end,h,'#e1eefe','#93b9e8','#7297ce'));
}

function rider(c,t,lean,look){
 const {hat,coat,skin,scarf,accessory}=look;
 const swing=Math.sin(5*t);
 // Rear view of the runners and the slatted seat.
 for(const i of [-1,1]){
  stroke(c,'#42233a',10,[i*43,-54,i*53,-6,i*53,3]);
  stroke(c,'#f54b36',6,[i*43,-54,i*53,-6,i*53,3]);
  stroke(c,'#ffe083',3,[i*56,-10,i*56,2]);
  rect(c,i*43-5,-29,10,25,'#9f3833',4);
  ellipse(c,i*44,-44,14,18,'#352a3b');
  rect(c,i*44-11,-50,22,8,'#86523a',3);
 }
 rect(c,-51,-22,102,15,'#602137',5);
 rect(c,-50,-21,100,10,'#e86632',4);
 for(let i=-2;i<=2;i++)rect(c,i*20-9,-34,18,16,'#f9bf63',2);
 for(const i of [-1,1])ellipse(c,42*i,-15,3,3,'#ffe9a2');
 c.save();c.translate(0,-30);c.rotate(lean*.18+swing*.014);
 for(const i of [-1,1]){
  ellipse(c,i*33,-25,16,24,coat);
  ellipse(c,i*44,-12,13,13,'#fff5dc');
  ellipse(c,i*46,-8,13,11,hat);
 }
 rect(c,-36,-58,72,65,coat,24);
 rect(c,-36,-58,72,65,gradient(c,-58,7,'#08265000','#092e5066'),24);
 rect(c,-34,-5,68,12,'#fff2d3',6);
 rect(c,-36,-18,72,8,'#563044',3);
 starShape(c,0,-29,10,'#ffe390');
 ellipse(c,0,-75,38,34,'#542a30');
 for(const i of [-1,1]){
  polygon(c,skin,[i*25,-77,i*51,-81,i*38,-62,i*27,-61]);
  ellipse(c,i*24,-61,11,12,'#6b3830');
 }
 // Wind-tossed scarf.
 rect(c,-40,-61,80,18,'#b45c2f',8);
 rect(c,-41,-64,82,17,scarf,8);
 const s=7*swing;
 const scarfShape=[16,-50,35,-55,56,-38+s,84,-37+s,101,-25,82,-24+s,65,-19+s,43,-24,30,-40];
 polygon(c,'#75324777',scarfShape.map((v,i)=>i%2?v+4:v));polygon(c,scarf,scarfShape);
 stroke(c,'#fff1bc',4,[67,-36+s,74,-23+s]);
 stroke(c,'#fff1bc',2,[74,-36+s,81,-25+s]);
 // Pointed wool hat with rolled brim.
 c.beginPath();c.moveTo(-43,-91);c.quadraticCurveTo(-40,-144,19,-146);
 c.quadraticCurveTo(49,-146,57,-119+s*.36);c.quadraticCurveTo(34,-128,31,-118);
 c.quadraticCurveTo(46,-104,43,-88);c.closePath();c.fillStyle=hat;c.fill();
 c.fillStyle=gradient(c,-146,-86,'#ffffff51','#43133300','#570c3688');c.fill();
 stroke(c,'#ffe5be',5,[-30,-119,-15,-115,0,-117,18,-125,32,-125]);
 for(let i=-2;i<=2;i++)flake(c,i*14,-105-i*i*.6,5,'#fff2da');
 rect(c,-47,-97,94,20,'#c6b7ba',10);
 rect(c,-47,-101,94,20,'#fff3de',10);
 for(let i=-5;i<=5;i++)stroke(c,'#ead9cb',2,[8*i+1,-97,8*i-1,-85]);
 ellipse(c,55,-119+s*.4,13,13,'#ebdcdc');ellipse(c,53,-122+s*.4,11,11,'#fffbe6');
 if(accessory==='crown')polygon(c,'#ffd84b',[-37,-102,-42,-128,-18,-114,0,-136,18,-114,42,-128,37,-102]);
 if(accessory==='fox')for(const i of [-1,1])polygon(c,'#ff8343',[i*40,-103,i*45,-139,i*16,-112]);
 if(accessory==='phones')for(const i of [-1,1]){ellipse(c,i*43,-81,13,19,'#132537');ellipse(c,i*47,-81,9,14,'#58e6da')}
 c.restore();
}
function pennants(c,x,y,s,finish){
 const color=finish?'#e43b51':'#10b9b0',width=finish?4.4:1.45;
 c.save();c.translate(x,y);c.scale(s,s);
 for(const i of [-1,1]){
  const a=i*width;
  rect(c,a-.054,-2.53,.108,2.53,'#523349');
  rect(c,a-.05,-2.47,.06,2.45,'#da9061');
  ellipse(c,a,-2.49,.115,.115,'#ffcf68');
  polygon(c,color,[a,-2.34,a+i*.74,-2.34,a+i*.6,-1.28,a+i*.33,-1.45,a,-1.28]);
  starShape(c,a+.34*i,-1.97,.24,'#fff3c8');
 }
 if(finish){
  rect(c,-width,-2.38,width*2,.7,'#fbf9da');
  for(let i=0;i<25;i++)rect(c,-width+i*.35,-2.38+i%2*.35,.35,.35,'#273750');
 }else{
  for(let j=0;j<3;j++)stroke(c,'#07a3ae',.14,[-.83,-.61+j*.3,0,-.88+j*.3,.83,-.61+j*.3]);
 }
 c.restore();
}
function timber(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 rect(c,-2.9,-.52,5.8,.55,'#6d3432',.14);
 rect(c,-2.9,-.5,5.8,.26,'#bc6244',.09);
 rect(c,-2.98,-.62,5.96,.22,'#fff9e9',.12);
 for(const a of [-2.45,-1.75,1.75,2.45])polygon(c,'#ed4c30',[a,-.55,a+.24,-.55,a+.07,-.04,a-.17,-.04]);
 stroke(c,'#ffdc67',.115,[-.34,-.15,0,-.41,.34,-.15]);
 c.restore();
}
export function makeView(canvas){
 const c=canvas.getContext('2d',{alpha:false}),sky=document.createElement('canvas'),art=makeScenery();
 const rand=seeded(76),snow=Array.from({length:164},()=>[rand(),rand(),rand()]);
 let w,h,dpr,level;
 function resize(n){
  const W=canvas.clientWidth,H=canvas.clientHeight,R=Math.min(2,devicePixelRatio,2000/Math.max(W,H));
  if(!W||!H)return false;
  if(W===w&&H===h&&R===dpr&&n===level)return true;
  w=W;h=H;dpr=R;level=n;
  canvas.width=sky.width=Math.round(w*R);canvas.height=sky.height=Math.round(h*R);
  const sc=sky.getContext('2d');sc.scale(R,R);skyDome(sc,w,h,n);c.scale(R,R);
  return true;
 }
 return function paint(r,t,look,sparks,calm,trail){
  if(!resize(r.level))return;
  const center=w/2,units=Math.min(h*.96,w*1.07),horizon=.395*h,base=h*.402;
  const follow=w<h?.79:.54,lean=r.vx*.09;
  const size=d=>units/(7+d);
  const curve=d=>d*d/(d+21)*.43*Math.sin(r.z*.031+d*.041+r.level);
  const X=(d,x)=>center+(curve(d)+x-r.x*follow)*size(d);
  const Y=d=>horizon+base*7/(7+d);
  const px=X(0,r.x),py=Y(0),jumpHeight=r.y*Math.min(.089*h,units/7);
  c.drawImage(sky,0,0,w,h);
  if(!calm&&t%8<1.3){
   const k=t%8/1.3,a=w*(.65-.38*k),b=h*(.025+.156*k);
   c.save();c.globalAlpha=Math.sin(k*Math.PI)*.85;
   const g=c.createLinearGradient(a,b,a+w*.09,b-h*.037);
   g.addColorStop(0,'#fffad0');g.addColorStop(1,'#fffdf000');
   stroke(c,g,2,[a,b,a+w*.09,b-h*.037]);shine(c,a,b,14,'#ffe6a4');flake(c,a,b,5,'#fff6c7');c.restore();
  }
  // Tessellate the road in depth, with runner grooves on either side.
  for(let d=112;d> -3;){
   const n=Math.max(-3,d-(d>30?3:d>9?1:.34));
   const band=(a,b,color)=>polygon(c,color,[X(d,a),Y(d)-.65,X(d,b),Y(d)-.65,X(n,b),Y(n),X(n,a),Y(n)]);
   band(-4.6,4.6,'#e4f3ff');
   band(-4.21,4.21,'#bad5f4');
   band(-3.94,3.94,'#d7eaff');
   for(const i of [-1,1]){
    band(3.48*i,3.9*i,'#caddf6');
    for(const k of [1.84,2.43,3.27]){band(i*k,i*(k+.035),'#b5cef0');band(i*(k+.035),i*(k+.07),'#ecf6ff')}
   }
   d=n;
  }
  const objects=[];
  const place=(d,x,kind,ht=1,model=0)=>{
   if(d< -2.4||d>100)return;
   const a=X(d,x),s=size(d);
   if(a+s*ht<0||a-s*ht>w)return;
   objects.push({d,x:a,y:Y(d),kind,s,ht,model,side:Math.sign(x)});
  };
  const lo=Math.floor((r.z-4)/22);
  for(let j=lo;j<=lo+5;j++)for(const i of [-1,1]){
   const z=22*j-r.z,seed=Math.abs(13*j+i+3);
   place(z+(i<0?7:11),i*8.7,'house',6.8+seed%2,(seed+level)%3);
   for(const [k,a,b] of [[0,5.83,5.6],[4,6.8,4.7],[13,5.7,4.4],[17,7.3,6.6],[20,9.6,7.8]]){
    place(z+k+(i>0&&k>0?-2:0),i*a,'tree',b,k===0&&i<0?0:(k+seed)%3);
   }
   place(z+(i<0?1.5:3.6),i*4.67,'lamp',3.36);
  }
  for(let z=Math.floor((r.z-3)/3)*3-r.z;z<63;z+=3)for(const i of [-1,1])place(z,4.37*i,'fence');
  for(const item of r.items)if(!item.used)place(item.z-r.z,item.x,item.kind,3);
  place(r.course.length-r.z,0,'finish',5);
  objects.sort((a,b)=>b.d-a.d);
  for(const {x,y,s,d,kind,ht,model,side} of objects){
   if(d>43)c.globalAlpha=(108-d)/65;
   if(kind==='fence'){
    const a=X(d+3,4.37*side),b=Y(d+3),u=size(d+3);
    for(const k of [.24,.52]){
     stroke(c,'#783f45',s*.09,[x,y-s*k,a,b-u*k]);
     stroke(c,'#f5f8ff',s*.05,[x,y-s*(k+.06),a,b-u*(k+.06)]);
    }
    rect(c,x-.079*s,y-.681*s,.158*s,s*.68,'#7b4242',s*.025);
    rect(c,x-.08*s,y-.665*s,.058*s,s*.66,'#bd7261');
    ellipse(c,x,y-.687*s,s*.12,s*.059,'#fffdf6');
   }else if(kind==='tree'||kind==='house'||kind==='lamp'){
    ellipse(c,x,y,s*ht*.46,s*ht*.038,'#30509650');
    if(kind!=='tree')shine(c,x,y,s*1.94,'#ffd48d',.21);
    if(kind==='house'&&d<22){
     for(let j=0;j<5;j++){
      const p=(j/5+t*.32)%1;
      c.save();c.globalAlpha=.18*(1-p);
      ellipse(c,x-s*ht*(.3*side+p*.15),y-s*ht*(.77+p*.27),s*ht*(.03+p*.045),s*ht*(.025+p*.04),'#ccedff');
      c.restore();
     }
    }
    stamp(c,kind==='tree'?art.trees[model]:kind==='lamp'?art.lamp:art.houses[model],x,y,s*ht,side);
    if(kind==='lamp'&&d<12){
     c.save();c.globalCompositeOperation='screen';
     shine(c,x,y-s*ht*.682,s*1.04,'#ff9924');
     ellipse(c,x,y-s*ht*.682,s*.09,s*.15,'#fff6cf');
     c.restore();
    }
   }else if(kind==='gate'||kind==='finish')pennants(c,x,y,s,kind==='finish');
   else if(kind==='log')timber(c,x,y,s);
   else{
    ellipse(c,x,y,s*.44,s*.087,'#4164af46');
    if(kind==='frost')stamp(c,art.snowman,x,y,s*1.92);
    else{
     const v=y-s*(.61+.054*Math.sin(4*t+d*.31));
     if(kind==='star')stamp(c,art.coin,x,v,s*1.6,.93+.07*Math.sin(4*t+d));
     else{
      shine(c,x,v,s*.76,'#ff734d');
      c.save();c.translate(x,v);c.scale(s,s);
      c.beginPath();c.moveTo(0,.35);c.bezierCurveTo(-.96,-.32,-.28,-.68,0,-.31);
      c.bezierCurveTo(.28,-.68,.96,-.32,0,.35);c.fillStyle='#f74560';c.fill();c.restore();
     }
    }
   }
   c.globalAlpha=1;
  }
  const scale=Math.min(h*.00113,w*.002);
  // Sled shadow, tracks and kicked-up powder.
  for(const i of [-1,1]){
   if(!r.y){
    const x=px+i*scale*53;
    stroke(c,'#a3c2e6',scale*8,[x,py,x+i*h*.037-lean*h*.16,h]);
    stroke(c,'#eefaff',scale*4,[x-4,py,x-4+i*h*.037-lean*h*.16,h]);
   }
   if(r.boost&&!calm)for(let j=0;j<12;j++){
    const f=(snow[j][0]+t*.88)%1,a=w*.23+w*f*.41;
    stroke(c,'#fffacc9c',1+3*f,[center+i*a,h*(.32+snow[j][1]*.55),center+i*a*1.19,h*(.32+snow[j][1]*.6)]);
   }
  }
  ellipse(c,px,py+scale*3,scale*79,scale*15,'#24477e45');
  if(r.boost)shine(c,px,py-18,scale*136,'#3cffe4',.6);
  c.save();c.translate(px,py-jumpHeight);c.scale(scale,scale);
  c.rotate(lean*.094+(r.hurt&&!calm?.13*Math.sin(t*36):0));
  if(r.grace)c.globalAlpha=.72;
  rider(c,t,lean,look);c.restore();
  if(r.z>0&&!r.y&&!calm)for(let j=0;j<34;j++){
   const [a,b,u]=snow[j],v=(t*2+a)%1;
   ellipse(c,px+(j%2?-1:1)*scale*(45+b*65*v),py+(6-u*50)*v*scale,scale*5*(1-v),scale*4*(1-v),'#ffffffce');
  }
  if(trail&&r.z&&!r.y&&!calm){
   for(let j=0;j<32;j++){
    const [a,b,u]=snow[j],v=(a+t*1.48)%1;
    const col=trail==='rainbow'?'hsl('+Math.round((a+t*.16)*360)+',92%,64%)':'rgb('+trail.map(n=>Math.round(255*n)).join(',')+')';
    flake(c,px+scale*(j%2?1:-1)*(49+v*41*b)-lean*h*.16*v,py+v*.22*h,scale*(2+u*6),col);
   }
  }
  if(r.phase==='finished'&&!calm){
   for(const [a,b,v] of snow){
    const x=((a+t*.01+.05*Math.sin(t*1.54+b*22))%1+1)%1*w,y=((b+t*.39*(v+.3))%1)*h;
    flake(c,x,y,3+v*8,v<.35?'#58f5d6':v<.7?'#ffcf45':'#ff88a2');
   }
  }
  if(!calm)for(const p of sparks){
   const a=(t-p.t)*2.1;
   if(a>=1||a<0)continue;
   flake(c,px+scale*(p.x*a),py-scale*(84+p.y*a-155*a*a)-jumpHeight,scale*11*(1-a),p.col);
  }
  for(const [a,b,v] of snow){
   const x=((a+t*.012*v+.03*Math.sin(t*.72+b*22))%1+1)%1*w,y=((b+t*.11*(v+.16))%1)*h;
   ellipse(c,x,y,v*2.05+.33,v*2.05+.33,'#fffefaab');
  }
  if(r.hurt)rect(c,0,0,w,h,'rgba(237,51,76,'+r.hurt*.33+')');
 };
}
