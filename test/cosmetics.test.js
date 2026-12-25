import test from 'node:test';
import assert from 'node:assert/strict';

import { getCosmetic, getCosmeticsByType, canEquipCosmetic, equipCosmetic, unequipCosmetic, grantCosmetic, getOwnedCosmetics, getEquippedCosmetics } from '../behavior_pack/scripts/systems/cosmetic-system.js';
import { getTitle, checkTitleRequirement, unlockTitles, setActiveTitle, getActiveTitle } from '../behavior_pack/scripts/systems/title-system.js';
import { getAchievement, getAchievementsByCategory, updateAchievementProgress, claimAchievementReward, getAchievementSummary, getAchievementsByCategoryWithProgress } from '../behavior_pack/scripts/systems/achievement-system.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

// Cosmetic tests
test('getCosmetic returns cosmetic info', () => {
  const c = getCosmetic('aura_infernal');
  assert.ok(c);
  assert.equal(c.name, 'Infernal Aura');
  assert.equal(c.type, 'aura');
});

test('getCosmetic returns null for unknown', () => {
  assert.equal(getCosmetic('unknown'), null);
});

test('getCosmeticsByType filters', () => {
  const auras = getCosmeticsByType('aura');
  assert.ok(auras.length >= 3);
  assert.ok(auras.every((c) => c.type === 'aura'));
});

test('grantCosmetic adds to owned', () => {
  const data = makePlayer();
  const result = grantCosmetic(data, 'aura_infernal');
  assert.equal(result.ok, true);
  assert.ok(data.cosmetics.owned.includes('aura_infernal'));
});

test('grantCosmetic rejects duplicate', () => {
  const data = makePlayer();
  grantCosmetic(data, 'aura_infernal');
  const result = grantCosmetic(data, 'aura_infernal');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'already owned');
});

test('equipCosmetic requires ownership', () => {
  const data = makePlayer();
  const result = equipCosmetic(data, 'aura_infernal');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'not owned');

  grantCosmetic(data, 'aura_infernal');
  data.race.active = 'demon';
  const result2 = equipCosmetic(data, 'aura_infernal');
  assert.equal(result2.ok, true);
  assert.equal(data.cosmetics.equipped.aura, 'aura_infernal');
});

test('equipCosmetic checks race requirement', () => {
  const data = makePlayer();
  grantCosmetic(data, 'wings_dragon');
  const result = equipCosmetic(data, 'wings_dragon');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'race requirement');
});

test('unequipCosmetic removes from slot', () => {
  const data = makePlayer();
  grantCosmetic(data, 'aura_infernal');
  data.race.active = 'demon';
  equipCosmetic(data, 'aura_infernal');
  const result = unequipCosmetic(data, 'aura');
  assert.equal(result.ok, true);
  assert.equal(data.cosmetics.equipped.aura, undefined);
});

test('getOwnedCosmetics and getEquippedCosmetics', () => {
  const data = makePlayer();
  grantCosmetic(data, 'aura_infernal');
  data.race.active = 'demon';
  equipCosmetic(data, 'aura_infernal');
  assert.equal(getOwnedCosmetics(data).length, 1);
  assert.equal(getEquippedCosmetics(data).aura, 'aura_infernal');
});

// Title tests
test('getTitle returns title info', () => {
  const t = getTitle('beginner_adventurer');
  assert.ok(t);
  assert.equal(t.name, 'Beginner Adventurer');
});

test('unlockTitles unlocks based on requirements', () => {
  const data = makePlayer();
  const newlyUnlocked = unlockTitles(data);
  assert.ok(newlyUnlocked.includes('beginner_adventurer'));
  assert.ok(data.titles.unlocked.includes('beginner_adventurer'));
});

test('setActiveTitle requires unlocked', () => {
  const data = makePlayer();
  unlockTitles(data);
  const result = setActiveTitle(data, 'beginner_adventurer');
  assert.equal(result.ok, true);
  assert.equal(data.titles.active, 'beginner_adventurer');
  assert.equal(getActiveTitle(data), 'Beginner Adventurer');
});

