import { CinemetaClient } from './cinemeta.js';
import {
  chooseRandomEpisode,
  episodeDeepLink,
  episodeLabel,
  parseSeriesId,
} from './random-episode.js';

export const manifest = Object.freeze({
  id: 'community.random-episode',
  version: '1.0.0',
  name: 'Random Episode',
  description: 'Adds a stream option that jumps to a random aired episode of an IMDb series.',
  resources: [
    {
      name: 'stream',
      types: ['series'],
      idPrefixes: ['tt'],
    },
  ],
  types: ['series'],
  catalogs: [],
  behaviorHints: {
    configurable: false,
  },
});

export function createStreamHandler({
  client = new CinemetaClient(),
  choose = chooseRandomEpisode,
  logger = console,
  includeSpecials = process.env.INCLUDE_SPECIALS === 'true',
  includeUnaired = process.env.INCLUDE_UNAIRED === 'true',
} = {}) {
  return async function getStreams({ type, id }) {
    const seriesId = type === 'series' ? parseSeriesId(id) : null;
    if (!seriesId) return { streams: [] };

    try {
      const meta = await client.getSeries(seriesId);
      const episode = choose(meta.videos, { includeSpecials, includeUnaired });
      if (!episode) return { streams: [] };

      return {
        streams: [
          {
            name: '🎲 Random Episode',
            title: `${meta.name ?? 'Series'}\n${episodeLabel(episode)}`,
            externalUrl: episodeDeepLink(seriesId, episode.id),
          },
        ],
      };
    } catch (error) {
      logger.error?.(`Could not choose an episode for ${seriesId}: ${error.message}`);
      return { streams: [] };
    }
  };
}
