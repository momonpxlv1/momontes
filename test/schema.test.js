import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import { validatePlayerData, arenaRankForRating } from '../behavior_pack/scripts/core/schema.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('default player data is valid', () => {
  const result = normalizePlayerData(createDefaultPlayerData());
  assert.equal(result.ok, true);
  assert.ok(result.data);
});

test('level must be between 1 and 100', () => {
  const low = clone(createDefaultPlayerData());
  low.player.level = 0;
  assert.equal(validatePlayerData(low).ok, false);

  const high = clone(createDefaultPlayerData());
  high.player.level = 101;
  assert.equal(validatePlayerData(high).ok, false);
});

test('stats cannot exceed 100', () => {
  const data = clone(createDefaultPlayerData());
  data.player.stats.str = 101;
  assert.equal(validatePlayerData(data).ok, false);
});

test('duplicate collection entries are rejected', () => {
  const data = clone(createDefaultPlayerData());
  data.race.collection = ['demon', 'demon'];
  data.race.ranks.demon = 'E';
  data.race.mastery.demon = 0;
  assert.equal(validatePlayerData(data).ok, false);
});

test('active race must be collected', () => {
  const data = clone(createDefaultPlayerData());
  data.race.active = 'elf';
  data.race.collection = ['demon'];
  data.race.ranks.demon = 'E';
  data.race.mastery.demon = 0;
  assert.equal(validatePlayerData(data).ok, false);
});

test('missing rank for a collected race is rejected', () => {
  const data = clone(createDefaultPlayerData());
  data.race.collection = ['demon'];
  data.race.mastery.demon = 0;
  assert.equal(validatePlayerData(data).ok, false);
});

test('arena rank must match rating', () => {
  const data = clone(createDefaultPlayerData());
  data.arena.rating = 2350;
  data.arena.rank = 'bronze';
  assert.equal(validatePlayerData(data).ok, false);

  const fixed = clone(data);
  fixed.arena.rank = 'diamond';
  assert.equal(validatePlayerData(fixed).ok, true);
});

test('wanted level is bounded 0..5', () => {
  const data = clone(createDefaultPlayerData());
  data.bounty.wantedLevel = 6;
  assert.equal(validatePlayerData(data).ok, false);
});

test('resources cannot exceed their maximum', () => {
  const data = clone(createDefaultPlayerData());
  data.resources.hp = 999;
  assert.equal(validatePlayerData(data).ok, false);
});

test('normalize clamps resources above max', () => {
  const data = clone(createDefaultPlayerData());
  data.resources.hp = 999;
  data.resources.maxHp = 999;
  const result = normalizePlayerData(data);
  assert.equal(result.ok, true);
  assert.equal(result.data.resources.hp, 20);
  assert.equal(result.data.resources.maxHp, 20);
});

test('arena rank helper boundaries', () => {
  assert.equal(arenaRankForRating(0), 'bronze');
  assert.equal(arenaRankForRating(499), 'bronze');
  assert.equal(arenaRankForRating(500), 'silver');
  assert.equal(arenaRankForRating(3499), 'grandmaster');
  assert.equal(arenaRankForRating(3500), 'mythic');
  assert.equal(arenaRankForRating(-1), null);
});
