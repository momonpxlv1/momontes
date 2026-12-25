/**
 * Dungeon System.
 *
 * Dungeons are instanced areas with progressive challenges: entrance,
 * monster areas, elite monsters, mini bosses, final boss, and reward room.
 * Supports solo and party instances with difficulty tiers, cooldowns,
 * reset handling, and anti-duplication rewards.
 */

export const DUNGEON_TYPES = Object.freeze([
  'solo', 'party', 'race', 'evolution', 'awakening', 'boss', 'endless',
]);

export const DUNGEON_DIFFICULTIES = Object.freeze([
  'easy', 'normal', 'hard', 'expert', 'nightmare', 'abyss',
]);

export const DUNGEON_STRUCTURE = Object.freeze([
  'entrance', 'monster_area', 'elite_monster', 'mini_boss', 'final_boss', 'reward_room',
]);

export const DUNGEONS = Object.freeze([
  {
    id: 'goblin_cave',
    name: 'Goblin Cave',
    type: 'solo',
    region: 'starter_village',
    recommendedLevel: { min: 1, max: 15 },
    difficulties: ['easy', 'normal'],
    maxMembers: 1,
    cooldownMs: 1 * 60 * 60 * 1000, // 1 hour
    rewards: { dungeonTokens: 5, gold: 100, raceXp: 75 },
  },
  {
    id: 'forest_temple',
    name: 'Forest Temple',
    type: 'party',
    region: 'emerald_forest',
    recommendedLevel: { min: 10, max: 30 },
    difficulties: ['easy', 'normal', 'hard'],
    maxMembers: 4,
    cooldownMs: 2 * 60 * 60 * 1000, // 2 hours
    rewards: { dungeonTokens: 15, gold: 300, raceXp: 200 },
  },
  {
    id: 'infernal_pit',
    name: 'Infernal Pit',
    type: 'race',
    region: 'infernal_wasteland',
    recommendedLevel: { min: 20, max: 40 },
    difficulties: ['normal', 'hard', 'expert'],
    maxMembers: 4,
    cooldownMs: 3 * 60 * 60 * 1000, // 3 hours
    rewards: { dungeonTokens: 25, gold: 500, raceXp: 300 },
  },
  {
    id: 'divine_tower',
    name: 'Divine Tower',
    type: 'evolution',
    region: 'divine_sanctuary',
    recommendedLevel: { min: 30, max: 50 },
    difficulties: ['hard', 'expert', 'nightmare'],
    maxMembers: 4,
    cooldownMs: 4 * 60 * 60 * 1000, // 4 hours
    rewards: { dungeonTokens: 35, gold: 800, raceXp: 400 },
  },
  {
    id: 'blood_crypt',
    name: 'Blood Crypt',
    type: 'boss',
    region: 'bloodmoon_city',
    recommendedLevel: { min: 35, max: 60 },
    difficulties: ['hard', 'expert', 'nightmare'],
    maxMembers: 6,
    cooldownMs: 6 * 60 * 60 * 1000, // 6 hours
    rewards: { dungeonTokens: 50, gold: 1200, raceXp: 500 },
  },
  {
    id: 'dragon_keep',
    name: 'Dragon Keep',
    type: 'party',
    region: 'dragon_highlands',
    recommendedLevel: { min: 45, max: 70 },
    difficulties: ['expert', 'nightmare', 'abyss'],
    maxMembers: 6,
    cooldownMs: 8 * 60 * 60 * 1000, // 8 hours
    rewards: { dungeonTokens: 75, gold: 1800, raceXp: 700 },
  },
  {
    id: 'shadow_spire',
    name: 'Shadow Spire',
    type: 'race',
    region: 'shadow_realm',
    recommendedLevel: { min: 55, max: 80 },
    difficulties: ['nightmare', 'abyss'],
    maxMembers: 6,
    cooldownMs: 10 * 60 * 60 * 1000, // 10 hours
    rewards: { dungeonTokens: 100, gold: 2500, raceXp: 900 },
  },
  {
    id: 'celestial_sanctum',
    name: 'Celestial Sanctum',
    type: 'awakening',
    region: 'celestial_realm',
    recommendedLevel: { min: 85, max: 100 },
    difficulties: ['abyss'],
    maxMembers: 8,
    cooldownMs: 12 * 60 * 60 * 1000, // 12 hours
    rewards: { dungeonTokens: 150, gold: 4000, raceXp: 1200 },
  },
]);

export function getDungeon(dungeonId) {
  return DUNGEONS.find((d) => d.id === dungeonId) ?? null;
}

