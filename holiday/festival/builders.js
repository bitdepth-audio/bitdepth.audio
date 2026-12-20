// NPCs compose tiny, bounded JS modules. Every token is generated here. No text from players or the network enters the source.
const team=['Mira','Otto','Juno','Pip','Sven'];
const jobs=['lantern arch','snow organ','comet trail','ice bridge','winter garden'];
export function compose(epoch,choice){
 const author=epoch%team.length;
 const job=(Math.floor(epoch/5)+author+choice)%jobs.length;
 const ops=[];
 let seed=epoch>>>0;
 const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>22)%4;
 for(let x=-4;x<=4;x++){
  const h=[6-Math.floor(x*x/4),1+next()+x%2,4+Math.round(2*Math.sin(x+epoch)),1+Math.floor((4-Math.abs(x))/2),1+next()][job];
  if(job!==2)ops.push([x,0,Math.max(1,h),0]);
  ops.push([x,Math.max(1,h),1,1+next()]);
 }
 if(ops.length>18||ops.some(row=>row.some(v=>!Number.isInteger(v)||v< -4||v>8)))throw Error('Invalid builder');
 const src='export default function build(block){\n'+ops.map(a=>'  block('+a.join(', ')+')').join('\n')+'\n}';
 return {author,job,src,ops};
}
export function startBuilders(world){
 let previous=-1,choice=0,history=[],step=0;
 const status=document.getElementById('fBuild'),view=document.getElementById('fCode');
 async function tick(){
  if(document.hidden)return;
  const epoch=Math.floor(Date.now()/30000);
  if(epoch===previous)return;
  previous=epoch;
  const {author,job,src,ops}=compose(epoch,choice);
  const plan=[],url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
  try{
   const module=await import(url);
   module.default((...values)=>plan.push(values));
   if(JSON.stringify(plan)!==JSON.stringify(ops))return;
   if(epoch!==previous)return;
   world.buildPlot(author,plan);
   const log=team[author]+' built a '+jobs[job];
   history.unshift(log);history.length=Math.min(history.length,5);
   status.textContent=history.join(' · ');view.textContent=src;
   if(step++>0)world.burst(-6+author*6,-23,[.63,.92,1],10);
  }catch{status.textContent='The builders are resting. The village is still open.'}
  finally{URL.revokeObjectURL(url)}
 }
 document.getElementById('fBuildVisit').onclick=()=>{
  document.getElementById('fest').close();world.setPosition(-6+(previous%5)*6,-17);world.setOverview(true);world.say(history[0]||'Village workshop');
 };
 document.getElementById('fSuggest').onclick=()=>{choice=(choice+1)%5;document.getElementById('fWish').textContent='Your next build will change. Watch the workshop at the next half minute.'};
 tick();setInterval(tick,1500);document.addEventListener('visibilitychange',tick);
}
