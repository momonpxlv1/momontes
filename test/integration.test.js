import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import { addRaceToCollection, setActiveRace } from '../behavior_pack/scripts/systems/race-collection.js';
import { addRaceXp, evolve } from '../behavior_pack/scripts/systems/race-evolution.js';
import { addMastery } from '../behavior_pack/scripts/systems/race-mastery.js';
import { awaken } from '../behavior_pack/scripts/systems/race-awakening.js';
import { addWantedPoints } from '../behavior_pack/scripts/systems/wanted-system.js';
import { addMaterial } from '../behavior_pack/scripts/systems/material-system.js';
import { addCurrency } from '../behavior_pack/scripts/systems/economy-system.js';
import { acceptQuest, updateQuestProgress, claimQuestReward } from '../behavior_pack/scripts/systems/quest-system.js';
import { updateAchievementProgress } from '../behavior_pack/scripts/systems/achievement-system.js';
import { grantCosmetic } from '../behavior_pack/scripts/systems/cosmetic-system.js';
import { unlockTitles } from '../behavior_pack/scripts/systems/title-system.js';
import { discoverRegion } from '../behavior_pack/scripts/systems/region-system.js';
import { calculatePhysicalDamage } from '../behavior_pack/scripts/systems/combat.js';
import { getWeaponDamage } from '../behavior_pack/scripts/systems/weapon-system.js';
import { useSkill } from '../behavior_pack/scripts/systems/ability-system.js';
import { addExp } from '../behavior_pack/scripts/core/player-data.js';
import { throttle, debounce, createBatcher, checkAntiFarming, createBoundedMap, deepClone, safeJsonParse } from '../behavior_pack/scripts/core/optimization.js';

function makePlayer() {
  const data = normalizePlayerData(createDefaultPlayerData()).data;
  data.race.collection = ['human'];
  data.race.ranks = { human: 'E' };
  data.race.mastery = { human: 0 };
  data.race.xp = { human: 0 };
  data.awakening = {};
  data.race.active = 'human';
  return data;
}

test('integration: full progression flow', () => {
  const data = makePlayer();

  // Level up
  addExp(data, 5000);
  assert.ok(data.player.level > 1);

  // Collect demon race
  addRaceToCollection(data, 'demon');
  assert.ok(data.race.collection.includes('demon'));
  setActiveRace(data, 'demon');

  // Add race XP and evolve
  addRaceXp(data, 'demon', 600);
  data.player.level = 10;
  const evo = evolve(data, 'demon');
  assert.equal(evo.ok, true);
  assert.equal(data.race.ranks.demon, 'D');

  // Add mastery
  addMastery(data, 'demon', 600);
  assert.equal(data.race.mastery.demon, 600);

  // Awaken (needs rank C, so evolve more)
  addRaceXp(data, 'demon', 2000);
  data.player.level = 30;
  evolve(data, 'demon'); // D->C
  const awakenResult = awaken(data, 'demon', true);
  assert.equal(awakenResult.ok, true);
  assert.equal(data.awakening.demon.stage, 'awakened');

  // Wanted points
  addWantedPoints(data, 'raceSteal');
  assert.ok(data.bounty.wantedPoints > 0);

  // Materials
  addMaterial(data, 'infernal_shard', 10);
  assert.equal(data.materials.infernal_shard, 10);

  // Currency
  addCurrency(data, 'gold', 500);
  assert.equal(data.currencies.gold, 500);

  // Quest
  acceptQuest(data, 'daily_kill_20');
  updateQuestProgress(data, 'kill_monster', 20);
  const claim = claimQuestReward(data, 'daily_kill_20');
  assert.equal(claim.ok, true);

  // Achievement
  const completed = updateAchievementProgress(data, 'kill_monster', 1);
  assert.ok(completed.includes('first_blood'));

  // Cosmetic
  grantCosmetic(data, 'aura_infernal');
  assert.ok(data.cosmetics.owned.includes('aura_infernal'));

  // Title
  const newlyUnlocked = unlockTitles(data);
  assert.ok(newlyUnlocked.includes('beginner_adventurer'));

  // Region discovery
  discoverRegion(data, 'emerald_forest');
  assert.ok(data.world.discoveredRegions.includes('emerald_forest'));

  // Combat damage
  const dmg = calculatePhysicalDamage({ attackerStats: { str: 25 }, weaponRaceId: 'demon', weaponTier: 1, targetDefense: 0 });
  assert.ok(dmg > 0);

  // Weapon damage
  const wdmg = getWeaponDamage('demon', 1);
  assert.ok(wdmg > 0);

  // Skill usage
  data.race.active = 'demon';
  data.resources = { mp: 100, stamina: 50, hp: 100, maxHp: 100, maxMp: 100, maxStamina: 100 };
  data.skillCooldowns = {};
  const skill = useSkill(data, 'demon', 'active', Date.now());
  assert.equal(skill.ok, true);
});

test('throttle limits calls', () => {
  let calls = 0;
  const fn = throttle(() => { calls++; }, 100);
  fn();
  fn();
  fn();
  assert.equal(calls, 1);
});

test('debounce delays execution', async () => {
  let result = 0;
  const fn = debounce((val) => { result = val; }, 50);
  fn(42);
  assert.equal(result, 0);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(result, 42);
});

test('createBatcher batches items', async () => {
  const batches = [];
  const batcher = createBatcher((batch) => { batches.push(batch); }, 50);
  batcher.add(1);
  batcher.add(2);
  batcher.add(3);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(batches.length, 1);
  assert.deepEqual(batches[0], [1, 2, 3]);
});

test('checkAntiFarming detects spam', () => {
  const tracker = {};
  const now = 1_000_000;
  for (let i = 0; i < 30; i++) {
    checkAntiFarming(tracker, 'p1', 'kill', now + i);
  }
  const result = checkAntiFarming(tracker, 'p1', 'kill', now + 30, { maxPerMinute: 30 });
  assert.equal(result.ok, false);
  assert.equal(result.suspicious, true);
});

test('createBoundedMap evicts oldest', () => {
  const map = createBoundedMap(3);
  map.set('a', 1);
  map.set('b', 2);
  map.set('c', 3);
  map.set('d', 4);
  assert.equal(map.size, 3);
  assert.equal(map.has('a'), false);
  assert.equal(map.get('d'), 4);
});

test('deepClone creates independent copy', () => {
  const original = { a: 1, b: { c: 2 }, d: [3, 4] };
  const clone = deepClone(original);
  clone.a = 99;
  clone.b.c = 99;
  clone.d[0] = 99;
  assert.equal(original.a, 1);
  assert.equal(original.b.c, 2);
  assert.equal(original.d[0], 3);
});

test('safeJsonParse handles invalid JSON', () => {
  assert.deepEqual(safeJsonParse('{"a":1}'), { a: 1 });
  assert.equal(safeJsonParse('invalid', 'fallback'), 'fallback');
  assert.equal(safeJsonParse(null, null), null);
});
