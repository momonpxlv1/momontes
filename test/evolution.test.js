import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import { addRaceXp, canEvolve, evolve, nextRank } from '../behavior_pack/scripts/systems/race-evolution.js';
import { addMastery, hasMastery } from '../behavior_pack/scripts/systems/race-mastery.js';
import { addRaceToCollection, setActiveRace } from '../behavior_pack/scripts/systems/race-collection.js';

function makePlayer() {
  const data = normalizePlayerData(createDefaultPlayerData()).data;
  addRaceToCollection(data, 'demon');
  setActiveRace(data, 'demon');
  data.player.level = 60;
  return data;
}

test('nextRank ladder', () => {
  assert.equal(nextRank('E'), 'D');
  assert.equal(nextRank('D'), 'C');
  assert.equal(nextRank('A'), null);
});

test('cannot evolve without enough race XP', () => {
  const data = makePlayer();
  const result = canEvolve(data, 'demon');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient-race-xp');
});

test('addRaceXp then evolve ranks up and spends XP', () => {
  const data = makePlayer();
  addRaceXp(data, 'demon', 600);
  const result = evolve(data, 'demon');
  assert.equal(result.ok, true);
  assert.equal(result.from, 'E');
  assert.equal(result.to, 'D');
  assert.equal(data.race.ranks.demon, 'D');
  assert.equal(data.race.xp.demon, 100);
});

test('evolve respects player level requirement', () => {
  const data = makePlayer();
  data.player.level = 1;
  addRaceXp(data, 'demon', 10000);
  const result = canEvolve(data, 'demon');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient-player-level');
});

test('max rank cannot evolve further', () => {
  const data = makePlayer();
  data.race.ranks.demon = 'A';
  addRaceXp(data, 'demon', 100000);
  const result = canEvolve(data, 'demon');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'already-max-rank');
});

test('non-evolution race cannot evolve', () => {
  const data = makePlayer();
  addRaceToCollection(data, 'human');
  addRaceXp(data, 'human', 10000);
  const result = canEvolve(data, 'human');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'not-an-evolution-race');
});

test('mastery accumulates and thresholds work', () => {
  const data = makePlayer();
  addMastery(data, 'demon', 300);
  assert.equal(data.race.mastery.demon, 300);
  assert.equal(hasMastery(data, 'demon', 250), true);
  assert.equal(hasMastery(data, 'demon', 500), false);
  assert.equal(addMastery(data, 'unknown', 10).ok, false);
});
