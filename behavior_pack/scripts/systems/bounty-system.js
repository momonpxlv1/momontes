/**
 * Bounty System.
 *
 * Players can hunt Wanted targets for rewards. All claims are validated
 * server-side. Anti-farming measures prevent repeated claims on the same
 * target within a cooldown window.
 */

import { wantedLevelForPoints, bountyForLevel, wantedNameForLevel } from './wanted-system.js';

const BOUNTY_CLAIM_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour per target
const MAX_BOUNTY_HISTORY = 100;

/**
 * Check if a hunter can claim a bounty on a target.
 * @param {object} hunterData
 * @param {object} targetData
 * @param {string} targetId
 * @param {string} hunterId
 * @param {number} now
 * @returns {{ok, reason?, bounty?}}
 */
export function canClaimBounty(hunterData, targetData, targetId, hunterId, now) {
  if (hunterId === targetId) return { ok: false, reason: 'cannot-hunt-self' };
  if (!targetData?.bounty || targetData.bounty.wantedLevel === 0) {
    return { ok: false, reason: 'target-not-wanted' };
  }

  const bounty = targetData.bounty.bountyValue;
  if (bounty <= 0) return { ok: false, reason: 'no-bounty' };

  // Anti-farming: check claim history
  const history = hunterData?.bountyHistory ?? {};
  const lastClaim = history[targetId];
  if (lastClaim && now - Number(lastClaim) < BOUNTY_CLAIM_COOLDOWN_MS) {
    return { ok: false, reason: 'target-on-claim-cooldown' };
  }

  return { ok: true, bounty };
}

/**
 * Claim a bounty reward after the hunter has defeated the target.
 * @param {object} hunterData
 * @param {object} targetData
 * @param {string} targetId
 * @param {string} hunterId
 * @param {number} now
 * @returns {{ok, reason?, reward?}}
 */
export function claimBounty(hunterData, targetData, targetId, hunterId, now) {
  const check = canClaimBounty(hunterData, targetData, targetId, hunterId, now);
  if (!check.ok) return check;

  const bounty = check.bounty;

  // Record claim history
  if (!hunterData.bountyHistory) hunterData.bountyHistory = {};
  hunterData.bountyHistory[targetId] = now;

  // Prune history
  const keys = Object.keys(hunterData.bountyHistory);
  if (keys.length > MAX_BOUNTY_HISTORY) {
    keys.sort((a, b) => Number(hunterData.bountyHistory[a]) - Number(hunterData.bountyHistory[b]));
    for (const stale of keys.slice(0, keys.length - MAX_BOUNTY_HISTORY)) {
      delete hunterData.bountyHistory[stale];
    }
  }

  // Grant reward to hunter
  if (!hunterData.currencies) hunterData.currencies = {};
  hunterData.currencies.gold = (hunterData.currencies.gold ?? 0) + bounty;

  // Increment hunter's bounty claim count
  if (!hunterData.bounty) hunterData.bounty = { wantedLevel: 0, wantedPoints: 0, bountyValue: 0, totalBountyClaims: 0 };
  hunterData.bounty.totalBountyClaims = (hunterData.bounty.totalBountyClaims ?? 0) + 1;

  // Reduce target's wanted level (partial reduction, not full clear)
  const reduction = Math.floor(targetData.bounty.wantedPoints * 0.5);
  targetData.bounty.wantedPoints = Math.max(0, targetData.bounty.wantedPoints - reduction);
  const newLevel = wantedLevelForPoints(targetData.bounty.wantedPoints);
  targetData.bounty.wantedLevel = newLevel;
  targetData.bounty.bountyValue = bountyForLevel(newLevel);

  return { ok: true, reward: bounty, targetNewLevel: newLevel };
}

/**
 * Get bounty board entries for wanted players.
 * @param {Array<{id: string, data: object}>} players
 * @returns {Array<{id, name?, wantedLevel, bounty, wantedPoints}>}
 */
export function getBountyBoard(players) {
  const entries = [];
  for (const { id, data, name } of players) {
    if (!data?.bounty || data.bounty.wantedLevel === 0) continue;
    entries.push({
      id,
      name: name ?? id,
      wantedLevel: data.bounty.wantedLevel,
      wantedName: wantedNameForLevel(data.bounty.wantedLevel),
      bounty: data.bounty.bountyValue,
      wantedPoints: data.bounty.wantedPoints,
    });
  }
  // Sort by bounty descending
  entries.sort((a, b) => b.bounty - a.bounty);
  return entries;
}

// Re-export wanted helpers for convenience
export { wantedLevelForPoints, bountyForLevel, wantedNameForLevel } from './wanted-system.js';
