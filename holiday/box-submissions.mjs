import {randomUUID} from 'node:crypto';
const types={'.wav':'audio/wav','.mp3':'audio/mpeg','.m4a':'audio/mp4','.webm':'video/webm','.mp4':'video/mp4','.mid':'audio/midi','.midi':'audio/midi','.ogg':'audio/ogg'};
const enabled=()=>process.env.BOX_SUBMISSIONS_ENABLED==='true'&&!!process.env.BOX_ACCESS_TOKEN&&/^\d+$/.test(process.env.BOX_FOLDER_ID||'');
let inflight=0;
export async function handleBox(req,res,path,reply){
 if(path==='/submission-status'){reply(200,{enabled:enabled()});return true}
 if(path!=='/submit-media')return false;
 if(!enabled()){reply(503,{error:'Box storage is not configured'});return true}
 if(req.method!=='POST'||req.headers['x-media-consent']!=='yes'){reply(400,{error:'Consent required'});return true}
 const url=new URL(req.url,'http://localhost'),name=(url.searchParams.get('name')||'').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100);
 const ext=name.slice(name.lastIndexOf('.')).toLowerCase();
 if(!types[ext]){reply(415,{error:'Unsupported media type'});return true}
 if(inflight>=4){reply(429,{error:'Please try again later'});return true}
 inflight++;
 try{
  let chunks=[],size=0;
  for await(let chunk of req){size+=chunk.length;if(size>25*1024*1024){reply(413,{error:'File exceeds 25 MB'});return true}chunks.push(chunk)}
  if(!size){reply(400,{error:'Empty file'});return true}
  const form=new FormData();
  form.append('attributes',JSON.stringify({name:randomUUID().slice(0,8)+'-'+name,parent:{id:process.env.BOX_FOLDER_ID}}));
  form.append('file',new Blob(chunks,{type:types[ext]}),name);
  const r=await fetch('https://upload.box.com/api/2.0/files/content',{method:'POST',headers:{Authorization:'Bearer '+process.env.BOX_ACCESS_TOKEN},body:form,signal:AbortSignal.timeout(60000)});
  if(!r.ok){reply(502,{error:'Box upload failed'});return true}
  const result=await r.json();reply(200,{uploaded:true,id:result.entries?.[0]?.id});
 }catch{if(!res.headersSent)reply(502,{error:'Upload failed'})}
 finally{inflight--}
 return true;
}
