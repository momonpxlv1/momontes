/**
 * Wanted System.
 *
 * Players who commit certain PvP actions (race steal, killing protected
 * players, repeated rule-breaking attacks) gain Wanted Points. Points map to
 * a Wanted Level (0-5) which determines the bounty on their head.
 *
 * Wanted is reduced through redemption quests, fines, or defeating bounty
 * hunters. Logout does not clear Wanted.
 */

export const WANTED_LEVELS = Object.freeze([
  { level: 0, name: 'Innocent', minPoints: 0, bounty: 0 },
  { level: 1, name: 'Suspect', minPoints: 1, bounty: 100 },
  { level: 2, name: 'Criminal', minPoints: 50, bounty: 300 },
  { level: 3, name: 'Outlaw', minPoints: 150, bounty: 750 },
  { level: 4, name: 'Notorious', minPoints: 300, bounty: 1500 },
  { level: 5, name: 'Most Wanted', minPoints: 500, bounty: 3000 },
]);

export const WANTED_ACTIONS = Object.freeze({
  raceSteal: 50,
  killProtectedPlayer: 30,
  repeatedAttack: 10,
  questInterference: 20,
});

export function wantedLevelForPoints(points) {
  let level = 0;
  for (const entry of WANTED_LEVELS) {
    if (points >= entry.minPoints) level = entry.level;
  }
  return level;
}

export function bountyForLevel(level) {
  const entry = WANTED_LEVELS.find((w) => w.level === level);
  return entry ? entry.bounty : 0;
}

export function wantedNameForLevel(level) {
  const entry = WANTED_LEVELS.find((w) => w.level === level);
  return entry ? entry.name : 'Unknown';
}

/**
 * Add wanted points to a player. Recalculates level and bounty.
 * @param {object} data
 * @param {string} action - key from WANTED_ACTIONS or a number
 * @param {number} [customAmount] - override amount
 * @returns {{ok, level, points, bounty, leveledUp}}
 */
export function addWantedPoints(data, action, customAmount) {
  if (!data.bounty) data.bounty = { wantedLevel: 0, wantedPoints: 0, bountyValue: 0, totalBountyClaims: 0 };
  const amount = customAmount ?? WANTED_ACTIONS[action] ?? 0;
  if (amount <= 0) return { ok: false, error: 'invalid amount' };

  const oldLevel = data.bounty.wantedLevel;
  data.bounty.wantedPoints += amount;
  const newLevel = wantedLevelForPoints(data.bounty.wantedPoints);
  data.bounty.wantedLevel = newLevel;
  data.bounty.bountyValue = bountyForLevel(newLevel);

  return { ok: true, level: newLevel, points: data.bounty.wantedPoints, bounty: data.bounty.bountyValue, leveledUp: newLevel > oldLevel };
}

/**
 * Reduce wanted points (redemption). Does not go below 0.
 * @param {object} data
 * @param {number} amount
 * @returns {{ok, level, points, bounty}}
 */
export function reduceWantedPoints(data, amount) {
  if (!data.bounty) data.bounty = { wantedLevel: 0, wantedPoints: 0, bountyValue: 0, totalBountyClaims: 0 };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: 'amount must be positive integer' };
  data.bounty.wantedPoints = Math.max(0, data.bounty.wantedPoints - amount);
  const newLevel = wantedLevelForPoints(data.bounty.wantedPoints);
  data.bounty.wantedLevel = newLevel;
  data.bounty.bountyValue = bountyForLevel(newLevel);
  return { ok: true, level: newLevel, points: data.bounty.wantedPoints, bounty: data.bounty.bountyValue };
}

/**
 * Pay a fine to reduce wanted to 0.
 * @param {object} data
 * @param {number} fineAmount - gold cost
 * @returns {{ok, error?, goldCost}}
 */
export function payFine(data, fineAmount) {
  if (!data.bounty || data.bounty.wantedLevel === 0) return { ok: false, error: 'not-wanted' };
  const fine = fineAmount ?? data.bounty.bountyValue * 2;
  if (!Number.isInteger(fine) || fine <= 0) return { ok: false, error: 'invalid fine' };
  data.bounty.wantedPoints = 0;
  data.bounty.wantedLevel = 0;
  data.bounty.bountyValue = 0;
  return { ok: true, goldCost: fine };
}

export function isWanted(data) {
  return (data?.bounty?.wantedLevel ?? 0) > 0;
}
