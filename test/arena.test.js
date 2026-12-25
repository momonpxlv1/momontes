import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateRatingChange,
  recordMatchResult,
  seasonReset,
  findMatch,
  validateArenaMatch,
  normalizeResourcesForArena,
  handleDisconnect,
  calculateArenaReward,
  getArenaLeaderboard,
} from '../behavior_pack/scripts/systems/arena-system.js';

test('calculateRatingChange rewards upsets more', () => {
  const lowVsHigh = calculateRatingChange(500, 1000, true, 32);
  const highVsLow = calculateRatingChange(1000, 500, true, 32);
  assert.ok(lowVsHigh > highVsLow);
  assert.ok(calculateRatingChange(1000, 1000, false, 32) < 0);
});

test('recordMatchResult updates rating, wins, streak', () => {
  const data = { arena: { rating: 1000, rank: 'bronze', wins: 0, losses: 0, winStreak: 0, season: 1 } };
  const result = recordMatchResult(data, true, 1000, Date.now());
  assert.equal(result.ok, true);
  assert.equal(data.arena.wins, 1);
  assert.equal(data.arena.winStreak, 1);
  assert.equal(data.arena.rating, 1000 + result.ratingChange);
});

test('loss resets win streak', () => {
  const data = { arena: { rating: 1000, rank: 'bronze', wins: 0, losses: 0, winStreak: 5, season: 1 } };
  recordMatchResult(data, false, 1000, Date.now());
  assert.equal(data.arena.losses, 1);
  assert.equal(data.arena.winStreak, 0);
});

test('seasonReset halves rating roughly', () => {
  const data = { arena: { rating: 2400, rank: 'diamond', wins: 40, losses: 10, winStreak: 5, season: 1, peakRating: 2400, peakRank: 'diamond' } };
  const result = seasonReset(data, 2);
  assert.equal(result.ok, true);
  assert.equal(data.arena.season, 2);
  assert.equal(data.arena.wins, 0);
  assert.equal(data.arena.rating, 1200);
  assert.ok(Array.isArray(data.arena.seasonHistory));
  assert.equal(data.arena.seasonHistory.length, 1);
});

test('findMatch picks closest rating', () => {
  const players = [
    { id: 'a', rating: 800 },
    { id: 'b', rating: 1200 },
    { id: 'c', rating: 2000 },
  ];
  const match = findMatch(players, 1000, 200);
  assert.equal(match.id, 'a');
});

test('findMatch returns null when no candidate in range', () => {
  const players = [{ id: 'a', rating: 3000 }];
  assert.equal(findMatch(players, 500, 100), null);
});

test('validateArenaMatch blocks race steal and wanted', () => {
  const ok = validateArenaMatch({ isArena: true, raceStealAttempted: false, wantedPointsAttempted: false });
  assert.equal(ok.ok, true);

  const steal = validateArenaMatch({ isArena: true, raceStealAttempted: true, wantedPointsAttempted: false });
  assert.equal(steal.ok, false);
  assert.equal(steal.reason, 'race-steal-not-allowed-in-arena');

  const notArena = validateArenaMatch({ isArena: false, raceStealAttempted: false, wantedPointsAttempted: false });
  assert.equal(notArena.ok, false);
  assert.equal(notArena.reason, 'not-in-arena');
});

test('normalizeResourcesForArena clamps caps', () => {
  const data = { resources: { maxHp: 500, maxMp: 300, maxStamina: 300, hp: 500, mp: 300, stamina: 300 } };
  normalizeResourcesForArena(data, {});
  assert.equal(data.resources.maxHp, 200);
  assert.equal(data.resources.hp, 200);
  assert.equal(data.resources.maxMp, 100);
  assert.equal(data.resources.maxStamina, 100);
});

test('handleDisconnect forfeits after grace', () => {
  const now = 1_000_000;
  const state = { status: 'active', players: [{ id: 'a' }, { id: 'b' }], disconnectGrace: now };
  assert.equal(handleDisconnect(state, 'a', now).forfeit, false);
  const result = handleDisconnect(state, 'a', now + 31000);
  assert.equal(result.forfeit, true);
  assert.equal(result.winnerId, 'b');
});

test('calculateArenaReward scales with rank', () => {
  const bronze = calculateArenaReward(true, 'bronze');
  const mythic = calculateArenaReward(true, 'mythic');
  assert.ok(mythic.gold > bronze.gold);
  assert.ok(mythic.pvpCoins > bronze.pvpCoins);
});

test('getArenaLeaderboard sorts by rating', () => {
  const players = [
    { id: 'a', name: 'A', arena: { rating: 500, wins: 10, losses: 0, winStreak: 10 } },
    { id: 'b', name: 'B', arena: { rating: 2000, wins: 5, losses: 5, winStreak: 1 } },
    { id: 'c', name: 'C', arena: null },
  ];
  const board = getArenaLeaderboard(players, 'rating');
  assert.equal(board.length, 2);
  assert.equal(board[0].name, 'B');
  assert.equal(board[1].name, 'A');
});
