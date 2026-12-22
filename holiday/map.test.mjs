import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AREA,LANDMARKS,toMap,fromMap,compass,turn,nearest,away,pick,describe} from './map.js';
test('map coordinates round-trip and taps stay on walkable ground',()=>{
 for(const [x,z] of [[0,0],[-24,-30],[47,20],[36,-10]]){let [u,v]=toMap(x,z,300,216),p=fromMap(u,v,300,216);assert.ok(Math.abs(p.x-x)<1e-9&&Math.abs(p.z-z)<1e-9)}
 assert.deepEqual(fromMap(0,0,300,216),{x:-24,z:-30});assert.deepEqual(fromMap(300,216,300,216),{x:47,z:20});
 assert.deepEqual(toMap(AREA.x0,AREA.z1,150,108),[0,108]);
});
test('every landmark is on the map, reachable, and outside its own building',()=>{
 for(const l of LANDMARKS){
  assert.ok(l.x>=-24&&l.x<=47&&l.z>=-30&&l.z<=20,l.name);
  if(l.box)assert.ok(!(l.x>l.box[0]&&l.x<l.box[1]&&l.z>l.box[2]&&l.z<l.box[3]),l.name+' stands inside its box');
 }
 for(const id of ['lake','hill','party','meditate','pray','arcade','market','lodge','hall','studio','hut','lighthouse'])assert.ok(LANDMARKS.some(l=>l.id===id),id);
});
test('directions: north is -z and the arrow turns clockwise from the view',()=>{
 assert.equal(compass(0,-5),'north');assert.equal(compass(5,0),'east');assert.equal(compass(-3,3),'south-west');
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' vs '+b);
 close(turn([0,-1],0,-4),0);close(turn([0,-1],4,0),Math.PI/2);close(turn([0,-1],-4,0),-Math.PI/2);close(Math.abs(turn([0,-1],0,4)),Math.PI);
 close(turn([1,0],0,4),Math.PI/2);
});
test('taps near a landmark snap to it and descriptions read naturally',()=>{
 assert.equal(nearest(35,-9).id,'lake');
 assert.deepEqual(pick(1,-11),{x:0,z:-10.6,name:'Santa’s lodge'});
 assert.equal(pick(-6,4).name,'your waypoint');assert.equal(pick(-10,0).name,'Frostlight Market');
 assert.equal(away({x:0,z:0},{x:0,z:-1}),'here');assert.equal(away({x:0,z:0},{x:10,z:-10}),'14 m north-east');
 const d=describe({player:{x:0,z:-4},found:3,total:32,goals:[{label:'Deliver to Mira',x:0,z:-14}],waypoint:{name:'Frozen Lake',x:36,z:-10}});
 assert.equal(d,'You are near Town square. 3 of 32 star shards found, 29 to go. Deliver to Mira: 10 m north. Waypoint, Frozen Lake: 36 m east.');
});
