// Frostlight quests. The catalog is data: one row per quest, so new quests (daily ones too) are rows, not code.
// A quest opens once the quest it follows (after) is done, and its steps go in order. A step is either a place
// to reach (within r of x,z) or a thing to use (interact with one of its kinds, e.g. 'santa'; x,z is where to stand
// to use it, which "Show me" walks to). The state is a
// plain object kept in game.js's save; nothing here touches the DOM, so quests.test.mjs walks it end to end.
export const HALL={x:16,z:-8.8};
const R=2.5,deliver={text:'Bring it to Juno at the music hall',...HALL,r:2.8};
const page=(n,id,place,text,x,z,verse)=>({id:'carol-'+id,line:'carols',after:n>1?CAROLS[n-2]:'carols-juno',title:'Carol page '+n+' · '+place,
 steps:[{text,x,z},deliver],verse});
const CAROLS=['carol-bridge','carol-lighthouse','carol-woods','carol-bells','carol-hut','carol-lake','carol-market','carol-studio'];
export const QUESTS=[
 // The village's first three, once the hard-coded tracker in world.js. event is the id the snowflake wallet rewards.
 {id:'meet-santa',line:'village',title:'Meet Santa',event:'santa',steps:[{text:'Say hello to Santa in the square',use:['santa'],x:-4.6,z:-3.6}]},
 {id:'visit-hall',line:'village',title:'Visit the music hall',event:'hall',steps:[{text:'Step inside the music hall or the studio',use:['hall','studio'],...HALL}]},
 {id:'find-gift',line:'village',title:'Discover a gift',event:'gift',steps:[{text:'Open a wrapped gift in the square',use:['gift'],x:-3,z:-1.6}]},
 // The Lost Carols: Juno's choir lost its pages to the wind. Each page found unlocks a verse of the village carol.
 {id:'carols-juno',line:'carols',giver:'Juno',title:'Juno’s empty songbook',story:'A gust of wind blew the choir’s carol pages all over the village. Juno needs all eight back before the festival.',
  steps:[{text:'Meet Juno at the music hall',...HALL,r:2.8}]},
 page(1,'bridge','The footbridge','Look under the footbridge on the lake path',23,-9.2,'Beneath the bridge the ice is singing, soft as snow on silver strings.'),
 page(2,'lighthouse','The lighthouse','Climb to the lighthouse door by the lake',44,1.6,'The lighthouse keeps a lamp for strangers, gold across the frozen sea.'),
 page(3,'woods','The sledding woods','Search the pines by the sledding hill',-21,12,'In the sledding woods the pine trees hum the oldest winter tune.'),
 page(4,'bells','The bell tower','Check the bell tower in the town square',0,-4.6,'Ring the bells in Frostlight Square, four bright notes to warm the air.'),
 page(5,'hut','The warming hut','Peek behind the warming hut',27,-14.4,'Cocoa steaming by the window, mittens drying by the fire.'),
 page(6,'lake','The frozen lake','Skate out to the middle of the frozen lake',36,-10,'Skaters draw their silver circles under ribbons of the north.'),
 page(7,'market','The market','Look between the market stalls',-10,.6,'Lanterns glow on every doorway, every stall a gift to share.'),
 page(8,'studio','The studio','Find the last page at the studio door',-17,-8.2,'Sing it loud and sing it gently: Frostlight, light the longest night.'),
 {id:'mitten',line:'village',after:'carol-studio',title:'A mitten in the snow',story:'You found a mitten on the footbridge. Its owner is waiting by the warming hut.',steps:[{text:'Look for the lost mitten by the footbridge',x:22,z:-10},{text:'Return the mitten at the warming hut',x:27,z:-14.4}]},
 {id:'lanterns',line:'village',after:'mitten',title:'Lake lanterns',story:'The lake lanterns glow across the ice.',steps:[{text:'Light the lanterns along the frozen lake',x:36,z:-10}]},
 {id:'snowman',line:'village',after:'lanterns',title:'Build a snow friend',story:'A new snow friend waves to everyone in the square.',steps:[{text:'Help build a snowman in the square',x:3,z:-2}]},
 {id:'reindeer',line:'village',after:'snowman',title:'Guide the reindeer home',story:'The reindeer is safely back beside Santa.',steps:[{text:'Meet the lost reindeer in the sledding woods',x:-21,z:12},{text:'Guide it home to Santa in the square',x:-4.6,z:-3.6}]},
 {id:'cocoa',line:'village',after:'reindeer',title:'Cocoa dash',story:'Warm cocoa delivered just in time!',steps:[{text:'Pick up cocoa at the warming hut',x:27,z:-14.4},{text:'Bring cocoa to the music hall',...HALL}]},
 {id:'tree',line:'village',after:'cocoa',title:'Dress the village tree',story:'The tree shines with everyone’s decorations.',steps:[{text:'Decorate the village tree in the square',x:1,z:-5}]},
 {id:'choir-finale',line:'carols',after:'tree',title:'Sing it together',story:'The choir sings the complete village carol beneath the northern lights.',steps:[{text:'Bring the complete songbook to Juno',...HALL}],event:'choir-finale'}];
