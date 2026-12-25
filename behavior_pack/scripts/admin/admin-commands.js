/**
 * Admin System.
 *
 * Admins are identified by stable player IDs (not usernames). Admin commands
 * are server-authoritative and logged for audit. All admin actions require
 * the player to be in the configured admin list.
 */

export const ADMIN_COMMANDS = Object.freeze([
  { id: 'admin', label: 'Admin Dashboard', description: 'Buka dashboard admin' },
  { id: 'setlevel', label: 'Set Level', description: 'Ubah level pemain' },
  { id: 'setrace', label: 'Set Race', description: 'Atur ras pemain' },
  { id: 'setrank', label: 'Set Rank', description: 'Atur rank evolusi' },
  { id: 'addexp', label: 'Add EXP', description: 'Berikan EXP' },
  { id: 'additem', label: 'Add Item', description: 'Berikan item' },
  { id: 'resetstats', label: 'Reset Stats', description: 'Reset atribut' },
  { id: 'resetplayer', label: 'Reset Player', description: 'Reset data pemain' },
  { id: 'givepoints', label: 'Give Points', description: 'Berikan stat points' },
  { id: 'setwanted', label: 'Set Wanted', description: 'Atur Wanted' },
  { id: 'setrating', label: 'Set Rating', description: 'Atur Arena Rating' },
  { id: 'setmastery', label: 'Set Mastery', description: 'Atur Race Mastery' },
  { id: 'setawakening', label: 'Set Awakening', description: 'Atur Awakening' },
  { id: 'setregion', label: 'Set Region', description: 'Atur region' },
  { id: 'startevent', label: 'Start Event', description: 'Mulai event' },
]);

export const ADMIN_ACTIONS = Object.freeze([
  'setLevel', 'setRace', 'setRank', 'addExp', 'addItem',
  'resetStats', 'resetPlayer', 'givePoints', 'setWanted',
  'setRating', 'setMastery', 'setAwakening', 'setRegion', 'startEvent',
]);

/**
 * Check if a player is an admin.
 * @param {string} playerId
 * @param {Array<string>} adminIds
 * @returns {boolean}
 */
export function isAdmin(playerId, adminIds = []) {
  return typeof playerId === 'string' && Array.isArray(adminIds) && adminIds.includes(playerId);
}

/**
 * Validate an admin action request.
 * @param {string} playerId
 * @param {string} action
 * @param {Array<string>} adminIds
 * @returns {{ok, reason?}}
 */
export function validateAdminAction(playerId, action, adminIds = []) {
  if (!isAdmin(playerId, adminIds)) {
    return { ok: false, reason: 'not admin' };
  }
  if (!ADMIN_ACTIONS.includes(action)) {
    return { ok: false, reason: 'unknown action' };
  }
  return { ok: true };
}

/**
 * Execute admin setLevel.
 * @param {object} data
 * @param {number} level
 * @returns {{ok, reason?}}
 */
export function adminSetLevel(data, level) {
  if (!Number.isInteger(level) || level < 1 || level > 100) {
    return { ok: false, reason: 'invalid level (1-100)' };
  }
  if (!data.player) data.player = {};
  data.player.level = level;
  return { ok: true };
}

/**
 * Execute admin setRace.
 * @param {object} data
 * @param {string} raceId
 * @returns {{ok, reason?}}
 */
export function adminSetRace(data, raceId) {
  if (!data.race) data.race = { active: null, collection: [], ranks: {}, mastery: {}, xp: {} };
  if (!Array.isArray(data.race.collection)) data.race.collection = [];
  if (!data.race.collection.includes(raceId)) {
    data.race.collection.push(raceId);
    data.race.ranks[raceId] = 'E';
    data.race.mastery[raceId] = 0;
    data.race.xp[raceId] = 0;
    if (!data.awakening) data.awakening = {};
    if (!data.awakening[raceId]) data.awakening[raceId] = { stage: 'dormant', unlocked: false };
  }
  data.race.active = raceId;
  return { ok: true };
}

/**
 * Execute admin setRank.
 * @param {object} data
 * @param {string} raceId
 * @param {string} rank
 * @returns {{ok, reason?}}
 */
export function adminSetRank(data, raceId, rank) {
  const validRanks = ['E', 'D', 'C', 'B', 'A'];
  if (!validRanks.includes(rank)) return { ok: false, reason: 'invalid rank' };
  if (!data.race) data.race = { active: null, collection: [], ranks: {}, mastery: {}, xp: {} };
  if (!data.race.ranks) data.race.ranks = {};
  if (!data.race.collection.includes(raceId)) {
    data.race.collection.push(raceId);
  }
  data.race.ranks[raceId] = rank;
  return { ok: true };
}

/**
 * Execute admin addExp.
 * @param {object} data
 * @param {number} amount
 * @returns {{ok, reason?}}
 */
export function adminAddExp(data, amount) {
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, reason: 'amount must be positive integer' };
  if (!data.player) data.player = {};
  if (typeof data.player.exp !== 'number') data.player.exp = 0;
  data.player.exp += amount;
  return { ok: true };
}

/**
 * Execute admin givePoints.
 * @param {object} data
 * @param {number} points
 * @returns {{ok, reason?}}
 */
