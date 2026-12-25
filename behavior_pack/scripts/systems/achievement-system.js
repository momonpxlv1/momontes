/**
 * Achievement System.
 *
 * Achievements track progress across categories: Combat, Race, Evolution,
 * Awakening, Exploration, Dungeon, Boss, PvP, Social, Collection.
 * Rewards: Gold, Title, Cosmetic, Material, Achievement Points.
 */

export const ACHIEVEMENT_CATEGORIES = Object.freeze([
  'combat', 'race', 'evolution', 'awakening', 'exploration',
  'dungeon', 'boss', 'pvp', 'social', 'collection',
]);

export const ACHIEVEMENTS = Object.freeze([
  // Combat
  { id: 'first_blood', category: 'combat', name: 'First Blood', description: 'Kill your first monster', target: 1, objective: 'kill_monster', reward: { gold: 50, achievementPoints: 10 } },
  { id: 'monster_hunter_100', category: 'combat', name: 'Monster Hunter', description: 'Kill 100 monsters', target: 100, objective: 'kill_monster', reward: { gold: 500, achievementPoints: 50 } },
  { id: 'boss_slayer', category: 'boss', name: 'Boss Slayer', description: 'Defeat a boss', target: 1, objective: 'kill_boss', reward: { gold: 200, achievementPoints: 25 } },
  // Race
  { id: 'first_race', category: 'race', name: 'First Race', description: 'Collect your first race', target: 1, objective: 'collect_race', reward: { gold: 100, achievementPoints: 15 } },
  { id: 'race_collector_5', category: 'collection', name: 'Race Collector', description: 'Collect 5 races', target: 5, objective: 'collect_race', reward: { gold: 500, achievementPoints: 50 } },
  { id: 'race_collector_all', category: 'collection', name: 'Master Collector', description: 'Collect all 15 races', target: 15, objective: 'collect_race', reward: { gold: 2000, achievementPoints: 200, cosmetic: 'aura_astral' } },
  // Evolution
  { id: 'first_evolution', category: 'evolution', name: 'First Evolution', description: 'Evolve a race to Rank D', target: 1, objective: 'evolve', reward: { gold: 200, achievementPoints: 25 } },
  { id: 'rank_a', category: 'evolution', name: 'Rank A Achieved', description: 'Reach Rank A on any race', target: 1, objective: 'reach_rank_a', reward: { gold: 1000, achievementPoints: 100, title: 'demon_lord' } },
  // Awakening
  { id: 'first_awakening', category: 'awakening', name: 'First Awakening', description: 'Awaken a race', target: 1, objective: 'awaken', reward: { gold: 500, achievementPoints: 50 } },
  { id: 'transcendent', category: 'awakening', name: 'Transcendent', description: 'Reach Transcendent awakening', target: 1, objective: 'reach_transcendent', reward: { gold: 2000, achievementPoints: 200, cosmetic: 'wings_celestial' } },
  // Exploration
  { id: 'explorer_3', category: 'exploration', name: 'Explorer', description: 'Discover 3 regions', target: 3, objective: 'discover_region', reward: { gold: 150, achievementPoints: 20 } },
  { id: 'world_explorer', category: 'exploration', name: 'World Explorer', description: 'Discover all 10 regions', target: 10, objective: 'discover_region', reward: { gold: 1000, achievementPoints: 100, title: 'world_explorer' } },
  // Dungeon
  { id: 'dungeon_clear', category: 'dungeon', name: 'Dungeon Clear', description: 'Complete a dungeon', target: 1, objective: 'complete_dungeon', reward: { gold: 200, achievementPoints: 25 } },
  { id: 'dungeon_nightmare', category: 'dungeon', name: 'Nightmare Conqueror', description: 'Complete a Nightmare dungeon', target: 1, objective: 'complete_nightmare_dungeon', reward: { gold: 1000, achievementPoints: 100, title: 'dungeon_conqueror' } },
  // PvP
  { id: 'first_pvp_win', category: 'pvp', name: 'First Victory', description: 'Win your first PvP match', target: 1, objective: 'pvp_win', reward: { gold: 100, achievementPoints: 15 } },
  { id: 'pvp_50_wins', category: 'pvp', name: 'PvP Veteran', description: 'Win 50 PvP matches', target: 50, objective: 'pvp_win', reward: { gold: 1000, achievementPoints: 100 } },
  // Bounty
  { id: 'first_bounty', category: 'pvp', name: 'First Bounty', description: 'Claim your first bounty', target: 1, objective: 'claim_bounty', reward: { gold: 100, achievementPoints: 15 } },
  // Social
  { id: 'join_guild', category: 'social', name: 'Guild Member', description: 'Join a guild', target: 1, objective: 'join_guild', reward: { gold: 50, achievementPoints: 10 } },
  { id: 'create_guild', category: 'social', name: 'Guild Leader', description: 'Create a guild', target: 1, objective: 'create_guild', reward: { gold: 200, achievementPoints: 25 } },
  // Boss
  { id: 'world_boss_participant', category: 'boss', name: 'World Boss Participant', description: 'Participate in a World Boss fight', target: 1, objective: 'world_boss_participate', reward: { gold: 500, achievementPoints: 50, title: 'world_savior' } },
]);

