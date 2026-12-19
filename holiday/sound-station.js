const world=document.querySelector('.world');
const dialog=document.createElement('dialog');dialog.className='world-stats-dialog sound-station';
dialog.innerHTML='<div class="dialog-head"><h2 id="stationTitle">Town bells</h2><button class="station-close" aria-label="Close sound station">×</button></div><p id="stationDescription"></p><button class="station-play">▶ Play</button><label>Volume <input class="station-volume" type="range" min="0" max="100" value="55"></label><hr><h3>Discover sound</h3><p>Higher notes vibrate faster. Try a low or high bell.</p><button class="low-note">Low bell</button> <button class="high-note">High bell</button><p class="station-feedback" role="status"></p><details><summary>Advanced listening room</summary><label>Brightness <input class="brightness" type="range" min="300" max="16000" value="12000"></label><label>Pan <input class="pan" type="range" min="-100" max="100" value="0"></label></details>';
world.append(dialog);
const q=s=>dialog.querySelector(s),tracks={bells:new Audio('./audio/christmas-bells.wav'),computer:new Audio('./audio/circuit-holiday-mix.mp3')};
let kind='bells',ctx,filter,pan,volume,graph=new Map();
for(let a of Object.values(tracks)){a.loop=true;a.preload='none';a.onpause=()=>{if(a===tracks[kind])q('.station-play').textContent='▶ Play'};a.onplay=()=>{if(a===tracks[kind])q('.station-play').textContent='Ⅱ Pause'}}
function audioGraph(){
 if(!ctx){ctx=new AudioContext();filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=Number(q('.brightness').value);pan=ctx.createStereoPanner();volume=ctx.createGain();volume.gain.value=Number(q('.station-volume').value)/100;filter.connect(pan).connect(volume).connect(ctx.destination)}
 if(!graph.has(kind)){let src=ctx.createMediaElementSource(tracks[kind]);src.connect(filter);graph.set(kind,src)}
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});
}
function note(hz){audioGraph();let t=ctx.currentTime;
 for(let [ratio,amp] of [[1,.12],[2,.035],[2.76,.018]]){
  let o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=hz*ratio;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.9);o.connect(g).connect(volume);o.start(t);o.stop(t+.92);o.onended=()=>{o.disconnect();g.disconnect()};
 }
 q('.station-feedback').textContent=hz+' Hz · '+hz+' vibrations per second.';
}
window.addEventListener('open-sound-station',e=>{
 for(let a of Object.values(tracks))a.pause();kind=e.detail;
 q('#stationTitle').textContent=kind==='bells'?'Town bells':'Headphone computer';
 q('#stationDescription').textContent=kind==='bells'?'Ring the Christmas bells in the village square.':'Listen to the Circuit Jawn holiday mix.';
 q('.station-play').textContent='▶ Play';q('.station-feedback').textContent='';
 if(!dialog.open)dialog.showModal();
});
q('.station-close').onclick=()=>dialog.close();
q('.station-play').onclick=async()=>{try{audioGraph();let a=tracks[kind];if(a.paused){for(let b of Object.values(tracks))if(b!==a)b.pause();await a.play()}else a.pause()}catch{q('.station-feedback').textContent='Audio could not start. Please try again.'}};
q('.low-note').onclick=()=>note(220);q('.high-note').onclick=()=>note(440);
q('.station-volume').oninput=e=>{if(volume)volume.gain.value=Number(e.target.value)/100};
q('.brightness').oninput=e=>{if(filter)filter.frequency.value=Number(e.target.value)};
q('.pan').oninput=e=>{if(pan)pan.pan.value=Number(e.target.value)/100};
