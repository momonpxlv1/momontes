import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getItem,
  isItemId,
  getItemsByType,
  isConsumable,
  getItemCooldown,
  ITEM_REGISTRY,
} from '../behavior_pack/scripts/items/item-registry.js';

test('item registry has expected items', () => {
  const ids = ITEM_REGISTRY.map((i) => i.id);
  assert.ok(ids.includes('mpx:momon_menu'));
  assert.ok(ids.includes('mpx:return_stone'));
  assert.ok(ids.includes('mpx:boss_summon_seal'));
  assert.ok(ids.includes('mpx:stat_reset_stone'));
  assert.ok(ids.includes('mpx:evolution_core'));
  assert.ok(ids.includes('mpx:awakening_stone'));
});

test('getItem returns item definition', () => {
  const item = getItem('mpx:momon_menu');
  assert.ok(item);
  assert.equal(item.name, 'Momon Menu');
  assert.equal(item.consumable, false);
  assert.equal(item.action, 'open_main_menu');
});

test('getItem returns null for unknown', () => {
  assert.equal(getItem('unknown_item'), null);
});

test('isItemId validates ids', () => {
  assert.equal(isItemId('mpx:return_stone'), true);
  assert.equal(isItemId('unknown'), false);
});

test('getItemsByType filters', () => {
  const consumables = getItemsByType('consumable');
  assert.ok(consumables.length >= 2);
  assert.ok(consumables.every((i) => i.type === 'consumable'));

  // system type includes dungeon_key, return_stone, boss_summon_seal
  const systems = getItemsByType('system');
  assert.ok(systems.some((i) => i.id === 'mpx:momon_menu'));
});

test('isConsumable and getItemCooldown', () => {
  assert.equal(isConsumable('mpx:momon_menu'), false);
  assert.equal(isConsumable('mpx:return_stone'), true);
  assert.equal(getItemCooldown('mpx:return_stone'), 300000);
  assert.equal(getItemCooldown('mpx:momon_menu'), 0);
});
