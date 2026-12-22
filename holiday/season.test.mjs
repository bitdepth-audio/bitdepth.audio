import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {season,watchSeason,fireworkGain,countdown} from './season.js';
// Local-time dates, so every window is checked in whatever timezone the test runs in.
const at=(m,d,h=0,mi=0,s=0,y=2026)=>new Date(y,m,d,h,mi,s);
test('countdown to Christmas before the finale',()=>{
 const s=season(at(11,22,10));
 assert.equal(s.phase,'advent');assert.equal(s.finale,false);
 assert.equal(s.hud,'🎄 Christmas in 2d 14h');assert.match(s.note,/5 pm on Christmas Eve/);
 assert.equal(season(at(11,24,16,59,59)).finale,false);
 assert.equal(season(at(11,24,16,59,59)).hud,'🎄 Christmas in 7h 0m');
 assert.equal(season(at(11,1)).phase,'advent');assert.equal(season(at(10,30,23)).phase,'off');
});
test('Christmas Eve 5 pm to the end of Christmas Day: hourly sleigh, gift, countdown',()=>{
 const start=season(at(11,24,17));
 assert.equal(start.phase,'finale');assert.equal(start.sleigh,0);assert.match(start.hud,/Christmas in 7h 0m · 🎅 Santa’s sleigh is overhead!/);
 assert.equal(season(at(11,24,17,0,30)).sleigh,.5);
 const between=season(at(11,24,17,1));
 assert.equal(between.sleigh,null);assert.equal(between.nextSleigh,at(11,24,18).getTime());assert.match(between.hud,/Sleigh in 59m 00s/);
 assert.equal(season(at(11,24,23,59,59)).hud,'🎄 Christmas in 0m 01s · 🎅 Sleigh in 0m 01s');
 for(let h=17;h<24;h++)assert.equal(season(at(11,24,h,0,10)).sleigh!==null,true);
 for(let h=0;h<24;h++)assert.equal(season(at(11,25,h,0,10)).sleigh!==null,true);
 const day=season(at(11,25,12,30));
 assert.equal(day.finale,true);assert.equal(day.year,2026);assert.match(day.hud,/^🎄 Merry Christmas · 🎅 Sleigh in 30m/);
 const last=season(at(11,25,23,59,59));
 assert.equal(last.finale,true);assert.equal(last.nextSleigh,null);assert.equal(last.hud,'🎄 Merry Christmas');
});
test('from Dec 26 it is the Winter Festival through New Year, with no Christmas copy',()=>{
 for(let t=at(11,26).getTime();t<at(0,3,0,0,0,2027).getTime();t+=1800000){
  const s=season(new Date(t));
  assert.equal(s.finale,false);assert.equal(s.christmas,false);assert.equal(s.sleigh,null);
  assert.doesNotMatch(s.hud+s.note,/christmas|santa|sleigh|🎄|🎅/i);
 }
 assert.equal(season(at(11,26)).hud,'✦ Winter Festival · New Year in 6d 0h');
 assert.match(season(at(11,31,23,30)).note,/Winter Festival runs through New Year/);
 const ny=season(at(0,1,9,0,0,2027));
 assert.equal(ny.phase,'newyear');assert.equal(ny.year,2026);assert.equal(ny.hud,'✦ Happy New Year');
 assert.equal(season(at(0,2,0,0,0,2027)).phase,'off');assert.equal(season(at(0,2,0,0,0,2027)).hud,'');
});
test('a window starts live on the running clock, without a reload',()=>{
 mock.timers.enable({apis:['Date','setInterval'],now:at(11,24,16,59,58)});
 try{
  const seen=[];
  const stop=watchSeason(s=>{if(s.changed)seen.push([s.phase,new Date().getSeconds()])});
  mock.timers.tick(1000);mock.timers.tick(1000);mock.timers.tick(1000);
  assert.deepEqual(seen,[['advent',58],['finale',0]]);
  mock.timers.setTime(at(11,25,23,59,59).getTime());mock.timers.tick(1000);
  assert.deepEqual(seen.at(-1),['winter',0]);
  stop();
 }finally{mock.timers.reset()}
});
test('fireworks respect mute and volume and stay soft',()=>{
 assert.equal(fireworkGain({muted:true}),0);
 assert.equal(fireworkGain({volume:0}),0);
 assert.equal(fireworkGain({distance:70}),0);assert.ok(fireworkGain({distance:40})>0);
 assert.ok(fireworkGain({volume:1,distance:0})<=.025);
 assert.ok(fireworkGain({volume:.3,distance:0})<fireworkGain({volume:.6,distance:0}));
 assert.ok(fireworkGain({volume:1,distance:30})<fireworkGain({volume:1,distance:5}));
});
test('countdown format',()=>{
 assert.equal(countdown(90061000),'1d 1h');assert.equal(countdown(3660000),'1h 1m');assert.equal(countdown(61000),'1m 01s');
});
