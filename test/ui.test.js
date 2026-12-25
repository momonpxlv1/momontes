import test from 'node:test';
import assert from 'node:assert/strict';

import { createUIManager } from '../behavior_pack/scripts/systems/ui-manager.js';
import { flattenMainMenu, findMenuItem, MAIN_MENU_SECTIONS } from '../behavior_pack/scripts/ui/main-menu.js';
import { createNavigationStack, confirmationResult, NAVIGATION_LABELS } from '../behavior_pack/scripts/ui/ui-navigation.js';
import { HUD_ELEMENTS, getHudElement, getVisibleHudElements, buildHudData } from '../behavior_pack/scripts/ui/hud-manager.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

test('UI manager prevents double open', () => {
  const ui = createUIManager();
  assert.equal(ui.canOpen('p1'), true);
  assert.equal(ui.open('p1', 'main_menu'), true);
  assert.equal(ui.canOpen('p1'), false);
  assert.equal(ui.open('p1', 'status'), false);
  assert.equal(ui.currentPage('p1'), 'main_menu');
  assert.equal(ui.isBusy('p1'), true);
});

test('UI manager close returns to previous page', () => {
  const ui = createUIManager();
  ui.open('p1', 'main_menu');
  ui.close('p1');
  assert.equal(ui.isBusy('p1'), false);
  assert.equal(ui.currentPage('p1'), null);
});

test('UI manager back navigates stack', () => {
  const ui = createUIManager();
  ui.open('p1', 'main_menu');
  ui.close('p1');
  ui.open('p1', 'status');
  assert.equal(ui.currentPage('p1'), 'status');
  const prev = ui.back('p1');
  assert.equal(prev, null);
  assert.equal(ui.currentPage('p1'), null);
});

test('UI manager reset clears state', () => {
  const ui = createUIManager();
  ui.open('p1', 'main_menu');
  ui.reset('p1');
  assert.equal(ui.isBusy('p1'), false);
  assert.equal(ui.currentPage('p1'), null);
});

test('main menu has expected sections', () => {
  assert.ok(MAIN_MENU_SECTIONS.length >= 8);
  assert.ok(MAIN_MENU_SECTIONS.some((s) => s.id === 'character'));
  assert.ok(MAIN_MENU_SECTIONS.some((s) => s.id === 'race'));
  assert.ok(MAIN_MENU_SECTIONS.some((s) => s.id === 'combat'));
});

test('flattenMainMenu returns items', () => {
  const items = flattenMainMenu();
  assert.ok(items.length > 20);
  assert.ok(items.some((i) => i.id === 'status'));
  assert.ok(items.some((i) => i.id === 'arena'));
});

test('findMenuItem finds by id', () => {
  const item = findMenuItem('evolution');
  assert.ok(item);
  assert.equal(item.label, 'Evolution');
  assert.equal(findMenuItem('nonexistent'), null);
});

test('navigation stack push/pop', () => {
  const stack = createNavigationStack();
  assert.equal(stack.isEmpty(), true);
  stack.push('main_menu');
  stack.push('status');
  assert.equal(stack.size(), 2);
  assert.equal(stack.peek(), 'status');
  assert.equal(stack.pop(), 'status');
  assert.equal(stack.peek(), 'main_menu');
  stack.clear();
  assert.equal(stack.isEmpty(), true);
});

test('confirmationResult returns correct action', () => {
  assert.deepEqual(confirmationResult(true), { confirmed: true, action: 'confirm' });
  assert.deepEqual(confirmationResult(false), { confirmed: false, action: 'cancel' });
});

test('NAVIGATION_LABELS has all keys', () => {
  assert.ok(NAVIGATION_LABELS.back);
  assert.ok(NAVIGATION_LABELS.close);
  assert.ok(NAVIGATION_LABELS.confirm);
});

test('HUD_ELEMENTS has expected elements', () => {
  assert.ok(HUD_ELEMENTS.length >= 10);
  assert.ok(HUD_ELEMENTS.some((e) => e.id === 'hp_bar'));
  assert.ok(HUD_ELEMENTS.some((e) => e.id === 'boss_hp'));
});

test('getHudElement returns element', () => {
  const el = getHudElement('hp_bar');
  assert.ok(el);
  assert.equal(el.color, 'red');
  assert.equal(getHudElement('unknown'), null);
});

test('getVisibleHudElements filters by context', () => {
  const always = getVisibleHudElements({});
  assert.ok(always.some((e) => e.id === 'hp_bar'));
  assert.ok(!always.some((e) => e.id === 'boss_hp'));

  const withBoss = getVisibleHudElements({ bossNearby: true });
  assert.ok(withBoss.some((e) => e.id === 'boss_hp'));
});

test('buildHudData returns correct structure', () => {
  const data = makePlayer();
  const hudData = buildHudData(data, { now: Date.now() });
  assert.equal(hudData.level, 1);
  assert.equal(hudData.hp, 20);
  assert.equal(hudData.maxHp, 20);
  assert.equal(hudData.activeRace, null);
  assert.equal(hudData.awakeningActive, false);
  assert.ok(hudData.xpToNext > 0);
});
