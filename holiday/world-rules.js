export function makeWorldRules(epoch){
 const palette=['#e8ba70','#69b5a4','#bc7886','#a7c9d5'];let seed=epoch>>>0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 let blocks=[];
 for(let i=0;i<14;i++){
  let x=Math.round((-22+rand()*44)*2)/2,z=-23-Math.round(rand()*5),height=1+Math.floor(rand()*4);
  blocks.push({x,z,height,color:palette[Math.floor(rand()*palette.length)]});
 }
 return {version:1,epoch,blocks};
}
