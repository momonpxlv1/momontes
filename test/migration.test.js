import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import { migrateData } from '../behavior_pack/scripts/core/migration.js';
import { validatePlayerData } from '../behavior_pack/scripts/core/schema.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('v1 save migrates to v2 and validates', () => {
  const v1 = {
    schemaVersion: 1,
    player: {
      level: 5,
      exp: 1200,
      stats: { str: 3, vit: 4, agi: 1, int: 0, dex: 2, luk: 0 },
      statPoints: 3,
    },
    race: {
      collection: { demon: {}, vampire: {} },
      ranks: { demon: 'E', vampire: 'D' },
      mastery: { demon: 10, vampire: 40 },
    },
  };

  const migrated = migrateData(v1);
  assert.equal(migrated.schemaVersion, 2);
  assert.deepEqual(migrated.race.collection.sort(), ['demon', 'vampire']);

  const normalized = normalizePlayerData(v1);
  assert.equal(normalized.ok, true);
  assert.equal(normalized.data.player.level, 5);
  assert.equal(normalized.data.race.ranks.demon, 'E');
  assert.equal(normalized.data.bounty.wantedLevel, 0);
  assert.equal(normalized.data.arena.rank, 'bronze');
  assert.deepEqual(normalized.data.world.discoveredRegions, []);
  assert.equal(normalized.data.social.guildId, null);
});

test('missing schema version is treated as v1', () => {
  const payload = clone(createDefaultPlayerData());
  delete payload.schemaVersion;
  const migrated = migrateData(payload);
  assert.equal(migrated.schemaVersion, 2);
});

test('unsupported schema version throws', () => {
  const payload = clone(createDefaultPlayerData());
  payload.schemaVersion = 99;
  assert.throws(() => migrateData(payload));
});

test('migrated data passes strict validation', () => {
  const v1 = { schemaVersion: 1, player: { level: 2, exp: 50 } };
  const normalized = normalizePlayerData(v1);
  assert.equal(normalized.ok, true);
  assert.equal(validatePlayerData(normalized.data).ok, true);
});