test('setActiveTitle rejects locked title', () => {
  const data = makePlayer();
  const result = setActiveTitle(data, 'demon_lord');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'title not unlocked');
});

test('checkTitleRequirement for race collector', () => {
  const data = makePlayer();
  data.race.collection = ['human', 'demon', 'elf', 'angel', 'vampire'];
  assert.equal(checkTitleRequirement(data, 'collect_5_races'), true);
});

// Achievement tests
test('getAchievement returns achievement info', () => {
  const a = getAchievement('first_blood');
  assert.ok(a);
  assert.equal(a.category, 'combat');
  assert.equal(a.target, 1);
});

test('getAchievementsByCategory filters', () => {
  const combat = getAchievementsByCategory('combat');
  assert.ok(combat.length >= 2);
  assert.ok(combat.every((a) => a.category === 'combat'));
});

test('updateAchievementProgress tracks and completes', () => {
  const data = makePlayer();
  const completed = updateAchievementProgress(data, 'kill_monster', 1);
  assert.ok(completed.includes('first_blood'));
  assert.equal(data.achievements.first_blood.completed, true);
  assert.equal(data.achievements.first_blood.progress, 1);
});

test('updateAchievementProgress partial progress', () => {
  const data = makePlayer();
  updateAchievementProgress(data, 'kill_monster', 50);
  assert.equal(data.achievements.monster_hunter_100.progress, 50);
  assert.equal(data.achievements.monster_hunter_100.completed, false);

  updateAchievementProgress(data, 'kill_monster', 50);
  assert.equal(data.achievements.monster_hunter_100.completed, true);
});

test('claimAchievementReward grants rewards', () => {
  const data = makePlayer();
  updateAchievementProgress(data, 'kill_monster', 1);
  const result = claimAchievementReward(data, 'first_blood');
  assert.equal(result.ok, true);
  assert.equal(data.currencies.gold, 50);
  assert.equal(data.achievementPoints, 10);
  assert.equal(data.achievements.first_blood.claimed, true);
});

test('claimAchievementReward rejects uncompleted', () => {
  const data = makePlayer();
  const result = claimAchievementReward(data, 'monster_hunter_100');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'not completed');
});

test('claimAchievementReward rejects double claim', () => {
  const data = makePlayer();
  updateAchievementProgress(data, 'kill_monster', 1);
  claimAchievementReward(data, 'first_blood');
  const result = claimAchievementReward(data, 'first_blood');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'already claimed');
});

test('claimAchievementReward grants title', () => {
  const data = makePlayer();
  data.race.collection = ['demon'];
  data.race.ranks = { demon: 'A' };
  // Manually complete the rank_a achievement
  if (!data.achievements) data.achievements = {};
  data.achievements.rank_a = { progress: 1, completed: true, claimed: false };
  const result = claimAchievementReward(data, 'rank_a');
  assert.equal(result.ok, true);
  assert.ok(data.titles.unlocked.includes('demon_lord'));
});

test('claimAchievementReward grants cosmetic', () => {
  const data = makePlayer();
  if (!data.achievements) data.achievements = {};
  data.achievements.race_collector_all = { progress: 15, completed: true, claimed: false };
  const result = claimAchievementReward(data, 'race_collector_all');
  assert.equal(result.ok, true);
  assert.ok(data.cosmetics.owned.includes('aura_astral'));
});

test('getAchievementSummary returns counts', () => {
  const data = makePlayer();
  updateAchievementProgress(data, 'kill_monster', 1);
  const summary = getAchievementSummary(data);
  assert.equal(summary.total, 20);
  assert.equal(summary.completed, 1);
  assert.equal(summary.claimed, 0);
  assert.equal(summary.points, 0);
});

test('getAchievementsByCategoryWithProgress returns progress', () => {
  const data = makePlayer();
  updateAchievementProgress(data, 'kill_monster', 1);
  const combat = getAchievementsByCategoryWithProgress(data, 'combat');
  assert.ok(combat.length >= 2);
  const firstBlood = combat.find((a) => a.id === 'first_blood');
  assert.equal(firstBlood.completed, true);
  assert.equal(firstBlood.progress, 1);
});
