import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openStore} from './store.js';

// Just enough IndexedDB for store.js: one object store, requests finishing in order, and readwrite transactions
// that run one at a time across every connection, as they do across a browser's tabs.
function fakeIDB({hang=false}={}){
 const data=new Map(),later=f=>setTimeout(f,0);let lock=Promise.resolve(),made=false;
 const connection=()=>({createObjectStore(){},close(){},transaction(){
  const tx={},waiting=[];let open=0,started=false,release;
  const finish=()=>later(()=>{if(!open&&!tx.over){tx.over=true;release();tx.oncomplete?.()}});
  const run=f=>{open++;const r={};const go=()=>{r.result=f();open--;r.onsuccess?.({target:r});finish()};started?later(go):waiting.push(go);return r};
  lock=lock.then(()=>new Promise(ok=>{release=ok;started=true;waiting.forEach(later);if(!waiting.length)finish()}));
  tx.objectStore=()=>({
   get:k=>run(()=>structuredClone(data.get(k))),
   put:(v,k)=>run(()=>{data.set(k,structuredClone(v))}),
   getAll:()=>run(()=>[...data.values()].map(v=>structuredClone(v))),
   getAllKeys:()=>run(()=>[...data.keys()])
  });
  return tx;
 }});
 return {data,open(){const r={};if(!hang)later(()=>{r.result=connection();if(!made){made=true;r.onupgradeneeded?.()}r.onsuccess?.()});return r}};
}
function fakeLocal(init={}){
 const m=new Map(Object.entries(init));
 return {m,get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
}
const quiet={Channel:null,doc:null,delay:5};
const union=add=>s=>[...new Set([...(s||[]),...add])].sort((a,b)=>a-b);

test('the first open moves the game\'s localStorage keys into IndexedDB and leaves the rest', async () => {
 const idb=fakeIDB(),ls=fakeLocal({'frostlight-quality':'low','frostlight-stars':'[1,2]','frostlight-run-2':'340','holiday-name':'"Ana"'});
 const s=await openStore({...quiet,idb,ls});
 assert.equal(s.mode,'indexeddb');
 assert.equal(s.get('frostlight-quality'),'low');
 assert.deepEqual(s.get('frostlight-stars'),[1,2]);
 assert.equal(s.get('frostlight-run-2'),340);
 assert.deepEqual([...ls.m.keys()],['holiday-name']);
 assert.deepEqual(idb.data.get('frostlight-stars'),[1,2]);
 // A later visit reads IndexedDB; a key in localStorage again is newer (a journal, or a page without IndexedDB).
 const again=await openStore({...quiet,idb,ls});
 assert.deepEqual(again.get('frostlight-stars'),[1,2]);
 ls.setItem('frostlight-stars','[1,2,9]');
 const third=await openStore({...quiet,idb,ls});
 assert.deepEqual(third.get('frostlight-stars'),[1,2,9]);
 assert.equal(ls.getItem('frostlight-stars'),null);
});

test('reads are copies, and writes reach IndexedDB in one batch', async () => {
 const idb=fakeIDB(),s=await openStore({...quiet,idb,ls:null});
 s.set('frostlight-look',{coat:'#338c80'});
 const look=s.get('frostlight-look');look.coat='x';
 assert.deepEqual(s.get('frostlight-look'),{coat:'#338c80'});
 assert.equal(idb.data.has('frostlight-look'),false,'debounced');
 await s.flush();
 assert.deepEqual(idb.data.get('frostlight-look'),{coat:'#338c80'});
 assert.equal(s.get('frostlight-waypoint',null),null);

});

test('two tabs writing the same key at once keep both writes', async () => {
 const idb=fakeIDB(),a=await openStore({...quiet,idb,ls:null}),b=await openStore({...quiet,idb,ls:null});
 a.update('frostlight-stars',union([1]));b.update('frostlight-stars',union([2]));
 a.update('frostlight-stars',union([3]));
 await Promise.all([a.flush(),b.flush()]);
 assert.deepEqual(idb.data.get('frostlight-stars'),[1,2,3]);
 assert.deepEqual(b.get('frostlight-stars'),[1,2,3],'the tab that commits last sees both');
});

test('another tab\'s value arrives over the channel, under this tab\'s queued changes', async () => {
 const idb=fakeIDB(),opt={idb,ls:null,doc:null,delay:1000};
 const a=await openStore(opt),b=await openStore(opt);
 const seen=[];b.on('frostlight-stars',v=>seen.push(v));
 b.update('frostlight-stars',union([7]));
 a.update('frostlight-stars',union([4]),{now:true});await a.flush();
 await new Promise(r=>setTimeout(r,20));
 assert.deepEqual(seen,[[4,7]]);
 assert.deepEqual(b.get('frostlight-stars'),[4,7]);
 await b.flush();
 assert.deepEqual(idb.data.get('frostlight-stars'),[4,7]);
});

test('without IndexedDB, or when it never opens, the store uses localStorage, then memory', async () => {
 const ls=fakeLocal({'frostlight-quality':'low'});
 const slow=await openStore({...quiet,idb:fakeIDB({hang:true}),ls,wait:20});
 assert.equal(slow.mode,'localstorage');
 assert.equal(slow.get('frostlight-quality'),'low');
 slow.set('frostlight-stars',[5]);
 assert.equal(ls.getItem('frostlight-stars'),'[5]');
 const none=await openStore({...quiet,idb:null,ls:null});
 assert.equal(none.mode,'memory');
 none.set('frostlight-stars',[6]);
 assert.deepEqual(none.get('frostlight-stars'),[6]);
});

test('leaving writes at once and journals in localStorage until the commit', async () => {
 const idb=fakeIDB(),ls=fakeLocal(),s=await openStore({...quiet,idb,ls,delay:1000});
 s.set('frostlight-waypoint',{x:1,z:2,name:'here'});s.leave();
 assert.equal(ls.getItem('frostlight-waypoint'),'{"x":1,"z":2,"name":"here"}');
 await new Promise(r=>setTimeout(r,20));
 assert.deepEqual(idb.data.get('frostlight-waypoint'),{x:1,z:2,name:'here'});
 assert.equal(ls.getItem('frostlight-waypoint'),null,'the commit clears the journal');
 // A page that closes before its commit: the next open takes the journal.
 const ls2=fakeLocal(),t=await openStore({...quiet,idb:fakeIDB(),ls:ls2,delay:1000});
 t.set('frostlight-stars',[4]);t.leave();
 const next=await openStore({...quiet,idb:fakeIDB(),ls:ls2});
 assert.deepEqual(next.get('frostlight-stars'),[4]);
});
