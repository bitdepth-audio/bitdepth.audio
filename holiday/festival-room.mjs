// All choices expire in memory. Region is an optional broad label, never a coordinate.
// Song requests (a paid Frostlight item, items.mjs) take a whole round each, in the order they
// arrive, and live in `requests` (round number -> {genre,by}) so the world service can persist them.
export const genres=['riddim','ambient','breaks','house'];
const regions=['Africa','Asia','Europe','North America','South America','Oceania'];
const duration=30000,MAX_REQUESTS=40;
const titles={riddim:'Riddim',ambient:'Ambient',breaks:'Breaks',house:'Holiday house'};
export function createRoom(requests={}){
 const rounds=new Map(),guests=new Map();
 function visit(req,now){
  const round=Math.floor(now/duration);
  for(const n of rounds.keys())if(n<round-1)rounds.delete(n);
  for(const n of Object.keys(requests))if(+n<round-1)delete requests[n];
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
  const tied=genres.filter(k=>previous[k]===best),request=requests[round]||null;
  const waiting=Object.keys(requests).filter(n=>+n>round).length,next=requests[round+1]||null;
  // The stage board's line (festival/stages.js shows it as it is).
  const board=request?'♫ Now: '+titles[request.genre]+' · requested by '+request.by:next?'♫ Up next: '+titles[next.genre]+' · requested by '+next.by:'';
  return {round,now,until:(round+1)*duration,votes:tally(round),winner:request?request.genre:best?tied[round%tied.length]:null,request,next,waiting,board,places};
 }
 // The first free round after the current one. Returns that round, or null when the queue is full.
 visit.request=(genre,by,now)=>{
  if(!genres.includes(genre))return null;
  const round=Math.floor(now/duration),taken=Object.keys(requests).map(Number).filter(n=>n>round);
  if(taken.length>=MAX_REQUESTS)return null;
  let at=round+1;while(requests[at])at++;
  requests[at]={genre,by};
  return {round:at,startsAt:at*duration};
 };
 return visit;
}
