import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import { CURRENCIES, CURRENCY_KEYS, getCurrencyBalance, addCurrency, removeCurrency, buyItem, sellItem, transferCurrency } from '../behavior_pack/scripts/systems/economy-system.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

test('CURRENCY_KEYS matches CURRENCIES', () => {
  assert.deepEqual([...CURRENCY_KEYS].sort(), Object.keys(CURRENCIES).sort());
});

test('addCurrency and getCurrencyBalance', () => {
  const data = makePlayer();
  addCurrency(data, 'gold', 100);
  assert.equal(getCurrencyBalance(data, 'gold'), 100);
  addCurrency(data, 'gold', 50);
  assert.equal(getCurrencyBalance(data, 'gold'), 150);
});

test('removeCurrency deducts and fails on insufficient', () => {
  const data = makePlayer();
  addCurrency(data, 'gold', 100);
  assert.equal(removeCurrency(data, 'gold', 30).ok, true);
  assert.equal(getCurrencyBalance(data, 'gold'), 70);
  const result = removeCurrency(data, 'gold', 100);
  assert.equal(result.ok, false);
  assert.equal(result.have, 70);
});

test('buyItem and sellItem', () => {
  const data = makePlayer();
  addCurrency(data, 'gold', 100);
  assert.equal(buyItem(data, 'gold', 40).ok, true);
  assert.equal(getCurrencyBalance(data, 'gold'), 60);
  assert.equal(sellItem(data, 'gold', 20).ok, true);
  assert.equal(getCurrencyBalance(data, 'gold'), 80);
});

test('transferCurrency moves funds atomically', () => {
  const from = makePlayer();
  const to = makePlayer();
  addCurrency(from, 'gold', 100);
  const result = transferCurrency(from, to, 'gold', 40);
  assert.equal(result.ok, true);
  assert.equal(getCurrencyBalance(from, 'gold'), 60);
  assert.equal(getCurrencyBalance(to, 'gold'), 40);
});

test('transferCurrency fails on insufficient', () => {
  const from = makePlayer();
  const to = makePlayer();
  addCurrency(from, 'gold', 10);
  const result = transferCurrency(from, to, 'gold', 50);
  assert.equal(result.ok, false);
  assert.equal(getCurrencyBalance(from, 'gold'), 10);
  assert.equal(getCurrencyBalance(to, 'gold'), 0);
});

test('unknown currency rejected', () => {
  const data = makePlayer();
  assert.equal(addCurrency(data, 'unknown', 10).ok, false);
  assert.equal(removeCurrency(data, 'unknown', 10).ok, false);
  assert.equal(buyItem(data, 'unknown', 10).ok, false);
  assert.equal(sellItem(data, 'unknown', 10).ok, false);
});
