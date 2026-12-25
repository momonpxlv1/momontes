import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getNPC,
  getNPCsByRegion,
  getNPCsByType,
  canInteract,
  interactWithNPC,
  healPlayer,
  NPCS,
} from '../behavior_pack/scripts/systems/npc-system.js';
import { buildChoices, getShopItems } from '../behavior_pack/scripts/systems/npc-dialogue.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

test('getNPC returns NPC definition', () => {
  const npc = getNPC('alderon');
  assert.ok(npc);
  assert.equal(npc.name, 'Alderon');
  assert.equal(npc.type, 'quest_giver');
});

test('getNPC returns null for unknown', () => {
  assert.equal(getNPC('unknown'), null);
});

test('getNPCsByRegion filters', () => {
  const starters = getNPCsByRegion('starter_village');
  assert.ok(starters.length >= 1);
  assert.ok(starters.every((n) => n.region === 'starter_village'));
});

test('getNPCsByType filters', () => {
  const healers = getNPCsByType('healer');
  assert.ok(healers.length >= 1);
});

test('canInteract checks level requirement', () => {
  const data = makePlayer();
  data.player.level = 1;
  const gorim = getNPC('gorim'); // minLevel 10
  assert.equal(canInteract(gorim, data).ok, false);
  assert.equal(canInteract(gorim, data).reason, 'insufficient level');

  data.player.level = 10;
  assert.equal(canInteract(gorim, data).ok, true);
});

test('interactWithNPC applies cooldown', () => {
  const data = makePlayer();
  const maria = getNPC('maria'); // cooldown 60000ms
  const now = 1_000_000;
  const first = interactWithNPC(maria, data, now);
  assert.equal(first.ok, true);

  const second = interactWithNPC(maria, data, now + 1000);
  assert.equal(second.ok, false);
  assert.equal(second.reason, 'npc cooldown');

  const third = interactWithNPC(maria, data, now + 70000);
  assert.equal(third.ok, true);
});

test('healPlayer restores resources', () => {
  const data = makePlayer();
  data.resources.hp = 5;
  data.resources.mp = 2;
  data.resources.stamina = 3;
  const result = healPlayer(data);
  assert.equal(result.ok, true);
  assert.equal(data.resources.hp, data.resources.maxHp);
  assert.equal(data.resources.mp, data.resources.maxMp);
  assert.equal(data.resources.stamina, data.resources.maxStamina);
});

test('buildChoices returns close option', () => {
  const npc = getNPC('alderon');
  const choices = buildChoices(npc, makePlayer());
  assert.ok(choices.some((c) => c.action === 'close'));
});

test('getShopItems returns priced items', () => {
  const lyra = getNPC('lyra');
  const items = getShopItems(lyra);
  assert.ok(items.length > 0);
  assert.ok(items.some((i) => i.id === 'return_stone'));
  assert.equal(items.find((i) => i.id === 'return_stone').price, 50);
});

test('all NPCs have valid types', () => {
  for (const npc of NPCS) {
    assert.ok(npc.id && npc.name && npc.type && npc.region);
    assert.ok(npc.minLevel >= 0);
    assert.ok(typeof npc.dialogue === 'string');
  }
});
