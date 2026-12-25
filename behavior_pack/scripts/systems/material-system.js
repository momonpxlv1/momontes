/**
 * Material & Rarity System.
 *
 * Defines evolution materials, utility items, and the rarity tier system.
 * Materials are tracked per-player as counts in Dynamic Properties (not as
 * Minecraft items) for server-authoritative validation, mirroring how
 * currencies are handled. The actual Minecraft items are granted/removed by
 * the item-interaction layer.
 */

export const RARITY_TIERS = Object.freeze([
  { id: 'common', name: 'Common', weight: 1.0 },
  { id: 'uncommon', name: 'Uncommon', weight: 0.6 },
  { id: 'rare', name: 'Rare', weight: 0.3 },
  { id: 'epic', name: 'Epic', weight: 0.12 },
  { id: 'legendary', name: 'Legendary', weight: 0.04 },
  { id: 'mythic', name: 'Mythic', weight: 0.01 },
  { id: 'ancient', name: 'Ancient', weight: 0.005 },
]);

export const EVOLUTION_MATERIALS = Object.freeze({
  demon: 'infernal_shard',
  angel: 'divine_fragment',
  vampire: 'blood_crystal',
  dragon: 'dragon_heart',
  undead: 'death_essence',
  shadow: 'void_crystal',
  celestial: 'astral_core',
  ghost: 'phantom_soul',
  oni: 'oni_bloodstone',
});

export const MATERIALS = Object.freeze({
  // Evolution materials
  infernal_shard: { name: 'Infernal Shard', rarity: 'rare', evolutionRace: 'demon' },
  divine_fragment: { name: 'Divine Fragment', rarity: 'rare', evolutionRace: 'angel' },
  blood_crystal: { name: 'Blood Crystal', rarity: 'rare', evolutionRace: 'vampire' },
  dragon_heart: { name: 'Dragon Heart', rarity: 'epic', evolutionRace: 'dragon' },
  death_essence: { name: 'Death Essence', rarity: 'rare', evolutionRace: 'undead' },
  void_crystal: { name: 'Void Crystal', rarity: 'rare', evolutionRace: 'shadow' },
  astral_core: { name: 'Astral Core', rarity: 'rare', evolutionRace: 'celestial' },
  phantom_soul: { name: 'Phantom Soul', rarity: 'rare', evolutionRace: 'ghost' },
  oni_bloodstone: { name: 'Oni Bloodstone', rarity: 'rare', evolutionRace: 'oni' },
  // Utility materials
  awakening_core: { name: 'Awakening Core', rarity: 'epic' },
  evolution_core: { name: 'Evolution Core', rarity: 'epic' },
  stat_reset_stone: { name: 'Stat Reset Stone', rarity: 'rare' },
  race_protection_stone: { name: 'Race Protection Stone', rarity: 'rare' },
  skill_reset_stone: { name: 'Skill Reset Stone', rarity: 'rare' },
  weapon_upgrade_stone: { name: 'Weapon Upgrade Stone', rarity: 'uncommon' },
  arena_pass: { name: 'Arena Pass', rarity: 'uncommon' },
  dungeon_key: { name: 'Dungeon Key', rarity: 'uncommon' },
  return_stone: { name: 'Return Stone', rarity: 'common' },
  boss_summon_seal: { name: 'Boss Summon Seal', rarity: 'epic' },
  treasure_map: { name: 'Treasure Map', rarity: 'uncommon' },
});

export function getMaterial(id) {
  return MATERIALS[id] ?? null;
}

export function getRarity(id) {
  return RARITY_TIERS.find((r) => r.id === id) ?? null;
}

export function getEvolutionMaterial(raceId) {
  return EVOLUTION_MATERIALS[raceId] ?? null;
}

/**
 * Add materials to a player's inventory count.
 * @param {object} data - player data
 * @param {string} materialId
 * @param {number} amount
 * @returns {{ok, error?, count}}
 */
export function addMaterial(data, materialId, amount) {
  if (!getMaterial(materialId)) return { ok: false, error: 'unknown material' };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: 'amount must be positive integer' };
  if (!data.materials) data.materials = {};
  const current = Number(data.materials[materialId] ?? 0);
  data.materials[materialId] = current + amount;
  return { ok: true, count: data.materials[materialId] };
}

export function removeMaterial(data, materialId, amount) {
  if (!getMaterial(materialId)) return { ok: false, error: 'unknown material' };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: 'amount must be positive integer' };
  const current = Number(data.materials?.[materialId] ?? 0);
  if (current < amount) return { ok: false, error: 'insufficient material', have: current, needed: amount };
  data.materials[materialId] = current - amount;
  return { ok: true, count: data.materials[materialId] };
}

export function getMaterialCount(data, materialId) {
  return Number(data?.materials?.[materialId] ?? 0);
}
