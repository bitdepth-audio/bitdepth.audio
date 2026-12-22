import {test} from 'node:test';
import assert from 'node:assert/strict';
import {footprints, stillness, pickVoice, speaker, tipsSeen} from './guide.js';
const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v))}; };

test('footprints lead from the player to the goal, alternating sides, without the last stretch', () => {
 const p = footprints({x: 0, z: 0}, {x: 0, z: -10});
 assert.ok(p.length >= 5);
 for (const f of p) {
  assert.ok(f.z < -1.6 + 1e-9 && f.z > -10, 'between the player and the goal: ' + f.z);
  assert.ok(Math.abs(Math.abs(f.x) - .3) < 1e-9, 'beside the line');
  assert.ok(Math.abs(Math.abs(f.r) - Math.PI) < 1e-9, 'turned toward the goal');
 }
 for (let i = 1; i < p.length; i++) assert.equal(Math.sign(p[i].x), -Math.sign(p[i - 1].x));
 assert.deepEqual(footprints({x: 0, z: 0}, {x: 1, z: 1}), [], 'none when the goal is close');
});
test('footprints stay put as the player walks, and only the next 15 m show', () => {
 const far = footprints({x: 0, z: 40}, {x: 0, z: 0});
 assert.ok(far.every(f => f.z <= 40 - 1.6 && f.z >= 40 - 15 - 1e-9));
 const a = footprints({x: 0, z: 12}, {x: 0, z: 0}).map(f => f.z), b = footprints({x: 0, z: 11}, {x: 0, z: 0}).map(f => f.z);
 assert.ok(b.every(z => a.some(y => Math.abs(y - z) < 1e-9)), 'the same spots, fewer of them');
});
test('footprints reuse the objects they are given', () => {
 const out = [];
 footprints({x: 0, z: 0}, {x: 0, z: -10}, undefined, out);
 const first = out[0];
 footprints({x: 0, z: 0}, {x: 5, z: -10}, undefined, out);
 assert.equal(out[0], first);
 assert.equal(footprints({x: 0, z: 0}, {x: 0, z: 0}, undefined, out).length, 0);
});
test('standing still nudges after 8 s, at most three times until the player moves', () => {
 const still = stillness(8, 3), at = {x: 1, z: 1};
 let nudges = 0;
 for (let t = 0; t < 60; t += .1) nudges += still(at, .1);
 assert.equal(nudges, 3);
 assert.equal(still({x: 3, z: 1}, .1), false, 'moving resets');
 let first = null;
 for (let t = 0; t < 10 && first === null; t += .1) if (still({x: 3, z: 1}, .1)) first = t;
 assert.ok(Math.abs(first - 8) < .15, 'again after 8 s: ' + first);
});
test('spoken hints use an English voice on the device, never a novelty voice', () => {
 const v = (name, lang, localService = true, d = false) => ({name, lang, localService, default: d});
 assert.equal(pickVoice([v('Whisper', 'en-US'), v('Zarvox', 'en-US'), v('Samantha', 'en-US')]).name, 'Samantha');
 assert.equal(pickVoice([v('Google US English', 'en-US', false), v('Daniel', 'en-GB')]).name, 'Daniel');
 assert.equal(pickVoice([v('Anna', 'de-DE'), v('Bad News', 'en-US')]), null);
 assert.equal(pickVoice([v('Moira', 'en-IE'), v('Karen', 'en-AU', true, true)]).name, 'Karen');
 assert.equal(pickVoice(undefined), null);
});
test('the speaker is off by default and remembers being turned on', () => {
 const store = memory();
 assert.equal(speaker(store).on, false);
 speaker(store).set(true);
 assert.equal(speaker(store).on, true);
 speaker(store).say('nothing happens without speechSynthesis');
});
test('each tip is seen once per device', () => {
 const store = memory(), a = tipsSeen(store);
 assert.equal(a.has('gift'), false);
 a.add('gift');
 assert.equal(tipsSeen(store).has('gift'), true);
 assert.equal(tipsSeen({getItem: () => '{bad json'}).has('gift'), false);
});
