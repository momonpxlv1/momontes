/**
 * Weapon System.
 *
 * Each race has a signature weapon. Weapons are race-locked (only the matching
 * race can equip them), have a base damage, and can be upgraded through 6 tiers.
 * Vanilla weapons remain usable by everyone.
 */

export const WEAPON_TIERS = Object.freeze([
  { tier: 1, name: 'Common', damageMultiplier: 1.0 },
  { tier: 2, name: 'Refined', damageMultiplier: 1.1 },
  { tier: 3, name: 'Rare', damageMultiplier: 1.25 },
  { tier: 4, name: 'Epic', damageMultiplier: 1.4 },
  { tier: 5, name: 'Legendary', damageMultiplier: 1.6 },
  { tier: 6, name: 'Mythic', damageMultiplier: 1.85 },
]);

export const RACE_WEAPONS = Object.freeze({
  human: { id: 'human_sword', name: 'Human Sword', baseDamage: 5, type: 'sword' },
  elf: { id: 'elven_bow', name: 'Elven Bow', baseDamage: 4, type: 'bow' },
  demon: { id: 'infernal_blade', name: 'Infernal Blade', baseDamage: 7, type: 'sword' },
  angel: { id: 'divine_sword', name: 'Divine Sword', baseDamage: 6, type: 'sword' },
  vampire: { id: 'blood_dagger', name: 'Blood Dagger', baseDamage: 5, type: 'dagger' },
  dragon: { id: 'dragon_greatsword', name: 'Dragon Greatsword', baseDamage: 9, type: 'greatsword' },
  mermaid: { id: 'ocean_trident', name: 'Ocean Trident', baseDamage: 6, type: 'trident' },
  kitsune: { id: 'foxfire_katana', name: 'Foxfire Katana', baseDamage: 6, type: 'katana' },
  werewolf: { id: 'beast_claws', name: 'Beast Claws', baseDamage: 6, type: 'claws' },
  undead: { id: 'soul_reaper', name: 'Soul Reaper', baseDamage: 7, type: 'scythe' },
  shadow: { id: 'shadow_daggers', name: 'Shadow Daggers', baseDamage: 5, type: 'daggers' },
  celestial: { id: 'astral_sword', name: 'Astral Sword', baseDamage: 6, type: 'sword' },
  golem: { id: 'titan_hammer', name: 'Titan Hammer', baseDamage: 8, type: 'hammer' },
  ghost: { id: 'phantom_scythe', name: 'Phantom Scythe', baseDamage: 6, type: 'scythe' },
  oni: { id: 'oni_katana', name: 'Oni Katana', baseDamage: 7, type: 'katana' },
});

export function getWeapon(raceId) {
  return RACE_WEAPONS[raceId] ?? null;
}

export function canEquipWeapon(playerRace, weaponRaceId) {
  if (weaponRaceId === null || weaponRaceId === undefined) return true;
  return playerRace === weaponRaceId;
}

export function getWeaponDamage(raceId, tier = 1) {
  const weapon = getWeapon(raceId);
  if (!weapon) return 0;
  const tierData = WEAPON_TIERS.find((t) => t.tier === tier) ?? WEAPON_TIERS[0];
  return Math.round(weapon.baseDamage * tierData.damageMultiplier * 10) / 10;
}

export function upgradeWeapon(currentTier) {
  if (currentTier >= WEAPON_TIERS.length) return { ok: false, error: 'already-max-tier' };
  return { ok: true, newTier: currentTier + 1, name: WEAPON_TIERS[currentTier].name };
}
