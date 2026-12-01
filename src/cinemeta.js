const DEFAULT_BASE_URL = 'https://v3-cinemeta.strem.io';
const DEFAULT_TTL_MS = 6 * 60 * 60 * 1000;
const DEFAULT_TIMEOUT_MS = 8_000;

export class CinemetaClient {
  constructor({
    baseUrl = process.env.CINEMETA_BASE_URL || DEFAULT_BASE_URL,
    ttlMs = DEFAULT_TTL_MS,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl = globalThis.fetch,
    now = Date.now,
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.ttlMs = ttlMs;
    this.timeoutMs = timeoutMs;
    this.fetchImpl = fetchImpl;
    this.now = now;
    this.cache = new Map();
  }

  async getSeries(seriesId) {
    const cached = this.cache.get(seriesId);
    if (cached && cached.expiresAt > this.now()) return cached.meta;

    const url = `${this.baseUrl}/meta/series/${encodeURIComponent(seriesId)}.json`;
    const response = await this.fetchImpl(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!response.ok) {
      throw new Error(`Cinemeta returned HTTP ${response.status}`);
    }

    const payload = await response.json();
    if (!payload?.meta || !Array.isArray(payload.meta.videos)) {
      throw new Error('Cinemeta returned an invalid series response');
    }

    this.cache.set(seriesId, {
      meta: payload.meta,
      expiresAt: this.now() + this.ttlMs,
    });

    return payload.meta;
  }
}
