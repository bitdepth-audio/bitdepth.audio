const world=document.querySelector('.world');
const ui=document.createElement('details');ui.className='voice-ui';
ui.innerHTML='<summary>🎙 Voice & choirs</summary><p>Join with your microphone. Nearby voice reaches nearby players. Choir mode shares audio with up to 24 players. Private rooms use a shared code. WebRTC can expose your IP to peers and the connection service.</p><label>Room <select id="voiceMode"><option value="nearby">Nearby conversations</option><option value="choir">Shared choir</option><option value="private">Private room</option></select></label><label id="roomWrap" hidden>Room code <input id="roomCode" placeholder="Enter a shared code"><button id="newRoom" type="button">Create code</button></label><button id="voiceJoin">Join voice</button><button id="voiceMic" hidden>Turn mic on</button><label>Volume <input id="voiceVolume" type="range" min="0" max="100" value="65"></label><p id="voiceStatus" role="status">Microphone off</p><div id="voicePeers"></div>';
world.append(ui);
const $=id=>document.getElementById(id);
const base=window.BITDEPTH_VOICE_URL||(location.hostname==='127.0.0.1'||location.hostname==='localhost'?'http://127.0.0.1:8767':null);
if(!base){$('voiceStatus').textContent='Voice hosting is not configured for this site.';}
let key,id,stream,ctx,interval,mode,muted=true,busy=false,pcs=new Map(),position={x:0,z:0};
window.addEventListener('holiday-position',e=>position=e.detail);
$('voiceMode').onchange=()=>{$('roomWrap').hidden=$('voiceMode').value!=='private'};
$('newRoom').onclick=()=>{$('roomCode').value=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('')};

async function call(path,data={}){let r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify(data)});if(!r.ok)throw Error('Voice connection unavailable');return r.json()}
function drop(peer){let p=pcs.get(peer);if(!p)return;p.pc.close();p.source?.disconnect();p.gain?.disconnect();pcs.delete(peer)}
async function signal(to,sig){await call('/signal',{to,signal:sig})}
function peer(pid){
 if(pcs.has(pid))return pcs.get(pid);
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 const p={pc,ice:[],muted:false};pcs.set(pid,p);
 for(let t of stream.getTracks())pc.addTrack(t,stream);
 pc.onicecandidate=e=>{if(e.candidate)signal(pid,{ice:e.candidate.toJSON()}).catch(()=>{})};
 pc.ontrack=e=>{p.source=ctx.createMediaStreamSource(e.streams[0]);p.gain=ctx.createGain();p.pan=ctx.createStereoPanner();p.source.connect(p.pan).connect(p.gain).connect(ctx.destination)};
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed')drop(pid)};
 return p;
}
async function poll(){if(!key||busy)return;busy=true;
 try{let r=await call('/poll',position),ids=new Set(r.peers.map(p=>p.id));
  for(let pid of pcs.keys())if(!ids.has(pid))drop(pid);
  for(let item of r.peers){let exists=pcs.has(item.id),p=peer(item.id);
   if(!exists&&id<item.id){await p.pc.setLocalDescription(await p.pc.createOffer());await signal(item.id,{sdp:p.pc.localDescription.toJSON()})}
   if(p.gain){let d=Math.hypot(item.x-position.x,item.z-position.z),v=Number($('voiceVolume').value)/100;
    p.gain.gain.value=p.muted?0:v*(mode!=='nearby'?1:Math.max(0,1-d/12));p.pan.pan.value=mode!=='nearby'?0:Math.max(-1,Math.min(1,(item.x-position.x)/12));}
  }
  for(let m of r.messages){if(!ids.has(m.from))continue;let p=peer(m.from);
   if(m.signal.sdp){await p.pc.setRemoteDescription(m.signal.sdp);for(let ice of p.ice.splice(0))await p.pc.addIceCandidate(ice);
    if(m.signal.sdp.type==='offer'){await p.pc.setLocalDescription(await p.pc.createAnswer());await signal(m.from,{sdp:p.pc.localDescription.toJSON()})}}
   if(m.signal.ice){if(p.pc.remoteDescription)await p.pc.addIceCandidate(m.signal.ice);else p.ice.push(m.signal.ice)}
  }
  let list=$('voicePeers');list.replaceChildren();
  r.peers.forEach((item,i)=>{let b=document.createElement('button');b.textContent=(pcs.get(item.id)?.muted?'Unmute ':'Mute ')+'visitor '+(i+1);b.onclick=()=>{let p=pcs.get(item.id);if(p){p.muted=!p.muted;if(p.muted&&p.gain)p.gain.gain.value=0}};list.append(b)});
  $('voiceStatus').textContent=(mode==='choir'?'Choir':mode==='private'?'Private room':'Nearby')+' · '+r.peers.length+' other players · mic '+(muted?'off':'on');
 }catch{$('voiceStatus').textContent='Voice connection interrupted.'}finally{busy=false}
}
async function leave(){clearInterval(interval);for(let pid of [...pcs.keys()])drop(pid);if(key)await call('/leave').catch(()=>{});key=null;stream?.getTracks().forEach(t=>t.stop());stream=null;ctx?.close();ctx=null;muted=true;$('voiceJoin').textContent='Join voice';$('voiceMic').hidden=true;$('voiceMode').disabled=false;$('voiceStatus').textContent='Microphone off';$('voicePeers').replaceChildren()}
$('voiceJoin').onclick=async()=>{if(key){await leave();return}if(!base){$('voiceStatus').textContent='Voice server is not configured.';return}
 try{mode=$('voiceMode').value;let room=$('roomCode').value.trim().toLowerCase();
 if(mode==='private'&&!/^[a-f0-9]{32}$/.test(room)){$('voiceStatus').textContent='Create or enter a 32 character room code.';return}
 stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});stream.getAudioTracks().forEach(t=>t.enabled=false);
 ctx=new AudioContext();await ctx.resume();let r=await call('/join',{mode,room,...position});key=r.key;id=r.id;muted=true;
 $('voiceJoin').textContent='Leave voice';$('voiceMic').hidden=false;$('voiceMic').textContent='Turn mic on';$('voiceMode').disabled=true;interval=setInterval(poll,1000);await poll();
 }catch(e){await leave();$('voiceStatus').textContent='Microphone permission or voice server unavailable.'}};
$('voiceMic').onclick=()=>{muted=!muted;stream?.getAudioTracks().forEach(t=>t.enabled=!muted);$('voiceMic').textContent=muted?'Turn mic on':'Mute mic'};
window.addEventListener('pagehide',()=>{if(key)fetch(base+'/leave',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:'{}',keepalive:true}).catch(()=>{})});
