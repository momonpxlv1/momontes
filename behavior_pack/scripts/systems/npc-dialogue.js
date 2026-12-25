/**
 * NPC Dialogue System.
 *
 * NPCs present dialogue trees with choices. Choices can lead to sub-dialogue,
 * quests, shops, or actions (heal, teleport, evolve, etc.). This module holds
 * static dialogue choice definitions; the UI layer renders them.
 */

export const DIALOGUE_CHOICES = Object.freeze({
  back: { id: 'back', label: 'Kembali', action: 'back' },
  close: { id: 'close', label: 'Tutup', action: 'close' },
});

/**
 * Build interaction choices for an NPC based on player data.
 * Returns an array of choice objects for the UI.
 * @param {object} npc
 * @param {object} data - player data
 * @returns {Array<{id, label, action, data?}>}
 */
export function buildChoices(npc, data) {
  const choices = [];

  switch (npc.type) {
    case 'quest_giver':
      if (npc.quests && npc.quests.length > 0) {
        choices.push({ id: 'quests', label: 'Lihat Quest', action: 'show_quests' });
      }
      break;
    case 'merchant':
    case 'blacksmith':
      if (npc.shop && npc.shop.length > 0) {
        choices.push({ id: 'shop', label: 'Buka Toko', action: 'show_shop' });
      }
      break;
    case 'race_master':
      choices.push({ id: 'races', label: 'Koleksi Ras', action: 'show_races' });
      break;
    case 'evolution_master':
      choices.push({ id: 'evolve', label: 'Evolusi Ras', action: 'show_evolution' });
      break;
    case 'awakening_master':
      choices.push({ id: 'awaken', label: 'Awakening', action: 'show_awakening' });
      break;
    case 'skill_trainer':
      choices.push({ id: 'skills', label: 'Skill', action: 'show_skills' });
      break;
    case 'healer':
      choices.push({ id: 'heal', label: 'Sembuhkan HP', action: 'heal' });
      break;
    case 'banker':
      choices.push({ id: 'bank', label: 'Bank', action: 'show_bank' });
      break;
    case 'bounty_hunter':
      choices.push({ id: 'bounty', label: 'Bounty Board', action: 'show_bounty' });
      break;
    case 'arena_master':
      choices.push({ id: 'arena', label: 'Arena', action: 'show_arena' });
      break;
    case 'teleporter':
      choices.push({ id: 'teleport', label: 'Fast Travel', action: 'show_teleport' });
      break;
    case 'guild_master':
      choices.push({ id: 'guild', label: 'Guild', action: 'show_guild' });
      break;
    case 'dungeon_keeper':
      choices.push({ id: 'dungeon', label: 'Dungeon', action: 'show_dungeon' });
      break;
    default:
      break;
  }

  choices.push(DIALOGUE_CHOICES.close);
  return choices;
}

/**
 * Get shop items for an NPC with prices.
 * Prices are design defaults; shop system can override later.
 * @param {object} npc
 * @returns {Array<{id, name, price, currency}>}
 */
export function getShopItems(npc) {
  const PRICES = Object.freeze({
    return_stone: { price: 50, currency: 'gold' },
    weapon_upgrade_stone: { price: 100, currency: 'gold' },
    evolution_core: { price: 500, currency: 'gold' },
    awakening_core: { price: 500, currency: 'gold' },
    skill_reset_stone: { price: 200, currency: 'gold' },
    arena_pass: { price: 300, currency: 'gold' },
    dungeon_key: { price: 150, currency: 'gold' },
  });

  if (!npc.shop || !Array.isArray(npc.shop)) return [];
  return npc.shop.map((id) => {
    const material = undefined; // resolved by material system if needed
    return { id, price: PRICES[id]?.price ?? 0, currency: PRICES[id]?.currency ?? 'gold' };
  });
}
