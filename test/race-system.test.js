import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import { activateProtection, isProtected } from '../behavior_pack/scripts/systems/race-protection.js';
import { addRaceToCollection, hasRace, listRaces, setActiveRace } from '../behavior_pack/scripts/systems/race-collection.js';
import {
  canStealRace,
  performRaceSteal,
  STEAL_COOLDOWN,
  TARGET_COOLDOWN,
} from '../behavior_pack/scripts/systems/race-stealer.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function makePlayer(activeRace = 'demon') {
  const data = normalizePlayerData(createDefaultPlayerData()).data;
  addRaceToCollection(data, 'human');
  addRaceToCollection(data, activeRace);
  setActiveRace(data, activeRace);
  return data;
}

test('addRaceToCollection is idempotent and sets rank E', () => {
  const data = normalizePlayerData(createDefaultPlayerData()).data;
  assert.equal(addRaceToCollection(data, 'demon').added, true);
  assert.equal(hasRace(data, 'demon'), true);
  assert.equal(data.race.ranks.demon, 'E');
  assert.equal(data.race.mastery.demon, 0);
  assert.equal(data.awakening.demon.stage, 'dormant');
  assert.equal(addRaceToCollection(data, 'demon').added, false);
});

test('setActiveRace requires ownership', () => {
  const data = normalizePlayerData(createDefaultPlayerData()).data;
  assert.equal(setActiveRace(data, 'demon').ok, false);
  addRaceToCollection(data, 'demon');
  assert.equal(setActiveRace(data, 'demon').ok, true);
  assert.equal(data.race.active, 'demon');
});

test('protection activates and blocks stealing', () => {
  const now = 1_000_000;
  const victim = makePlayer('demon');
  activateProtection(victim, now);
  assert.equal(isProtected(victim, now), true);

  const attacker = makePlayer('human');
  // human has no steal cooldown issues; victim protected
  const result = canStealRace({ attacker, victim, victimId: 'v1', now, isArena: false });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'protected');
});

test('race steal is blocked in arena', () => {
  const now = 1_000_000;
  const attacker = makePlayer('human');
  const victim = makePlayer('demon');
  const result = canStealRace({ attacker, victim, victimId: 'v1', now, isArena: true });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'arena-no-steal');
});

test('successful steal adds race at rank E', () => {
  const now = 1_000_000;
  const attacker = makePlayer('human');
  const victim = makePlayer('demon');
  const result = performRaceSteal(attacker, victim, 'v1', now, false);
  assert.equal(result.ok, true);
  assert.equal(result.stolen, true);
  assert.equal(result.raceId, 'demon');
  assert.equal(hasRace(attacker, 'demon'), true);
  assert.equal(attacker.race.ranks.demon, 'E');
  assert.equal(attacker.race.mastery.demon, 0);
  assert.equal(attacker.race.stealCooldownUntil, now + STEAL_COOLDOWN);
});

test('cannot steal an already owned race', () => {
  const now = 1_000_000;
  const attacker = makePlayer('demon');
  const victim = makePlayer('demon');
  const result = canStealRace({ attacker, victim, victimId: 'v1', now, isArena: false });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'already-owned');
});

test('steal cooldown blocks repeat steals', () => {
  const now = 1_000_000;
  const attacker = makePlayer('human');
  const victim = makePlayer('demon');
  performRaceSteal(attacker, victim, 'v1', now, false);

  const victim2 = makePlayer('angel');
  const result = canStealRace({ attacker, victim: victim2, victimId: 'v2', now: now + 1000, isArena: false });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'steal-cooldown');
});

test('target cooldown blocks stealing the same player twice', () => {
  const now = 1_000_000;
  const attacker = makePlayer('human');
  const victim = makePlayer('demon');
  performRaceSteal(attacker, victim, 'v1', now, false);

  // bypass global steal cooldown by setting it to 0
  attacker.race.stealCooldownUntil = 0;
  const victim2 = makePlayer('angel');
  // same victim id, different race -> target cooldown
  const result = canStealRace({ attacker, victim: victim2, victimId: 'v1', now: now + 1000, isArena: false });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'target-cooldown');
});

test('human cannot be stolen', () => {
  const now = 1_000_000;
  const attacker = makePlayer('elf');
  const victim = makePlayer('human');
  const result = canStealRace({ attacker, victim, victimId: 'v1', now, isArena: false });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'cannot-steal-human');
});

test('listRaces returns owned races', () => {
  const data = makePlayer('demon');
  addRaceToCollection(data, 'elf');
  const rows = listRaces(data);
  assert.equal(rows.length, 3);
  assert.ok(rows.some((r) => r.id === 'demon' && r.active));
});
