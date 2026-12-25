/**
 * Combat System.
 *
 * Server-authoritative damage calculation. Applies stat scaling, weapon damage,
 * race bonuses, and critical hits. All values are validated and clamped.
 */

import { getWeaponDamage } from './weapon-system.js';

export const CRIT_CHANCE_CAP = 0.5;
export const CRIT_MULTIPLIER = 1.5;
export const DAMAGE_FLOOR = 1;

export function calculatePhysicalDamage({ attackerStats, weaponRaceId, weaponTier = 1, targetDefense = 0, isCrit = false }) {
  const str = Number(attackerStats?.str ?? 0);
  const baseWeapon = getWeaponDamage(weaponRaceId, weaponTier);
  const statBonus = str * 0.01; // +1% per STR point
  let damage = (baseWeapon + str * 0.5) * (1 + statBonus);
  damage -= targetDefense;
  if (isCrit) damage *= CRIT_MULTIPLIER;
  return Math.max(DAMAGE_FLOOR, Math.round(damage));
}

export function calculateRangedDamage({ attackerStats, weaponRaceId, weaponTier = 1, targetDefense = 0, distance = 1, isCrit = false }) {
  const dex = Number(attackerStats?.dex ?? 0);
  const baseWeapon = getWeaponDamage(weaponRaceId, weaponTier);
  const statBonus = dex * 0.005; // +0.5% per DEX point
  const distancePenalty = Math.max(0.5, 1 - (distance - 10) * 0.02);
  let damage = (baseWeapon + dex * 0.3) * (1 + statBonus) * distancePenalty;
  damage -= targetDefense * 0.5;
  if (isCrit) damage *= CRIT_MULTIPLIER;
  return Math.max(DAMAGE_FLOOR, Math.round(damage));
}

export function calculateMagicDamage({ attackerStats, skillDamage = 0, targetResistance = 0, isCrit = false }) {
  const int = Number(attackerStats?.int ?? 0);
  const statBonus = int * 0.02; // +2% per INT point
  let damage = skillDamage * (1 + statBonus);
  damage -= targetResistance;
  if (isCrit) damage *= CRIT_MULTIPLIER;
  return Math.max(DAMAGE_FLOOR, Math.round(damage));
}

export function rollCrit(luk = 0) {
  const critChance = Math.min(CRIT_CHANCE_CAP, luk * 0.002); // 0.2% per LUK
  return Math.random() < critChance;
}

export function applyDamageReduction(damage, reductionPercent) {
  const clamped = Math.max(0, Math.min(0.9, reductionPercent));
  return Math.max(DAMAGE_FLOOR, Math.round(damage * (1 - clamped)));
}