const BY=Object.fromEntries(QUESTS.map(q=>[q.id,q]));
export const LINES={village:'Village quests',carols:'The Lost Carols'};
export const quest=id=>BY[id]||null;

export const fresh=()=>({done:[],at:{},track:null});
// A save from any version (or none): unknown ids are dropped, a step past the end is ignored.
export function load(saved){
 const s=fresh();if(!saved||typeof saved!=='object')return s;
 s.done=[...new Set((Array.isArray(saved.done)?saved.done:[]).filter(id=>BY[id]))];
 for(const [id,n] of Object.entries(saved.at&&typeof saved.at==='object'?saved.at:{}))if(BY[id]&&!s.done.includes(id)&&Number.isInteger(n)&&n>0&&n<BY[id].steps.length)s.at[id]=n;
 if(BY[saved.track]&&!s.done.includes(saved.track))s.track=saved.track;
 return s;
}
// Two tabs: done quests add up and steps never go back; the newer write picks the tracked quest.
export function merge(stored,mine){
 const a=load(stored),b=load(mine),s={done:[...new Set([...a.done,...b.done])],at:{},track:null};
 for(const id of new Set([...Object.keys(a.at),...Object.keys(b.at)]))if(!s.done.includes(id))s.at[id]=Math.max(a.at[id]|0,b.at[id]|0);
 s.track=[b.track,a.track].find(id=>id&&!s.done.includes(id))||null;
 return s;
}
export const open=s=>QUESTS.filter(q=>!s.done.includes(q.id)&&(!q.after||s.done.includes(q.after)));
export const step=(s,q)=>q&&!s.done.includes(q.id)?q.steps[s.at[q.id]|0]:null;
// The quest the beacon, the mission card and the arrow follow: the player's pick, else the next carol, else any.
export function tracked(s){const o=open(s);return o.find(q=>q.id===s.track)||o.find(q=>q.line==='carols')||o[0]||null}
export const track=(s,id)=>({...s,track:open(s).some(q=>q.id===id)?id:null});
// One thing happened: the player stood at {x,z}, or used {use:kind}. Each open quest moves at most one step, and a
// quest opened by this event waits for the next. news lists what moved: {quest, step, done}.
export function advance(s,ev){
 const next={done:[...s.done],at:{...s.at},track:s.track},news=[];
 for(const q of open(s)){
  const i=s.at[q.id]|0,st=q.steps[i];
  if(!(ev.use!=null?st.use?.includes(ev.use):!st.use&&Math.hypot(ev.x-st.x,ev.z-st.z)<=(st.r||R)))continue;
  if(i+1<q.steps.length)next.at[q.id]=i+1;
  else{delete next.at[q.id];next.done.push(q.id);if(next.track===q.id)next.track=null}
  news.push({quest:q,step:i,done:i+1>=q.steps.length});
 }
 return news.length?{state:next,news}:{state:s,news};
}
// Map goals: every open quest's current step.
export const goals=s=>open(s).map(q=>{const st=step(s,q);return {kind:'quest',id:q.id,label:q.title+' · '+st.text,x:st.x,z:st.z}});
export const verses=s=>QUESTS.filter(q=>q.verse&&s.done.includes(q.id)).map(q=>q.verse);
export function count(s,line){const all=QUESTS.filter(q=>!line||q.line===line);return {done:all.filter(q=>s.done.includes(q.id)).length,total:all.length}}
