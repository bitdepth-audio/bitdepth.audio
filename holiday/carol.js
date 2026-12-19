const dlg=document.createElement('dialog');dlg.className='carol-dialog';dlg.innerHTML='<div class="dialog-head"><h2>Christmas Carol Hall</h2><button id="closeCarol">×</button></div><p>Listen, sing along, or join the shared choir in Voice & choirs.</p><label>Choose a carol <select id="carolSelect"><option>Jingle Bells</option><option>Silent Night</option></select></label><div id="lyrics"></div><button class="panel-btn" id="carolPlay">▶ Play carol</button> <button class="panel-btn" id="carolVoice">Open choir controls</button>';
document.body.append(dlg);const $=id=>document.getElementById(id);
const songs={
 'Jingle Bells':{notes:[64,64,64,64,64,64,64,67,60,62,64,65,65,65,65,65,64,64,64,62,62,64,62,67],lyrics:'Jingle bells, jingle bells, jingle all the way! Oh, what fun it is to ride in a one horse open sleigh.'},
 'Silent Night':{notes:[67,69,67,64,67,69,67,64,74,74,71,72,72,67,69,69,72,71,69,67,69,67,64],lyrics:'Silent night, holy night, all is calm, all is bright.'}
};
let timers=[],active=[];
function stop(){for(let t of timers)clearTimeout(t);timers=[];for(let n of active)window.dispatchEvent(new CustomEvent('bloom-midi',{detail:[128,n,0]}));active=[];$('carolPlay').textContent='▶ Play carol'}
function words(){ $('lyrics').textContent=songs[$('carolSelect').value].lyrics }
$('carolSelect').onchange=()=>{stop();words()};words();
$('carolPlay').onclick=()=>{if(timers.length){stop();return}let song=songs[$('carolSelect').value];$('carolPlay').textContent='■ Stop carol';
 song.notes.forEach((n,i)=>{timers.push(setTimeout(()=>{active.push(n);window.dispatchEvent(new CustomEvent('bloom-midi',{detail:[144,n,95]}))},i*390));
 timers.push(setTimeout(()=>{window.dispatchEvent(new CustomEvent('bloom-midi',{detail:[128,n,0]}));active=active.filter(v=>v!==n)},i*390+330))});
 timers.push(setTimeout(stop,song.notes.length*390+100));
};
$('closeCarol').onclick=()=>{stop();dlg.close()};dlg.addEventListener('close',stop);
$('carolVoice').onclick=()=>{stop();dlg.close();let v=document.querySelector('.voice-ui');v.open=true;v.scrollIntoView({block:'nearest'});$('voiceMode').value='choir'};
window.addEventListener('open-carol',()=>{document.querySelector('#panel')?.close();dlg.showModal()});
