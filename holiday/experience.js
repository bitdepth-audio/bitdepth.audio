const section=document.createElement('section');section.className='experience';section.id='experience';
section.innerHTML='<div><p class="eyebrow">CREATE AN EXPERIENCE</p><h2>Art & sound studio</h2><p>Make a moving sculpture and a live soundtrack for someone special.</p><label>Occasion <select id="occasion"><option>Winter magic</option><option>New baby</option><option>Family celebration</option><option>Art collection</option><option>Record release</option></select></label><label>Gift for <input id="recipient" placeholder="Name or family" maxlength="50"></label><button id="remix">Generate new art</button><button id="listenArt">Play Bloom audio</button><button id="shareArt">Give this gift ↗</button><button id="saveArt">Save artwork</button><button id="giftAgain" hidden>Make a gift for someone else</button><p class="subtle">Gift links include the name you enter and can be opened by anyone with the link.</p><p id="artStatus" role="status"></p><div id="related"></div></div><canvas id="artCanvas" width="640" height="480" aria-label="Rotating three dimensional generative sculpture"></canvas>';
document.querySelector('.dock').after(section);
const $=id=>document.getElementById(id), c=$('artCanvas'), g=c.getContext('2d');
let seed=Math.floor(Math.random()*1000000),angle=0,drag=0,down=false,mode=0;
let params=new URLSearchParams(location.hash.slice(1));if(params.has('seed'))seed=Number(params.get('seed'))||17;
let modes=[...$('occasion').options].map(o=>o.value);if(modes.includes(params.get('occasion')))$('occasion').value=params.get('occasion');
$('recipient').value=params.get('for')||'';
if(params.has('seed')){
 $('giftAgain').hidden=false;$('artStatus').textContent=$('recipient').value?'A gift for '+$('recipient').value:'Someone shared a gift with you.';
 requestAnimationFrame(()=>section.scrollIntoView({block:'start'}));
}
$('giftAgain').onclick=()=>{$('recipient').value='';seed=Math.floor(Math.random()*1000000);updateMusic();$('artStatus').textContent='Create a new gift to pass along.';$('recipient').focus()};
window.holidayExperience=()=>({seed,occasion:$("occasion").value,recipient:$("recipient").value});
function updateMusic(){window.dispatchEvent(new CustomEvent('bloom-scene',{detail:[seed,modes.indexOf($('occasion').value)]}))}
$('occasion').onchange=updateMusic;updateMusic();
function rand(n){let v=Math.sin(n*127.1+seed*311.7)*43758.5453;return v-Math.floor(v)}
function draw(t){mode=modes.indexOf($('occasion').value);let w=c.width,h=c.height;
let bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#102537');bg.addColorStop(1,'#244c4b');g.fillStyle=bg;g.fillRect(0,0,w,h);
for(let i=0;i<100;i++){g.fillStyle='rgba(210,245,230,.5)';g.fillRect(rand(i)*w,rand(i+190)*h,1.5,1.5)}
angle+=.007+drag;drag=0;let faces=[];
function point(a,b){let r=1+.17*Math.sin(a*(3+mode)+b*4+seed)+.08*Math.cos(b*8+a*3);let x=r*Math.cos(b)*Math.cos(a),y=r*Math.sin(b),z=r*Math.cos(b)*Math.sin(a);return [x*Math.cos(angle)-z*Math.sin(angle),y*.94+z*.12,x*Math.sin(angle)+z*Math.cos(angle)]}
function project(p){let d=3.8-p[2];return [w/2+p[0]*390/d,h/2-p[1]*390/d,p[2]]}
for(let i=0;i<40;i++)for(let j=0;j<20;j++){let a=i*Math.PI/20,b=-Math.PI/2+j*Math.PI/20,da=Math.PI/20,db=Math.PI/20;let p=[point(a,b),point(a+da,b),point(a+da,b+db),point(a,b+db)].map(project);faces.push({p,z:p.reduce((v,k)=>v+k[2],0)/4, hue: [164,22,280,190,310][mode]+rand(i*20+j)*25})}
faces.sort((a,b)=>a.z-b.z);for(let f of faces){g.beginPath();g.moveTo(f.p[0][0],f.p[0][1]);for(let p of f.p.slice(1))g.lineTo(p[0],p[1]);g.closePath();g.fillStyle='hsl('+f.hue+' 55% '+(48+f.z*18)+'%)';g.fill();g.strokeStyle='rgba(215,250,230,.24)';g.lineWidth=.6;g.stroke()}
g.fillStyle='#d5e9e6';g.font='14px system-ui';g.fillText('BITDEPTH • '+$('occasion').value.toUpperCase(),22,h-22);let recipient=$('recipient').value.trim();if(recipient){g.font='22px Georgia';g.fillText('For '+recipient,22,36,w-44)}requestAnimationFrame(draw)}
c.onpointerdown=e=>{down=true;c.setPointerCapture(e.pointerId)};c.onpointerup=c.onpointercancel=()=>down=false;c.onpointermove=e=>{if(down)drag+=e.movementX*.012};
$('remix').onclick=()=>{window.dispatchEvent(new CustomEvent('frostlight-activity',{detail:'gifts'}));seed=Math.floor(Math.random()*1000000);updateMusic();$('artStatus').textContent='New sculpture generated.'};
$('listenArt').onclick=()=>document.getElementById('audio').click();
function giftUrl(){
 let u=new URL(location.href);u.search='';u.hash=new URLSearchParams({seed,occasion:$('occasion').value,for:$('recipient').value}).toString();return u.href
}
$('shareArt').onclick=async()=>{let url=giftUrl();
 if(navigator.share){try{await navigator.share({title:'A Frostlight gift',text:'A holiday art and sound gift for you',url});window.dispatchEvent(new CustomEvent('frostlight-activity',{detail:'shares'}));$('artStatus').textContent='Gift shared.';return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(url);window.dispatchEvent(new CustomEvent('frostlight-activity',{detail:'shares'}));$('artStatus').textContent='Gift link copied. Send it to someone you love.'}
 catch{let field=document.createElement('input');field.value=url;field.readOnly=true;$('artStatus').replaceChildren(field);field.select()}
};
$('saveArt').onclick=()=>{c.toBlob(blob=>{if(!blob)return;let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='frostlight-gift.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);$('artStatus').textContent='Artwork saved.'},'image/png')};
window.addEventListener('make-free-gift',e=>{
 window.dispatchEvent(new CustomEvent('frostlight-activity',{detail:'gifts'}));
 let requested=e.detail||'Winter magic';if(modes.includes(requested))$('occasion').value=requested;
 seed=Math.floor(Math.random()*1000000);updateMusic();
 $('artStatus').textContent='Your free gift is ready. Add a name and share it.';
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 section.scrollIntoView({behavior:'smooth',block:'start'});$('recipient').focus({preventScroll:true});
});
requestAnimationFrame(draw);
async function getCatalog(){
 let items=await fetch('./catalog.json').then(r=>r.json());
 try{{let live=await (window.__shopFeed||=fetch('https://shop.bitdepth.audio/products.json?limit=250',{signal:AbortSignal.timeout(5000)}).then(r=>r.ok?r.json():Promise.reject(r.status))), variants=new Map(live.products.flatMap(p=>(p.variants||[]).map(v=>[String(v.id),v])));items=items.filter(p=>variants.get(p.id)?.available!==false).map(p=>variants.has(p.id)?{...p,price:variants.get(p.id).price}:p)}}catch{}
 return items;
}
getCatalog().then(items=>{let root=$('related');for(let type of [...new Set(items.map(p=>p.type))]){let group=document.createElement('details');let heading=document.createElement('summary');heading.textContent=type+' catalog';group.append(heading);for(let p of items.filter(p=>p.type===type)){let a=document.createElement('a');a.href='https://shop.bitdepth.audio/products/'+encodeURIComponent(p.handle);a.textContent=p.name+' · ';a.title=p.description;group.append(a)}root.append(group)}}).catch(()=>{});
