import test from 'node:test';
import assert from 'node:assert/strict';
import {act,makeRound,result,tick,ROUND_SECONDS} from './festival/minigames.mjs';

test('Carol Hero awards accurate and partial hits and ends after twelve notes',()=>{
 const r=makeRound('carol',4);
 for(let i=0;i<12;i++)act(r,(4+i*2)%3);
 assert.deepEqual(result(r),{score:1200,steps:12,misses:0,won:true});
});

test('Gift Wrap Rush requires fold, tape and bow for each of three gifts',()=>{
 const r=makeRound('wrap');
 for(let i=0;i<9;i++)act(r,i%3);
 assert.equal(r.done,true);assert.equal(r.score,1260);assert.equal(result(r).steps,9);
});

test('Ice Fishing ends after four timed reels and records misses',()=>{
 const r=makeRound('fishing');
 act(r,.4);for(let i=0;i<4;i++)act(r,.1);
 assert.deepEqual(result(r),{score:610,steps:4,misses:1,won:true});
});

test('each round has a 45 second end condition',()=>{
 const r=makeRound('carol');tick(r,ROUND_SECONDS);
 assert.equal(result(r).won,false);assert.equal(r.done,true);
});
