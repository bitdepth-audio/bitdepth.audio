// Frostlight village items (holiday/shopify-frostlight-products.csv): what each pass does on the
// world service. Every effect is fixed and stated in the shop copy; nothing is random.
// The state lives in the world service's durable store: {used, stars, lanterns, gifts}.
import {genres} from './festival-room.mjs';
export const STAR_MS=30*864e5;
// "All season": lanterns stay until the end of Twelfth Night, Jan 6 2027 in America/Denver.
export const SEASON_END=Date.parse('2027-01-07T06:59:00Z');
// A gift reaches everyone whose village checks in while it is fresh (tabs check in every 15 seconds).
export const GIFT_WINDOW=2*60e3,GIFT_MS=24*3600e3;
export const USES={'frostlight-name-a-star':'star','frostlight-song-request':'song','frostlight-gifts-for-everyone':'gift','frostlight-lantern':'lantern'};
export const UNLOCKS=['frostlight-patterns'];
export const PRODUCTS=[...Object.keys(USES),...UNLOCKS];
const LIMITS={stars:2000,lanterns:300,gifts:20};

export function createItems(data,{request,clean=s=>String(s||'').trim().slice(0,24)}={}){
 data.used||={};data.stars||=[];data.lanterns||=[];data.gifts||=[];
 const used=p=>data.used[p.o+':'+p.p]||0;
 function status(p){
  if(USES[p.p])return {product:p.p,remaining:Math.max(0,p.q-used(p))};
  return {product:p.p,unlocked:true};
 }
 function prune(now){
  data.stars=data.stars.filter(s=>s.until>now);
  data.lanterns=data.lanterns.filter(l=>l.until>now);
  data.gifts=data.gifts.filter(g=>now-g.at<GIFT_WINDOW);
 }
 // What every village shows: named stars, lanterns on the lake and gifts still being handed out.
 function state(now){
  prune(now);
  return {stars:data.stars.slice(-500).map(({name,until})=>({name,until})),
   lanterns:data.lanterns.map(({name,spot,until})=>({name,spot,until})),
   gifts:data.gifts.map(({id,by,at})=>({id,by,at,until:at+GIFT_MS}))};
 }
 // Spend one use of a pass. Returns {ok, ...} or {error, code}; nothing changes on an error.
 function use(p,req,now){
  const kind=USES[p.p];
  if(!kind)return {error:'This item has nothing to use',code:400};
  if(used(p)>=p.q)return {error:'This pass has been used',code:409,remaining:0};
  prune(now);
  const name=clean(req.name),by=name||'A kind visitor';
  let out;
  if(kind==='star'){
   if(!name)return {error:'Choose a name for the star',code:400};
   if(data.stars.length>=LIMITS.stars)return {error:'The sky is full tonight. Try again tomorrow.',code:503};
   data.stars.push({name,until:now+STAR_MS});out={until:now+STAR_MS};
  }else if(kind==='lantern'){
   if(!name)return {error:'Choose a name for the lantern',code:400};
   if(now>=SEASON_END)return {error:'The lantern season is over',code:410};
   if(data.lanterns.length>=LIMITS.lanterns)return {error:'The lake is full of lanterns',code:503};
   const taken=new Set(data.lanterns.map(l=>l.spot));let spot=0;while(taken.has(spot))spot++;
   data.lanterns.push({name,spot,until:SEASON_END});out={spot,until:SEASON_END};
  }else if(kind==='gift'){
   if(data.gifts.length>=LIMITS.gifts)return {error:'Lots of gifts are on their way. Try again in a minute.',code:503};
   const id=p.o+'-'+(used(p)+1);
   data.gifts.push({id,by,at:now});out={id};
  }else if(kind==='song'){
   if(!genres.includes(req.genre))return {error:'Choose a song',code:400};
   const slot=request?.(req.genre,by,now);
   if(!slot)return {error:'The request list is full. Try again in a few minutes.',code:503};
   out=slot;
  }
  data.used[p.o+':'+p.p]=used(p)+1;
  return {ok:true,...out,...status(p)};
 }
 return {status,state,use};
}

