/**
 * Boss System.
 *
 * Bosses have large HP, multiple phases, area attacks, summons, enrage mode,
 * special skills, elemental weaknesses, and unique drops. World Bosses track
 * player contributions and distribute rewards accordingly.
 */

export const BOSS_TYPES = Object.freeze([
  'regional', 'dungeon', 'race', 'evolution', 'awakening', 'world',
]);

export const BOSS_PHASES = Object.freeze(['approach', 'combat', 'enrage', 'defeated']);

export const BOSSES = Object.freeze([
  {
    id: 'forest_guardian',
    name: 'Forest Guardian',
    type: 'regional',
    region: 'emerald_forest',
    baseHp: 5000,
    phases: ['approach', 'combat', 'enrage', 'defeated'],
    elementalWeakness: 'fire',
    specialSkills: ['Tidal Wave', 'Root Snare'],
    drops: ['rare_material', 'gold_chest'],
    rewardExp: 300,
    rewardRaceXp: 150,
  },
  {
    id: 'infernal_lord',
    name: 'Infernal Lord',
    type: 'dungeon',
    region: 'infernal_wasteland',
    baseHp: 15000,
    phases: ['combat', 'enrage', 'defeated'],
    elementalWeakness: 'water',
    specialSkills: ['Hellfire Burst', 'Lava Strike'],
    drops: ['infernal_shard', 'epic_chest'],
    rewardExp: 800,
    rewardRaceXp: 400,
  },
  {
    id: 'divine_warden',
    name: 'Divine Warden',
    type: 'race',
    region: 'divine_sanctuary',
    baseHp: 25000,
    phases: ['combat', 'enrage', 'defeated'],
    elementalWeakness: 'shadow',
    specialSkills: ['Holy Blessing', 'Divine Wrath'],
    drops: ['divine_fragment', 'legendary_chest'],
    rewardExp: 1200,
    rewardRaceXp: 600,
  },
  {
    id: 'bloodmoon_sovereign',
    name: 'Bloodmoon Sovereign',
    type: 'boss',
    region: 'bloodmoon_city',
    baseHp: 40000,
    phases: ['combat', 'enrage', 'defeated'],
    elementalWeakness: 'holy',
    specialSkills: ['Blood Drain', 'Crimson Dominion'],
    drops: ['blood_crystal', 'mythic_chest'],
    rewardExp: 2000,
    rewardRaceXp: 1000,
  },
  {
    id: 'dragon_king_avatar',
    name: 'Dragon King Avatar',
    type: 'boss',
    region: 'dragon_highlands',
    baseHp: 60000,
    phases: ['combat', 'enrage', 'defeated'],
    elementalWeakness: 'ice',
    specialSkills: ['Dragon Breath', 'Cataclysm'],
    drops: ['dragon_heart', 'ancient_chest'],
    rewardExp: 3000,
    rewardRaceXp: 1500,
  },
  {
    id: 'world_ender',
    name: 'World Ender',
    type: 'world',
    region: 'celestial_realm',
    baseHp: 500000,
    phases: ['combat', 'enrage', 'defeated'],
    elementalWeakness: null,
    specialSkills: ['Supernova', 'Worldbreaker'],
    drops: ['ancient_coins', 'celestial_chest'],
    rewardExp: 5000,
    rewardRaceXp: 2500,
  },
]);

export function getBoss(bossId) {
  return BOSSES.find((b) => b.id === bossId) ?? null;
}

export function getBossesByRegion(regionId) {
  return BOSSES.filter((b) => b.region === regionId);
}

/**
 * World Boss contribution tracking.
 * data.worldBosses = { bossId: { playerId: { damage, healed, joinedAt } } }
 */

export function recordBossContribution(data, bossId, playerId, damage = 0, healed = 0) {
  if (!data.worldBosses) data.worldBosses = {};
  if (!data.worldBosses[bossId]) data.worldBosses[bossId] = {};
  const entry = data.worldBosses[bossId];
  if (!entry[playerId]) entry[playerId] = { damage: 0, healed: 0, joinedAt: Date.now() };
  entry[playerId].damage += damage;
  entry[playerId].healed += healed;
  return { ok: true, contribution: entry[playerId] };
}

export function getBossContributions(data, bossId) {
  const entries = data?.worldBosses?.[bossId];
  if (!entries) return [];
  return Object.entries(entries).map(([playerId, contribution]) => ({
    playerId,
    ...contribution,
  })).sort((a, b) => b.damage - a.damage);
}

/**
 * Distribute World Boss rewards based on contribution (not just top damage).
 * @param {object} data - player data receiving reward
 * @param {object} boss - boss definition
 * @param {number} contributionScore - player's relative contribution 0..1
 * @returns {{ok, rewards}}
 */
export function distributeBossReward(data, boss, contributionScore = 0) {
  if (!boss) return { ok: false, reason: 'unknown boss' };
  if (contributionScore < 0 || contributionScore > 1) {
    return { ok: false, reason: 'invalid contribution score' };
  }

  const rewards = {};
  // Rewards scale with contribution but everyone who participated gets something
  const scale = Math.max(0.1, contributionScore);

  if (boss.rewardExp) {
    if (!data.pendingExp) data.pendingExp = 0;
    data.pendingExp += Math.round(boss.rewardExp * scale);
    rewards.playerExp = Math.round(boss.rewardExp * scale);
  }
  if (boss.rewardRaceXp) {
    const activeRace = data.race.active;
    if (activeRace) {
      if (!data.race.xp) data.race.xp = {};
      data.race.xp[activeRace] = (data.race.xp[activeRace] ?? 0) + Math.round(boss.rewardRaceXp * scale);
      rewards.raceXp = Math.round(boss.rewardRaceXp * scale);
    }
  }

  return { ok: true, rewards };
}
