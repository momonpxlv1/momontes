/**
 * Cosmetic System.
 *
 * Cosmetics make characters unique without affecting PvP balance.
 * Types: aura, wings, weapon skin, character trail, particle effect,
 * name color, title, emote, transformation appearance.
 *
 * Cosmetics do NOT provide damage or attribute bonuses unless explicitly
 * designated as gameplay equipment.
 */

export const COSMETIC_TYPES = Object.freeze([
  'aura', 'wings', 'weapon_skin', 'character_trail', 'particle_effect',
  'name_color', 'title', 'emote', 'transformation_appearance',
]);

export const COSMETICS = Object.freeze([
  // Auras
  { id: 'aura_infernal', name: 'Infernal Aura', type: 'aura', rarity: 'rare', requiresRace: 'demon', description: 'Aura api infernal.' },
  { id: 'aura_divine', name: 'Divine Aura', type: 'aura', rarity: 'rare', requiresRace: 'angel', description: 'Aura cahaya ilahi.' },
  { id: 'aura_shadow', name: 'Shadow Aura', type: 'aura', rarity: 'rare', requiresRace: 'shadow', description: 'Aura kegelapan.' },
  { id: 'aura_astral', name: 'Astral Aura', type: 'aura', rarity: 'rare', requiresRace: 'celestial', description: 'Aura bintang.' },
  // Wings
  { id: 'wings_dragon', name: 'Dragon Wings', type: 'wings', rarity: 'epic', requiresRace: 'dragon', description: 'Sayap naga.' },
  { id: 'wings_angel', name: 'Angel Wings', type: 'wings', rarity: 'epic', requiresRace: 'angel', description: 'Sayap malaikat.' },
  { id: 'wings_celestial', name: 'Celestial Wings', type: 'wings', rarity: 'legendary', requiresRace: 'celestial', description: 'Sayap celestial.' },
  // Weapon skins
  { id: 'skin_flame_blade', name: 'Flame Blade Skin', type: 'weapon_skin', rarity: 'rare', requiresRace: null, description: 'Skin senjata api.' },
  { id: 'skin_ice_blade', name: 'Ice Blade Skin', type: 'weapon_skin', rarity: 'rare', requiresRace: null, description: 'Skin senjata es.' },
  { id: 'skin_shadow_blade', name: 'Shadow Blade Skin', type: 'weapon_skin', rarity: 'epic', requiresRace: null, description: 'Skin senjata shadow.' },
  // Trails
  { id: 'trail_fire', name: 'Fire Trail', type: 'character_trail', rarity: 'uncommon', requiresRace: null, description: 'Jejak api.' },
  { id: 'trail_stars', name: 'Star Trail', type: 'character_trail', rarity: 'rare', requiresRace: null, description: 'Jejak bintang.' },
  // Particles
  { id: 'particle_sparkle', name: 'Sparkle Particles', type: 'particle_effect', rarity: 'uncommon', requiresRace: null, description: 'Partikel kilau.' },
  { id: 'particle_blood', name: 'Blood Particles', type: 'particle_effect', rarity: 'rare', requiresRace: 'vampire', description: 'Partikel darah.' },
  // Name colors
  { id: 'name_red', name: 'Red Name', type: 'name_color', rarity: 'common', requiresRace: null, description: 'Warna nama merah.' },
  { id: 'name_gold', name: 'Gold Name', type: 'name_color', rarity: 'rare', requiresRace: null, description: 'Warna nama emas.' },
  { id: 'name_purple', name: 'Purple Name', type: 'name_color', rarity: 'epic', requiresRace: null, description: 'Warna nama ungu.' },
  // Emotes
  { id: 'emote_wave', name: 'Wave Emote', type: 'emote', rarity: 'common', requiresRace: null, description: 'Emote melambaikan tangan.' },
  { id: 'emote_bow', name: 'Bow Emote', type: 'emote', rarity: 'common', requiresRace: null, description: 'Emote membungkuk.' },
  { id: 'emote_celebrate', name: 'Celebrate Emote', type: 'emote', rarity: 'uncommon', requiresRace: null, description: 'Emote merayakan.' },
]);

export function getCosmetic(id) {
  return COSMETICS.find((c) => c.id === id) ?? null;
}

export function getCosmeticsByType(type) {
  return COSMETICS.filter((c) => c.type === type);
}

/**
 * Check if a player can equip a cosmetic.
 * @param {object} data - player data
 * @param {string} cosmeticId
 * @returns {{ok, reason?}}
 */
export function canEquipCosmetic(data, cosmeticId) {
  const cosmetic = getCosmetic(cosmeticId);
  if (!cosmetic) return { ok: false, reason: 'unknown cosmetic' };
  if (!Array.isArray(data?.cosmetics?.owned) || !data.cosmetics.owned.includes(cosmeticId)) {
    return { ok: false, reason: 'not owned' };
  }
  if (cosmetic.requiresRace && data.race?.active !== cosmetic.requiresRace) {
    return { ok: false, reason: 'race requirement', required: cosmetic.requiresRace };
  }
  return { ok: true };
}

/**
 * Equip a cosmetic.
 * @param {object} data
 * @param {string} cosmeticId
 * @returns {{ok, reason?}}
 */
export function equipCosmetic(data, cosmeticId) {
  const check = canEquipCosmetic(data, cosmeticId);
  if (!check.ok) return check;
  const cosmetic = getCosmetic(cosmeticId);
  if (!data.cosmetics) data.cosmetics = { owned: [], equipped: {} };
  if (!data.cosmetics.equipped) data.cosmetics.equipped = {};
  data.cosmetics.equipped[cosmetic.type] = cosmeticId;
  return { ok: true };
}

/**
 * Unequip a cosmetic by type.
 * @param {object} data
 * @param {string} type
 * @returns {{ok, reason?}}
 */
export function unequipCosmetic(data, type) {
  if (!data?.cosmetics?.equipped) return { ok: false, reason: 'no cosmetics equipped' };
  if (!data.cosmetics.equipped[type]) return { ok: false, reason: 'nothing equipped in slot' };
  delete data.cosmetics.equipped[type];
  return { ok: true };
}

/**
 * Grant a cosmetic to a player.
 * @param {object} data
 * @param {string} cosmeticId
 * @returns {{ok, reason?}}
 */
export function grantCosmetic(data, cosmeticId) {
  const cosmetic = getCosmetic(cosmeticId);
  if (!cosmetic) return { ok: false, reason: 'unknown cosmetic' };
  if (!data.cosmetics) data.cosmetics = { owned: [], equipped: {} };
  if (!data.cosmetics.owned) data.cosmetics.owned = [];
  if (data.cosmetics.owned.includes(cosmeticId)) {
    return { ok: false, reason: 'already owned' };
  }
  data.cosmetics.owned.push(cosmeticId);
  return { ok: true };
}

/**
 * Get equipped cosmetics summary.
 * @param {object} data
 * @returns {object}
 */
export function getEquippedCosmetics(data) {
  return data?.cosmetics?.equipped ?? {};
}

/**
 * Get owned cosmetics list.
 * @param {object} data
 * @returns {Array}
 */
export function getOwnedCosmetics(data) {
  if (!data?.cosmetics?.owned) return [];
  return data.cosmetics.owned.map((id) => getCosmetic(id)).filter(Boolean);
}
