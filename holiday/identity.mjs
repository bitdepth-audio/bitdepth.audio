// Optional device badge. This service never accepts a document upload or a client-supplied result.
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';

const originLive='https://bitdepth.audio';
const stripe='https://api.stripe.com/v1/identity/verification_sessions';
const states=new Set(['requires_input','processing','verified','canceled']);
const offline={status:'unavailable'};
const digest=value=>createHash('sha256').update(value).digest('hex');

export function badgeService(env=process.env,send=fetch){
 const mode=env.STRIPE_IDENTITY_MODE;
 const key=env.STRIPE_IDENTITY_KEY||'';
 const limit=Number(env.STRIPE_IDENTITY_SESSION_LIMIT);
 const file=env.STRIPE_IDENTITY_DB;
 const live=mode==='live';
 const configured=(live||mode==='test')&&key.startsWith('rk_'+mode+'_')&&
   Number.isSafeInteger(limit)&&limit>0&&file&&(!live||file.startsWith('/data/'));
 if(!configured)return async()=>offline;

 // Single-machine volume. Reserve before making a network request. Even a timeout
 // or process restart cannot create more than the configured number of sessions.
 const db=new DatabaseSync(file);
 db.exec('CREATE TABLE IF NOT EXISTS badges (owner TEXT PRIMARY KEY, mode TEXT NOT NULL, session TEXT UNIQUE, reserved INTEGER NOT NULL)');
 const count=db.prepare('SELECT COUNT(*) AS n FROM badges WHERE mode=?');
 const read=db.prepare('SELECT session,reserved FROM badges WHERE owner=? AND mode=?');
 const reserve=db.prepare('INSERT INTO badges(owner,mode,reserved) VALUES (?,?,?)');
 const bind=db.prepare('UPDATE badges SET session=? WHERE owner=? AND mode=?');
 const tasks=new Set();

 async function getSession(owner,record,origin){
  const headers={Authorization:'Bearer '+key};
  let url=stripe,body;
  if(record.session)url+='/'+encodeURIComponent(record.session);
  else{
   if(Date.now()-record.reserved>23*3600*1000)throw Error('Reservation expired');
   headers['Idempotency-Key']='village-'+owner;
   body=new URLSearchParams({type:'document',return_url:origin+'/holiday/#badge',
    'options[document][require_matching_selfie]':'false'});
  }
  const res=await send(url,{method:body?'POST':'GET',headers,body,redirect:'error',signal:AbortSignal.timeout(9000)});
  if(!res.ok)throw Error('Stripe unavailable');
  const data=await res.json();
  if(!/^vs_[a-zA-Z0-9_]+$/.test(data.id)||data.livemode!==live||
    (record.session&&record.session!==data.id)||!states.has(data.status))throw Error('Unexpected session');
  if(!record.session)bind.run(data.id,owner,mode);
  return data;
 }
 return async function verify({operation,auth,origin,data}){
  if(live?origin!==originLive:!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))return offline;
  if(!/^Bearer [a-f0-9]{64}$/.test(auth)||!['start','status'].includes(operation))return offline;
  const start=operation==='start';
  if(start&&(data.adult!==true||data.consent!==true))return offline;
  const owner=digest(mode+'|'+origin+'|'+auth);
  if(tasks.has(owner))return offline;
  tasks.add(owner);
  try{
   let record=read.get(owner,mode);
   if(!record){
    if(count.get(mode).n>=limit)return offline;
    if(!start)return {mode,status:'available'};
    reserve.run(owner,mode,Date.now());
    record=read.get(owner,mode);
   }
   if(!record.session&&!start)return {mode,status:'available'};
   const session=await getSession(owner,record,origin);
   const result={mode,status:session.redaction?'redacted':session.status};
   if(start&&result.status==='requires_input'){
    const u=new URL(session.url);
    if(u.origin!=='https://verify.stripe.com'||u.username||u.password)return offline;
    result.url=u.href;
   }
   return result;
  }catch{return offline}
  finally{tasks.delete(owner)}
 };
}
