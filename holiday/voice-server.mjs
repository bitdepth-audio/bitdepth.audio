// Ephemeral signaling only. Audio travels over WebRTC.
import http from 'node:http';
import {handleBox} from './box-submissions.mjs';
import {randomBytes} from 'node:crypto';
const visitors=new Map(), totals={gifts:0,shares:0};
const clients=new Map(), attempts=new Map(), port=Number(process.env.PORT||8767);
const allowed=new Set((process.env.VOICE_ORIGINS||'https://bitdepth.audio,http://127.0.0.1:8766,http://localhost:8766').split(','));
const token=()=>randomBytes(24).toString('hex');
const near=(a,b)=>a.mode===b.mode&&(a.mode==='private'?a.room===b.room:a.mode==='choir'||Math.hypot(a.x-b.x,a.z-b.z)<=12);
const pos=(v)=>Number.isFinite(v)?Math.max(-100,Math.min(100,v)):0;
function clean(){let now=Date.now();for(let [t,c] of clients)if(now-c.seen>15000)clients.delete(t)}
http.createServer(async(req,res)=>{
 const origin=req.headers.origin;
 if(!allowed.has(origin)){res.writeHead(403).end();return}
 res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
 res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization, X-Media-Consent');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
 if(req.method==='OPTIONS'){res.writeHead(204).end();return}
 const reply=(code,data)=>{res.writeHead(code);res.end(JSON.stringify(data))};
 if(req.method!=='POST'){reply(405,{});return}
 const route=new URL(req.url,'http://localhost').pathname;
 if(await handleBox(req,res,route,reply))return;
 let body='';for await(let chunk of req){body+=chunk;if(body.length>100000){reply(413,{});return}}
 let data;try{data=JSON.parse(body||'{}')}catch{reply(400,{});return}
 if(!data||typeof data!=='object'||Array.isArray(data)){reply(400,{});return}
 clean();let path=new URL(req.url,'http://localhost').pathname;
 if(path==='/world-stats'){
  let now=Date.now();
  for(let [k,v] of visitors)if(now-v.seen>45000)visitors.delete(k);
  let key=(req.headers.authorization||'').replace(/^Bearer /,''),visitor=visitors.get(key);
  if(!visitor){
   if(visitors.size>=5000){reply(503,{error:'World stats are busy'});return}
   key=token();visitor={seen:now,gifts:0,shares:0};visitors.set(key,visitor);
  }
  visitor.seen=now;
  if((data.event==='gifts'||data.event==='shares')&&visitor[data.event]<100){
   visitor[data.event]++;totals[data.event]++;
  }
  reply(200,{key,online:visitors.size,...totals});return;
 }
 if(path==='/join'){
  let ip=req.socket.remoteAddress||'unknown',now=Date.now(),a=attempts.get(ip)||{start:now,count:0};
  if(now-a.start>60000)a={start:now,count:0};a.count++;attempts.set(ip,a);
  if(a.count>20){reply(429,{error:'Please wait before joining again'});return}
  if(attempts.size>1000)for(let [k,v] of attempts)if(now-v.start>60000)attempts.delete(k);
  if(data.mode==='private'&&!/^[a-f0-9]{32}$/.test(data.room||'')){reply(400,{error:'Invalid room code'});return}
  if(clients.size>=48||(data.mode==='choir'&&[...clients.values()].filter(c=>c.mode==='choir').length>=24)){reply(503,{error:'Voice room is full'});return}
  let key=token(),id=token().slice(0,12);
  clients.set(key,{id,mode:data.mode==='choir'?'choir':data.mode==='private'?'private':'nearby',room:data.mode==='private'?data.room:'',x:pos(data.x),z:pos(data.z),seen:Date.now(),queue:[]});
  reply(200,{key,id});return;
 }
 let key=(req.headers.authorization||'').replace(/^Bearer /,''),me=clients.get(key);
 if(!me){reply(401,{error:'Voice session expired'});return}me.seen=Date.now();
 if(path==='/leave'){clients.delete(key);reply(200,{});return}
 if(path==='/poll'){
  me.x=pos(data.x);me.z=pos(data.z);
  let peers=[...clients.values()].filter(c=>c!==me&&near(me,c)).slice(0,me.mode==='choir'?23:11).map(c=>({id:c.id,x:c.x,z:c.z}));
  let messages=me.queue.splice(0);reply(200,{peers,messages});return;
 }
 if(path==='/signal'){
  let peer=[...clients.values()].find(c=>c.id===data.to);
  if(!peer||!near(me,peer)||peer.queue.length>100){reply(403,{});return}
  if(!data.signal||typeof data.signal!=='object'){reply(400,{});return}
  peer.queue.push({from:me.id,signal:data.signal});reply(200,{});return;
 }
 reply(404,{});
}).listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Holiday voice signaling listening on '+port));
