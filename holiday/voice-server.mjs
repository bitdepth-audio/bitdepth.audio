// Frostlight world service: voice signaling, village stats, paid weather, the Frozen Lake
// community meter, village items (items.mjs) and 1:1 Voice Pass calls. Audio travels peer to peer over WebRTC and is never recorded.
import http from 'node:http';
import {createRoom} from './festival-room.mjs';
import {createItems} from './items.mjs';
import {handleBox} from './box-submissions.mjs';
import {randomBytes} from 'node:crypto';
import {verifyPass, signPass, PRODUCTS} from './passes.mjs';
import {createStore} from './state-store.mjs';
import {dayKey} from './daily.mjs';

const port=Number(process.env.PORT||8767);
const allowed=new Set((process.env.VOICE_ORIGINS||'https://bitdepth.audio,http://127.0.0.1:8766,http://localhost:8766,http://127.0.0.1:8811').split(','));
const passSecret=process.env.FROSTLIGHT_PASS_SECRET||(process.env.HOST&&process.env.HOST!=='127.0.0.1'?'':'dev-only-frostlight-secret');
const EXPANSION_GOAL=Number(process.env.EXPANSION_GOAL||50);
const WEATHER_MS=10*60*1000, VOICE_PASS_MS=7*24*3600*1000;
const WEATHERS=new Set(['blizzard','starry','aurora','golden']);

const visitors=new Map(), totals={gifts:0,shares:0};
const clients=new Map(), attempts=new Map(), pairs=new Set();
const store=createStore({bucket:process.env.STATE_BUCKET,file:process.env.STATE_FILE,initial:{expansion:{},weatherUsed:{},revoked:{},sack:[],scores:{},items:{},requests:{}}});
// Both hold references into store.data, so they are made once the saved state has loaded.
let festival,items;
let weather=null; const weatherQueue=[];

