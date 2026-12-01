import { randomInt } from 'node:crypto';

const IMDB_SERIES_ID = /^(tt\d+)(?::\d+:\d+)?$/;

/**
 * Extract the parent IMDb series ID from Stremio's usual episode ID format:
 * tt1234567:season:episode.
 */
export function parseSeriesId(videoId) {
  if (typeof videoId !== 'string') return null;
  return IMDB_SERIES_ID.exec(videoId)?.[1] ?? null;
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function hasAired(video, now) {
  if (!video.released) return true;
  const releasedAt = Date.parse(video.released);
  return Number.isNaN(releasedAt) || releasedAt <= now.getTime();
}

/**
 * Group valid episodes by season. Specials (season 0) and unaired episodes are
 * excluded by default because they frequently have no playable streams.
 */
export function groupEpisodesBySeason(
  videos,
  { includeSpecials = false, includeUnaired = false, now = new Date() } = {},
) {
  const seasons = new Map();

  for (const video of Array.isArray(videos) ? videos : []) {
    if (!video || typeof video.id !== 'string') continue;
    if (!Number.isInteger(video.season) || !isPositiveInteger(video.episode)) continue;
    if (video.season < 0 || (!includeSpecials && video.season === 0)) continue;
    if (!includeUnaired && !hasAired(video, now)) continue;

    const episodes = seasons.get(video.season) ?? [];
    episodes.push(video);
    seasons.set(video.season, episodes);
  }

  return seasons;
}

/**
 * Pick a season first, then an episode in that season. This deliberately gives
 * every season equal weight, matching the product requirement (rather than
 * giving longer seasons a greater chance).
 */
export function chooseRandomEpisode(videos, options = {}) {
  const { rng = randomInt, ...groupOptions } = options;
  const seasons = [...groupEpisodesBySeason(videos, groupOptions).values()];
  if (seasons.length === 0) return null;

  const season = seasons[rng(seasons.length)];
  return season[rng(season.length)];
}

export function episodeLabel(video) {
  const season = String(video.season).padStart(2, '0');
  const episode = String(video.episode).padStart(2, '0');
  return `S${season}E${episode}${video.name ? ` · ${video.name}` : ''}`;
}

export function episodeDeepLink(seriesId, videoId) {
  return `stremio:///detail/series/${encodeURIComponent(seriesId)}/${encodeURIComponent(videoId)}`;
}
