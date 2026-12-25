/**
 * Special Item Interaction System.
 *
 * Item usage is processed server-side. Non-consumable items never decrease;
 * consumable items only decrease after the underlying action succeeds.
 * Cooldowns are stored per-player per-item and validated before every use.
 */

import { getItem, isConsumable, getItemCooldown } from '../items/item-registry.js';

export const ITEM_ACTIONS = Object.freeze([
  'open_main_menu', 'open_world_map', 'open_race_ui', 'open_skill_ui',
  'open_quest_ui', 'open_dungeon', 'open_arena', 'return_to_town',
  'open_treasure_map', 'summon_boss', 'reset_stats', 'activate_protection',
  'reset_skills', 'evolution_material', 'awakening_material', 'upgrade_weapon',
]);

/**
 * Check if an item can be used by a player right now.
 * @param {object} item - item definition from registry
 * @param {object} data - player data
 * @param {number} now - epoch ms
 * @returns {{ok, reason?, item?}}
 */
export function canUseItem(item, data, now) {
  if (!item) return { ok: false, reason: 'unknown item' };
  if (!ITEM_ACTIONS.includes(item.action)) {
    return { ok: false, reason: 'unsupported item action' };
  }
  if (!data) return { ok: false, reason: 'no player data' };

  const cooldowns = data.itemCooldowns ?? {};
  const lastUse = Number(cooldowns[item.id] ?? 0);
  const cooldownMs = getItemCooldown(item.id);
  if (cooldownMs > 0 && now - lastUse < cooldownMs) {
    const remaining = cooldownMs - (now - lastUse);
    return { ok: false, reason: 'item cooldown', remainingMs: remaining };
  }

  // Requirement checks per item type
  switch (item.action) {
    case 'activate_protection':
      // Race protection requires the player to have at least one owned race
      if (!data.race?.active) {
        return { ok: false, reason: 'no active race' };
      }
      break;
    case 'return_to_town':
    case 'summon_boss':
      if (!data.world) return { ok: false, reason: 'no world data' };
      break;
    default:
      break;
  }

  return { ok: true, item };
}

/**
 * Use an item: validate, run the action, consume if consumable, set cooldown.
 * @param {object} data - player data (mutated on success)
 * @param {string} itemId
 * @param {number} now - epoch ms
 * @param {object} context - extra context for the action (e.g. raceId, bossId)
 * @returns {{ok, reason?, consumed, item?}}
 */
export function useItem(data, itemId, now, context = {}) {
  const item = getItem(itemId);
  const check = canUseItem(item, data, now);
  if (!check.ok) return check;

  // Run the server-side action before consuming/consuming cooldown
  const actionResult = runItemAction(item.action, data, context, now);
  if (!actionResult.ok) {
    return { ok: false, reason: actionResult.reason, item };
  }

  // Propagate action-specific results
  const extra = {};
  if (actionResult.summonBoss) extra.summonBoss = actionResult.summonBoss;
  if (actionResult.refundedStatPoints !== undefined) extra.refundedStatPoints = actionResult.refundedStatPoints;
  if (actionResult.destination) extra.destination = actionResult.destination;

  // Consume consumable items only after success
  let consumed = false;
  if (isConsumable(itemId)) {
    if (!data.materials) data.materials = {};
    const current = Number(data.materials[itemId] ?? 0);
    if (current <= 0) {
      return { ok: false, reason: 'insufficient item count', item };
    }
    data.materials[itemId] = current - 1;
    consumed = true;
  }

  // Set cooldown
  const cooldownMs = getItemCooldown(itemId);
  if (cooldownMs > 0) {
    if (!data.itemCooldowns) data.itemCooldowns = {};
    data.itemCooldowns[itemId] = now + cooldownMs;
  }

  return { ok: true, consumed, item, action: item.action, ...extra };
}

/**
 * Run the server-side effect of an item action.
 * Pure data mutation; actual world teleport/command execution is done by the
 * caller (main.js / UI layer) after this returns success.
 * @param {string} action
 * @param {object} data
 * @param {object} context
 * @param {number} now
 * @returns {{ok, reason?}}
 */
function runItemAction(action, data, context, now) {
  switch (action) {
    case 'open_main_menu':
      // Non-consumable UI opener; server only records intent
      return { ok: true };

    case 'open_world_map':
      return { ok: true };

    case 'open_race_ui':
      return { ok: true };

    case 'open_skill_ui':
      return { ok: true };

    case 'open_quest_ui':
      return { ok: true };

    case 'open_dungeon': {
      // Requires a dungeon key material count already checked by caller
      if (!data.dungeons) data.dungeons = {};
      return { ok: true };
    }

    case 'open_arena':
      return { ok: true };

    case 'return_to_town': {
      // Return stone teleports to starter village; caller performs the move
      if (!data.world) data.world = { discoveredRegions: [], discoveredLocations: [] };
      if (!data.world.discoveredLocations.includes('spawn_point')) {
        data.world.discoveredLocations.push('spawn_point');
      }
      return { ok: true, destination: 'spawn_point' };
    }

    case 'open_treasure_map':
      return { ok: true };

    case 'summon_boss': {
      const bossId = context.bossId;
      if (!bossId) return { ok: false, reason: 'missing boss id' };
      return { ok: true, summonBoss: bossId };
    }

    case 'reset_stats': {
      // Reset all stats to 0 and refund stat points
      const totalSpent = Object.values(data.player?.stats ?? {}).reduce((a, b) => a + b, 0);
      if (!data.player) data.player = {};
      if (!data.player.stats) data.player.stats = { str: 0, vit: 0, agi: 0, int: 0, dex: 0, luk: 0 };
      for (const key of Object.keys(data.player.stats)) data.player.stats[key] = 0;
      data.player.statPoints = (data.player.statPoints ?? 0) + totalSpent;
      return { ok: true, refundedStatPoints: totalSpent };
    }

    case 'activate_protection': {
      // Delegates to race-protection system logic via caller
      return { ok: true, activateProtection: true };
    }

    case 'reset_skills': {
      // Clear all skill cooldowns
      data.skillCooldowns = {};
      return { ok: true };
    }

    case 'evolution_material':
      // Marker item; actual evolution handled by race-evolution system
      return { ok: true };

    case 'awakening_material':
      // Marker item; actual awakening handled by race-awakening system
      return { ok: true };

    case 'upgrade_weapon':
      // Marker item; actual upgrade handled by weapon system
      return { ok: true };

    default:
      return { ok: false, reason: 'unknown action' };
  }
}

/**
 * Get a human-readable tooltip for an item.
 * @param {object} item
 * @returns {string}
 */
export function getItemTooltip(item) {
  if (!item) return 'Item tidak dikenal.';
  const consumableText = item.consumable ? ' (konsumsi sekali pakai)' : ' (tidak dikonsumsi)';
  const cooldownText = item.cooldownMs > 0
    ? ` | Cooldown: ${Math.round(item.cooldownMs / 1000)} detik`
    : '';
  return `§7${item.name}${consumableText}${cooldownText}\n§f${item.description}`;
}

/**
 * Validate that a player holds enough of an item before use.
 * @param {object} data
 * @param {string} itemId
 * @param {number} amount
 * @returns {{ok, have, needed}}
 */
export function hasItemCount(data, itemId, amount = 1) {
  const have = Number(data?.materials?.[itemId] ?? 0);
  return { ok: have >= amount, have, needed: amount };
}
