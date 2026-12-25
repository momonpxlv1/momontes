import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import { getMaterial, getRarity, getEvolutionMaterial, addMaterial, removeMaterial, getMaterialCount } from '../behavior_pack/scripts/systems/material-system.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

test('getMaterial returns material info', () => {
  const m = getMaterial('infernal_shard');
  assert.ok(m);
  assert.equal(m.name, 'Infernal Shard');
  assert.equal(m.evolutionRace, 'demon');
});

test('getMaterial returns null for unknown', () => {
  assert.equal(getMaterial('unknown'), null);
});

test('getEvolutionMaterial maps race to material', () => {
  assert.equal(getEvolutionMaterial('demon'), 'infernal_shard');
  assert.equal(getEvolutionMaterial('human'), null);
});

test('addMaterial and removeMaterial', () => {
  const data = makePlayer();
  assert.equal(addMaterial(data, 'infernal_shard', 5).ok, true);
  assert.equal(getMaterialCount(data, 'infernal_shard'), 5);
  assert.equal(removeMaterial(data, 'infernal_shard', 3).ok, true);
  assert.equal(getMaterialCount(data, 'infernal_shard'), 2);
});

test('removeMaterial fails on insufficient', () => {
  const data = makePlayer();
  addMaterial(data, 'infernal_shard', 2);
  const result = removeMaterial(data, 'infernal_shard', 5);
  assert.equal(result.ok, false);
  assert.equal(result.have, 2);
  assert.equal(result.needed, 5);
});

test('addMaterial rejects unknown and bad amounts', () => {
  const data = makePlayer();
  assert.equal(addMaterial(data, 'unknown', 1).ok, false);
  assert.equal(addMaterial(data, 'infernal_shard', 0).ok, false);
  assert.equal(addMaterial(data, 'infernal_shard', 1.5).ok, false);
});

test('getRarity returns tier', () => {
  const r = getRarity('rare');
  assert.ok(r);
  assert.equal(r.name, 'Rare');
});
