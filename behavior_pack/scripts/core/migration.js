import { SCHEMA_VERSION } from './schema.js';
import { createDefaultPlayerData } from './defaults.js';

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Recursively merge `override` over a deep copy of `base`.
 *
 * Arrays and null values are replaced, not merged. Used so a save from an older
 * schema can be filled with new sections without mutating the stored payload.
 */
export function deepMerge(base, override) {
  if (!isPlainObject(base) || !isPlainObject(override)) return override;
  const output = { ...base };
  for (const key of Object.keys(override)) output[key] = deepMerge(base[key], override[key]);
  return output;
}

const migrations = {
  1(data) {
    const merged = deepMerge(createDefaultPlayerData(), data);
    // Older saves stored the collection as an object keyed by race id.
    if (isPlainObject(merged.race?.collection)) {
      merged.race.collection = Object.keys(merged.race.collection);
    }
    merged.schemaVersion = SCHEMA_VERSION;
    return merged;
  },
};

/**
 * Migrate any supported schema version up to the current one.
 *
 * Throws when no migration exists, so callers fail closed instead of writing
 * partially converted data.
 */
export function migrateData(input) {
  let current = input;
  let guard = 0;

  while (current.schemaVersion !== SCHEMA_VERSION) {
    if (current.schemaVersion === undefined) current.schemaVersion = 1;
    const migrate = migrations[current.schemaVersion];
    if (!migrate) throw new Error(`no migration defined for schema version ${current.schemaVersion}`);
    current = migrate(current);
    if (++guard > 16) throw new Error('migration exceeded guard limit');
  }

  return current;
}
