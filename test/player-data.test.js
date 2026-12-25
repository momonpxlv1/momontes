import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import {
  addExp,
  buildStatusLines,
  computeMaxResources,
  MAX_LEVEL,
  normalizePlayerData,
  upgradeStat,
  xpToNext,
} from '../behavior_pack/scripts/core/player-data.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function makePlayer() {
  const data = normalizePlayerData(createDefaultPlayerData()).data;
  data.race.collection = ['demon'];
  data.race.ranks.demon = 'E';
  data.race.mastery.demon = 0;
  data.awakening.demon = { stage: 'dormant', unlocked: false };
  data.race.active = 'demon';
  return data;
}

test('xpToNext increases with level and is zero at max', () => {
  assert.equal(xpToNext(1), 100);
  assert.equal(xpToNext(2), 200);
  assert.equal(xpToNext(100), 0);
});

test('addExp levels up and grants stat points', () => {
  const data = makePlayer();
  const result = addExp(data, 250);
  assert.equal(result.ok, true);
  assert.equal(result.levelsGained, 1);
  assert.equal(data.player.level, 2);
  assert.equal(data.player.exp, 150);
  assert.equal(data.player.statPoints, 5);
});

test('addExp stops at max level', () => {
  const data = makePlayer();
  const result = addExp(data, 10_000_000);
  assert.equal(result.ok, true);
  assert.equal(data.player.level, MAX_LEVEL);
  assert.equal(data.player.exp, 0);
  assert.equal(data.player.statPoints, 99 * 5);
});

test('upgradeStat spends points and respects the cap', () => {
  const data = makePlayer();
  data.player.statPoints = 3;
  const ok = upgradeStat(data, 'str', 2);
  assert.equal(ok.ok, true);
  assert.equal(ok.applied, 2);
  assert.equal(data.player.stats.str, 2);
  assert.equal(data.player.statPoints, 1);

  const noPoints = upgradeStat(data, 'str', 5);
  assert.equal(noPoints.ok, false);
  assert.equal(data.player.stats.str, 2);

  data.player.stats.str = 100;
  data.player.statPoints = 5;
  const capped = upgradeStat(data, 'str', 1);
  assert.equal(capped.ok, false);
  assert.equal(data.player.stats.str, 100);
});

test('upgradeStat rejects unknown stats and bad amounts', () => {
  const data = makePlayer();
  assert.equal(upgradeStat(data, 'foo', 1).ok, false);
  assert.equal(upgradeStat(data, 'str', 0).ok, false);
  assert.equal(upgradeStat(data, 'str', 1.5).ok, false);
});

test('computeMaxResources formulas', () => {
  const max = computeMaxResources({ str: 0, vit: 30, agi: 0, int: 15, dex: 0, luk: 0 }, 35);
  assert.equal(max.maxHp, 20 + 10 * 30 + 2 * 34);
  assert.equal(max.maxMp, 10 + 5 * 15);
  assert.equal(max.maxStamina, 20 + 5 * 30 + 34);
});

test('upgradeStat recomputes max resources', () => {
  const data = makePlayer();
  data.player.stats.vit = 0;
  data.player.level = 1;
  data.resources.hp = 10;
  data.resources.maxHp = 20;
  data.player.statPoints = 5;
  upgradeStat(data, 'vit', 1);
  assert.equal(data.resources.maxHp, 30);
  assert.equal(data.resources.hp, 10);
});

test('buildStatusLines includes level and race name', () => {
  const data = makePlayer();
  const lines = buildStatusLines(data);
  const joined = lines.join('\n');
  assert.match(joined, /Level/);
  assert.match(joined, /Demon/);
});
