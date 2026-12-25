import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getDungeon,
  getDungeonsByRegion,
  canEnterDungeon,
  startDungeon,
  completeDungeon,
  getDungeonStatus,
} from '../behavior_pack/scripts/systems/dungeon-system.js';
import {
  getBoss,
  getBossesByRegion,
  recordBossContribution,
  getBossContributions,
  distributeBossReward,
} from '../behavior_pack/scripts/systems/boss-system.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

test('getDungeon returns dungeon info', () => {
  const d = getDungeon('goblin_cave');
  assert.ok(d);
  assert.equal(d.name, 'Goblin Cave');
  assert.equal(d.type, 'solo');
  assert.equal(d.maxMembers, 1);
});

test('getDungeon returns null for unknown', () => {
  assert.equal(getDungeon('unknown'), null);
});

test('getDungeonsByRegion filters', () => {
  const starters = getDungeonsByRegion('starter_village');
  assert.ok(starters.length >= 1);
  assert.ok(starters.every((d) => d.region === 'starter_village'));
});

test('canEnterDungeon checks level', () => {
  const data = makePlayer();
  data.player.level = 1;
  const dragonKeep = getDungeon('dragon_keep'); // min 45
  const result = canEnterDungeon(data, 'dragon_keep', Date.now());
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient level');

  data.player.level = 50;
  const result2 = canEnterDungeon(data, 'dragon_keep', Date.now());
  assert.equal(result2.ok, true);
});

test('canEnterDungeon checks cooldown', () => {
  const data = makePlayer();
  const now = 1_000_000;
  const ok = canEnterDungeon(data, 'goblin_cave', now);
  assert.equal(ok.ok, true);

  // Start then try again immediately - should be on cooldown
  startDungeon(data, 'goblin_cave', now);
  const blocked = canEnterDungeon(data, 'goblin_cave', now + 1000);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'dungeon already active');
  assert.ok(blocked.remainingMinutes > 0);
});

test('startDungeon sets instance', () => {
  const data = makePlayer();
  data.player.level = 5;
  const now = 1_000_000;
  const start = startDungeon(data, 'goblin_cave', now, ['player1']);
  assert.equal(start.ok, true);
  assert.ok(start.instanceId.startsWith('dungeon_goblin_cave_'));
});

test('completeDungeon applies cooldown and rewards', () => {
  const data = makePlayer();
  data.player.level = 5;
  data.race.active = 'demon';
  data.race.collection = ['human', 'demon'];
  data.race.ranks = { human: 'E', demon: 'E' };
  data.race.xp = {};
  data.currencies = {};
  const now = 1_000_000;

  startDungeon(data, 'goblin_cave', now);
  const complete = completeDungeon(data, 'goblin_cave', now + 600000, true);
  assert.equal(complete.ok, true);
  assert.equal(complete.completed, true);
  assert.equal(data.currencies.gold, 100);
  assert.equal(data.currencies.dungeonTokens, 5);
  assert.equal(data.race.xp.demon, 75);
});

test('getDungeonStatus returns state', () => {
  const data = makePlayer();
  const now = 1_000_000;
  startDungeon(data, 'goblin_cave', now);
  const status = getDungeonStatus(data, 'goblin_cave', now + 1000);
  assert.equal(status.ok, true);
  assert.equal(status.canEnter, false);
  assert.ok(status.remainingMinutes > 0);
});

test('getBoss returns boss info', () => {
  const b = getBoss('forest_guardian');
  assert.ok(b);
  assert.equal(b.name, 'Forest Guardian');
  assert.equal(b.type, 'regional');
  assert.ok(b.baseHp > 0);
});

test('getBoss returns null for unknown', () => {
  assert.equal(getBoss('unknown'), null);
});

test('getBossesByRegion filters', () => {
  const bosses = getBossesByRegion('celestial_realm');
  assert.ok(bosses.length >= 1);
  assert.ok(bosses.every((b) => b.region === 'celestial_realm'));
});

test('recordBossContribution tracks damage and heal', () => {
  const data = makePlayer();
  const result = recordBossContribution(data, 'world_ender', 'player1', 5000, 1000);
  assert.equal(result.ok, true);
  assert.equal(result.contribution.damage, 5000);
  assert.equal(result.contribution.healed, 1000);

  const contribs = getBossContributions(data, 'world_ender');
  assert.equal(contribs.length, 1);
  assert.equal(contribs[0].playerId, 'player1');
});

test('distributeBossReward scales with contribution', () => {
  const data = makePlayer();
  const boss = getBoss('world_ender');
  const full = distributeBossReward(data, boss, 1.0);
  assert.equal(full.ok, true);
  assert.equal(data.pendingExp, 5000);

  const data2 = makePlayer();
  const half = distributeBossReward(data2, boss, 0.5);
  assert.equal(half.ok, true);
  assert.equal(data2.pendingExp, 2500);
});

test('distributeBossReward rejects invalid score', () => {
  const data = makePlayer();
  const boss = getBoss('world_ender');
  const result = distributeBossReward(data, boss, 1.5);
  assert.equal(result.ok, false);
});
