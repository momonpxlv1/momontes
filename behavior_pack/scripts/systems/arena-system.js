/**
 * PvP Arena & Ranking System.
 *
 * Competitive matches in a dedicated arena. No Race Steal, no Wanted points.
 * Rating changes based on match outcome and opponent rating. Season resets
 * partially at season end with peak-rank rewards.
 */

import { arenaRankForRating } from '../core/schema.js';

export const ARENA_MODES = Object.freeze(['1v1', '2v2', '3v3', 'ffa', 'guild']);

export const SEASON_DURATION_DAYS = 30;

/**
 * Calculate rating change for a match.
 * Uses a simplified ELO formula.
 * @param {number} playerRating
 * @param {number} opponentRating
 * @param {boolean} won
 * @param {number} kFactor - rating volatility (default 32)
 * @returns {number} rating delta (positive for win, negative for loss)
 */
export function calculateRatingChange(playerRating, opponentRating, won, kFactor = 32) {
  const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const actual = won ? 1 : 0;
  const delta = Math.round(kFactor * (actual - expected));
  return delta;
}

/**
 * Apply a match result to arena data.
 * @param {object} data - player arena data
 * @param {boolean} won
 * @param {number} opponentRating
 * @param {number} now
 * @returns {{ok, ratingChange, newRating, newRank, winStreak}}
 */
export function recordMatchResult(data, won, opponentRating, now) {
  if (!data.arena) data.arena = { rating: 0, rank: 'bronze', wins: 0, losses: 0, winStreak: 0, season: 1, peakRating: 0, peakRank: 'bronze' };

  const ratingChange = calculateRatingChange(data.arena.rating, opponentRating, won);
  data.arena.rating = Math.max(0, data.arena.rating + ratingChange);

  if (won) {
    data.arena.wins += 1;
    data.arena.winStreak += 1;
  } else {
    data.arena.losses += 1;
    data.arena.winStreak = 0;
  }

  const newRank = arenaRankForRating(data.arena.rating);
  data.arena.rank = newRank;

  // Track peak
  if (data.arena.rating > (data.arena.peakRating ?? 0)) {
    data.arena.peakRating = data.arena.rating;
    data.arena.peakRank = newRank;
  }

  return {
    ok: true,
    ratingChange,
    newRating: data.arena.rating,
    newRank,
    winStreak: data.arena.winStreak,
  };
}

/**
 * Season reset: partially reset rating, archive stats, start new season.
 * @param {object} data
 * @param {number} newSeason
 * @returns {{ok, newRating, newRank, season}}
 */
export function seasonReset(data, newSeason) {
  if (!data.arena) return { ok: false, error: 'no arena data' };

  // Partial reset: new rating = floor(old * 0.5 + 500) or keep at minimum bronze
  const oldRating = data.arena.rating;
  const newRating = Math.max(0, Math.floor(oldRating * 0.5));
  const newRank = arenaRankForRating(newRating);

  // Archive old season stats
  if (!data.arena.seasonHistory) data.arena.seasonHistory = [];
  data.arena.seasonHistory.push({
    season: data.arena.season,
    rating: oldRating,
    rank: data.arena.rank,
    peakRating: data.arena.peakRating ?? oldRating,
    peakRank: data.arena.peakRank ?? data.arena.rank,
    wins: data.arena.wins,
    losses: data.arena.losses,
    winStreak: data.arena.winStreak,
  });

  // Reset for new season
  data.arena.rating = newRating;
  data.arena.rank = newRank;
  data.arena.wins = 0;
  data.arena.losses = 0;
  data.arena.winStreak = 0;
  data.arena.season = newSeason;
  data.arena.peakRating = newRating;
  data.arena.peakRank = newRank;

  return { ok: true, newRating, newRank, season: newSeason };
}

/**
 * Matchmaking: find an opponent within rating range.
 * @param {Array<{id, rating}>} players
 * @param {number} playerRating
 * @param {number} range - initial rating range
 * @returns {object|null} matched player or null
 */
export function findMatch(players, playerRating, range = 200) {
  if (!Array.isArray(players) || players.length === 0) return null;

  // Sort by rating distance
  const candidates = players
    .map((p) => ({ ...p, distance: Math.abs(p.rating - playerRating) }))
    .filter((p) => p.distance <= range)
    .sort((a, b) => a.distance - b.distance);

  return candidates.length > 0 ? candidates[0] : null;
}