export function getAchievement(id) {
  return ACHIEVEMENTS.find((a) => a.id === id) ?? null;
}

export function getAchievementsByCategory(category) {
  return ACHIEVEMENTS.filter((a) => a.category === category);
}

/**
 * Achievement progress tracking.
 * data.achievements = { achievementId: { progress: number, completed: boolean, claimed: boolean } }
 */

export function getAchievementProgress(data, achievementId) {
  if (!data?.achievements) return 0;
  return data.achievements[achievementId]?.progress ?? 0;
}

export function updateAchievementProgress(data, objectiveType, amount = 1) {
  if (!data.achievements) data.achievements = {};
  const completed = [];

  for (const achievement of ACHIEVEMENTS) {
    if (achievement.objective !== objectiveType) continue;
    if (!data.achievements[achievement.id]) {
      data.achievements[achievement.id] = { progress: 0, completed: false, claimed: false };
    }
    const progress = data.achievements[achievement.id];
    if (progress.completed) continue;

    progress.progress = Math.min(achievement.target, progress.progress + amount);
    if (progress.progress >= achievement.target) {
      progress.completed = true;
      completed.push(achievement.id);
    }
  }

  return completed;
}

/**
 * Claim achievement reward.
 * @param {object} data
 * @param {string} achievementId
 * @returns {{ok, reason?, rewards?}}
 */
export function claimAchievementReward(data, achievementId) {
  const achievement = getAchievement(achievementId);
  if (!achievement) return { ok: false, reason: 'unknown achievement' };

  if (!data.achievements) data.achievements = {};
  const progress = data.achievements[achievementId];
  if (!progress || !progress.completed) return { ok: false, reason: 'not completed' };
  if (progress.claimed) return { ok: false, reason: 'already claimed' };

  const reward = achievement.reward;
  if (!data.currencies) data.currencies = {};
  if (reward.gold) data.currencies.gold = (data.currencies.gold ?? 0) + reward.gold;

  if (reward.title) {
    if (!data.titles) data.titles = { unlocked: [], active: null };
    if (!data.titles.unlocked) data.titles.unlocked = [];
    if (!data.titles.unlocked.includes(reward.title)) {
      data.titles.unlocked.push(reward.title);
    }
  }

  if (reward.cosmetic) {
    if (!data.cosmetics) data.cosmetics = { owned: [], equipped: {} };
    if (!data.cosmetics.owned) data.cosmetics.owned = [];
    if (!data.cosmetics.owned.includes(reward.cosmetic)) {
      data.cosmetics.owned.push(reward.cosmetic);
    }
  }

  if (reward.material) {
    if (!data.materials) data.materials = {};
    data.materials[reward.material] = (data.materials[reward.material] ?? 0) + (reward.materialCount ?? 1);
  }

  if (!data.achievementPoints) data.achievementPoints = 0;
  data.achievementPoints += reward.achievementPoints ?? 0;

  progress.claimed = true;
  return { ok: true, rewards: reward };
}

/**
 * Get achievement summary for a player.
 * @param {object} data
 * @returns {{total, completed, claimed, points}}
 */
export function getAchievementSummary(data) {
  if (!data.achievements) return { total: ACHIEVEMENTS.length, completed: 0, claimed: 0, points: 0 };
  let completed = 0;
  let claimed = 0;
  for (const a of ACHIEVEMENTS) {
    const p = data.achievements[a.id];
    if (p?.completed) completed++;
    if (p?.claimed) claimed++;
  }
  return {
    total: ACHIEVEMENTS.length,
    completed,
    claimed,
    points: data.achievementPoints ?? 0,
  };
}

/**
 * Get achievements by category with progress.
 * @param {object} data
 * @param {string} category
 * @returns {Array}
 */
export function getAchievementsByCategoryWithProgress(data, category) {
  return ACHIEVEMENTS
    .filter((a) => a.category === category)
    .map((a) => {
      const progress = data?.achievements?.[a.id];
      return {
        id: a.id,
        name: a.name,
        description: a.description,
        target: a.target,
        progress: progress?.progress ?? 0,
        completed: progress?.completed ?? false,
        claimed: progress?.claimed ?? false,
        reward: a.reward,
      };
    });
}
