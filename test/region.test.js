import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getRegion,
  getAllRegions,
  regionDangerLabel,
  discoverRegion,
  discoverLocation,
  isRegionDiscovered,
  isLocationDiscovered,
  getDiscoveryProgress,
} from '../behavior_pack/scripts/systems/region-system.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

test('getRegion returns region info', () => {
  const r = getRegion('starter_village');
  assert.ok(r);
  assert.equal(r.name, 'Starter Village');
  assert.equal(r.theme, 'Desa awal');
});

test('getRegion returns null for unknown', () => {
  assert.equal(getRegion('unknown'), null);
});

test('getAllRegions returns 10 regions', () => {
  assert.equal(getAllRegions().length, 10);
});

test('regionDangerLabel maps tiers', () => {
  assert.equal(regionDangerLabel('safe'), 'Aman');
  assert.equal(regionDangerLabel('forbidden'), 'Terlarang');
  assert.equal(regionDangerLabel('unknown'), 'Tidak diketahui');
});

test('discoverRegion adds and prevents duplicate', () => {
  const data = makePlayer();
  assert.equal(discoverRegion(data, 'emerald_forest').ok, true);
  assert.ok(isRegionDiscovered(data, 'emerald_forest'));
  const dup = discoverRegion(data, 'emerald_forest');
  assert.equal(dup.ok, false);
  assert.equal(dup.error, 'already discovered');
});

test('discoverRegion rejects unknown region', () => {
  const data = makePlayer();
  const result = discoverRegion(data, 'unknown_region');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'unknown region');
});

test('discoverLocation works', () => {
  const data = makePlayer();
  assert.equal(discoverLocation(data, 'secret_cave').ok, true);
  assert.ok(isLocationDiscovered(data, 'secret_cave'));
});

test('getDiscoveryProgress counts', () => {
  const data = makePlayer();
  discoverRegion(data, 'starter_village');
  discoverRegion(data, 'emerald_forest');
  discoverLocation(data, 'secret_cave');
  const progress = getDiscoveryProgress(data);
  assert.equal(progress.regionsDiscovered, 2);
  assert.equal(progress.regionsTotal, 10);
  assert.equal(progress.locationsDiscovered, 1);
});
