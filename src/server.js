import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createStreamHandler, manifest } from './addon.js';

const port = Number.parseInt(process.env.PORT ?? '7000', 10);
const host = process.env.HOST ?? '0.0.0.0';
const getStreams = createStreamHandler();

function writeJson(response, status, value, cacheControl = 'no-store') {
  response.writeHead(status, {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'content-type': 'application/json; charset=utf-8',
    'cache-control': cacheControl,
  });
  response.end(JSON.stringify(value));
}

function landingPage(request) {
  const forwardedProto = request.headers['x-forwarded-proto'];
  const protocol = forwardedProto?.split(',')[0].trim() || 'http';
  const authority = request.headers.host || `localhost:${port}`;
  const manifestUrl = `${protocol}://${authority}/manifest.json`;
  const installUrl = manifestUrl.replace(/^https?:/, 'stremio:');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Random Episode for Stremio</title>
  <style>
    :root { color-scheme: dark; font-family: system-ui, sans-serif; background: #11131a; color: #f5f6fa; }
    body { min-height: 100vh; margin: 0; display: grid; place-items: center; }
    main { width: min(38rem, calc(100% - 3rem)); padding: 3rem; border: 1px solid #303442; border-radius: 1.5rem; background: #1a1d27; box-shadow: 0 1.5rem 4rem #0006; }
    h1 { margin-top: 0; font-size: clamp(2rem, 8vw, 3.2rem); line-height: 1; }
    p, li { color: #c8cad3; line-height: 1.6; }
    a.button { display: inline-block; margin: 1rem 0; padding: .9rem 1.2rem; border-radius: .7rem; background: #7c5cff; color: white; text-decoration: none; font-weight: 700; }
    code { overflow-wrap: anywhere; color: #bcaeff; }
  </style>
</head>
<body><main>
  <h1>🎲 Random Episode</h1>
  <p>Add a random episode choice to Stremio's stream list for IMDb-backed series.</p>
  <a class="button" href="${escapeHtml(installUrl)}">Install in Stremio</a>
  <ol>
    <li>Open a series and select any episode.</li>
    <li>Choose <strong>🎲 Random Episode</strong> from the streams.</li>
    <li>Stremio opens a randomly selected aired episode; choose your usual stream.</li>
  </ol>
  <p>Manifest: <code>${escapeHtml(manifestUrl)}</code></p>
</main></body></html>`;
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function createServer() {
  return http.createServer(async (request, response) => {
    if (request.method === 'OPTIONS') {
      response.writeHead(204, {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': 'GET, OPTIONS',
      });
      return response.end();
    }

    const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

    if (request.method === 'GET' && url.pathname === '/') {
      response.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
      });
      return response.end(landingPage(request));
    }

    if (request.method === 'GET' && url.pathname === '/manifest.json') {
      return writeJson(response, 200, manifest, 'public, max-age=3600');
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      return writeJson(response, 200, { status: 'ok' });
    }

    const streamMatch = /^\/stream\/series\/([^/]+)\.json$/.exec(url.pathname);
    if (request.method === 'GET' && streamMatch) {
      let id;
      try {
        id = decodeURIComponent(streamMatch[1]);
      } catch {
        return writeJson(response, 400, { error: 'Invalid video ID' });
      }
      const result = await getStreams({ type: 'series', id });
      return writeJson(response, 200, result);
    }

    return writeJson(response, 404, { error: 'Not found' });
  });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${process.env.PORT}`);
  }

  createServer().listen(port, host, () => {
    console.log(`Random Episode add-on: http://localhost:${port}/manifest.json`);
  });
}
