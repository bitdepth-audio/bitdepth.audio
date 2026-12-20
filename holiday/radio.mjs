// Three hours of stereo festival program. The only publisher is the music workstation.
import {readFile,readdir,writeFile,unlink,rename,mkdir,statfs} from 'node:fs/promises';
import {timingSafeEqual} from 'node:crypto';
export function radio(root,secret){
 const cap=360,match=/^([0-9]{10})\.mp3$/;
 let files=[];
 const ready=mkdir(root,{recursive:true}).then(()=>readdir(root)).then(list=>{files=list.filter(n=>match.test(n)).sort().slice(-cap)});
 let writing=false;
 return async function serve(req,res){
  const name=req.url.slice(8);
  const send=(code,body='')=>{res.writeHead(code);res.end(req.method==='HEAD'?'':body)};
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('X-Content-Type-Options','nosniff');
  try{
   await ready;
   if(name==='list'&&req.method==='GET'){
    res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');return send(200,JSON.stringify(files));
   }
   if(!match.test(name))return send(404);
   const path=root+'/'+name;
   if(req.method==='PUT'){
    const auth=Buffer.from(req.headers.authorization||'');const key=Buffer.from('Bearer '+secret);
    if(!secret||secret.length<32||auth.length!==key.length||!timingSafeEqual(auth,key))return send(403);
    if(writing)return send(409);
    writing=true;
    try{
     if(files.includes(name))return send(200);
     if(files.length>=cap&&name<files[0])return send(410);
     const chunks=[];let size=0;
     for await(const buf of req){size+=buf.length;if(size>550000)return send(413);chunks.push(buf)}
     const data=Buffer.concat(chunks);
     if(size<470000||data.subarray(0,3).toString()!=='ID3')return send(400);
     const fs=await statfs(root);if(fs.bavail*fs.bsize<90_000_000)return send(507);
     await writeFile(path+'.tmp',data);await rename(path+'.tmp',path);
     files.push(name);files.sort();
     while(files.length>cap)await unlink(root+'/'+files.shift());
     return send(201);
    }finally{writing=false}
   }
   if(!['GET','HEAD'].includes(req.method)||!files.includes(name))return send(404);
   const buf=await readFile(path);
   res.setHeader('Content-Type','audio/mpeg');res.setHeader('Cache-Control','public, max-age=86400');res.setHeader('Accept-Ranges','bytes');
   const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
   if(range){
    const a=Number(range[1]),b=range[2]?Math.min(Number(range[2]),buf.length-1):buf.length-1;
    if(a>b)return send(416);
    res.setHeader('Content-Range','bytes '+a+'-'+b+'/'+buf.length);res.setHeader('Content-Length',b-a+1);
    return send(206,buf.subarray(a,b+1))
   }
   res.setHeader('Content-Length',buf.length);return send(200,buf);
  }catch{return send(503)}
 };
}
