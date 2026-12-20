import test from 'node:test';
import assert from 'node:assert/strict';
import {newRide,advanceRide,startRide,jump,pauseRide,pistes} from './sled.js';

const idle={steer:0,aim:null};
function tick(r,n,input=idle){while(n--)advanceRide(r,input,1/60)}
test('no movement without input, pause freezes the whole run, finish is final',()=>{
 const r=newRide();
 tick(r,90);assert.equal(r.z,0);
 startRide(r);tick(r,120);assert.equal(r.stars,5);
 pauseRide(r);const snapshot=structuredClone(r);tick(r,180);assert.deepEqual(r,snapshot);
 startRide(r);r.items=[];tick(r,4200);assert.equal(r.phase,'finished');
 const score=r.score;tick(r,30);assert.equal(r.score,score);
});
test('jump clears a log, ground collision costs one life and resets the streak',()=>{
 for(const leap of [true,false]){
  const r=newRide();startRide(r);
  r.items=[{z:1,x:0,kind:'star'},{z:4,x:0,kind:'log'}];
  if(leap)jump(r);tick(r,90);
  assert.equal(r.lives,leap?3:2);assert.equal(r.leaps,leap?1:0);
  assert.equal(r.y,0);assert.equal(r.combo,leap?1:0);
 }
});
test('a shortcut gives one boost, a heart restores health, and a crash ends the run',()=>{
 const r=newRide();startRide(r);r.lives=2;
 r.items=['gate','heart','log','log','log'].map((kind,i)=>({kind,z:[1,2,12,45,85][i],x:0}));
 tick(r,18);assert.equal(r.lives,3);assert.ok(r.boost>0);assert.equal(r.bypassed,1);
 tick(r,800);assert.equal(r.phase,'crashed');assert.equal(r.lives,0);
});
test('all three trails can be completed while following stars and jumping',()=>{
 for(const i of pistes.keys()){
  const r=newRide(i);startRide(r);
  for(let j=0;j<4400&&r.phase==='running';j++){
   const next=r.items.find(a=>!a.used&&a.kind==='star');
   const obstacle=r.items.find(a=>!a.used&&['log','frost'].includes(a.kind));
   if(obstacle&&obstacle.z-r.z<4.6&&r.y===0)jump(r);
   tick(r,1,{steer:0,aim:next?.x??0});
  }
  assert.equal(r.phase,'finished');assert.ok(r.stars>=r.course.goal);
 }
});
test('gold, hit counts and pickups remain consistent at different display rates',()=>{
 for(const fps of [20,60,120]){
  const r=newRide();startRide(r);
  r.items=['star','star','star','star','star','frost','heart'].map((kind,i)=>({kind,z:1+i*2,x:0}));
  let ended=0;
  for(let n=0;n<fps*60;n++)advanceRide(r,idle,1/fps,kind=>{if(kind==='end')ended++});
  assert.equal(ended,1);assert.equal(r.hits,1);assert.equal(r.lives,3);
  assert.equal(r.combo,0);assert.equal(r.peak,5);assert.equal(r.stars,5);
  assert.equal(r.phase,'finished');
 }
});
test('steering stays inside the rail and a miss breaks the star streak',()=>{
 const r=newRide();startRide(r);
 r.items=[{kind:'star',x:0,z:1},{kind:'star',x:0,z:9}];
 tick(r,12);assert.equal(r.combo,1);
 tick(r,60,{steer:1,aim:null});assert.equal(r.x,3.65);assert.equal(r.combo,0);
 tick(r,100,{steer:0,aim:-30});assert.equal(r.x,-3.65);
});
