// The game's one local store: IndexedDB behind an in-memory copy, so reads never wait. It opens before the game
// starts (a top-level await, one transaction) and takes in the game's localStorage keys: the old saves, a visit
// without IndexedDB, or the journal a closing page leaves. A change is a function of the stored value; changes
// queue per key and run again inside one readwrite transaction (after 400 ms, at once with `now`), so tabs build
// on each other's writes, and the result reaches other tabs over a BroadcastChannel. Without IndexedDB (or if it
// takes over 1.5 s to open) the keys live in localStorage, else in memory for this page.
const DB='frostlight',OS='kv';
import {createScheduler} from './scheduler.js';
const background=createScheduler();
export const GAME_KEYS=/^frostlight-(progress-v1|snowflakes-v1|look|stars|quality|pea-medals|minigame-(carol|wrap|fishing)|waypoint|run-\d+)$/;
const parse=s=>{try{return JSON.parse(s)}catch{return s}};
const done=tx=>new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=tx.onabort=()=>no(tx.error||Error('abort'))});
const lsKeys=ls=>{const a=[];for(let i=0;i<ls.length;i++)if(GAME_KEYS.test(ls.key(i)))a.push(ls.key(i));return a};
function local(){try{const s=localStorage;s.setItem('frostlight-probe','1');s.removeItem('frostlight-probe');return s}catch{return null}}
function opening(idb,wait){
 return new Promise((ok,no)=>{
  const r=idb.open(DB,1);let late=false;
  const t=setTimeout(()=>{late=true;no()},wait);
  r.onupgradeneeded=()=>r.result.createObjectStore(OS);
  r.onsuccess=()=>{clearTimeout(t);late?r.result.close():ok(r.result)};r.onerror=()=>no();
 });
}
export async function openStore({idb=globalThis.indexedDB,ls=local(),Channel=globalThis.BroadcastChannel,doc=globalThis.document,wait=1500,delay=400}={}){
 const mem=new Map(),subs=new Map(),journal=new Map();
 let queue=new Map(),db=null,timer=0,busy=null,sending=[],seq=0;
 const cancelTimer=()=>{if(typeof timer==='function')timer();else clearTimeout(timer);timer=0};
 try{
  db=await opening(idb,wait);
  // Requests in a transaction finish in order: the keys are in when the values arrive.
  const tx=db.transaction(OS,'readwrite'),os=tx.objectStore(OS),keys=os.getAllKeys(),vals=os.getAll(),moved=ls?lsKeys(ls):[];
  vals.onsuccess=()=>{keys.result.forEach((k,i)=>mem.set(k,vals.result[i]));for(const k of moved){const v=parse(ls.getItem(k));mem.set(k,v);os.put(v,k)}};
  await done(tx);
  for(const k of moved)ls.removeItem(k);
 }catch{db?.close();db=null;mem.clear()}
 const mode=db?'indexeddb':ls?'localstorage':'memory';
 if(!db&&ls)for(const k of lsKeys(ls))mem.set(k,parse(ls.getItem(k)));
 let channel=null;try{channel=new Channel('frostlight-store');channel.unref?.()}catch{}
 // A stored value (another tab's, or our commit) with this tab's still-queued changes on top.
 function settle(k,v){
  const was=JSON.stringify(mem.get(k));for(const f of queue.get(k)||[])v=f(v);mem.set(k,v);
  if(JSON.stringify(v)!==was)for(const f of subs.get(k)||[])try{f(v)}catch(e){console.error(e)}
 }
 if(channel)channel.onmessage=({data})=>{if(typeof data?.key==='string')settle(data.key,data.value)};
 // A commit clears the journal entries written before it began.
 const unjournal=(keys,at)=>{for(const k of keys)if(journal.get(k)<=at){journal.delete(k);ls.removeItem(k)}};
 async function write(){
  if(!queue.size)return;
  const batch=queue,out=new Map(),at=seq;queue=new Map();sending=[...batch.keys()];
  try{
   const tx=db.transaction(OS,'readwrite'),os=tx.objectStore(OS);
   for(const [k,fns] of batch)os.get(k).onsuccess=e=>{let v=e.target.result;for(const f of fns)v=f(v);os.put(v,k);out.set(k,v)};
   await done(tx);unjournal(out.keys(),at);
   for(const [k,v] of out){settle(k,v);channel?.postMessage({key:k,value:v})}
  }catch(e){
   // Back in front of anything queued since, for the next write.
   for(const [k,fns] of queue)batch.set(k,[...(batch.get(k)||[]),...fns]);queue=batch;console.error(e);
  }
  sending=[];
 }
 function flush(){cancelTimer();return busy=(busy||Promise.resolve()).then(write)}
 // A page being hidden or closed may not get another callback (or its transaction), so its values go out in the
 // event itself, unread (they hold every change that reached this tab), and into the journal until a commit.
 function leave(){
  cancelTimer();
  if(!db||!queue.size&&!sending.length)return;
  const keys=new Set([...queue.keys(),...sending]),at=++seq;queue=new Map();
  try{
   for(const k of keys)if(ls){ls.setItem(k,JSON.stringify(mem.get(k)));journal.set(k,at)}
   const tx=db.transaction(OS,'readwrite'),os=tx.objectStore(OS);
   for(const k of keys)os.put(mem.get(k),k);tx.oncomplete=()=>unjournal(keys,at);tx.commit?.();
  }catch{}
 }
 function update(k,fn,{now=false}={}){
  const v=fn(mem.get(k));mem.set(k,v);
  if(db){(queue.get(k)||queue.set(k,[]).get(k)).push(fn);if(now)flush();else timer||=background.schedule(flush,{delay})}
  else if(ls)try{ls.setItem(k,JSON.stringify(v));channel?.postMessage({key:k,value:v})}catch{}
  return v;
 }
 doc?.addEventListener('visibilitychange',()=>{if(doc.hidden)leave()});
 doc?.addEventListener('freeze',leave);
 if(doc)addEventListener('pagehide',leave);
 return {
  mode,update,flush,leave,
  // Copies, so editing a value never edits the store.
  get:(k,def)=>mem.get(k)!=null?JSON.parse(JSON.stringify(mem.get(k))):def,
  set:(k,v,opt)=>update(k,()=>v,opt),
  on(k,f){(subs.get(k)||subs.set(k,new Set()).get(k)).add(f)}
 };
}
export const store=await openStore();
