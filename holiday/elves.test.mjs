import test from 'node:test';
import assert from 'node:assert/strict';
import {elfTeam,guideElves} from './elves.js';

test('every courier completes a delivery on the shared village routes',()=>{
 const team=elfTeam();
 assert.equal(new Set(team.map(a=>a.i)).size,32);
 for(let i=0;i<3600;i++)guideElves(team,1/30,{x:0,z:6});
 for(const elf of team){
  assert.ok(elf.deliveries>0);
  assert.ok(Number.isFinite(elf.x+elf.z+elf.yaw));
  assert.ok([0,1].includes(elf.cargo));
 }
});
