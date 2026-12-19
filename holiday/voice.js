const world=document.querySelector('.world');
const ui=document.createElement('details');ui.className='voice-ui';
ui.innerHTML='<summary>🎙 Voice & choirs</summary><p>Join with your microphone. Nearby voice reaches nearby players. Choir mode shares audio with up to 24 players. Private rooms use a shared code. WebRTC can expose your IP to peers and the connection service.</p><label>Room <select id="voiceMode"><option value="nearby">Nearby conversations</option><option value="choir">Shared choir</option><option value="private">Private room</option><option value="direct">1:1 calls (Voice Pass)</option></select></label><div id="directWrap" hidden><label>Your name <input id="directName" maxlength="24" placeholder="Shown to people you call"></label><label><input type="checkbox" id="directAdult"> I am 18 or older</label><label><input type="checkbox" id="directAccept" checked> Let other adults request a call with me</label><p class="voice-note">Every call needs both people to agree. You can decline, hang up or block at any time. Calls are never recorded. Starting calls needs a Voice Pass. Receiving calls is free.</p></div><label id="roomWrap" hidden>Room code <input id="roomCode" placeholder="Enter a shared code"><button id="newRoom" type="button">Create code</button></label><button id="voiceJoin">Join voice</button><button id="voiceMic" hidden>Turn mic on</button><label>Volume <input id="voiceVolume" type="range" min="0" max="100" value="65"></label><p id="voiceStatus" role="status">Microphone off</p><div id="callRequests"></div><div id="voicePeers"></div><div id="directory"></div>';
(world.querySelector('.hud-actions')||world).prepend(ui);
const $=id=>document.getElementById(id);
const base=window.BITDEPTH_VOICE_URL||(location.hostname==='127.0.0.1'||location.hostname==='localhost'?'http://127.0.0.1:8767':null);
if(!base){$('voiceStatus').textContent='Voice hosting is not configured for this site.';}
let key,id,stream,ctx,interval,mode,muted=true,busy=false,pcs=new Map(),position={x:0,z:0};
window.addEventListener('holiday-position',e=>position=e.detail);
$('voiceMode').onchange=()=>{$('roomWrap').hidden=$('voiceMode').value!=='private';$('directWrap').hidden=$('voiceMode').value!=='direct'};
try{$('directName').value=JSON.parse(localStorage.getItem('holiday-name'))||''}catch{}
let canCall=false,names=new Map();
const callToasts=document.createElement('div');callToasts.className='call-toasts';callToasts.setAttribute('aria-live','assertive');world.append(callToasts);
const vbtn=(t,fn)=>{let b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=fn;return b};
function say(t){$('voiceStatus').textContent=t}
function request(m){
 let box=document.createElement('div');box.className='call-request';box.setAttribute('role','alert');
 let p=document.createElement('p');p.textContent=(m.name||'A visitor')+' would like a 1:1 voice call.';box.append(p);
 const done=async(accept)=>{box.remove();try{await call('/answer',{from:m.from,accept})}catch{}if(accept){names.set(m.from,m.name);say('Connecting with '+(m.name||'visitor')+'… your mic is still off until you turn it on.')}};
 box.append(vbtn('Accept',()=>done(true)),vbtn('Decline',()=>done(false)),vbtn('Block',async()=>{box.remove();try{await call('/block',{id:m.from})}catch{}}));
 callToasts.append(box);setTimeout(()=>{if(box.isConnected)done(false)},45000);
}
function directory(list){
 let d=$('directory');d.replaceChildren();if(mode!=='direct')return;
 let h=document.createElement('p');h.className='voice-note';h.textContent=list.length?'Adults taking calls':'Nobody else is taking calls right now.';d.append(h);
 if(!canCall){d.append(vbtn('Get a Voice Pass to start calls',()=>{ui.open=false;window.frostlightPasses?.open('frostlight-voice')}))}
 for(let c of list){let row=document.createElement('div');row.className='dir-row';let n=document.createElement('span');n.textContent=c.name+(c.busy?' · on a call':'');row.append(n);
  let b=vbtn('Call',async()=>{b.disabled=true;try{await call('/call',{to:c.id});say('Calling '+c.name+'… waiting for them to accept.')}catch(e){say(e.message)}setTimeout(()=>b.disabled=false,8000)});b.disabled=!canCall||c.busy;row.append(b,vbtn('Block',async()=>{try{await call('/block',{id:c.id})}catch{}}));d.append(row)}
}
$('newRoom').onclick=()=>{$('roomCode').value=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('')};