export function getDungeonsByRegion(regionId) {
  return DUNGEONS.filter((d) => d.region === regionId);
}

/**
 * Dungeon instance state per player.
 * Tracked in data.dungeons as { dungeonId: { completedAt, attempts, cooldownUntil } }
 */

export function canEnterDungeon(data, dungeonId, now) {
  const dungeon = getDungeon(dungeonId);
  if (!dungeon) return { ok: false, reason: 'unknown dungeon' };
  if (!data.player) return { ok: false, reason: 'no player data' };

  const level = data.player.level;
  if (level < dungeon.recommendedLevel.min) {
    return { ok: false, reason: 'insufficient level', needed: dungeon.recommendedLevel.min };
  }

  const instances = data.dungeons ?? {};
  const state = instances[dungeonId];
  if (state) {
    if (Number(state.cooldownUntil ?? 0) > now) {
      const remaining = Math.ceil((state.cooldownUntil - now) / 60000);
      const reason = state.status === 'active' ? 'dungeon already active' : 'dungeon cooldown';
      return { ok: false, reason, remainingMinutes: remaining };
    }
  }

  return { ok: true, dungeon };
}

/**
 * Start a dungeon run: record entry time, set cooldown.
 * @param {object} data
 * @param {string} dungeonId
 * @param {number} now
 * @param {Array<string>} members - party member ids
 * @returns {{ok, instanceId, reason?}}
 */
export function startDungeon(data, dungeonId, now, members = []) {
  const check = canEnterDungeon(data, dungeonId, now);
  if (!check.ok) return check;

  const dungeon = check.dungeon;
  if (!data.dungeons) data.dungeons = {};
  if (!data.dungeons[dungeonId]) data.dungeons[dungeonId] = {};

  data.dungeons[dungeonId].startedAt = now;
  data.dungeons[dungeonId].cooldownUntil = now + dungeon.cooldownMs;
  data.dungeons[dungeonId].members = members;
  data.dungeons[dungeonId].status = 'active';

  const instanceId = `dungeon_${dungeonId}_${now}`;
  return { ok: true, instanceId, dungeon };
}

/**
 * Complete a dungeon run: apply cooldown, record completion, return rewards.
 * @param {object} data
 * @param {string} dungeonId
 * @param {number} now
 * @param {boolean} completed - whether the dungeon was cleared
 * @returns {{ok, reason?, rewards?, cooldownUntil?}}
 */
export function completeDungeon(data, dungeonId, now, completed = true) {
  const dungeon = getDungeon(dungeonId);
  if (!dungeon) return { ok: false, reason: 'unknown dungeon' };
  if (!data.dungeons) data.dungeons = {};

  const state = data.dungeons[dungeonId];
  state.cooldownUntil = now + dungeon.cooldownMs;
  state.status = completed ? 'completed' : 'failed';
  state.completedAt = now;

  const rewards = completed ? dungeon.rewards : {};
  if (completed) {
    // Apply rewards
    if (!data.currencies) data.currencies = {};
    if (rewards.dungeonTokens) {
      data.currencies.dungeonTokens = (data.currencies.dungeonTokens ?? 0) + rewards.dungeonTokens;
    }
    if (rewards.gold) {
      data.currencies.gold = (data.currencies.gold ?? 0) + rewards.gold;
    }
    if (!data.race.xp) data.race.xp = {};
    const activeRace = data.race.active;
    if (activeRace && rewards.raceXp) {
      data.race.xp[activeRace] = (data.race.xp[activeRace] ?? 0) + rewards.raceXp;
    }
  }

  return {
    ok: true,
    completed,
    rewards,
    cooldownUntil: state.cooldownUntil,
  };
}

/**
 * Get dungeon status summary for a player.
 * @param {object} data
 * @param {string} dungeonId
 * @param {number} now
 * @returns {{dungeon, state, canEnter, remainingMinutes?}}
 */
export function getDungeonStatus(data, dungeonId, now) {
  const dungeon = getDungeon(dungeonId);
  if (!dungeon) return { ok: false, reason: 'unknown dungeon' };
  const instances = data.dungeons ?? {};
  const state = instances[dungeonId] ?? {};
  const canEnter = (!state.cooldownUntil || state.cooldownUntil <= now) && state.status !== 'active';
  const remainingMinutes = canEnter
    ? 0
    : Math.ceil((Number(state.cooldownUntil ?? 0) - now) / 60000);
  return { ok: true, dungeon, state, canEnter, remainingMinutes };
}
