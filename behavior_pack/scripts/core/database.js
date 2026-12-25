import { config } from '../config.js';
import { createDefaultPlayerData } from './defaults.js';
import { normalizePlayerData } from './player-data.js';

/**
 * Read a player's payload from Dynamic Properties.
 *
 * Returns { ok: true, data, created } or { ok: false, reason }.
 * Corrupt or invalid stored data is never silently replaced: the caller can
 * log it and ask an admin to intervene instead of resetting a player's progress.
 */
export function readPlayerData(player) {
  const raw = player.getDynamicProperty(config.dataKey);

  if (raw === undefined || raw === null) {
    return { ok: true, data: createDefaultPlayerData(), created: true };
  }
  if (typeof raw !== 'string') {
    return { ok: false, reason: 'unexpected-property-type' };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'corrupt-json' };
  }

  const result = normalizePlayerData(parsed);
  if (!result.ok) return { ok: false, reason: 'invalid-data', errors: result.errors };

  return { ok: true, data: result.data, created: false };
}

/** Serialise and store a payload. Refuses to write oversized data. */
export function writePlayerData(player, data) {
  const json = JSON.stringify(data);
  if (json.length > config.maxDynamicPropertyChars) {
    return { ok: false, reason: 'too-large', size: json.length, limit: config.maxDynamicPropertyChars };
  }
  try {
    player.setDynamicProperty(config.dataKey, json);
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: 'write-failed', message: String(error?.message ?? error) };
  }
}

/** Load, creating and persisting the payload when it does not exist yet. */
export function ensurePlayerData(player) {
  const result = readPlayerData(player);
  if (!result.ok) return result;
  if (!result.created) return result;

  const write = writePlayerData(player, result.data);
  if (!write.ok) {
    return { ok: false, reason: write.reason, errors: write.message ? [write.message] : [] };
  }
  return { ...result, created: true };
}

/** Read (and normalize) then write back, for periodic saves. */
export function savePlayerData(player) {
  const result = readPlayerData(player);
  if (!result.ok) return result;
  return writePlayerData(player, result.data);
}
