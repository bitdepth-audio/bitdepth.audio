// Frostlight's holiday calendar, read from the player's local clock.
// Christmas Eve 5 pm to the end of Christmas Day is the finale: a sleigh flyover at the top of each hour,
// fireworks over the lake, heavier snow and one wrapped gift per player. From Dec 26 it is the Winter Festival.
export const FLYOVER_MS=60000;
const HOUR=3600000;

export function countdown(ms){
 const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);
 return d?d+'d '+h+'h':h?h+'h '+m+'m':m+'m '+String(s%60).padStart(2,'0')+'s';
}
function words(ms){
 const s=Math.max(0,Math.floor(ms/60000)),d=Math.floor(s/1440),h=Math.floor(s%1440/60),m=s%60;
 const n=(v,u)=>v+' '+u+(v===1?'':'s');
 return d?n(d,'day')+(h?' '+n(h,'hour'):''):h?n(h,'hour')+(m?' '+n(m,'minute'):''):n(Math.max(1,m),'minute');
}

// The state for one moment. `now` is a Date; its local fields give the player's timezone.
export function season(now=new Date()){
 const t=now.getTime(),y=now.getMonth()===0?now.getFullYear()-1:now.getFullYear();
 const eve=new Date(y,11,24,17).getTime(),xmas=new Date(y,11,25).getTime(),after=new Date(y,11,26).getTime();
 const ny=new Date(y+1,0,1).getTime(),nyEnd=new Date(y+1,0,2).getTime(),advent=new Date(y,11,1).getTime();
 const s={phase:'off',year:y,finale:false,christmas:false,sleigh:null,nextSleigh:null,hud:'',note:''};
 if(t>=eve&&t<after){
  const into=(now.getMinutes()*60+now.getSeconds())*1000+now.getMilliseconds(),top=t-into+HOUR;
  Object.assign(s,{phase:'finale',finale:true,christmas:true,sleigh:into<FLYOVER_MS?into/FLYOVER_MS:null,nextSleigh:top<after?top:null});
  const sleigh=s.sleigh!==null?'🎅 Santa’s sleigh is overhead!':s.nextSleigh?'🎅 Sleigh in '+countdown(top-t):'';
  if(t<xmas){
   s.hud='🎄 Christmas in '+countdown(xmas-t)+(sleigh?' · '+sleigh:'');
   s.note='Christmas Eve in Frostlight: Santa’s sleigh flies over at the top of every hour, fireworks light the lake and a wrapped gift is waiting for you. Christmas in '+words(xmas-t)+'.';
  }else{
   s.hud='🎄 Merry Christmas'+(sleigh?' · '+sleigh:'');
   s.note='Merry Christmas from Frostlight! Santa’s sleigh flies over every hour today, with fireworks over the lake and a wrapped gift for everyone here.';
  }
 }else if(t>=advent&&t<eve){
  Object.assign(s,{phase:'advent',christmas:true,hud:'🎄 Christmas in '+countdown(xmas-t)});
  s.note='Christmas in '+words(xmas-t)+'. From 5 pm on Christmas Eve your time: Santa’s sleigh every hour, fireworks over the lake and a wrapped gift for everyone in the village.';
 }else if(t>=after&&t<ny){
  Object.assign(s,{phase:'winter',hud:'✦ Winter Festival · New Year in '+countdown(ny-t)});
  s.note='The Winter Festival runs through New Year. New Year in '+words(ny-t)+'.';
 }else if(t>=ny&&t<nyEnd){
  Object.assign(s,{phase:'newyear',hud:'✦ Happy New Year'});
  s.note='Happy New Year from the Frostlight Winter Festival!';
 }
 return s;
}

// Position along the current flyover (0 to 1), or null between flyovers and outside the finale.
export function sleighProgress(now=new Date()){return season(now).sleigh}

// Calls apply(state) every second; apply runs live, so a window starts without a reload.
export function watchSeason(apply,{now=()=>new Date(),every=1000}={}){
 let last=null;
 const run=()=>{const s=season(now());s.changed=last!==s.phase;last=s.phase;apply(s)};
 run();
 const id=setInterval(run,every);
 return ()=>clearInterval(id);
}

// Fireworks stay soft: silent when muted or at zero volume, fading out with distance from the lake.
export function fireworkGain({muted=false,volume=1,distance=0}={}){
 if(muted||!(volume>0)||distance>=70)return 0;
 return .025*Math.min(1,volume)*(1-Math.max(0,distance)/70);
}
