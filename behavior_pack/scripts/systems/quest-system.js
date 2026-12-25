/**
 * Quest System.
 *
 * Quests are the primary source of EXP, Race XP, mastery, materials and
 * currency. Each quest has a type, requirements, objectives with progress,
 * and rewards. Server-authoritative code validates completion before granting
 * rewards.
 */

export const QUEST_TYPES = Object.freeze([
  'daily', 'weekly', 'race', 'evolution', 'pvp', 'exploration',
  'boss', 'guild', 'bounty', 'awakening',
]);

export const QUESTS = Object.freeze({
  daily_kill_20: {
    id: 'daily_kill_20',
    type: 'daily',
    name: 'Monster Hunter',
    description: 'Kill 20 monsters',
    objectives: [{ type: 'kill_monster', target: 20 }],
    rewards: { playerExp: 100, raceXp: 50, gold: 50 },
  },
  daily_mine_10: {
    id: 'daily_mine_10',
    type: 'daily',
    name: 'Miner',
    description: 'Mine 10 blocks',
    objectives: [{ type: 'mine_block', target: 10 }],
    rewards: { playerExp: 50, raceXp: 25, gold: 25 },
  },
  race_skill_50: {
    id: 'race_skill_50',
    type: 'race',
    name: 'Skill Training',
    description: 'Use race skill 50 times',
    objectives: [{ type: 'use_skill', target: 50 }],
    rewards: { playerExp: 200, raceXp: 100, raceMastery: 50 },
  },
  pvp_win_5: {
    id: 'pvp_win_5',
    type: 'pvp',
    name: 'PvP Challenger',
    description: 'Win 5 PvP battles',
    objectives: [{ type: 'pvp_win', target: 5 }],
    rewards: { playerExp: 150, raceXp: 75, pvpCoins: 25 },
  },
  explore_regions: {
    id: 'explore_regions',
    type: 'exploration',
    name: 'World Explorer',
    description: 'Discover 3 new regions',
    objectives: [{ type: 'discover_region', target: 3 }],
    rewards: { playerExp: 300, raceXp: 150, gold: 100 },
  },
  boss_kill_1: {
    id: 'boss_kill_1',
    type: 'boss',
    name: 'Boss Slayer',
    description: 'Defeat a boss',
    objectives: [{ type: 'kill_boss', target: 1 }],
    rewards: { playerExp: 500, raceXp: 250, raceMastery: 100, gold: 200 },
  },
  evolution_trial: {
    id: 'evolution_trial',
    type: 'evolution',
    name: 'Evolution Trial',
    description: 'Complete the evolution trial',
    objectives: [{ type: 'complete_trial', target: 1 }],
    rewards: { playerExp: 1000, raceXp: 500, raceMastery: 200 },
  },
  awakening_trial: {
    id: 'awakening_trial',
    type: 'awakening',
    name: 'Awakening Trial',
    description: 'Complete the awakening trial',
    objectives: [{ type: 'complete_trial', target: 1 }],
    rewards: { playerExp: 1500, raceXp: 750, raceMastery: 300 },
  },
});

export function getQuest(id) {
  return QUESTS[id] ?? null;
}

export function getQuestsByType(type) {
  return Object.values(QUESTS).filter((q) => q.type === type);
}

/**
 * Initialize quest progress for a player.
 * @param {object} data
 * @param {string} questId
 * @returns {{ok, error?}}
 */
export function acceptQuest(data, questId) {
  const quest = getQuest(questId);
  if (!quest) return { ok: false, error: 'unknown quest' };
  if (!data.quests) data.quests = {};
  if (data.quests[questId]) return { ok: false, error: 'quest already active' };
  data.quests[questId] = {
    id: questId,
    progress: quest.objectives.map(() => 0),
    completed: false,
    claimed: false,
    acceptedAt: Date.now(),
  };
  return { ok: true };
}

/**
 * Update quest progress by objective type.
 * @param {object} data
 * @param {string} objectiveType
 * @param {number} amount
 * @returns {string[]} list of quest IDs that became completable
 */
export function updateQuestProgress(data, objectiveType, amount = 1) {
  if (!data.quests) return [];
  const completed = [];
  for (const [questId, progress] of Object.entries(data.quests)) {
    if (progress.completed || progress.claimed) continue;
    const quest = getQuest(questId);
    if (!quest) continue;
    for (let i = 0; i < quest.objectives.length; i++) {
      if (quest.objectives[i].type === objectiveType) {
        progress.progress[i] = Math.min(quest.objectives[i].target, (progress.progress[i] ?? 0) + amount);
      }
    }
    if (progress.progress.every((p, i) => p >= quest.objectives[i].target)) {
      progress.completed = true;
      completed.push(questId);
    }
  }
  return completed;
}

/**
 * Claim rewards for a completed quest.
 * @param {object} data
 * @param {string} questId
 * @returns {{ok, error?, rewards?}}
 */
export function claimQuestReward(data, questId) {
  const quest = getQuest(questId);
  if (!quest) return { ok: false, error: 'unknown quest' };
  const progress = data?.quests?.[questId];
  if (!progress) return { ok: false, error: 'quest not accepted' };
  if (!progress.completed) return { ok: false, error: 'quest not completed' };
  if (progress.claimed) return { ok: false, error: 'already claimed' };

  const rewards = quest.rewards;
  // Grant currencies
  if (rewards.gold) {
    if (!data.currencies) data.currencies = {};
    data.currencies.gold = (data.currencies.gold ?? 0) + rewards.gold;
  }
  if (rewards.pvpCoins) {
    if (!data.currencies) data.currencies = {};
    data.currencies.pvpCoins = (data.currencies.pvpCoins ?? 0) + rewards.pvpCoins;
  }
  if (rewards.dungeonTokens) {
    if (!data.currencies) data.currencies = {};
    data.currencies.dungeonTokens = (data.currencies.dungeonTokens ?? 0) + rewards.dungeonTokens;
  }

  // Grant EXP and Race XP
  if (rewards.playerExp) {
    // Caller should apply via addExp; store as pending
    if (!data.pendingExp) data.pendingExp = 0;
    data.pendingExp += rewards.playerExp;
  }
  if (rewards.raceXp) {
    const activeRace = data.race?.active;
    if (activeRace) {
      if (!data.race.xp) data.race.xp = {};
      data.race.xp[activeRace] = (data.race.xp[activeRace] ?? 0) + rewards.raceXp;
    }
  }
  if (rewards.raceMastery) {
    const activeRace = data.race?.active;
    if (activeRace) {
      if (!data.race.mastery) data.race.mastery = {};
      data.race.mastery[activeRace] = (data.race.mastery[activeRace] ?? 0) + rewards.raceMastery;
    }
  }

  progress.claimed = true;
  return { ok: true, rewards };
}

export function getActiveQuests(data) {
  if (!data.quests) return [];
  return Object.entries(data.quests)
    .filter(([, p]) => !p.claimed)
    .map(([id, p]) => {
      const quest = getQuest(id);
      return { id, name: quest?.name ?? id, type: quest?.type, progress: p.progress, completed: p.completed };
    });
}