const token=()=>randomBytes(24).toString('hex');
const pk=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const near=(a,b)=>a.mode===b.mode&&(a.mode==='direct'?pairs.has(pk(a.id,b.id)):a.mode==='private'?a.room===b.room:a.mode==='choir'||Math.hypot(a.x-b.x,a.z-b.z)<=12);
const pos=v=>Number.isFinite(v)?Math.max(-100,Math.min(100,v)):0;
const byId=id=>[...clients.values()].find(c=>c.id===id);
// Names appear to other players: printable letters, digits and light punctuation only, no links.
export function cleanName(v){
 let s=String(v||'').normalize('NFKC').replace(/[^\p{L}\p{N} .'_-]/gu,'').replace(/\s+/g,' ').trim().slice(0,24);
 if(/https?|www|\.(com|net|org|io|gg|ly)\b/i.test(s))return '';
 return s;
}
function endPair(a,b,why){if(!pairs.delete(pk(a.id,b.id)))return;for(const [me,other] of [[a,b],[b,a]])me.queue.push({event:'call-ended',from:other.id,reason:why})}
function clean(){let now=Date.now();for(let [t,c] of clients)if(now-c.seen>15000){clients.delete(t);for(const o of clients.values())endPair(c,o,'left')}}
function tickWeather(){let now=Date.now();if(weather&&weather.until<=now)weather=null;if(!weather&&weatherQueue.length){let w=weatherQueue.shift();weather={...w,until:now+WEATHER_MS}}}
function community(){let count=Object.values(store.data.expansion).reduce((a,b)=>a+b,0);return {count,goal:EXPANSION_GOAL,unlocked:count>=EXPANSION_GOAL}}
function worldState(){tickWeather();return {weather:weather&&{kind:weather.kind,by:weather.by,endsAt:weather.until},queued:weatherQueue.length,community:community(),sack:store.data.sack.length,...items.state(Date.now())}}
const pass=v=>{if(!passSecret)return null;let p=verifyPass(String(v||''),passSecret);return p&&!store.data.revoked[p.o+':'+p.p+':'+p.g]?p:null};
const claims=new Map();
function passStatus(p){
 if(p.p==='frostlight-weather')return {product:p.p,remaining:Math.max(0,p.q-(store.data.weatherUsed[p.o]||0))};
 if(p.p==='frostlight-voice'){let until=p.iat*1000+VOICE_PASS_MS*p.q;return {product:p.p,until,active:until>Date.now()}}
 return items.status(p);
}

import {radio} from './radio.mjs';
const replay=radio(process.env.STATE_FILE?'/data/festival-radio':'/tmp/frostlight-dev-radio',process.env.FESTIVAL_PUBLISH);
export const server=http.createServer(async(req,res)=>{
 if(req.url.startsWith('/replay/'))return replay(req,res);
 if(req.method==='GET'&&req.url==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'}).end('{"ok":true}');return}
 const origin=req.headers.origin;
 if(!allowed.has(origin)){res.writeHead(403).end();return}
 res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
 res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization, X-Media-Consent');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
 if(req.method==='OPTIONS'){res.writeHead(204).end();return}
 const reply=(code,data)=>{res.writeHead(code);res.end(JSON.stringify(data))};
 if(req.method!=='POST'){reply(405,{});return}
 const path=new URL(req.url,'http://localhost').pathname;
 if(await handleBox(req,res,path,reply))return;
 let body='';for await(let chunk of req){body+=chunk;if(body.length>100000){reply(413,{});return}}
 let data;try{data=JSON.parse(body||'{}')}catch{reply(400,{});return}
 if(!data||typeof data!=='object'||Array.isArray(data)){reply(400,{});return}
 clean();
 let ip=(process.env.FLY_APP_NAME&&String(req.headers['fly-client-ip']||''))||(process.env.K_SERVICE&&String(req.headers['x-forwarded-for']||'').split(',').map(s=>s.trim()).filter(Boolean).pop())||req.socket.remoteAddress||'unknown',now=Date.now();
 const limited=(n)=>{let a=attempts.get(ip)||{start:now,count:0};if(now-a.start>60000)a={start:now,count:0};a.count++;attempts.set(ip,a);if(attempts.size>2000)for(let [k,v] of attempts)if(now-v.start>60000)attempts.delete(k);return a.count>n};

 // Leaderboards: all-time and today, top 20 each. Values are sanity-bounded; lower is better for race.
 if(path==='/scores'){
  const BOARDS={race:{min:8,max:300,low:true},frenzy:{min:1,max:120},streak:{min:1,max:500},level:{min:1,max:20},'minigame-carol':{min:1,max:5000},'minigame-wrap':{min:1,max:5000},'minigame-fishing':{min:1,max:5000}};
  const day=dayKey(),sc=store.data.scores||(store.data.scores={});
  const top=(b,k)=>(sc[b+':'+k]||[]).slice(0,20);
  if(data.board&&BOARDS[data.board]&&data.value!=null){
   if(limited(30)){reply(429,{error:'Please wait a moment'});return}
   const B=BOARDS[data.board],v=Number(data.value),name=cleanName(data.name)||'Wanderer',id=String(data.id||'').replace(/[^a-z0-9]/gi,'').slice(0,24);
   if(!Number.isFinite(v)||v<B.min||v>B.max||!id){reply(400,{error:'Invalid score'});return}
   for(const k of ['all',day]){let key=data.board+':'+k,list=(sc[key]||[]).filter(e=>e.id!==id),mine=(sc[key]||[]).find(e=>e.id===id);
    let best=mine&&(B.low?mine.v<=v:mine.v>=v)?mine.v:v;list.push({id,name,v:Math.round(best*100)/100});list.sort((a,b)=>B.low?a.v-b.v:b.v-a.v);sc[key]=list.slice(0,50)}
   for(const k of Object.keys(sc)){let d=k.split(':')[1];if(d!=='all'&&d<dayKey(Date.now()-3*864e5))delete sc[k]}
   store.save();
  }
  const out={};for(const b of Object.keys(BOARDS))out[b]={all:top(b,'all'),today:top(b,day)};
  reply(200,{boards:out,day});return;
 }
 if(path==='/festival'){
  if(limited(90))return reply(429,{error:'Slow down'});
  const result=festival(data,now);
  return result?reply(200,result):reply(400,{error:'Refresh this round'});
 }
 if(path==='/world-stats'){
  for(let [k,v] of visitors)if(now-v.seen>45000)visitors.delete(k);
  let key=(req.headers.authorization||'').replace(/^Bearer /,''),visitor=visitors.get(key);
  if(!visitor){if(visitors.size>=5000){reply(503,{error:'World stats are busy'});return}key=token();visitor={seen:now,gifts:0,shares:0};visitors.set(key,visitor)}
  visitor.seen=now;
  if((data.event==='gifts'||data.event==='shares')&&visitor[data.event]<100){visitor[data.event]++;totals[data.event]++}
  reply(200,{key,online:visitors.size,...totals,...worldState()});return;
 }
 if(path==='/pass'){
  if(limited(30)){reply(429,{error:'Please wait a moment'});return}
  let p=pass(data.pass);if(!p){reply(400,{error:'This pass link is not valid'});return}
  if(p.p==='frostlight-expansion'&&!store.data.expansion[p.o]){store.data.expansion[p.o]=p.q;store.save()}
  reply(200,{...passStatus(p),...worldState()});return;
 }
 if(path==='/weather'){
  if(limited(20)){reply(429,{error:'Please wait a moment'});return}
  let p=pass(data.pass);if(!p||p.p!=='frostlight-weather'){reply(400,{error:'A weather pass is required'});return}
  if(!WEATHERS.has(data.kind)){reply(400,{error:'Unknown weather'});return}
  let used=store.data.weatherUsed[p.o]||0;if(used>=p.q){reply(409,{error:'This weather pass has been used',remaining:0});return}
  if(weatherQueue.length>=20){reply(503,{error:'The weather queue is full. Try again soon.'});return}
  store.data.weatherUsed[p.o]=used+1;store.save();
  weatherQueue.push({kind:data.kind,by:cleanName(data.name)||'A kind visitor'});tickWeather();
  reply(200,{remaining:p.q-used-1,position:weather&&weatherQueue.length?weatherQueue.length:0,...worldState()});return;
 }
 // Village items: name a star, light a lantern, send gifts to everyone, request a song.
 if(path==='/item'){
  if(limited(20)){reply(429,{error:'Please wait a moment'});return}
  let p=pass(data.pass);if(!p){reply(400,{error:'This pass link is not valid'});return}
  let r=items.use(p,data,now);if(r.error){reply(r.code,{error:r.error,remaining:r.remaining});return}
  store.save();reply(200,{...r,...worldState()});return;
 }
 // Santa's sack: give an unused pass to a stranger. The donor's link is revoked and a fresh one is minted.
 if(path==='/sack/give'){
  if(limited(20)){reply(429,{error:'Please wait a moment'});return}
  let p=pass(data.pass);if(!p){reply(400,{error:'This pass link is not valid'});return}
  let s=passStatus(p);if(('remaining' in s&&!s.remaining)||(p.p==='frostlight-voice'&&!s.active)){reply(409,{error:'This pass has nothing left to give'});return}
  if(store.data.sack.length>=500){reply(503,{error:"Santa's sack is full"});return}
  store.data.revoked[p.o+':'+p.p+':'+p.g]=true;
  store.data.sack.push(signPass({v:1,o:p.o,p:p.p,q:p.q,iat:p.iat,g:p.g+1},passSecret));store.save();
  reply(200,{ok:true,...worldState()});return;
 }
 if(path==='/sack/claim'){
  if(limited(10)){reply(429,{error:'Please wait a moment'});return}
  for(let [k,v] of claims)if(now-v>12*3600e3)claims.delete(k);
  if(claims.has(ip)){reply(429,{error:'One gift from the sack per visitor every 12 hours. Leave some for others!'});return}
  let tok=store.data.sack.shift();if(!tok){reply(404,{error:"Santa's sack is empty right now"});return}
  claims.set(ip,now);store.save();let p=pass(tok);
  reply(200,{pass:tok,...(p?passStatus(p):{}),...worldState()});return;
 }
 if(path==='/join'){
  if(limited(20)){reply(429,{error:'Please wait before joining again'});return}
  let mode=['choir','private','direct'].includes(data.mode)?data.mode:'nearby';
  if(mode==='private'&&!/^[a-f0-9]{32}$/.test(data.room||'')){reply(400,{error:'Invalid room code'});return}
  let canCall=false;
  if(mode==='direct'){
   if(data.adult!==true){reply(400,{error:'1:1 calls are for adults only'});return}
   if(data.pass){let p=pass(data.pass);if(!p||p.p!=='frostlight-voice'){reply(400,{error:'This Voice Pass is not valid'});return}let s=passStatus(p);if(!s.active){reply(402,{error:'This Voice Pass has expired'});return}canCall=true}
  }
  if(clients.size>=48||(mode==='choir'&&[...clients.values()].filter(c=>c.mode==='choir').length>=24)){reply(503,{error:'Voice room is full'});return}
  let key=token(),id=token().slice(0,12);
  clients.set(key,{id,mode,room:mode==='private'?data.room:'',x:pos(data.x),z:pos(data.z),seen:now,queue:[],name:cleanName(data.name)||'Visitor '+id.slice(0,4),accept:mode==='direct'&&data.accept!==false,canCall,blocked:new Set(),lastCall:0});
  reply(200,{key,id,canCall});return;
 }
 let key=(req.headers.authorization||'').replace(/^Bearer /,''),me=clients.get(key);
 if(!me){reply(401,{error:'Voice session expired'});return}me.seen=now;
 if(path==='/leave'){clients.delete(key);for(const o of clients.values())endPair(me,o,'left');reply(200,{});return}
 if(path==='/poll'){
  me.x=pos(data.x);me.z=pos(data.z);if(typeof data.accept==='boolean'&&me.mode==='direct')me.accept=data.accept;
  let peers=[...clients.values()].filter(c=>c!==me&&near(me,c)).slice(0,me.mode==='choir'?23:11).map(c=>({id:c.id,x:c.x,z:c.z,name:me.mode==='direct'?c.name:undefined}));
  let out={peers,messages:me.queue.splice(0)};
  if(me.mode==='direct')out.directory=[...clients.values()].filter(c=>c!==me&&c.mode==='direct'&&c.accept&&!c.blocked.has(me.id)&&!me.blocked.has(c.id)).slice(0,40).map(c=>({id:c.id,name:c.name,busy:[...pairs].some(p=>p.split('|').includes(c.id))}));
  reply(200,out);return;
 }
 if(path==='/call'){
  let peer=byId(data.to);
  if(me.mode!=='direct'||!me.canCall){reply(402,{error:'A Voice Pass is needed to start calls'});return}
  if(now-me.lastCall<8000){reply(429,{error:'Please wait a few seconds between call requests'});return}
  if(!peer||peer.mode!=='direct'||!peer.accept||peer.blocked.has(me.id)||peer.queue.length>100){reply(403,{error:'That visitor is not taking calls'});return}
  me.lastCall=now;peer.queue.push({event:'call-request',from:me.id,name:me.name});reply(200,{});return;
 }
 if(path==='/answer'){
  let peer=byId(data.from);if(!peer||peer.mode!=='direct'||!peer.canCall){reply(404,{});return}
  if(data.accept===true){for(const p of [...pairs]){let ids=p.split('|');for(const c of [me,peer])if(ids.includes(c.id)){let o=byId(ids.find(x=>x!==c.id));if(o)endPair(c,o,'new-call');else pairs.delete(p)}}pairs.add(pk(me.id,peer.id));peer.queue.push({event:'call-accepted',from:me.id,name:me.name})}
  else peer.queue.push({event:'call-declined',from:me.id});
  reply(200,{});return;
 }
 if(path==='/hangup'){let peer=byId(data.peer);if(peer)endPair(me,peer,'hangup');reply(200,{});return}
 if(path==='/block'){let peer=byId(data.id);if(peer){me.blocked.add(peer.id);endPair(me,peer,'blocked')}reply(200,{});return}
 if(path==='/signal'){
  let peer=byId(data.to);
  if(!peer||!near(me,peer)||peer.queue.length>100){reply(403,{});return}
  if(!data.signal||typeof data.signal!=='object'){reply(400,{});return}
  peer.queue.push({from:me.id,signal:data.signal});reply(200,{});return;
 }
 reply(404,{});
});
await store.ready;
festival=createRoom(store.data.requests||={});
items=createItems(store.data.items||={},{request:festival.request,clean:cleanName});
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Frostlight world service listening on '+port+(passSecret?'':' (passes disabled: FROSTLIGHT_PASS_SECRET unset)')));
export {PRODUCTS};
