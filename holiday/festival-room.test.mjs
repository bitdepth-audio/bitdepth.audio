import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRoom} from './festival-room.mjs';
test('vote changes, round boundaries, and anonymous region expiry',()=>{
 const room=createRoom(),id='a'.repeat(32);
 assert.equal(room({},0).winner,null);
 assert.equal(room({id,round:0,vote:'breaks',region:'Europe'},1).votes.breaks,1);
 assert.equal(room({id,round:0,vote:'riddim'},2).votes.breaks,0);
 const next=room({},30000);assert.equal(next.winner,'riddim');assert.equal(next.places.Europe,1);
 assert.equal(JSON.stringify(next).includes(id),false);
 assert.equal(room({id,round:0,vote:'house'},30001),null);
 assert.equal(room({id,region:'street'},50000),null);
 assert.deepEqual(room({},90005).places,{});
 room({id,region:'Asia'},91000);assert.deepEqual(room({id,region:''},92000).places,{});
});
