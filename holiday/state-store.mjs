// Small durable JSON state: a Cloud Storage object in production (metadata-server credentials),
// a local file in development, memory otherwise. Writes are debounced and serialized.
import {readFile, writeFile, rename} from 'node:fs/promises';
export function createStore({bucket,file,initial}){
 const store={data:structuredClone(initial),ready:null,save};
 let timer=null,writing=Promise.resolve();
 async function gcsToken(){let r=await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',{headers:{'Metadata-Flavor':'Google'}});if(!r.ok)throw Error('metadata token '+r.status);return (await r.json()).access_token}
 async function load(){
  try{
   if(bucket){let r=await fetch(`https://storage.googleapis.com/storage/v1/b/${bucket}/o/frostlight-state.json?alt=media`,{headers:{Authorization:'Bearer '+await gcsToken()}});if(r.status===404)return;if(!r.ok)throw Error('state load '+r.status);Object.assign(store.data,await r.json())}
   else if(file)Object.assign(store.data,JSON.parse(await readFile(file,'utf8')));
  }catch(e){if(e.code!=='ENOENT')console.error('state load failed',e.message);if(bucket)throw e}
 }
 async function write(){
  const json=JSON.stringify(store.data);
  if(bucket){let r=await fetch(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=media&name=frostlight-state.json`,{method:'POST',headers:{Authorization:'Bearer '+await gcsToken(),'Content-Type':'application/json'},body:json});if(!r.ok)throw Error('state save '+r.status)}
  else if(file){await writeFile(file+'.tmp',json);await rename(file+'.tmp',file)}
 }
 function save(){clearTimeout(timer);timer=setTimeout(()=>{writing=writing.then(write).catch(e=>console.error('state save failed',e.message))},300)}
 store.ready=load();
 return store;
}
