/**
 * Portal System.
 *
 * Portals are fixed gateways between world locations. Each portal has a
 * destination, optional level/quest/item requirements, and a cooldown.
 * Server-authoritative code validates the destination before teleporting.
 */

export const PORTAL_TYPES = Object.freeze([
  'world', 'dungeon', 'race', 'boss', 'event', 'secret',
]);

export const PORTALS = Object.freeze([
  {
    id: 'portal_starter_forest',
    name: 'Portal ke Emerald Forest',
    type: 'world',
    fromRegion: 'starter_village',
    toRegion: 'emerald_forest',
    requiredLevel: 10,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 300000, // 5 minutes
  },
  {
    id: 'portal_forest_demon',
    name: 'Portal ke Infernal Wasteland',
    type: 'world',
    fromRegion: 'emerald_forest',
    toRegion: 'infernal_wasteland',
    requiredLevel: 20,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 300000,
  },
  {
    id: 'portal_demon_angel',
    name: 'Portal ke Divine Sanctuary',
    type: 'world',
    fromRegion: 'infernal_wasteland',
    toRegion: 'divine_sanctuary',
    requiredLevel: 30,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 300000,
  },
  {
    id: 'portal_angel_vampire',
    name: 'Portal ke Bloodmoon City',
    type: 'world',
    fromRegion: 'divine_sanctuary',
    toRegion: 'bloodmoon_city',
    requiredLevel: 35,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 300000,
  },
  {
    id: 'portal_vampire_dragon',
    name: 'Portal ke Dragon Highlands',
    type: 'world',
    fromRegion: 'bloodmoon_city',
    toRegion: 'dragon_highlands',
    requiredLevel: 45,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 300000,
  },
  {
    id: 'portal_dragon_shadow',
    name: 'Portal ke Shadow Realm',
    type: 'world',
    fromRegion: 'dragon_highlands',
    toRegion: 'shadow_realm',
    requiredLevel: 55,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 300000,
  },
  {
    id: 'portal_shadow_ruins',
    name: 'Portal ke Ancient Ruins',
    type: 'world',
    fromRegion: 'shadow_realm',
    toRegion: 'ancient_ruins',
    requiredLevel: 65,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 300000,
  },
  {
    id: 'portal_ruins_celestial',
    name: 'Portal ke Celestial Realm',
    type: 'world',
    fromRegion: 'ancient_ruins',
    toRegion: 'celestial_realm',
    requiredLevel: 85,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 300000,
  },
  {
    id: 'portal_goblin_cave',
    name: 'Portal ke Goblin Cave',
    type: 'dungeon',
    fromRegion: 'starter_village',
    toRegion: 'starter_village',
    destination: 'goblin_cave',
    requiredLevel: 1,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 600000, // 10 minutes
  },
  {
    id: 'portal_forest_temple',
    name: 'Portal ke Forest Temple',
    type: 'dungeon',
    fromRegion: 'emerald_forest',
    toRegion: 'emerald_forest',
    destination: 'forest_temple',
    requiredLevel: 10,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 600000,
  },
  {
    id: 'portal_infernal_pit',
    name: 'Portal ke Infernal Pit',
    type: 'dungeon',
    fromRegion: 'infernal_wasteland',
    toRegion: 'infernal_wasteland',
    destination: 'infernal_pit',
    requiredLevel: 20,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 600000,
  },
  {
    id: 'portal_dragon_keep',
    name: 'Portal ke Dragon Keep',
    type: 'dungeon',
    fromRegion: 'dragon_highlands',
    toRegion: 'dragon_highlands',
    destination: 'dragon_keep',
    requiredLevel: 45,
    requiredQuest: null,
    requiredItem: null,
    cooldownMs: 600000,
  },
  {
    id: 'portal_world_ender',
    name: 'Portal ke World Ender',
    type: 'boss',
    fromRegion: 'celestial_realm',
    toRegion: 'celestial_realm',
    destination: 'world_ender',
    requiredLevel: 85,
    requiredQuest: null,
    requiredItem: 'boss_summon_seal',
    cooldownMs: 900000, // 15 minutes
  },
]);

export function getPortal(portalId) {
  return PORTALS.find((p) => p.id === portalId) ?? null;
}

export function getPortalsByRegion(regionId) {
  return PORTALS.filter((p) => p.fromRegion === regionId);
}

/**
 * Check if a player can use a portal.
 * @param {object} portal
 * @param {object} data - player data
 * @param {number} now
 * @param {object} items - materialId -> count map (caller provides held items)
 * @returns {{ok, reason?, portal?}}
 */
export function canEnterPortal(portal, data, now, items = {}) {
  if (!portal) return { ok: false, reason: 'unknown portal' };
  if (!data?.player) return { ok: false, reason: 'no player data' };

  const level = data.player.level;
  if (level < portal.requiredLevel) {
    return { ok: false, reason: 'insufficient level', needed: portal.requiredLevel };
  }

  if (portal.requiredQuest) {
    const questProgress = data?.quests?.[portal.requiredQuest];
    if (!questProgress || !questProgress.completed || !questProgress.claimed) {
      return { ok: false, reason: 'quest not completed', quest: portal.requiredQuest };
    }
  }

  if (portal.requiredItem) {
    const count = Number(items[portal.requiredItem] ?? 0);
    if (count <= 0) {
      return { ok: false, reason: 'missing item', item: portal.requiredItem };
    }
  }

  const portals = data.portals ?? {};
  const state = portals[portal.id];
  if (state && Number(state.cooldownUntil ?? 0) > now) {
    const remaining = Math.ceil((state.cooldownUntil - now) / 60000);
    return { ok: false, reason: 'portal cooldown', remainingMinutes: remaining };
  }

  return { ok: true, portal };
}

/**
 * Use a portal: record usage time and set cooldown.
 * @param {object} data
 * @param {string} portalId
 * @param {number} now
 * @returns {{ok, reason?, cooldownUntil?}}
 */
export function activatePortal(data, portalId, now) {
  const portal = getPortal(portalId);
  if (!portal) return { ok: false, reason: 'unknown portal' };

  const items = data.materials ?? {};
  const check = canEnterPortal(portal, data, now, items);
  if (!check.ok) return check;

  if (!data.portals) data.portals = {};
  if (!data.portals[portalId]) data.portals[portalId] = {};
  data.portals[portalId].lastUsed = now;
  data.portals[portalId].cooldownUntil = now + portal.cooldownMs;

  return { ok: true, portal, cooldownUntil: data.portals[portalId].cooldownUntil };
}

/**
 * Get portal status summary.
 * @param {object} data
 * @param {string} portalId
 * @param {number} now
 * @returns {{ok, portal, state, canEnter, remainingMinutes?}}
 */
export function getPortalStatus(data, portalId, now) {
  const portal = getPortal(portalId);
  if (!portal) return { ok: false, reason: 'unknown portal' };
  const portals = data.portals ?? {};
  const state = portals[portalId] ?? {};
  const canEnter = !state.cooldownUntil || state.cooldownUntil <= now;
  const remainingMinutes = canEnter ? 0 : Math.ceil((state.cooldownUntil - now) / 60000);
  return { ok: true, portal, state, canEnter, remainingMinutes };
}
