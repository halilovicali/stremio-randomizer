import assert from 'node:assert/strict';
import test from 'node:test';
import { CinemetaClient } from '../src/cinemeta.js';

test('CinemetaClient fetches and caches series metadata', async () => {
  let calls = 0;
  const fetchImpl = async (url) => {
    calls += 1;
    assert.equal(url, 'https://example.test/meta/series/tt123.json');
    return {
      ok: true,
      json: async () => ({ meta: { name: 'Show', videos: [] } }),
    };
  };
  const client = new CinemetaClient({ baseUrl: 'https://example.test/', fetchImpl });

  const first = await client.getSeries('tt123');
  const second = await client.getSeries('tt123');

  assert.equal(first, second);
  assert.equal(calls, 1);
});

test('CinemetaClient rejects unsuccessful and invalid responses', async () => {
  const unsuccessful = new CinemetaClient({
    fetchImpl: async () => ({ ok: false, status: 503 }),
  });
  await assert.rejects(() => unsuccessful.getSeries('tt123'), /HTTP 503/);

  const invalid = new CinemetaClient({
    fetchImpl: async () => ({ ok: true, json: async () => ({ meta: {} }) }),
  });
  await assert.rejects(() => invalid.getSeries('tt123'), /invalid series response/);
});
