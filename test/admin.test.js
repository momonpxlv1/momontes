import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isAdmin,
  validateAdminAction,
  adminSetLevel,
  adminSetRace,
  adminSetRank,
  adminAddExp,
  adminGivePoints,
  adminResetStats,
  adminResetPlayer,
  adminSetWanted,
  adminSetRating,
  adminSetMastery,
  adminSetAwakening,
  adminSetRegion,
  adminAddItem,
} from '../behavior_pack/scripts/admin/admin-commands.js';
import { createAuditLog, formatLogEntry } from '../behavior_pack/scripts/admin/audit-log.js';
import {
  checkRateLimit,
  validateStatAllocation,
  validateLevel,
  validateCurrency,
  validateMaterials,
  validateSecurity,
  sanitizePlayerId,
  isDuplicateTransaction,
  recordTransaction,
  SECURITY_LIMITS,
} from '../behavior_pack/scripts/core/security.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

// Admin command tests
test('isAdmin checks admin list', () => {
  assert.equal(isAdmin('admin1', ['admin1', 'admin2']), true);
  assert.equal(isAdmin('player1', ['admin1', 'admin2']), false);
  assert.equal(isAdmin('admin1', []), false);
});

test('validateAdminAction checks admin and action', () => {
  const ok = validateAdminAction('admin1', 'setLevel', ['admin1']);
  assert.equal(ok.ok, true);
  const notAdmin = validateAdminAction('player1', 'setLevel', ['admin1']);
  assert.equal(notAdmin.ok, false);
  assert.equal(notAdmin.reason, 'not admin');
  const unknown = validateAdminAction('admin1', 'unknownAction', ['admin1']);
  assert.equal(unknown.ok, false);
  assert.equal(unknown.reason, 'unknown action');
});

test('adminSetLevel validates range', () => {
  const data = makePlayer();
  assert.equal(adminSetLevel(data, 50).ok, true);
  assert.equal(data.player.level, 50);
  assert.equal(adminSetLevel(data, 0).ok, false);
  assert.equal(adminSetLevel(data, 101).ok, false);
});

test('adminSetRace adds race and sets active', () => {
  const data = makePlayer();
  const result = adminSetRace(data, 'demon');
  assert.equal(result.ok, true);
  assert.equal(data.race.active, 'demon');
  assert.ok(data.race.collection.includes('demon'));
});

test('adminSetRank validates rank', () => {
  const data = makePlayer();
  const result = adminSetRank(data, 'demon', 'A');
  assert.equal(result.ok, true);
  assert.equal(data.race.ranks.demon, 'A');
  assert.equal(adminSetRank(data, 'demon', 'Z').ok, false);
});

test('adminAddExp adds exp', () => {
  const data = makePlayer();
  const result = adminAddExp(data, 1000);
  assert.equal(result.ok, true);
  assert.equal(data.player.exp, 1000);
});

test('adminGivePoints adds stat points', () => {
  const data = makePlayer();
  const result = adminGivePoints(data, 10);
  assert.equal(result.ok, true);
  assert.equal(data.player.statPoints, 10);
});

test('adminResetStats refunds points', () => {
  const data = makePlayer();
  data.player.stats = { str: 10, vit: 5, agi: 3, int: 2, dex: 1, luk: 0 };
  data.player.statPoints = 0;
  const result = adminResetStats(data);
  assert.equal(result.ok, true);
  assert.equal(data.player.stats.str, 0);
  assert.equal(data.player.statPoints, 21);
});

test('adminResetPlayer returns reset signal', () => {
  const data = makePlayer();
  const result = adminResetPlayer(data);
  assert.equal(result.ok, true);
  assert.equal(result.reset, true);
});

test('adminSetWanted sets level', () => {
  const data = makePlayer();
  const result = adminSetWanted(data, 3);
  assert.equal(result.ok, true);
  assert.equal(data.bounty.wantedLevel, 3);
  assert.equal(data.bounty.bountyValue, 750);
});

test('adminSetWanted rejects invalid level', () => {
  const data = makePlayer();
  assert.equal(adminSetWanted(data, 6).ok, false);
  assert.equal(adminSetWanted(data, -1).ok, false);
});

test('adminSetRating sets rating and rank', () => {
  const data = makePlayer();
  const result = adminSetRating(data, 2500);
  assert.equal(result.ok, true);
  assert.equal(data.arena.rating, 2500);
  assert.equal(data.arena.rank, 'master');
});

test('adminSetMastery sets mastery', () => {
  const data = makePlayer();
  const result = adminSetMastery(data, 'demon', 500);
  assert.equal(result.ok, true);
  assert.equal(data.race.mastery.demon, 500);
});

test('adminSetAwakening sets stage', () => {
  const data = makePlayer();
  const result = adminSetAwakening(data, 'demon', 'awakened');
  assert.equal(result.ok, true);
  assert.equal(data.awakening.demon.stage, 'awakened');
  assert.equal(data.awakening.demon.unlocked, true);
});