async function call(path,data={}){let r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify(data)});if(!r.ok){let b=await r.json().catch(()=>({}));throw Error(b.error||'Voice connection unavailable')}return r.json()}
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
 try{let r=await call('/poll',{...position,...(mode==='direct'?{accept:$('directAccept').checked}:{})}),ids=new Set(r.peers.map(p=>p.id));
  for(let m of r.messages.filter(m=>m.event)){if(m.event==='call-request')request(m);else if(m.event==='call-accepted'){names.set(m.from,m.name);say((m.name||'They')+' accepted. Turn your mic on to talk.')}else if(m.event==='call-declined')say('They are not available right now.');else if(m.event==='call-ended'){say(m.reason==='blocked'?'The call ended.':'The call ended.');drop(m.from)}}
  r.messages=r.messages.filter(m=>!m.event);if(r.directory)directory(r.directory);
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
  r.peers.forEach((item,i)=>{let b=document.createElement('button');b.textContent=(pcs.get(item.id)?.muted?'Unmute ':'Mute ')+(mode==='direct'?(names.get(item.id)||item.name||'caller'):'visitor '+(i+1));b.onclick=()=>{let p=pcs.get(item.id);if(p){p.muted=!p.muted;if(p.muted&&p.gain)p.gain.gain.value=0}};list.append(b);if(mode==='direct')list.append(vbtn('Hang up',async()=>{try{await call('/hangup',{peer:item.id})}catch{}drop(item.id)}),vbtn('Block',async()=>{try{await call('/block',{id:item.id})}catch{}drop(item.id)}))});
  if(mode!=='direct'||r.peers.length)$('voiceStatus').textContent=(mode==='choir'?'Choir':mode==='private'?'Private room':mode==='direct'?'1:1 call':'Nearby')+' · '+r.peers.length+(mode==='direct'?' connected':' other players')+' · mic '+(muted?'off':'on');
 }catch{$('voiceStatus').textContent='Voice connection interrupted.'}finally{busy=false}
}
async function leave(){clearInterval(interval);for(let pid of [...pcs.keys()])drop(pid);if(key)await call('/leave').catch(()=>{});key=null;stream?.getTracks().forEach(t=>t.stop());stream=null;ctx?.close();ctx=null;muted=true;$('voiceJoin').textContent='Join voice';$('voiceMic').hidden=true;$('voiceMode').disabled=false;$('voiceStatus').textContent='Microphone off';$('voicePeers').replaceChildren();$('directory').replaceChildren();$('callRequests').replaceChildren();callToasts.replaceChildren()}
$('voiceJoin').onclick=async()=>{if(key){await leave();return}if(!base){$('voiceStatus').textContent='Voice server is not configured.';return}
 try{mode=$('voiceMode').value;let room=$('roomCode').value.trim().toLowerCase();
 if(mode==='private'&&!/^[a-f0-9]{32}$/.test(room)){$('voiceStatus').textContent='Create or enter a 32 character room code.';return}
 if(mode==='direct'&&!$('directAdult').checked){say('1:1 calls are for adults. Please confirm you are 18 or older.');return}
 stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});stream.getAudioTracks().forEach(t=>t.enabled=false);
 ctx=new AudioContext();await ctx.resume();let extra=mode==='direct'?{name:$('directName').value,adult:true,accept:$('directAccept').checked,pass:window.frostlightPasses?.voice()||undefined}:{};
 let r=await call('/join',{mode,room,...position,...extra});key=r.key;id=r.id;muted=true;canCall=!!r.canCall;
 $('voiceJoin').textContent='Leave voice';$('voiceMic').hidden=false;$('voiceMic').textContent='Turn mic on';$('voiceMode').disabled=true;interval=setInterval(poll,1000);await poll();
 }catch(e){await leave();$('voiceStatus').textContent=e.name==='NotAllowedError'?'Microphone permission was not granted.':(e.message||'Voice server unavailable.')}};
$('voiceMic').onclick=()=>{muted=!muted;stream?.getAudioTracks().forEach(t=>t.enabled=!muted);$('voiceMic').textContent=muted?'Turn mic on':'Mute mic'};
window.addEventListener('pagehide',()=>{if(key)fetch(base+'/leave',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:'{}',keepalive:true}).catch(()=>{})});
