import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pointAt,mergeProgress} from './game.js';
const phone = {w: 390, h: 844}, m = {top: 150, side: 44, bottom: 130};
test('the first-move pointer sits over a target that is on screen', () => {
 assert.deepEqual(pointAt({...phone, x: 120, y: 500, d: 6}, m), {on: true, x: 120, y: 500, angle: Math.PI / 2});
});
test('an off-screen target puts the pointer on the edge, inside the margins, aimed at it', () => {
 const left = pointAt({...phone, x: -300, y: 480, d: 6}, m);
 assert.equal(left.on, false);
 assert.equal(left.x, m.side);
 assert.ok(Math.abs(Math.cos(left.angle) + 1) < .05, 'points left');
 const under = pointAt({...phone, x: 195, y: 820, d: 6}, m);
 assert.equal(under.y, phone.h - m.bottom);
 assert.ok(under.angle > 0, 'points down');
 for (const s of [{x: 9999, y: -9999, d: 4}, {x: -50, y: 2000, d: 2}, {x: 195, y: 400, d: -2}, {x: 195, y: 400, d: .5}]) {
  const p = pointAt({...phone, ...s}, m);
  assert.ok(p.x >= m.side - 1e-9 && p.x <= phone.w - m.side + 1e-9 && p.y >= m.top - 1e-9 && p.y <= phone.h - m.bottom + 1e-9, JSON.stringify(s));
 }
});
test('a target behind the camera points down, back toward the player', () => {
 const p = pointAt({...phone, x: 195, y: 300, d: -3}, m);
 assert.equal(p.on, false);
 assert.ok(p.angle > 0 && p.angle < Math.PI);
});
test('progress saved from two tabs never goes backwards', () => {
 const stored = {id: 'first', name: 'A', xp: 120, gifts: 4, goldRuns: 1, ach: ['gift1'], bestLap: 18.5, streak: 6, trail: 'Mint'};
 const mine = {id: 'second', name: 'B', xp: 90, gifts: 7, goldRuns: 4, ach: ['race1'], bestLap: 21, streak: 0, trail: 'Gold'};
 const m = mergeProgress(stored, mine);
 assert.equal(m.id, 'first');
 assert.equal(m.name, 'B');
 assert.equal(m.xp, 120);
 assert.equal(m.gifts, 7);
 assert.equal(m.goldRuns, 5);
 assert.deepEqual(m.ach, ['gift1', 'race1']);
 assert.equal(m.bestLap, 18.5);
 assert.equal(m.streak, 0, 'a broken streak is the newest write');
 assert.equal(mergeProgress(stored, {...mine, bestLap: 17}).bestLap, 17);
 assert.equal(mergeProgress({}, {bestLap: 0}).bestLap, 0);
 assert.deepEqual(mergeProgress(undefined, mine), mine);
});
