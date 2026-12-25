import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canUseItem,
  useItem,
  getItemTooltip,
  hasItemCount,
} from '../behavior_pack/scripts/systems/item-interaction.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

test('canUseItem rejects unknown item', () => {
  const result = canUseItem(null, makePlayer(), Date.now());
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'unknown item');
});

test('canUseItem passes for valid non-consumable', () => {
  const data = makePlayer();
  const result = canUseItem({ id: 'mpx:momon_menu', name: 'Momon Menu', action: 'open_main_menu', cooldownMs: 0, consumable: false }, data, Date.now());
  assert.equal(result.ok, true);
});

test('canUseItem enforces cooldown', () => {
  const data = makePlayer();
  const now = 1_000_000;
  const item = { id: 'mpx:return_stone', name: 'Return Stone', action: 'return_to_town', cooldownMs: 300000, consumable: true };
  const first = canUseItem(item, data, now);
  assert.equal(first.ok, true);

  // Simulate setting cooldown
  if (!data.itemCooldowns) data.itemCooldowns = {};
  data.itemCooldowns['mpx:return_stone'] = now + 300000;

  const blocked = canUseItem(item, data, now + 1000);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'item cooldown');
  assert.ok(blocked.remainingMs > 0);
});

test('useItem non-consumable does not consume', () => {
  const data = makePlayer();
  const now = Date.now();
  const result = useItem(data, 'mpx:momon_menu', now, {});
  assert.equal(result.ok, true);
  assert.equal(result.consumed, false);
});

test('useItem consumes consumable on success', () => {
  const data = makePlayer();
  data.materials = { 'mpx:return_stone': 2 };
  const now = Date.now();
  const result = useItem(data, 'mpx:return_stone', now, {});
  assert.equal(result.ok, true);
  assert.equal(result.consumed, true);
  assert.equal(data.materials['mpx:return_stone'], 1);
});

test('useItem fails when insufficient item count', () => {
  const data = makePlayer();
  data.materials = {};
  const now = Date.now();
  const result = useItem(data, 'mpx:return_stone', now, {});
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient item count');
});

test('useItem reset_stats refunds stat points', () => {
  const data = makePlayer();
  data.materials = { 'mpx:stat_reset_stone': 1 };
  data.player = { level: 10, exp: 0, statPoints: 0, stats: { str: 10, vit: 10, agi: 0, int: 0, dex: 0, luk: 0 } };
  const now = Date.now();
  const result = useItem(data, 'mpx:stat_reset_stone', now, {});
  assert.equal(result.ok, true);
  assert.equal(data.player.stats.str, 0);
  assert.equal(data.player.stats.vit, 0);
  assert.equal(data.player.statPoints, 20);
});

test('useItem reset_skills clears cooldowns', () => {
  const data = makePlayer();
  data.materials = { 'mpx:skill_reset_stone': 1 };
  data.skillCooldowns = { 'demon:active': 9999999999 };
  const now = Date.now();
  const result = useItem(data, 'mpx:skill_reset_stone', now, {});
  assert.equal(result.ok, true);
  assert.deepEqual(data.skillCooldowns, {});
});

test('useItem summon_boss requires bossId', () => {
  const data = makePlayer();
  data.materials = { 'mpx:boss_summon_seal': 1 };
  const now = Date.now();
  const result = useItem(data, 'mpx:boss_summon_seal', now, {});
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'missing boss id');

  const result2 = useItem(data, 'mpx:boss_summon_seal', now, { bossId: 'forest_guardian' });
  assert.equal(result2.ok, true);
  assert.equal(result2.summonBoss, 'forest_guardian');
  assert.equal(data.materials['mpx:boss_summon_seal'], 0);
});

test('getItemTooltip returns info', () => {
  const item = { id: 'mpx:return_stone', name: 'Return Stone', description: 'Kembali ke kota.', consumable: true, cooldownMs: 300000 };
  const tooltip = getItemTooltip(item);
  assert.ok(tooltip.includes('Return Stone'));
  assert.ok(tooltip.includes('konsumsi sekali pakai'));
  assert.ok(tooltip.includes('300 detik'));
});

test('hasItemCount checks inventory', () => {
  const data = { materials: { 'mpx:return_stone': 3 } };
  assert.equal(hasItemCount(data, 'mpx:return_stone', 2).ok, true);
  assert.equal(hasItemCount(data, 'mpx:return_stone', 5).ok, false);
  assert.equal(hasItemCount(data, 'mpx:return_stone', 5).have, 3);
});
