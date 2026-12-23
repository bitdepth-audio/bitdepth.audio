import {test} from 'node:test';
import assert from 'node:assert/strict';
import {KINDS,HOMES,REACH,HOME_AFTER,createRides,board,leave,settle,limit,params,parkedFaces,nearestFree,MODELS} from './vehicles.js';
import {rideList} from './map.js';
const fresh=()=>createRides(HOMES.map(s=>({...s,home:{x:s.x,z:s.z,h:s.h},left:0})));
test('hop on the nearest free vehicle in reach, hop off where you are',()=>{
 const st=fresh(),bike=st.spots[0];
 assert.deepEqual(board(st,bike.x+REACH+1,bike.z),{ok:false,reason:'none'},'out of reach');
 const on=board(st,bike.x+1,bike.z);
 assert.equal(on.ok,true);assert.equal(on.spot,bike);assert.equal(st.ride,bike);assert.equal(bike.riding,true);
 assert.equal(on.params.kind,'bike');assert.equal(on.params.cap,KINDS.bike.cap);
 assert.deepEqual(board(st,bike.x,bike.z),{ok:false,reason:'riding'},'one ride at a time');
 assert.equal(nearestFree(st,bike.x,bike.z),null,'the ridden bike is not free');
 const off=leave(st,10,-3,1.2);
 assert.equal(off.ok,true);assert.equal(st.ride,null);assert.equal(bike.riding,false);
 assert.deepEqual([bike.x,bike.z,bike.h],[10,-3,1.2],'parked where you got off');
 assert.equal(leave(st,0,0).ok,false,'nothing to leave on foot');
 assert.equal(board(st,10.5,-3).spot,bike,'and it can be ridden again from there');
});
test('speed caps hold for every vehicle, at any speed and direction',()=>{
 for(const kind of Object.keys(KINDS)){
  const p=params(kind);
  for(const [x,z] of [[40,0],[-30,30],[0,-99],[3,4]]){
   const v=p.limit({x,z}),s=Math.hypot(v.x,v.z);
   assert.ok(s<=p.cap+1e-9,kind+' '+s);
   if(Math.hypot(x,z)<=p.cap)assert.deepEqual(v,{x,z},'slower than the cap is untouched');
   else assert.ok(Math.abs(Math.atan2(v.x,v.z)-Math.atan2(x,z))<1e-9,'direction kept');
  }
  assert.ok(p.cap<=13,'no faster than the sledding hill already allows');
 }
 assert.deepEqual(limit({x:0,z:0},5),{x:0,z:0});
});
test('a vehicle left elsewhere goes home only after a while and out of sight',()=>{
 const st=fresh(),bike=st.spots[0];
 board(st,bike.x,bike.z);leave(st,10,-3);
 assert.equal(settle(st,10,-2,HOME_AFTER+1),false,'not while you stand next to it');
 assert.equal(settle(st,-20,-25,1),true,'away long enough');
 assert.deepEqual([bike.x,bike.z],[bike.home.x,bike.home.z]);
 board(st,bike.x,bike.z);
 assert.equal(settle(st,-20,-25,HOME_AFTER*2),false,'never the one being ridden');
});
test('homes are on walkable ground, off the lake ice and the hill top, and the map lists them',()=>{
 for(const s of HOMES){
  assert.ok(s.x>=-24&&s.x<=47&&s.z>=-30&&s.z<=20,s.id);
  assert.ok(((s.x-36)/9)**2+((s.z+10)/6.5)**2>1,s.id+' on the ice');
  assert.ok(Math.hypot(s.x+15,s.z-13)>=7.5,s.id+' on the hill');
  assert.ok(Math.hypot(s.x,s.z-6)>3,s.id+' on the start point');
 }
 for(const kind of ['bike','sled'])assert.ok(HOMES.some(s=>s.kind===kind),kind);
 const st=fresh();board(st,st.spots[1].x,st.spots[1].z);
 const list=rideList({x:0,z:0},st.spots);
 assert.equal(list.length,HOMES.length-1,'the ridden one is off the map list');
 assert.ok(list.every((s,i)=>!i||s.d>=list[i-1].d),'nearest first');
});
test('parked vehicles are one low-poly mesh that leaves out the ridden one',()=>{
 for(const [k,m] of Object.entries(MODELS))assert.ok(m.length<=80,k+' has '+m.length+' faces');
 const st=fresh(),all=parkedFaces(st).length;
 board(st,st.spots[0].x,st.spots[0].z);
 assert.equal(parkedFaces(st).length,all-MODELS.bike.length);
});
