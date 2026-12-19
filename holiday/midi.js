const root=document.createElement('details');root.className='midi-panel connections';
root.innerHTML='<summary>🎹 Play Bloom with MIDI</summary><p>Connect a MIDI keyboard or use the keys below. MIDI access is optional.</p><label><input type="checkbox" id="sysex"> Allow system exclusive messages</label><p><button id="midiConnect" class="panel-btn">Connect MIDI devices</button></p><label class="field">Input<select id="midiInput"></select></label><label class="field">Output / MIDI thru<select id="midiOutput"></select></label><label class="field">Bloom instrument<select id="instrument"><option value="0">Piano</option><option value="10">Glass bells</option><option value="48">Strings</option><option value="80">Synth</option></select></label><p id="midiStatus" role="status"></p><div id="piano"></div>';
document.querySelector('.world').append(root);
const launch=document.createElement('button');launch.innerHTML='<span aria-hidden="true">🎹</span><span class="lbl"> MIDI</span>';launch.setAttribute('aria-label','MIDI');launch.onclick=()=>{root.open=!root.open};
document.querySelector('.game-controls').append(launch);
const $=id=>document.getElementById(id);let access,input,output;
function send(bytes){let [s,a=0,b=0]=bytes;window.dispatchEvent(new CustomEvent('bloom-midi',{detail:[s,a,b]}))}
function refresh(){
 for(let [id,ports] of [['midiInput',access.inputs],['midiOutput',access.outputs]]){
  let sel=$(id),old=sel.value;sel.replaceChildren(new Option('None',''));
  for(let p of ports.values())if(p.state==='connected')sel.add(new Option(p.name||p.id,p.id));
  if([...sel.options].some(o=>o.value===old))sel.value=old;
 }
 bind();
}
function bind(){if(input)input.onmidimessage=null;input=access?.inputs.get($('midiInput').value);output=access?.outputs.get($('midiOutput').value);
 if(input)input.onmidimessage=e=>{send(e.data);if(output)try{output.send(e.data)}catch{}}}
$('midiConnect').onclick=async()=>{try{window.dispatchEvent(new CustomEvent('bloom-midi',{detail:[192,0,0]}));if(!navigator.requestMIDIAccess)throw Error('Web MIDI is unavailable in this browser. Try Chrome.');access=await navigator.requestMIDIAccess({sysex:$('sysex').checked});access.onstatechange=refresh;refresh();$('midiStatus').textContent='Devices ready. Select an input to play.'}catch(e){$('midiStatus').textContent=e.message}};
$('midiInput').onchange=$('midiOutput').onchange=()=>{bind();send([176,123,0])};
$('instrument').onchange=()=>send([192,Number($('instrument').value),0]);
let piano=$('piano');for(let i=0;i<13;i++){let b=document.createElement('button');b.textContent=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B','C'][i];b.className=[1,3,6,8,10].includes(i)?'black':'';b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);send([144,60+i,100])};b.onpointerup=b.onpointercancel=()=>send([128,60+i,0]);piano.append(b)}
