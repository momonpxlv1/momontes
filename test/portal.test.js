import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getPortal,
  getPortalsByRegion,
  canEnterPortal,
  activatePortal,
  getPortalStatus,
} from '../behavior_pack/scripts/systems/portal-system.js';
import {
  canFastTravel,
  fastTravel,
  canReturnStone,
  returnStone,
  discoverLocation as teleportDiscoverLocation,
  getFastTravelDestinations,
} from '../behavior_pack/scripts/systems/teleport-system.js';
import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

test('getPortal returns portal info', () => {
  const p = getPortal('portal_starter_forest');
  assert.ok(p);
  assert.equal(p.name, 'Portal ke Emerald Forest');
  assert.equal(p.type, 'world');
  assert.equal(p.requiredLevel, 10);
});

test('getPortal returns null for unknown', () => {
  assert.equal(getPortal('unknown'), null);
});

test('getPortalsByRegion filters', () => {
  const starters = getPortalsByRegion('starter_village');
  assert.ok(starters.length >= 1);
  assert.ok(starters.every((p) => p.fromRegion === 'starter_village'));
});

test('canEnterPortal checks level', () => {
  const data = makePlayer();
  data.player.level = 1;
  const portal = getPortal('portal_starter_forest'); // requires 10
  const result = canEnterPortal(portal, data, Date.now());
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient level');

  data.player.level = 10;
  const result2 = canEnterPortal(portal, data, Date.now());
  assert.equal(result2.ok, true);
});

test('canEnterPortal checks cooldown', () => {
  const data = makePlayer();
  data.player.level = 10;
  const now = 1_000_000;
  const portal = getPortal('portal_starter_forest');

  const ok = canEnterPortal(portal, data, now);
  assert.equal(ok.ok, true);

  activatePortal(data, 'portal_starter_forest', now);
  const blocked = canEnterPortal(portal, data, now + 1000);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'portal cooldown');
  assert.ok(blocked.remainingMinutes > 0);
});

test('activatePortal sets cooldown', () => {
  const data = makePlayer();
  data.player.level = 10;
  const now = 1_000_000;
  const result = activatePortal(data, 'portal_starter_forest', now);
  assert.equal(result.ok, true);
  assert.ok(result.cooldownUntil > now);
});

test('getPortalStatus returns state', () => {
  const data = makePlayer();
  data.player.level = 10;
  const now = 1_000_000;
  activatePortal(data, 'portal_starter_forest', now);
  const status = getPortalStatus(data, 'portal_starter_forest', now + 1000);
  assert.equal(status.ok, true);
  assert.equal(status.canEnter, false);
  assert.ok(status.remainingMinutes > 0);
});

test('canFastTravel requires discovered location', () => {
  const data = makePlayer();
  const result = canFastTravel(data, 'undiscovered_cave', Date.now());
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'location not discovered');
});

test('fastTravel and returnStone apply cooldown', () => {
  const data = makePlayer();
  teleportDiscoverLocation(data, 'market');
  const now = 1_000_000;

  const travel = fastTravel(data, 'market', now);
  assert.equal(travel.ok, true);

  const blocked = fastTravel(data, 'market', now + 1000);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'teleport cooldown');

  // Return stone also shares teleport cooldown
  const returnBlocked = returnStone(data, now + 2000);
  assert.equal(returnBlocked.ok, false);
});

test('returnStone sets longer cooldown', () => {
  const data = makePlayer();
  const now = 1_000_000;
  const ret = returnStone(data, now);
  assert.equal(ret.ok, true);
  // 5 minutes = 300 seconds
  assert.equal(Math.ceil((ret.cooldownUntil - now) / 1000), 300);
});

test('getFastTravelDestinations shows discovered state', () => {
  const data = makePlayer();
  teleportDiscoverLocation(data, 'market');
  const dests = getFastTravelDestinations(data);
  assert.ok(dests.length > 0);
  const market = dests.find((d) => d.id === 'market');
  assert.ok(market);
  assert.equal(market.discovered, true);
  const town = dests.find((d) => d.id === 'town_square');
  assert.ok(town);
  assert.equal(town.discovered, false);
});
