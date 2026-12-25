import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import {
  awaken,
  canAwaken,
  activateAwakening,
  isAwakeningActive,
  nextAwakeningStage,
  getAwakeningEffects,
} from '../behavior_pack/scripts/systems/race-awakening.js';
import { addRaceToCollection, setActiveRace } from '../behavior_pack/scripts/systems/race-collection.js';
import { addMastery } from '../behavior_pack/scripts/systems/race-mastery.js';
import { addRaceXp, evolve } from '../behavior_pack/scripts/systems/race-evolution.js';

function makePlayer() {
  const data = normalizePlayerData(createDefaultPlayerData()).data;
  addRaceToCollection(data, 'demon');
  setActiveRace(data, 'demon');
  data.player.level = 60;
  // evolve to rank C
  addRaceXp(data, 'demon', 10000);
  evolve(data, 'demon'); // E->D
  addRaceXp(data, 'demon', 10000);
  evolve(data, 'demon'); // D->C
  addMastery(data, 'demon', 600);
  return data;
}

test('nextAwakeningStage ladder', () => {
  assert.equal(nextAwakeningStage('dormant'), 'awakened');
  assert.equal(nextAwakeningStage('awakened'), 'enhanced');
  assert.equal(nextAwakeningStage('enhanced'), 'transcendent');
  assert.equal(nextAwakeningStage('transcendent'), null);
});

test('cannot awaken without trial completion', () => {
  const data = makePlayer();
  const result = canAwaken(data, 'demon', {}, false);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'trial-not-completed');
});

test('cannot awaken non-awakening race', () => {
  const data = makePlayer();
  addRaceToCollection(data, 'human');
  const result = canAwaken(data, 'human', {}, true);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'not-an-awakening-race');
});

test('cannot awaken unowned race', () => {
  const data = makePlayer();
  const result = canAwaken(data, 'angel', {}, true);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'race not owned');
});

test('awaken progresses stage with trial completed', () => {
  const data = makePlayer();
  const result = awaken(data, 'demon', true);
  assert.equal(result.ok, true);
  assert.equal(result.from, 'dormant');
  assert.equal(result.to, 'awakened');
  assert.equal(data.awakening.demon.stage, 'awakened');
  assert.equal(data.awakening.demon.unlocked, true);
});

test('awaken requires sufficient rank', () => {
  const data = makePlayer();
  data.race.ranks.demon = 'E';
  const result = canAwaken(data, 'demon', {}, true);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient-rank');
});

test('awaken requires sufficient mastery', () => {
  const data = makePlayer();
  data.race.mastery.demon = 100;
  const result = canAwaken(data, 'demon', {}, true);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient-mastery');
});

test('activateAwakening requires MP and sets timers', () => {
  const data = makePlayer();
  awaken(data, 'demon', true);
  const now = 1_000_000;
  const result = activateAwakening(data, 'demon', now, 200);
  assert.equal(result.ok, true);
  assert.equal(result.stage, 'awakened');
  assert.equal(isAwakeningActive(data, 'demon', now), true);
  assert.equal(isAwakeningActive(data, 'demon', now + 100000), false);
});

test('activateAwakening fails on cooldown', () => {
  const data = makePlayer();
  awaken(data, 'demon', true);
  const now = 1_000_000;
  activateAwakening(data, 'demon', now, 200);
  const result = activateAwakening(data, 'demon', now + 1000, 200);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'on-cooldown');
});

test('activateAwakening fails with insufficient MP', () => {
  const data = makePlayer();
  awaken(data, 'demon', true);
  const result = activateAwakening(data, 'demon', 1_000_000, 10);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient-mp');
});

test('getAwakeningEffects returns effects for valid stage', () => {
  const effects = getAwakeningEffects('awakened');
  assert.ok(effects);
  assert.equal(effects.mpCost, 100);
  assert.equal(getAwakeningEffects('dormant'), null);
});

test('already transcendent cannot awaken further', () => {
  const data = makePlayer();
  data.awakening.demon = { stage: 'transcendent', unlocked: true, activeUntil: 0, cooldownUntil: 0 };
  const result = canAwaken(data, 'demon', {}, true);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'already-transcendent');
});
