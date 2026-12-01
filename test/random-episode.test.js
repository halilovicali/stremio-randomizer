import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chooseRandomEpisode,
  episodeDeepLink,
  episodeLabel,
  groupEpisodesBySeason,
  parseSeriesId,
} from '../src/random-episode.js';

const videos = [
  { id: 'tt1:0:1', season: 0, episode: 1, name: 'Special' },
  { id: 'tt1:1:1', season: 1, episode: 1, name: 'Pilot', released: '2020-01-01' },
  { id: 'tt1:1:2', season: 1, episode: 2, name: 'Second', released: '2020-01-08' },
  { id: 'tt1:2:1', season: 2, episode: 1, name: 'Return', released: '2021-01-01' },
  { id: 'tt1:3:1', season: 3, episode: 1, name: 'Future', released: '2030-01-01' },
];

test('parseSeriesId accepts IMDb series and episode IDs only', () => {
  assert.equal(parseSeriesId('tt0944947'), 'tt0944947');
  assert.equal(parseSeriesId('tt0944947:3:9'), 'tt0944947');
  assert.equal(parseSeriesId('kitsu:123'), null);
  assert.equal(parseSeriesId('tt123:bad'), null);
});

test('groupEpisodesBySeason excludes specials and unaired episodes by default', () => {
  const grouped = groupEpisodesBySeason(videos, { now: new Date('2025-01-01') });
  assert.deepEqual([...grouped.keys()], [1, 2]);
  assert.equal(grouped.get(1).length, 2);
});

test('groupEpisodesBySeason can include specials and unaired episodes', () => {
  const grouped = groupEpisodesBySeason(videos, {
    includeSpecials: true,
    includeUnaired: true,
  });
  assert.deepEqual([...grouped.keys()], [0, 1, 2, 3]);
});

test('chooseRandomEpisode chooses a season, then an episode within it', () => {
  const choices = [1, 0];
  const chosen = chooseRandomEpisode(videos, {
    now: new Date('2025-01-01'),
    rng: (length) => {
      const value = choices.shift();
      assert.ok(value < length);
      return value;
    },
  });

  assert.equal(chosen.id, 'tt1:2:1');
});

test('chooseRandomEpisode returns null when no valid episodes exist', () => {
  assert.equal(chooseRandomEpisode([]), null);
  assert.equal(chooseRandomEpisode([{ id: 'x', season: 0, episode: 1 }]), null);
});

test('episode label and deep link are formatted for Stremio', () => {
  assert.equal(episodeLabel(videos[1]), 'S01E01 · Pilot');
  assert.equal(
    episodeDeepLink('tt0944947', 'tt0944947:3:9'),
    'stremio:///detail/series/tt0944947/tt0944947%3A3%3A9',
  );
});
