import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QUESTS,HALL,fresh,load,merge,open,step,tracked,track,advance,goals,verses,count,quest} from './quests.js';
const reload=s=>load(JSON.parse(JSON.stringify(s)));
const WALK={x0:-24,x1:47,z0:-30,z1:20};

test('the catalog is well formed: unique ids, known predecessors, every step on the walkable map', () => {
 const ids=new Set();
 for(const q of QUESTS){
  assert.ok(!ids.has(q.id),q.id);ids.add(q.id);
  assert.ok(!q.after||QUESTS.findIndex(p=>p.id===q.after)<QUESTS.indexOf(q),q.id+' follows an earlier quest');
  assert.ok(q.title&&q.steps.length,q.id);
  for(const st of q.steps){
   assert.ok(st.text&&st.x>=WALK.x0&&st.x<=WALK.x1&&st.z>=WALK.z0&&st.z<=WALK.z1,q.id+': '+st.text);
   assert.ok(!st.use||st.use.length,q.id);
  }
 }
 assert.equal(count(fresh(),'carols').total,10,'Juno, eight pages and the finale');
 assert.equal(QUESTS.filter(q=>q.verse).length,8);
});

test('a player walks the whole quest state machine, reloading after every step', () => {
 let s=fresh(),log=[];
 const act=ev=>{const r=advance(s,ev);log.push(...r.news);s=reload(r.state);return r.news};
 assert.deepEqual(open(s).map(q=>q.id),['meet-santa','visit-hall','find-gift','carols-juno']);
 assert.equal(tracked(s).id,'carols-juno','the carols lead until the player picks another');
 // Walking past a page before Juno asks for it does nothing.
 assert.deepEqual(act({x:23,z:-9.2}),[]);
 // The village three are used, not walked to.
 for(const [kind,id] of [['santa','meet-santa'],['studio','visit-hall'],['gift','find-gift']]){
  const news=act({use:kind});
  assert.deepEqual(news.map(n=>[n.quest.id,n.done]),[[id,true]],kind);
 }
 assert.deepEqual(act({use:'santa'}),[],'a done quest stays done');
 assert.equal(count(s,'village').done,3);
 // Juno, then each page: find it, bring it to the hall. The next page opens only after a delivery.
 assert.deepEqual(act(HALL).map(n=>n.quest.id),['carols-juno']);
 for(const [n,q] of QUESTS.filter(q=>q.verse).entries()){
  assert.equal(tracked(s).id,q.id);
  const find=step(s,q);
  assert.deepEqual(goals(s).map(g=>g.id),[q.id]);
  assert.equal(goals(s)[0].x,find.x);
  assert.deepEqual(act(HALL),[],'nothing to deliver yet');
  assert.deepEqual(act({x:find.x+1,z:find.z-1}).map(n=>[n.quest.id,n.step,n.done]),[[q.id,0,false]]);
  assert.equal(s.at[q.id],1,'carrying the page survives a reload');
  assert.deepEqual(open(s).map(o=>o.id),[q.id],'the next page waits for this delivery');
  assert.deepEqual(act({x:HALL.x+2,z:HALL.z}).map(n=>[n.quest.id,n.done]),[[q.id,true]]);
  assert.equal(verses(s).length,n+1);
 }
 assert.equal(count(s,'carols').done,9);
 assert.equal(verses(s)[7],quest('carol-studio').verse);
 // The six side quests follow the carol chain in order; their steps use portable place events.
 for(const id of ['mitten','lanterns','snowman','reindeer','cocoa','tree']){
  const q=quest(id);assert.equal(open(s)[0].id,id);
  for(const st of q.steps)assert.equal(act(st).at(-1).quest.id,id);
 }
 assert.equal(open(s)[0].id,'choir-finale');
 assert.equal(act(HALL).at(-1).quest.event,'choir-finale');
 assert.equal(count(s).done,QUESTS.length);
 assert.deepEqual(open(s),[]);assert.equal(tracked(s),null);assert.deepEqual(goals(s),[]);
 assert.equal(log.filter(n=>n.done).length,QUESTS.length,'every quest finished exactly once');
});

test('a tracked quest leads the beacon, and finishing it hands the lead back to the carols', () => {
 let s=track(fresh(),'find-gift');
 assert.equal(tracked(s).id,'find-gift');
 assert.equal(track(s,'carol-lake').track,null,'a locked quest cannot be tracked');
 s=advance(s,{use:'gift'}).state;
 assert.equal(s.track,null);assert.equal(tracked(s).id,'carols-juno');
});

test('bad or old saves start fresh or keep what is valid, never throw', () => {
 for(const bad of [null,undefined,'x',42,[],{done:'meet-santa'},{done:[1,null]},{at:'x'}])assert.deepEqual(load(bad),fresh());
 assert.deepEqual(load({done:['meet-santa','gone','meet-santa'],at:{'carol-bridge':1,'carols-juno':5,'nope':1,'meet-santa':0},track:'nope'}),
  {done:['meet-santa'],at:{'carol-bridge':1},track:null});
});

test('two tabs: done quests add up and a carried page is not lost', () => {
 const a={done:['meet-santa','carols-juno'],at:{'carol-bridge':1},track:'carol-bridge'};
 const b={done:['find-gift'],at:{},track:'visit-hall'};
 assert.deepEqual(merge(a,b),{done:['meet-santa','carols-juno','find-gift'],at:{'carol-bridge':1},track:'visit-hall'});
 assert.deepEqual(merge(undefined,a),load(a));
 assert.deepEqual(merge({done:['carol-bridge']},a).at,{},'a page delivered in the other tab is done');
});
