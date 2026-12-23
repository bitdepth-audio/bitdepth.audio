import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dayKey, nextDayBoundary, dailyFor} from './daily.mjs';

test('daily date key and rollover use the shared UTC boundary', () => {
  const before = new Date('2026-12-23T23:59:59.999Z');
  assert.equal(dayKey(before), '2026-12-23');
  assert.equal(nextDayBoundary(before), Date.parse('2026-12-24T00:00:00.000Z'));
  assert.equal(dayKey(new Date(nextDayBoundary(before))), '2026-12-24');
});


test('daily selection is stable for the date, rotates across dates, and has no duplicates', () => {
  const pool = Array.from({length: 20}, (_, i) => `quest-${i}`);
  const a = dailyFor('2026-12-23', pool);
  assert.deepEqual(dailyFor('2026-12-23', pool), a);
  assert.equal(new Set(a).size, 3);
  assert.notDeepEqual(dailyFor('2026-12-24', pool), a);
});
