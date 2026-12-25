import test from 'node:test';
import assert from 'node:assert/strict';

import { config } from '../behavior_pack/scripts/config.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import {
  ensurePlayerData,
  readPlayerData,
  writePlayerData,
} from '../behavior_pack/scripts/core/database.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function fakePlayer(store) {
  return {
    getDynamicProperty(key) {
      return store.get(key);
    },
    setDynamicProperty(key, value) {
      store.set(key, value);
    },
  };
}

test('missing property creates default data', () => {
  const store = new Map();
  const player = fakePlayer(store);
  const result = readPlayerData(player);
  assert.equal(result.ok, true);
  assert.equal(result.created, true);
  assert.equal(result.data.player.level, 1);
  assert.equal(store.has(config.dataKey), false);
});

test('ensurePlayerData persists a new payload', () => {
  const store = new Map();
  const player = fakePlayer(store);
  const result = ensurePlayerData(player);
  assert.equal(result.ok, true);
  assert.equal(result.created, true);
  assert.equal(typeof store.get(config.dataKey), 'string');
  const again = readPlayerData(player);
  assert.equal(again.created, false);
  assert.equal(again.data.player.level, 1);
});

test('round trip preserves data', () => {
  const store = new Map();
  const player = fakePlayer(store);
  ensurePlayerData(player);
  const data = readPlayerData(player).data;
  data.player.level = 7;
  data.player.statPoints = 4;
  writePlayerData(player, data);
  const reloaded = readPlayerData(player).data;
  assert.equal(reloaded.player.level, 7);
  assert.equal(reloaded.player.statPoints, 4);
});

test('corrupt JSON is reported and not overwritten', () => {
  const store = new Map();
  store.set(config.dataKey, '{not valid json');
  const player = fakePlayer(store);
  const result = readPlayerData(player);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'corrupt-json');
  assert.equal(store.get(config.dataKey), '{not valid json');
});

test('invalid schema is reported and not overwritten', () => {
  const store = new Map();
  const payload = clone(createDefaultPlayerData());
  payload.player.level = 500;
  store.set(config.dataKey, JSON.stringify(payload));
  const player = fakePlayer(store);
  const result = readPlayerData(player);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'invalid-data');
  assert.equal(JSON.parse(store.get(config.dataKey)).player.level, 500);
});

test('v1 payload migrates on read', () => {
  const store = new Map();
  const payload = { schemaVersion: 1, player: { level: 3, exp: 10 } };
  store.set(config.dataKey, JSON.stringify(payload));
  const player = fakePlayer(store);
  const result = readPlayerData(player);
  assert.equal(result.ok, true);
  assert.equal(result.data.schemaVersion, 2);
  assert.equal(result.data.player.level, 3);
});

test('oversized writes are refused', () => {
  const store = new Map();
  const player = fakePlayer(store);
  const data = { big: 'x'.repeat(config.maxDynamicPropertyChars + 10) };
  const result = writePlayerData(player, data);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'too-large');
  assert.equal(store.size, 0);
});
