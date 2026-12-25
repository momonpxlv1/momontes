import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getEvent,
  getEventsByType,
  startEvent,
  completeEvent,
  claimEventReward,
  isEventActive,
  getActiveEvents,
} from '../behavior_pack/scripts/systems/event-system.js';
import {
  startInvasion,
  advanceInvasionStage,
  advanceWave,
  recordInvasionContribution,
  completeInvasion,
  distributeInvasionRewards,
  getInvasionState,
} from '../behavior_pack/scripts/systems/invasion-system.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';

function makePlayer() {
  const data = normalizePlayerData(createDefaultPlayerData()).data;
  data.race.active = 'demon';
  data.race.collection = ['human', 'demon'];
  data.race.ranks = { human: 'E', demon: 'E' };
  data.race.mastery = { human: 0, demon: 0 };
  data.race.xp = { demon: 0 };
  return data;
}

test('getEvent returns event info', () => {
  const ev = getEvent('monster_invasion_starter');
  assert.ok(ev);
  assert.equal(ev.type, 'monster_invasion');
  assert.equal(ev.region, 'starter_village');
});

test('getEvent returns null for unknown', () => {
  assert.equal(getEvent('unknown'), null);
});

test('getEventsByType filters', () => {
  const invasions = getEventsByType('monster_invasion');
  assert.ok(invasions.length >= 1);
  assert.ok(invasions.every((e) => e.type === 'monster_invasion'));
});

test('startEvent activates event', () => {
  const data = makePlayer();
  const now = 1_000_000;
  const result = startEvent(data, 'monster_invasion_starter', now);
  assert.equal(result.ok, true);
  assert.equal(isEventActive(data, 'monster_invasion_starter'), true);
});

test('startEvent rejects duplicate', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startEvent(data, 'monster_invasion_starter', now);
  const result = startEvent(data, 'monster_invasion_starter', now + 1000);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'event already active');
});

test('completeEvent and claimEventReward', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startEvent(data, 'monster_invasion_starter', now);
  const complete = completeEvent(data, 'monster_invasion_starter', now + 1000);
  assert.equal(complete.ok, true);

  const claim = claimEventReward(data, 'monster_invasion_starter');
  assert.equal(claim.ok, true);
  assert.equal(data.currencies.gold, 200);
  assert.equal(data.pendingExp, 300);
  assert.equal(data.race.xp.demon, 150);

  const doubleClaim = claimEventReward(data, 'monster_invasion_starter');
  assert.equal(doubleClaim.ok, false);
  assert.equal(doubleClaim.reason, 'already claimed');
});

test('getActiveEvents returns active events', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startEvent(data, 'monster_invasion_starter', now);
  const active = getActiveEvents(data);
  assert.equal(active.length, 1);
  assert.equal(active[0].id, 'monster_invasion_starter');
});

test('startInvasion initializes state', () => {
  const data = makePlayer();
  const now = 1_000_000;
  const result = startInvasion(data, 'starter_village', now);
  assert.equal(result.ok, true);
  assert.equal(result.stage, 'warning');
});

test('startInvasion rejects duplicate', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startInvasion(data, 'starter_village', now);
  const result = startInvasion(data, 'starter_village', now + 1000);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'invasion already active');
});

test('advanceInvasionStage progresses', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startInvasion(data, 'starter_village', now);
  const advance = advanceInvasionStage(data, 'starter_village');
  assert.equal(advance.ok, true);
  assert.equal(advance.stage, 'invasion_start');
});

test('advanceWave tracks waves', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startInvasion(data, 'starter_village', now);
  advanceInvasionStage(data, 'starter_village'); // warning -> invasion_start
  advanceInvasionStage(data, 'starter_village'); // invasion_start -> monster_waves
  const wave1 = advanceWave(data, 'starter_village');
  assert.equal(wave1.ok, true);
  assert.equal(wave1.stage, 'monster_waves');
  assert.equal(wave1.wave, 2);
});

test('recordInvasionContribution tracks damage', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startInvasion(data, 'starter_village', now);
  const result = recordInvasionContribution(data, 'starter_village', 'player1', 500);
  assert.equal(result.ok, true);
  assert.equal(result.contribution.damage, 500);

  recordInvasionContribution(data, 'starter_village', 'player1', 300);
  const contribs = data.invasions.starter_village.contributions;
  assert.equal(contribs.player1.damage, 800);
});

test('completeInvasion and distributeInvasionRewards', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startInvasion(data, 'starter_village', now);
  const complete = completeInvasion(data, 'starter_village', now + 1000);
  assert.equal(complete.ok, true);

  const reward = distributeInvasionRewards(data, 'starter_village', 'player1', 1.0);
  assert.equal(reward.ok, true);
  assert.equal(data.currencies.gold, 200);
  assert.equal(data.pendingExp, 300);
  assert.equal(data.race.xp.demon, 150);
});

test('distributeInvasionRewards scales with contribution', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startInvasion(data, 'starter_village', now);
  const reward = distributeInvasionRewards(data, 'starter_village', 'player1', 0.5);
  assert.equal(reward.ok, true);
  assert.equal(data.currencies.gold, 100);
  assert.equal(data.pendingExp, 150);
});
