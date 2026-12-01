import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createServer } from '../src/server.js';

test('server exposes the manifest, landing page, health, and CORS', async (context) => {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => server.close());

  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const manifestResponse = await fetch(`${base}/manifest.json`);
  assert.equal(manifestResponse.status, 200);
  assert.equal(manifestResponse.headers.get('access-control-allow-origin'), '*');
  assert.equal((await manifestResponse.json()).id, 'community.random-episode');

  const landingResponse = await fetch(base);
  assert.equal(landingResponse.status, 200);
  assert.match(await landingResponse.text(), /Install in Stremio/);

  const healthResponse = await fetch(`${base}/health`);
  assert.deepEqual(await healthResponse.json(), { status: 'ok' });

  const missingResponse = await fetch(`${base}/missing`);
  assert.equal(missingResponse.status, 404);
});
