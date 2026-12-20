// All choices expire in memory. Region is an optional broad label, never a coordinate.
const genres=['riddim','ambient','breaks','house'];
const regions=['Africa','Asia','Europe','North America','South America','Oceania'];
const duration=30000;
export function createRoom(){
 const rounds=new Map(),guests=new Map();
 return function visit(req,now){
  const round=Math.floor(now/duration);
  for(const n of rounds.keys())if(n<round-1)rounds.delete(n);
  for(const [id,v] of guests)if(v.expires<=now)guests.delete(id);
  const tally=n=>{
   const out=Object.fromEntries(genres.map(g=>[g,0]));
   for(const g of rounds.get(n)?.values()||[])out[g]++;
   return out;
  };
  if(req.vote!==undefined||req.region!==undefined){
   if(typeof req.id!=='string'||!/^[a-f0-9]{32}$/.test(req.id))return null;
   if(req.vote!==undefined&&(!genres.includes(req.vote)||req.round!==round))return null;
   if(req.region!==undefined&&req.region!==''&&!regions.includes(req.region))return null;
   if(req.vote){
    if(!rounds.has(round))rounds.set(round,new Map());
    const r=rounds.get(round);
    if(r.size<4000||r.has(req.id))r.set(req.id,req.vote);
   }
   if(req.region==='')guests.delete(req.id);
   else if(req.region&&(guests.size<4000||guests.has(req.id)))guests.set(req.id,{region:req.region,expires:now+90000});
  }
  const places={};for(const {region} of guests.values())places[region]=(places[region]||0)+1;
  const previous=tally(round-1),best=Math.max(...Object.values(previous));
  const tied=genres.filter(k=>previous[k]===best);
  return {round,now,until:(round+1)*duration,votes:tally(round),winner:best?tied[round%tied.length]:null,places};
 };
}