export function adminGivePoints(data, points) {
  if (!Number.isInteger(points) || points <= 0) return { ok: false, reason: 'points must be positive integer' };
  if (!data.player) data.player = {};
  if (typeof data.player.statPoints !== 'number') data.player.statPoints = 0;
  data.player.statPoints += points;
  return { ok: true };
}

/**
 * Execute admin resetStats.
 * @param {object} data
 * @returns {{ok, reason?}}
 */
export function adminResetStats(data) {
  if (!data.player) data.player = {};
  const totalSpent = Object.values(data.player.stats ?? {}).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0);
  data.player.stats = { str: 0, vit: 0, agi: 0, int: 0, dex: 0, luk: 0 };
  data.player.statPoints = (data.player.statPoints ?? 0) + totalSpent;
  return { ok: true, refundedPoints: totalSpent };
}

/**
 * Execute admin resetPlayer (full data reset).
 * @param {object} data
 * @returns {{ok, reason?}}
 */
export function adminResetPlayer(data) {
  // This is a marker; the caller should replace the entire data object
  // with createDefaultPlayerData(). We just return a signal.
  return { ok: true, reset: true };
}

/**
 * Execute admin setWanted.
 * @param {object} data
 * @param {number} level
 * @returns {{ok, reason?}}
 */
export function adminSetWanted(data, level) {
  if (!Number.isInteger(level) || level < 0 || level > 5) {
    return { ok: false, reason: 'level must be 0-5' };
  }
  if (!data.bounty) data.bounty = { wantedLevel: 0, wantedPoints: 0, bountyValue: 0, totalBountyClaims: 0 };
  data.bounty.wantedLevel = level;
  data.bounty.wantedPoints = level === 0 ? 0 : [0, 1, 50, 150, 300, 500][level];
  data.bounty.bountyValue = [0, 100, 300, 750, 1500, 3000][level];
  return { ok: true };
}

/**
 * Execute admin setRating.
 * @param {object} data
 * @param {number} rating
 * @returns {{ok, reason?}}
 */
export function adminSetRating(data, rating) {
  if (!Number.isInteger(rating) || rating < 0) {
    return { ok: false, reason: 'rating must be non-negative integer' };
  }
  if (!data.arena) data.arena = { rating: 0, rank: 'bronze', wins: 0, losses: 0, winStreak: 0, season: 1 };
  data.arena.rating = rating;
  // Recalculate rank
  const ranks = [
    { min: 0, max: 499, id: 'bronze' },
    { min: 500, max: 999, id: 'silver' },
    { min: 1000, max: 1499, id: 'gold' },
    { min: 1500, max: 1999, id: 'platinum' },
    { min: 2000, max: 2499, id: 'diamond' },
    { min: 2500, max: 2999, id: 'master' },
    { min: 3000, max: 3499, id: 'grandmaster' },
    { min: 3500, max: Infinity, id: 'mythic' },
  ];
  const rank = ranks.find((r) => rating >= r.min && rating <= r.max);
  data.arena.rank = rank ? rank.id : 'bronze';
  return { ok: true };
}

/**
 * Execute admin setMastery.
 * @param {object} data
 * @param {string} raceId
 * @param {number} mastery
 * @returns {{ok, reason?}}
 */
export function adminSetMastery(data, raceId, mastery) {
  if (!Number.isInteger(mastery) || mastery < 0) {
    return { ok: false, reason: 'mastery must be non-negative integer' };
  }
  if (!data.race) data.race = { active: null, collection: [], ranks: {}, mastery: {}, xp: {} };
  if (!data.race.mastery) data.race.mastery = {};
  data.race.mastery[raceId] = mastery;
  return { ok: true };
}

/**
 * Execute admin setAwakening.
 * @param {object} data
 * @param {string} raceId
 * @param {string} stage
 * @returns {{ok, reason?}}
 */
export function adminSetAwakening(data, raceId, stage) {
  const validStages = ['dormant', 'awakened', 'enhanced', 'transcendent'];
  if (!validStages.includes(stage)) return { ok: false, reason: 'invalid stage' };
  if (!data.awakening) data.awakening = {};
  data.awakening[raceId] = {
    stage,
    unlocked: stage !== 'dormant',
    activeUntil: 0,
    cooldownUntil: 0,
  };
  return { ok: true };
}

/**
 * Execute admin setRegion (discover a region).
 * @param {object} data
 * @param {string} regionId
 * @returns {{ok, reason?}}
 */
export function adminSetRegion(data, regionId) {
  if (!data.world) data.world = { discoveredRegions: [], discoveredLocations: [] };
  if (!data.world.discoveredRegions) data.world.discoveredRegions = [];
  if (!data.world.discoveredRegions.includes(regionId)) {
    data.world.discoveredRegions.push(regionId);
  }
  return { ok: true };
}

/**
 * Execute admin addItem (grant material/item count).
 * @param {object} data
 * @param {string} itemId
 * @param {number} amount
 * @returns {{ok, reason?}}
 */
export function adminAddItem(data, itemId, amount) {
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, reason: 'amount must be positive integer' };
  if (!data.materials) data.materials = {};
  data.materials[itemId] = (data.materials[itemId] ?? 0) + amount;
  return { ok: true };
}
