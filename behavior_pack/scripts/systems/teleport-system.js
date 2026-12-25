/**
 * Teleport System.
 *
 * Handles fast travel to discovered locations and return-to-town mechanics.
 * Fast travel is only allowed to locations the player has discovered.
 * Teleports have a global cooldown to prevent abuse.
 */

const RETURN_STONE_COOLDOWN_MS = 300000; // 5 minutes
const FAST_TRAVEL_COOLDOWN_MS = 60000; // 1 minute

export const TELEPORT_TYPES = Object.freeze(['fast_travel', 'return_stone', 'portal']);

export const DEFAULT_SPAWN = Object.freeze({
  region: 'starter_village',
  location: 'spawn_point',
});

/**
 * Check if fast travel to a discovered location is allowed.
 * @param {object} data
 * @param {string} locationId
 * @param {number} now
 * @returns {{ok, reason?}}
 */
export function canFastTravel(data, locationId, now) {
  if (!data?.world) return { ok: false, reason: 'no world data' };
  if (!isLocationDiscovered(data, locationId)) {
    return { ok: false, reason: 'location not discovered' };
  }

  const teleportCooldown = Number(data.teleportCooldownUntil ?? 0);
  if (teleportCooldown > now) {
    const remaining = Math.ceil((teleportCooldown - now) / 1000);
    return { ok: false, reason: 'teleport cooldown', remainingSeconds: remaining };
  }

  return { ok: true };
}

/**
 * Perform fast travel to a discovered location.
 * @param {object} data
 * @param {string} locationId
 * @param {number} now
 * @returns {{ok, reason?, destination?}}
 */
export function fastTravel(data, locationId, now) {
  const check = canFastTravel(data, locationId, now);
  if (!check.ok) return check;

  data.teleportCooldownUntil = now + FAST_TRAVEL_COOLDOWN_MS;
  return { ok: true, destination: locationId, type: 'fast_travel', cooldownUntil: data.teleportCooldownUntil };
}

/**
 * Check if return stone can be used.
 * @param {object} data
 * @param {number} now
 * @returns {{ok, reason?}}
 */
export function canReturnStone(data, now) {
  if (!data?.world) return { ok: false, reason: 'no world data' };

  const teleportCooldown = Number(data.teleportCooldownUntil ?? 0);
  if (teleportCooldown > now) {
    const remaining = Math.ceil((teleportCooldown - now) / 1000);
    return { ok: false, reason: 'teleport cooldown', remainingSeconds: remaining };
  }

  return { ok: true };
}

/**
 * Use return stone to go back to spawn/town.
 * @param {object} data
 * @param {number} now
 * @returns {{ok, reason?, destination?}}
 */
export function returnStone(data, now) {
  const check = canReturnStone(data, now);
  if (!check.ok) return check;

  data.teleportCooldownUntil = now + RETURN_STONE_COOLDOWN_MS;
  return { ok: true, destination: DEFAULT_SPAWN, type: 'return_stone', cooldownUntil: data.teleportCooldownUntil };
}

/**
 * Record that a player discovered a location (used by exploration).
 * @param {object} data
 * @param {string} locationId
 * @returns {{ok, reason?}}
 */
export function discoverLocation(data, locationId) {
  if (!data.world) data.world = { discoveredRegions: [], discoveredLocations: [] };
  if (!data.world.discoveredLocations) data.world.discoveredLocations = [];
  if (data.world.discoveredLocations.includes(locationId)) {
    return { ok: false, error: 'already discovered' };
  }
  data.world.discoveredLocations.push(locationId);
  return { ok: true };
}

/**
 * List fast travel destinations (discovered locations only).
 * @param {object} data
 * @returns {Array<{id, discovered}>}
 */
export function getFastTravelDestinations(data) {
  const all = ['spawn_point', 'town_square', 'market', 'guild_hall'];
  const discovered = data?.world?.discoveredLocations ?? [];
  return all.map((id) => ({ id, discovered: discovered.includes(id) }));
}

import { isLocationDiscovered } from './region-system.js';
