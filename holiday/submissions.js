const world=document.querySelector('.world'),d=document.createElement('dialog');d.className='world-stats-dialog';
d.innerHTML='<div class="dialog-head"><h2>Studio submissions</h2><button class="close" aria-label="Close submissions">×</button></div><p>Record your own audio, video or MIDI, or choose a file. Box uploads are optional.</p><label><input type="checkbox" class="consent"> I am 18 or older and everyone recorded agrees to this recording and its upload to the Bitdepth Box folder.</label><p><button class="audio">Record audio</button> <button class="video">Record video</button> <button class="midi">Record MIDI</button> <button class="stop" disabled>Stop</button></p><label>Choose a media file <input class="file" type="file" accept=".wav,.mp3,.m4a,.webm,.mp4,.mid,.midi,.ogg"></label><p><button class="download" disabled>Save a copy</button> <button class="upload" disabled>Upload to Box</button></p><p class="status" role="status"></p>';
world.append(d);const q=s=>d.querySelector(s),say=s=>q('.status').textContent=s;
let recording,stream,midi,events=[],started=0,blob,name,boxReady=false,timer;
const base=window.BITDEPTH_VOICE_URL||(['localhost','127.0.0.1'].includes(location.hostname)?'http://127.0.0.1:8767':'');
function consent(){if(!q('.consent').checked){say('Confirm consent before recording or submitting.');return false}return true}
async function open(){
 d.showModal();boxReady=false;
 if(base)try{let r=await fetch(base+'/submission-status',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});boxReady=(await r.json()).enabled===true}catch{}
 update();say(boxReady?'Box storage is ready.':'Box storage is not configured. You can save a local copy.');
}
function update(){q('.download').disabled=!blob;q('.upload').disabled=!blob||!boxReady;q('.stop').disabled=!recording&&!midi}
function stop(){
 clearTimeout(timer);
 if(recording&&recording.state!=='inactive')recording.stop();
 if(midi){for(let i of midi.inputs.values())i.onmidimessage=null;midi=null;
  let vlq=n=>{let a=[n&127];while(n>>=7)a.unshift((n&127)|128);return a};
  let track=[0,255,81,3,7,161,32],last=0;
  for(let e of events){let tick=Math.round(e.ms*.96);track.push(...vlq(Math.max(0,tick-last)),...e.data);last=tick}
  track.push(0,255,47,0);let n=track.length;
  blob=new Blob([new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255,...track])],{type:'audio/midi'});name='midi-'+Date.now()+'.mid';say('MIDI recording ready.');
 }
 stream?.getTracks().forEach(t=>t.stop());stream=null;update();
}
async function capture(video){
 if(!consent()||recording||midi)return;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true,video});
  recording=new MediaRecorder(stream);let chunks=[];
  recording.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recording.onstop=()=>{let type=recording.mimeType||'video/webm';blob=new Blob(chunks,{type});name=(video?'video-':'audio-')+Date.now()+(type.includes('mp4')?(video?'.mp4':'.m4a'):'.webm');recording=null;update();say('Recording ready to save or upload.')};
  recording.start();timer=setTimeout(stop,120000);update();say('Recording. Press Stop when finished.');
 }catch{stream?.getTracks().forEach(t=>t.stop());recording=null;say('Recording permission was unavailable.');update()}
}
q('.audio').onclick=()=>capture(false);q('.video').onclick=()=>capture(true);
q('.midi').onclick=async()=>{
 if(!consent()||recording||midi)return;
 try{midi=await navigator.requestMIDIAccess({sysex:false});events=[];started=performance.now();
  for(let input of midi.inputs.values())input.onmidimessage=e=>{let b=[...e.data];if(b[0]>=128&&b[0]<240&&events.length<100000)events.push({ms:performance.now()-started,data:b})};
  timer=setTimeout(stop,120000);update();say('Recording MIDI from connected inputs.');}
 catch{midi=null;say('MIDI access was unavailable.')}
};
q('.stop').onclick=stop;q('.close').onclick=()=>d.close();d.addEventListener('close',stop);
q('.file').onchange=e=>{let f=e.target.files[0];if(f){blob=f;name=f.name;update();say('File selected.')}};
q('.download').onclick=()=>{if(!blob)return;let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
q('.upload').onclick=async()=>{if(!consent()||!blob||!boxReady)return;
 try{let r=await fetch(base+'/submit-media?'+new URLSearchParams({name}),{method:'POST',headers:{'X-Media-Consent':'yes','Content-Type':blob.type||'application/octet-stream'},body:blob});if(!r.ok)throw Error();say('Uploaded to Box.')}catch{say('Upload failed. Save a copy or try again.')}
};
const b=document.createElement('button');b.textContent='● Studio submissions';b.className='submission-open';b.onclick=open;(world.querySelector('.hud-actions')||world).append(b);
