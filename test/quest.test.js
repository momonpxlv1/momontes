import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import { getQuest, getQuestsByType, acceptQuest, updateQuestProgress, claimQuestReward, getActiveQuests } from '../behavior_pack/scripts/systems/quest-system.js';

function makePlayer() {
  const data = normalizePlayerData(createDefaultPlayerData()).data;
  data.race.active = 'demon';
  data.race.collection = ['human', 'demon'];
  data.race.ranks = { human: 'E', demon: 'E' };
  data.race.mastery = { human: 0, demon: 0 };
  data.awakening = { demon: { stage: 'dormant', unlocked: false } };
  return data;
}

test('getQuest returns quest definition', () => {
  const q = getQuest('daily_kill_20');
  assert.ok(q);
  assert.equal(q.type, 'daily');
  assert.equal(q.objectives[0].target, 20);
});

test('getQuestsByType filters', () => {
  const dailies = getQuestsByType('daily');
  assert.ok(dailies.length >= 2);
  assert.ok(dailies.every((q) => q.type === 'daily'));
});

test('acceptQuest initializes progress', () => {
  const data = makePlayer();
  const result = acceptQuest(data, 'daily_kill_20');
  assert.equal(result.ok, true);
  assert.ok(data.quests.daily_kill_20);
  assert.equal(data.quests.daily_kill_20.completed, false);
  assert.deepEqual(data.quests.daily_kill_20.progress, [0]);
});

test('acceptQuest rejects duplicate', () => {
  const data = makePlayer();
  acceptQuest(data, 'daily_kill_20');
  const result = acceptQuest(data, 'daily_kill_20');
  assert.equal(result.ok, false);
});

test('updateQuestProgress tracks and completes', () => {
  const data = makePlayer();
  acceptQuest(data, 'daily_kill_20');
  const completed = updateQuestProgress(data, 'kill_monster', 20);
  assert.deepEqual(completed, ['daily_kill_20']);
  assert.equal(data.quests.daily_kill_20.completed, true);
});

test('claimQuestReward grants currencies and XP', () => {
  const data = makePlayer();
  acceptQuest(data, 'daily_kill_20');
  updateQuestProgress(data, 'kill_monster', 20);
  const result = claimQuestReward(data, 'daily_kill_20');
  assert.equal(result.ok, true);
  assert.equal(data.currencies.gold, 50);
  assert.equal(data.pendingExp, 100);
  assert.equal(data.race.xp.demon, 50);
  assert.equal(data.quests.daily_kill_20.claimed, true);
});

test('claimQuestReward rejects uncompleted', () => {
  const data = makePlayer();
  acceptQuest(data, 'daily_kill_20');
  const result = claimQuestReward(data, 'daily_kill_20');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'quest not completed');
});

test('claimQuestReward rejects double claim', () => {
  const data = makePlayer();
  acceptQuest(data, 'daily_kill_20');
  updateQuestProgress(data, 'kill_monster', 20);
  claimQuestReward(data, 'daily_kill_20');
  const result = claimQuestReward(data, 'daily_kill_20');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'already claimed');
});

test('getActiveQuests filters claimed', () => {
  const data = makePlayer();
  acceptQuest(data, 'daily_kill_20');
  acceptQuest(data, 'daily_mine_10');
  updateQuestProgress(data, 'kill_monster', 20);
  claimQuestReward(data, 'daily_kill_20');
  const active = getActiveQuests(data);
  assert.equal(active.length, 1);
  assert.equal(active[0].id, 'daily_mine_10');
});
