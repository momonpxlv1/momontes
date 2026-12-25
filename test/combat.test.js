import test from 'node:test';
import assert from 'node:assert/strict';

import { getWeapon, getWeaponDamage, canEquipWeapon, upgradeWeapon, WEAPON_TIERS } from '../behavior_pack/scripts/systems/weapon-system.js';
import { getSkills, getSkill, canUseSkill, useSkill } from '../behavior_pack/scripts/systems/ability-system.js';
import { calculatePhysicalDamage, calculateMagicDamage, calculateRangedDamage, applyDamageReduction, rollCrit } from '../behavior_pack/scripts/systems/combat.js';

test('getWeapon returns weapon for valid race', () => {
  const w = getWeapon('demon');
  assert.equal(w.name, 'Infernal Blade');
  assert.equal(w.type, 'sword');
  assert.ok(w.baseDamage > 0);
});

test('getWeapon returns null for unknown race', () => {
  assert.equal(getWeapon('unknown'), null);
});

test('canEquipWeapon checks race match', () => {
  assert.equal(canEquipWeapon('demon', 'demon'), true);
  assert.equal(canEquipWeapon('demon', 'elf'), false);
  assert.equal(canEquipWeapon('demon', null), true);
});

test('getWeaponDamage scales with tier', () => {
  const t1 = getWeaponDamage('demon', 1);
  const t6 = getWeaponDamage('demon', 6);
  assert.ok(t6 > t1);
});

test('upgradeWeapon advances tier', () => {
  assert.deepEqual(upgradeWeapon(1), { ok: true, newTier: 2, name: 'Refined' });
  assert.equal(upgradeWeapon(6).ok, false);
});

test('getSkills returns skills for valid race', () => {
  const skills = getSkills('demon');
  assert.ok(skills.passive);
  assert.ok(skills.active);
  assert.ok(skills.ultimate);
  assert.equal(skills.passive.name, 'Hellborn');
});

test('ultimate is null for non-evolution races', () => {
  const skills = getSkills('human');
  assert.equal(skills.ultimate, null);
});

test('canUseSkill checks cooldown and resources', () => {
  const data = { resources: { mp: 50, stamina: 30 }, skillCooldowns: {} };
  const result = canUseSkill(data, 'demon', 'active', 1000, 50, 30);
  assert.equal(result.ok, true);

  const noMp = canUseSkill(data, 'demon', 'active', 1000, 10, 30);
  assert.equal(noMp.ok, false);
  assert.equal(noMp.reason, 'insufficient-mp');
});

test('canUseSkill blocks ultimate without rank A', () => {
  const data = { race: { ranks: { demon: 'C' } }, resources: { mp: 200, stamina: 0 }, skillCooldowns: {} };
  const result = canUseSkill(data, 'demon', 'ultimate', 1000, 200, 0);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'requires-rank-a');
});

test('useSkill deducts resources and sets cooldown', () => {
  const data = { race: { ranks: { demon: 'A' } }, resources: { mp: 100, stamina: 0 }, skillCooldowns: {} };
  const result = useSkill(data, 'demon', 'active', 1000);
  assert.equal(result.ok, true);
  assert.equal(data.resources.mp, 70);
  assert.ok(data.skillCooldowns['demon:active'] > 1000);
});

test('calculatePhysicalDamage applies STR scaling', () => {
  const dmg = calculatePhysicalDamage({ attackerStats: { str: 25 }, weaponRaceId: 'demon', weaponTier: 1, targetDefense: 0 });
  assert.ok(dmg > 0);
  const dmg2 = calculatePhysicalDamage({ attackerStats: { str: 50 }, weaponRaceId: 'demon', weaponTier: 1, targetDefense: 0 });
  assert.ok(dmg2 > dmg);
});

test('calculateMagicDamage applies INT scaling', () => {
  const dmg = calculateMagicDamage({ attackerStats: { int: 15 }, skillDamage: 20, targetResistance: 0 });
  const dmg2 = calculateMagicDamage({ attackerStats: { int: 30 }, skillDamage: 20, targetResistance: 0 });
  assert.ok(dmg2 > dmg);
});

test('applyDamageReduction clamps', () => {
  assert.equal(applyDamageReduction(100, 0.5), 50);
  assert.equal(applyDamageReduction(100, 1.5), 10); // clamped to 0.9
  assert.equal(applyDamageReduction(5, 0.9), 1); // floor
});

test('calculateRangedDamage decreases with distance', () => {
  const close = calculateRangedDamage({ attackerStats: { dex: 20 }, weaponRaceId: 'elf', weaponTier: 1, targetDefense: 0, distance: 5 });
  const far = calculateRangedDamage({ attackerStats: { dex: 20 }, weaponRaceId: 'elf', weaponTier: 1, targetDefense: 0, distance: 30 });
  assert.ok(close >= far);
});
