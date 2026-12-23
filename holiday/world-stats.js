const world=document.querySelector('.world');
const base=window.BITDEPTH_VOICE_URL||(['localhost','127.0.0.1'].includes(location.hostname)?'http://127.0.0.1:8767':'');
const storageKey='frostlight-wrapped-v1';
let stats={visits:0,gifts:0,shares:0,quests:[]};
try{let saved=JSON.parse(localStorage.getItem(storageKey)||'{}');stats={...stats,...saved,quests:Array.isArray(saved.quests)?saved.quests:[]}}catch{}
const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(stats))}catch{}};
let first=true;try{first=!sessionStorage.getItem('frostlight-visited');sessionStorage.setItem('frostlight-visited','1')}catch{}
if(first){stats.visits++;save()}
const toggle=document.createElement('button');toggle.className='world-stats-toggle';toggle.textContent='✦ Village live';toggle.setAttribute('aria-haspopup','dialog');(world.querySelector('.hud-actions')||world).append(toggle);
const dialog=document.createElement('dialog');dialog.className='world-stats-dialog';
dialog.innerHTML='<div class="dialog-head"><h2>Village live</h2><button class="stats-close" aria-label="Close village live">×</button></div><p class="live-number" aria-live="polite">Live count unavailable</p><p class="stats-note" id="liveTotals">Connect to see village activity.</p><hr><p class="eyebrow">YOUR HOLIDAY WRAPPED</p><canvas width="1080" height="1350" aria-label="Your holiday recap card"></canvas><div class="wrapped-actions"><button class="share-card">Share recap</button><button class="save-card">Save image</button><button class="copy-world">Copy game link</button></div><p class="social-links"><a class="share-x" target="_blank" rel="noopener noreferrer">Share game on X ↗</a> <a class="share-facebook" target="_blank" rel="noopener noreferrer">Share on Facebook ↗</a></p><p class="stats-note card-status" role="status"></p>';
world.append(dialog);
const q=s=>dialog.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d');
const gameUrl='https://bitdepth.audio/holiday/?utm_source=holiday_wrapped&utm_medium=share&utm_campaign=frostlight_wrapped';
q('.share-x').href='https://twitter.com/intent/tweet?'+new URLSearchParams({url:gameUrl,text:'Explore Frostlight Village 🎄'});
q('.share-facebook').href='https://www.facebook.com/sharer/sharer.php?'+new URLSearchParams({u:gameUrl});
function draw(){
 let g=ctx.createLinearGradient(0,0,1080,1350);g.addColorStop(0,'#123a43');g.addColorStop(.6,'#18352f');g.addColorStop(1,'#4c342b');ctx.fillStyle=g;ctx.fillRect(0,0,1080,1350);
 let seed=41;const rand=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
 for(let i=0;i<230;i++){ctx.fillStyle='rgba(255,245,211,'+(.12+rand()*.45)+')';ctx.beginPath();ctx.arc(rand()*1080,rand()*1350,1+rand()*5,0,Math.PI*2);ctx.fill()}
 ctx.strokeStyle='#dcb477';ctx.lineWidth=3;ctx.strokeRect(38,38,1004,1274);
 ctx.textAlign='left';ctx.fillStyle='#efc882';ctx.font='bold 35px sans-serif';ctx.fillText('BITDEPTH  /  FROSTLIGHT VILLAGE',82,110);
 ctx.fillStyle='#fff0cc';ctx.font='bold 94px Georgia';ctx.fillText('Holiday Wrapped',76,250);
 ctx.fillStyle='#c7e1d6';ctx.font='36px sans-serif';ctx.fillText('Your village story',82,315);
 const rows=[['Visits',stats.visits],['Gifts created',stats.gifts],['Shares',stats.shares],['Quests completed',stats.quests.length]];
 rows.forEach(([label,n],i)=>{let y=460+i*190;ctx.fillStyle='#e8c183';ctx.font='bold 90px Georgia';ctx.fillText(String(n),82,y);ctx.fillStyle='#e0eee3';ctx.font='40px sans-serif';ctx.fillText(label,85,y+52)});
 ctx.fillStyle='#efc882';ctx.font='32px sans-serif';ctx.fillText('bitdepth.audio/holiday',82,1242);
}
function blob(){return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))}
function download(b){let url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download='frostlight-holiday-wrapped.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
toggle.onclick=()=>{draw();dialog.showModal()};q('.stats-close').onclick=()=>dialog.close();
q('.save-card').onclick=async()=>{let b=await blob();if(b)download(b)};
q('.share-card').onclick=async()=>{let b=await blob();if(!b)return;let file=new File([b],'frostlight-holiday-wrapped.png',{type:'image/png'});
 if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'My Frostlight Holiday Wrapped'});event('shares');return}catch(e){if(e.name==='AbortError')return}}
 download(b);q('.card-status').textContent='Image saved for sharing.';
};
q('.copy-world').onclick=async()=>{let url=gameUrl;try{await navigator.clipboard.writeText(url);q('.card-status').textContent='Game link copied.'}catch{q('.card-status').textContent=url}};
let key='',busy=false,queue=[];
function event(kind){if(kind==='gifts'||kind==='shares'){stats[kind]++;save();draw();queue.push(kind);if(queue.length>100)queue.shift();poll()}}
window.addEventListener('frostlight-activity',e=>event(e.detail));
window.addEventListener('frostlight-quest',e=>{if(!stats.quests.includes(e.detail)){stats.quests.push(e.detail);save();draw()}});
async function poll(){
 if(!base||busy)return;busy=true;let action=queue.shift();
 try{let r=await fetch(base.replace(/\/$/,'')+'/world-stats',{method:'POST',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify(action?{event:action}:{}),signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw Error();let data=await r.json();key=data.key;window.dispatchEvent(new CustomEvent('frostlight-world',{detail:data}));
 toggle.textContent='✦ Village live · '+data.online;
 q('.live-number').textContent=data.online+(data.online===1?' visitor online':' visitors online');
 q('#liveTotals').textContent=data.gifts+' gifts created · '+data.shares+' shares since the service started. Counts are approximate.';
 }catch{toggle.textContent='✦ Village recap';q('.live-number').textContent='Live count unavailable';q('#liveTotals').textContent='Your personal recap still works on this device.'}
 finally{busy=false;if(queue.length)poll()}
}
draw();poll();setInterval(()=>{if(!document.hidden)poll()},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
