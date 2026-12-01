# Random Episode for Stremio

A small, zero-dependency Stremio add-on that adds a **🎲 Random Episode** entry to the stream list for IMDb-backed series.

The picker follows a two-step distribution: it chooses a season uniformly, then chooses an episode uniformly within that season. Specials and unaired episodes are excluded by default.

## How it works

1. Open a series in Stremio and select any episode.
2. Choose **🎲 Random Episode** from the available streams.
3. The add-on asks Cinemeta for the show's episodes and sends Stremio to a random episode.
4. Choose a stream for that episode from your normal stream providers.

Stremio's add-on protocol does not expose an API for injecting a button directly into another add-on's series detail page. A stream entry is the closest native, cross-client integration. The randomizer selects the episode; it does not provide or proxy video content.

## Run locally

Requirements: Node.js 20 or newer.

```sh
npm test
npm start
```

Then install `http://127.0.0.1:7000/manifest.json` in Stremio. For another device to reach the add-on, use the machine's LAN address instead of `127.0.0.1` and allow port 7000 through the firewall.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `7000` | HTTP listen port |
| `HOST` | `0.0.0.0` | HTTP listen address |
| `CINEMETA_BASE_URL` | `https://v3-cinemeta.strem.io` | Metadata provider |
| `INCLUDE_SPECIALS` | `false` | Include season 0 |
| `INCLUDE_UNAIRED` | `false` | Include future episodes |

## Deploy

Build and run the included container:

```sh
docker build -t stremio-random-episode .
docker run --rm -p 7000:7000 stremio-random-episode
```

For remote Stremio clients, host the service at a public HTTPS URL and install `https://your-host.example/manifest.json`. The server respects `X-Forwarded-Proto` when generating the install link behind a reverse proxy.

## Protocol endpoints

- `GET /manifest.json`
- `GET /stream/series/:videoId.json`
- `GET /health`

The service sends permissive CORS headers required by Stremio and disables caching on random stream responses so a new request can produce a new episode.
# stremio-randomizer
# stremio-randomizer
