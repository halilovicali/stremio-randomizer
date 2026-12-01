import assert from 'node:assert/strict';
import test from 'node:test';
import { createStreamHandler, manifest } from '../src/addon.js';

test('manifest advertises a series stream resource for IMDb IDs', () => {
  assert.equal(manifest.resources[0].name, 'stream');
  assert.deepEqual(manifest.resources[0].types, ['series']);
  assert.deepEqual(manifest.resources[0].idPrefixes, ['tt']);
});

test('stream handler returns a Random Episode deep link', async () => {
  const client = {
    async getSeries(id) {
      assert.equal(id, 'tt0944947');
      return {
        name: 'Example Show',
        videos: [{ id: 'tt0944947:2:3', season: 2, episode: 3, name: 'Example' }],
      };
    },
  };
  const handler = createStreamHandler({ client, choose: (items) => items[0] });

  const result = await handler({ type: 'series', id: 'tt0944947:1:1' });

  assert.equal(result.streams.length, 1);
  assert.equal(result.streams[0].name, '🎲 Random Episode');
  assert.match(result.streams[0].title, /S02E03/);
  assert.equal(
    result.streams[0].externalUrl,
    'stremio:///detail/series/tt0944947/tt0944947%3A2%3A3',
  );
});

test('stream handler ignores unsupported IDs without calling Cinemeta', async () => {
  const client = { getSeries: () => assert.fail('must not be called') };
  const handler = createStreamHandler({ client });
  assert.deepEqual(await handler({ type: 'movie', id: 'tt123' }), { streams: [] });
  assert.deepEqual(await handler({ type: 'series', id: 'kitsu:1:1' }), { streams: [] });
});

test('stream handler fails quietly so it does not break other stream addons', async () => {
  const messages = [];
  const client = { getSeries: async () => { throw new Error('offline'); } };
  const handler = createStreamHandler({ client, logger: { error: (message) => messages.push(message) } });

  assert.deepEqual(await handler({ type: 'series', id: 'tt123:1:1' }), { streams: [] });
  assert.match(messages[0], /offline/);
});