test('adminSetAwakening rejects invalid stage', () => {
  const data = makePlayer();
  assert.equal(adminSetAwakening(data, 'demon', 'invalid').ok, false);
});

test('adminSetRegion discovers region', () => {
  const data = makePlayer();
  const result = adminSetRegion(data, 'emerald_forest');
  assert.equal(result.ok, true);
  assert.ok(data.world.discoveredRegions.includes('emerald_forest'));
});

test('adminAddItem grants items', () => {
  const data = makePlayer();
  const result = adminAddItem(data, 'infernal_shard', 10);
  assert.equal(result.ok, true);
  assert.equal(data.materials.infernal_shard, 10);
});

// Audit log tests
test('audit log records and filters', () => {
  const log = createAuditLog();
  const now = Date.now();
  log.log('admin1', 'setLevel', 'player1', { level: 50 }, now);
  log.log('admin2', 'addExp', 'player2', { amount: 1000 }, now + 1000);

  assert.equal(log.count(), 2);
  assert.equal(log.getEntriesByAdmin('admin1').length, 1);
  assert.equal(log.getEntriesByAction('addExp').length, 1);
  assert.equal(log.getEntriesByTarget('player1').length, 1);

  log.clear();
  assert.equal(log.count(), 0);
});

test('formatLogEntry produces readable string', () => {
  const entry = { timestamp: 1700000000000, adminId: 'admin1', action: 'setLevel', targetId: 'player1', details: { level: 50 } };
  const formatted = formatLogEntry(entry);
  assert.ok(formatted.includes('admin1'));
  assert.ok(formatted.includes('setLevel'));
  assert.ok(formatted.includes('player1'));
});

// Security tests
test('checkRateLimit allows within limit', () => {
  const limits = {};
  const now = 1_000_000;
  for (let i = 0; i < 5; i++) {
    const result = checkRateLimit(limits, 'player1', now + i);
    assert.equal(result.ok, true);
  }
});

test('checkRateLimit blocks when exceeded', () => {
  const limits = {};
  const now = 1_000_000;
  // Fill up to limit
  for (let i = 0; i < SECURITY_LIMITS.maxActionsPerMinute; i++) {
    checkRateLimit(limits, 'player1', now + i);
  }
  const result = checkRateLimit(limits, 'player1', now + SECURITY_LIMITS.maxActionsPerMinute);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'rate limit exceeded');
});

test('validateLevel checks range', () => {
  const data = makePlayer();
  data.player.level = 50;
  assert.equal(validateLevel(data).ok, true);
  data.player.level = 0;
  assert.equal(validateLevel(data).ok, false);
  data.player.level = 101;
  assert.equal(validateLevel(data).ok, false);
});

test('validateStatAllocation checks limits', () => {
  const data = makePlayer();
  data.player.level = 10;
  data.player.stats = { str: 50, vit: 0, agi: 0, int: 0, dex: 0, luk: 0 };
  data.player.statPoints = 0;
  assert.equal(validateStatAllocation(data).ok, true);

  data.player.stats.str = 101;
  assert.equal(validateStatAllocation(data).ok, false);
});

test('validateCurrency checks range', () => {
  const data = makePlayer();
  data.currencies = { gold: 1000 };
  assert.equal(validateCurrency(data).ok, true);
  data.currencies.gold = -1;
  assert.equal(validateCurrency(data).ok, false);
  data.currencies.gold = SECURITY_LIMITS.maxCurrency + 1;
  assert.equal(validateCurrency(data).ok, false);
});

test('validateMaterials checks range', () => {
  const data = makePlayer();
  data.materials = { infernal_shard: 10 };
  assert.equal(validateMaterials(data).ok, true);
  data.materials.infernal_shard = -1;
  assert.equal(validateMaterials(data).ok, false);
  data.materials.infernal_shard = SECURITY_LIMITS.maxMaterialStack + 1;
  assert.equal(validateMaterials(data).ok, false);
});

test('validateSecurity runs all checks', () => {
  const data = makePlayer();
  data.player.level = 50;
  data.player.stats = { str: 10, vit: 10, agi: 10, int: 10, dex: 10, luk: 10 };
  data.player.statPoints = 0;
  data.currencies = { gold: 1000 };
  data.materials = { infernal_shard: 5 };
  const result = validateSecurity(data);
  assert.equal(result.ok, true);
});

test('sanitizePlayerId strips special chars', () => {
  assert.equal(sanitizePlayerId('player-1_abc'), 'player-1_abc');
  assert.equal(sanitizePlayerId('player<script>'), 'playerscript');
  assert.equal(sanitizePlayerId(''), '');
});

test('isDuplicateTransaction and recordTransaction', () => {
  const log = [];
  assert.equal(isDuplicateTransaction(log, 'hash1'), false);
  recordTransaction(log, 'hash1');
  assert.equal(isDuplicateTransaction(log, 'hash1'), true);
  assert.equal(isDuplicateTransaction(log, 'hash2'), false);
});
