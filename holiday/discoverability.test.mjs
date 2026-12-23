import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('Frostlight is described for crawlers and visitors', async () => {
  const html = await read('./index.html');
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const graph = JSON.parse(blocks[0][1])['@graph'];
  const game = graph.find(item => item['@type'] === 'VideoGame');
  const event = graph.find(item => item['@type'] === 'Event');
  assert.ok(game.description && game.image && game.publisher && game.offers);
  assert.equal(game.isAccessibleForFree, true);
  assert.ok(event.startDate && event.endDate && event.eventAttendanceMode && event.location && event.organizer && event.offers);
  assert.match(html, /How to play/);
  assert.match(html, /W, A, S, D/);
});

test('share links from Holiday Wrapped use the campaign URL', async () => {
  const wrapped = await read('./world-stats.js');
  assert.match(wrapped, /utm_source=holiday_wrapped&utm_medium=share&utm_campaign=frostlight_wrapped/);
});