/**
 * Arena match rules validation.
 * @param {object} context
 * @returns {{ok, reason?}}
 */
export function validateArenaMatch(context) {
  const { isArena, raceStealAttempted, wantedPointsAttempted } = context;
  if (!isArena) return { ok: false, reason: 'not-in-arena' };
  if (raceStealAttempted) return { ok: false, reason: 'race-steal-not-allowed-in-arena' };
  if (wantedPointsAttempted) return { ok: false, reason: 'wanted-not-allowed-in-arena' };
  return { ok: true };
}

/**
 * Normalize HP/MP/Stamina for arena (optional equalization).
 * @param {object} data
 * @param {object} normalizedCaps
 * @returns {object} adjusted data (mutated)
 */
export function normalizeResourcesForArena(data, normalizedCaps = {}) {
  const caps = {
    maxHp: normalizedCaps.maxHp ?? 200,
    maxMp: normalizedCaps.maxMp ?? 100,
    maxStamina: normalizedCaps.maxStamina ?? 100,
  };
  if (data.resources) {
    data.resources.maxHp = Math.min(data.resources.maxHp, caps.maxHp);
    data.resources.maxMp = Math.min(data.resources.maxMp, caps.maxMp);
    data.resources.maxStamina = Math.min(data.resources.maxStamina, caps.maxStamina);
    data.resources.hp = Math.min(data.resources.hp, data.resources.maxHp);
    data.resources.mp = Math.min(data.resources.mp, data.resources.maxMp);
    data.resources.stamina = Math.min(data.resources.stamina, data.resources.maxStamina);
  }
  return data;
}

/**
 * Disconnect handling: if a player disconnects during a match,
 * the match is forfeited after a grace period.
 * @param {object} matchState
 * @param {string} disconnectedPlayerId
 * @param {number} now
 * @param {number} gracePeriodMs
 * @returns {{forfeit: boolean, winnerId?}}
 */
export function handleDisconnect(matchState, disconnectedPlayerId, now, gracePeriodMs = 30000) {
  if (!matchState || matchState.status !== 'active') return { forfeit: false };
  const graceExpiry = (matchState.disconnectGrace ?? now) + gracePeriodMs;
  if (now < graceExpiry) return { forfeit: false, graceExpiry };
  // Forfeit: the other player wins
  const winnerId = matchState.players.find((p) => p.id !== disconnectedPlayerId)?.id;
  return { forfeit: true, winnerId };
}

/**
 * Arena reward calculation based on match result and rank.
 * @param {boolean} won
 * @param {string} rank
 * @returns {{gold, pvpCoins, ratingBonus}}
 */
export function calculateArenaReward(won, rank) {
  const baseGold = won ? 50 : 15;
  const basePvpCoins = won ? 10 : 2;
  const rankMultiplier = {
    bronze: 1.0, silver: 1.1, gold: 1.25, platinum: 1.4,
    diamond: 1.6, master: 1.8, grandmaster: 2.0, mythic: 2.5,
  };
  const mult = rankMultiplier[rank] ?? 1.0;
  return {
    gold: Math.round(baseGold * mult),
    pvpCoins: Math.round(basePvpCoins * mult),
    ratingBonus: won ? 5 : 0,
  };
}

/**
 * Leaderboard entries for arena.
 * @param {Array<{id, name, arena}>} players
 * @param {string} sortBy - 'rating' | 'wins' | 'winRate' | 'winStreak'
 * @returns {Array}
 */
export function getArenaLeaderboard(players, sortBy = 'rating') {
  const entries = players
    .filter((p) => p.arena)
    .map((p) => ({
      id: p.id,
      name: p.name ?? p.id,
      rating: p.arena.rating ?? 0,
      rank: p.arena.rank ?? 'bronze',
      wins: p.arena.wins ?? 0,
      losses: p.arena.losses ?? 0,
      winStreak: p.arena.winStreak ?? 0,
      winRate: p.arena.wins + p.arena.losses > 0
        ? Math.round((p.arena.wins / (p.arena.wins + p.arena.losses)) * 1000) / 10
        : 0,
    }));

  const sortFns = {
    rating: (a, b) => b.rating - a.rating,
    wins: (a, b) => b.wins - a.wins,
    winRate: (a, b) => b.winRate - a.winRate,
    winStreak: (a, b) => b.winStreak - a.winStreak,
  };

  entries.sort(sortFns[sortBy] ?? sortFns.rating);
  return entries;
}
