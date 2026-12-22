// The Winter Festival's place in the village: the NPC builders, the build clock and the ways in (the festival
// button, #festival, #arcade, the stage signs). The dialog itself, room.js, loads on the first of those, or as
// the button is pressed or hovered, so it stays out of the first load (perf-budget.json).
import {startBuilders} from './builders.js';
const $=id=>document.getElementById(id);
export function mountFestival(world,quiet){
 let room=null;
 const load=()=>room??=import('./room.js?v=1').then(m=>m.festivalRoom(world,quiet));
 const open=name=>load().then(r=>r.open(name)).catch(e=>console.error(e));
 const route=()=>{if(['#festival','#arcade'].includes(location.hash))load().then(r=>r.route()).catch(e=>console.error(e))};
 startBuilders(world);
 const tick=()=>$('worldClock').textContent='Build in '+Math.ceil((30000-Date.now()%30000)/1000)+'s';
 setInterval(tick,1000);tick();
 const button=$('festOpen');button.onclick=()=>open();
 for(const t of ['pointerdown','pointerenter','focus'])button.addEventListener(t,load,{once:true,passive:true});
 addEventListener('hashchange',route);route();
 return {open};
}
