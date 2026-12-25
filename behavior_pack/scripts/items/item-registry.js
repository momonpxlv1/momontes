/**
 * Item Registry.
 *
 * Defines all special/custom items used by MOMONPXL. Each item has a stable
 * identifier (used server-side, not just display name), a consumable flag,
 * an optional cooldown, and a tooltip/description.
 */

export const ITEM_RARITY = Object.freeze([
  'common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'ancient',
]);

export const ITEM_TYPES = Object.freeze([
  'system', 'race', 'evolution', 'awakening', 'consumable', 'currency',
]);

export const ITEM_REGISTRY = Object.freeze([
  // System items (non-consumable UI openers)
  {
    id: 'mpx:momon_menu',
    name: 'Momon Menu',
    type: 'system',
    rarity: 'ancient',
    consumable: false,
    stackable: false,
    cooldownMs: 0,
    description: 'Item utama untuk membuka seluruh dashboard add-on.',
    action: 'open_main_menu',
  },
  {
    id: 'mpx:world_compass',
    name: 'World Compass',
    type: 'system',
    rarity: 'epic',
    consumable: false,
    stackable: false,
    cooldownMs: 0,
    description: 'Membuka World Map dan daftar wilayah yang ditemukan.',
    action: 'open_world_map',
  },
  {
    id: 'mpx:race_book',
    name: 'Race Book',
    type: 'system',
    rarity: 'epic',
    consumable: false,
    stackable: false,
    cooldownMs: 0,
    description: 'Membuka Race Collection dan informasi ras.',
    action: 'open_race_ui',
  },
  {
    id: 'mpx:skill_book',
    name: 'Skill Book',
    type: 'system',
    rarity: 'rare',
    consumable: false,
    stackable: false,
    cooldownMs: 0,
    description: 'Membuka daftar kemampuan karakter.',
    action: 'open_skill_ui',
  },
  {
    id: 'mpx:quest_journal',
    name: 'Quest Journal',
    type: 'system',
    rarity: 'rare',
    consumable: false,
    stackable: false,
    cooldownMs: 0,
    description: 'Membuka Quest dan Mission UI.',
    action: 'open_quest_ui',
  },
  {
    id: 'mpx:dungeon_key',
    name: 'Dungeon Key',
    type: 'system',
    rarity: 'uncommon',
    consumable: true,
    stackable: true,
    cooldownMs: 0,
    description: 'Membuka akses ke dungeon tertentu. Dikonsumsi setelah dungeon dimulai.',
    action: 'open_dungeon',
  },
  {
    id: 'mpx:arena_pass',
    name: 'Arena Pass',
    type: 'system',
    rarity: 'uncommon',
    consumable: false,
    stackable: false,
    cooldownMs: 0,
    description: 'Membuka menu Arena.',
    action: 'open_arena',
  },
  {
    id: 'mpx:return_stone',
    name: 'Return Stone',
    type: 'system',
    rarity: 'common',
    consumable: true,
    stackable: true,
    cooldownMs: 300000, // 5 minutes
    description: 'Mengembalikan pemain ke kota atau lokasi aman.',
    action: 'return_to_town',
  },
  {
    id: 'mpx:treasure_map',
    name: 'Treasure Map',
    type: 'system',
    rarity: 'uncommon',
    consumable: false,
    stackable: false,
    cooldownMs: 0,
    description: 'Menampilkan petunjuk harta tersembunyi.',
    action: 'open_treasure_map',
  },
  {
    id: 'mpx:boss_summon_seal',
    name: 'Boss Summon Seal',
    type: 'system',
    rarity: 'epic',
    consumable: true,
    stackable: true,
    cooldownMs: 900000, // 15 minutes
    description: 'Memanggil boss tertentu. Dikonsumsi hanya setelah pemanggilan berhasil.',
    action: 'summon_boss',
  },

  // Progression materials
  {
    id: 'mpx:stat_reset_stone',
    name: 'Stat Reset Stone',
    type: 'consumable',
    rarity: 'rare',
    consumable: true,
    stackable: true,
    cooldownMs: 0,
    description: 'Reset atribut karakter.',
    action: 'reset_stats',
  },
  {
    id: 'mpx:race_protection_stone',
    name: 'Race Protection Stone',
    type: 'race',
    rarity: 'rare',
    consumable: true,
    stackable: true,
    cooldownMs: 21600000, // 6 hours cooldown between activations
    description: 'Mengaktifkan perlindungan ras dari pencurian.',
    action: 'activate_protection',
  },
  {
    id: 'mpx:skill_reset_stone',
    name: 'Skill Reset Stone',
    type: 'consumable',
    rarity: 'rare',
    consumable: true,
    stackable: true,
    cooldownMs: 0,
    description: 'Reset skill ras.',
    action: 'reset_skills',
  },
  {
    id: 'mpx:evolution_core',
    name: 'Evolution Core',
    type: 'evolution',
    rarity: 'epic',
    consumable: true,
    stackable: true,
    cooldownMs: 0,
    description: 'Material evolusi ras.',
    action: 'evolution_material',
  },
  {
    id: 'mpx:awakening_stone',
    name: 'Awakening Stone',
    type: 'awakening',
    rarity: 'epic',
    consumable: true,
    stackable: true,
    cooldownMs: 0,
    description: 'Material Awakening ras.',
    action: 'awakening_material',
  },
  {
    id: 'mpx:weapon_upgrade_stone',
    name: 'Weapon Upgrade Stone',
    type: 'evolution',
    rarity: 'uncommon',
    consumable: true,
    stackable: true,
    cooldownMs: 0,
    description: 'Upgrade senjata ras.',
    action: 'upgrade_weapon',
  },
]);

export function getItem(itemId) {
  return ITEM_REGISTRY.find((item) => item.id === itemId) ?? null;
}

export function isItemId(itemId) {
  return ITEM_REGISTRY.some((item) => item.id === itemId);
}

export function getItemsByType(type) {
  return ITEM_REGISTRY.filter((item) => item.type === type);
}

export function isConsumable(itemId) {
  const item = getItem(itemId);
  return item ? item.consumable : false;
}

export function getItemCooldown(itemId) {
  const item = getItem(itemId);
  return item ? item.cooldownMs : 0;
}
