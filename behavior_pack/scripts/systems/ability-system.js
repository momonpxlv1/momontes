/**
 * Ability / Skill System.
 *
 * Each race has a Passive, Active, and Ultimate skill. Skills have cooldowns,
 * resource costs (MP or Stamina), and level/rank requirements. The Ultimate
 * unlocks at Rank A for the nine evolution races.
 *
 * This module defines skill metadata and cooldown management. Actual effect
 * application is handled by the combat/event layer.
 */

export const SKILL_CATEGORIES = Object.freeze(['passive', 'active', 'ultimate']);

export const RACE_SKILLS = Object.freeze({
  human: {
    passive: { name: 'Adaptability', effect: 'bonus-exp', value: 0.1 },
    active: { name: 'Battle Instinct', effect: 'strength', durationMs: 8000, mpCost: 0, staminaCost: 20, cooldownMs: 15000 },
    ultimate: null,
  },
  elf: {
    passive: { name: 'Forest Walker', effect: 'speed-forest', value: 0.15 },
    active: { name: 'Eagle Sight', effect: 'night-vision-accuracy', durationMs: 12000, mpCost: 15, staminaCost: 0, cooldownMs: 20000 },
    ultimate: null,
  },
  demon: {
    passive: { name: 'Hellborn', effect: 'fire-resistance' },
    active: { name: 'Hellfire Burst', effect: 'fire-explosion', radius: 5, damage: 12, mpCost: 30, staminaCost: 0, cooldownMs: 12000 },
    ultimate: { name: 'Apocalypse Flame', effect: 'apocalypse-flame', damage: 50, mpCost: 100, staminaCost: 0, cooldownMs: 120000, requiresRank: 'A' },
  },
  angel: {
    passive: { name: 'Divine Protection', effect: 'slow-falling' },
    active: { name: 'Holy Blessing', effect: 'regeneration-aura', radius: 8, durationMs: 10000, mpCost: 40, staminaCost: 0, cooldownMs: 25000 },
    ultimate: { name: "Heaven's Wrath", effect: 'heavens-wrath', damage: 45, mpCost: 100, staminaCost: 0, cooldownMs: 120000, requiresRank: 'A' },
  },
  vampire: {
    passive: { name: 'Bloodlust', effect: 'speed-night' },
    active: { name: 'Blood Drain', effect: 'lifesteal', damage: 8, healPercent: 0.5, mpCost: 20, staminaCost: 0, cooldownMs: 10000 },
    ultimate: { name: 'Crimson Dominion', effect: 'crimson-dominion', damage: 40, mpCost: 100, staminaCost: 0, cooldownMs: 120000, requiresRank: 'A' },
  },
  dragon: {
    passive: { name: 'Dragon Scales', effect: 'damage-reduction', value: 0.15 },
    active: { name: 'Dragon Breath', effect: 'fire-breath', damage: 15, mpCost: 35, staminaCost: 0, cooldownMs: 15000 },
    ultimate: { name: 'Cataclysm', effect: 'cataclysm', damage: 60, mpCost: 100, staminaCost: 0, cooldownMs: 120000, requiresRank: 'A' },
  },
  mermaid: {
    passive: { name: 'Aquatic Adaptation', effect: 'water-breathing' },
    active: { name: 'Tidal Wave', effect: 'knockback-wave', damage: 8, mpCost: 25, staminaCost: 0, cooldownMs: 15000 },
    ultimate: null,
  },
  kitsune: {
    passive: { name: 'Fox Spirit', effect: 'debuff-resistance' },
    active: { name: 'Illusion Step', effect: 'teleport-illusion', distance: 8, mpCost: 20, staminaCost: 10, cooldownMs: 12000 },
    ultimate: null,
  },
  werewolf: {
    passive: { name: 'Lunar Power', effect: 'strength-night' },
    active: { name: 'Beast Transformation', effect: 'beast-mode', durationMs: 15000, mpCost: 0, staminaCost: 30, cooldownMs: 30000 },
    ultimate: null,
  },
  undead: {
    passive: { name: 'Deathless', effect: 'poison-immunity' },
    active: { name: 'Soul Harvest', effect: 'soul-harvest', healPercent: 0.3, mpCost: 15, staminaCost: 0, cooldownMs: 15000 },
    ultimate: { name: 'Army of the Dead', effect: 'summon-undead', damage: 35, mpCost: 100, staminaCost: 0, cooldownMs: 120000, requiresRank: 'A' },
  },
  shadow: {
    passive: { name: 'Dark Presence', effect: 'dark-advantage' },
    active: { name: 'Shadow Vanish', effect: 'invisibility-teleport', durationMs: 5000, distance: 6, mpCost: 25, staminaCost: 0, cooldownMs: 15000 },
    ultimate: { name: 'Eternal Darkness', effect: 'eternal-darkness', damage: 45, mpCost: 100, staminaCost: 0, cooldownMs: 120000, requiresRank: 'A' },
  },
  celestial: {
    passive: { name: 'Star Blessing', effect: 'regen-night' },
    active: { name: 'Starfall', effect: 'starfall-aoe', damage: 12, radius: 6, mpCost: 35, staminaCost: 0, cooldownMs: 18000 },
    ultimate: { name: 'Supernova', effect: 'supernova', damage: 55, mpCost: 100, staminaCost: 0, cooldownMs: 120000, requiresRank: 'A' },
  },
  golem: {
    passive: { name: 'Stone Body', effect: 'resistance' },
    active: { name: 'Earthquake', effect: 'earthquake-knockback', damage: 10, radius: 4, mpCost: 0, staminaCost: 25, cooldownMs: 15000 },
    ultimate: null,
  },
  ghost: {
    passive: { name: 'Ethereal Body', effect: 'slow-fall-no-fall-damage' },
    active: { name: 'Phase Shift', effect: 'phase-shift', durationMs: 4000, mpCost: 20, staminaCost: 0, cooldownMs: 15000 },
    ultimate: { name: "Death's Embrace", effect: 'deaths-embrace', damage: 40, mpCost: 100, staminaCost: 0, cooldownMs: 120000, requiresRank: 'A' },
  },
  oni: {
    passive: { name: 'Oni Blood', effect: 'strength-low-hp' },
    active: { name: 'Berserker Rage', effect: 'berserker-rage', durationMs: 10000, mpCost: 0, staminaCost: 20, cooldownMs: 20000 },
    ultimate: { name: 'Worldbreaker', effect: 'worldbreaker', damage: 65, mpCost: 100, staminaCost: 0, cooldownMs: 120000, requiresRank: 'A' },
  },
});

export function getSkills(raceId) {
  return RACE_SKILLS[raceId] ?? null;
}

export function getSkill(raceId, category) {
  const skills = getSkills(raceId);
  return skills ? skills[category] ?? null : null;
}

export function canUseSkill(data, raceId, category, now, mpAvailable, staminaAvailable) {
  const skill = getSkill(raceId, category);
  if (!skill) return { ok: false, reason: 'no-skill' };
  if (category === 'ultimate') {
    const rank = data?.race?.ranks?.[raceId] ?? 'E';
    if (rank !== 'A') return { ok: false, reason: 'requires-rank-a' };
  }
  if (skill.mpCost > (mpAvailable ?? 0)) return { ok: false, reason: 'insufficient-mp', needed: skill.mpCost, have: mpAvailable };
  if (skill.staminaCost > (staminaAvailable ?? 0)) return { ok: false, reason: 'insufficient-stamina', needed: skill.staminaCost, have: staminaAvailable };

  const cooldowns = data?.skillCooldowns ?? {};
  const key = `${raceId}:${category}`;
  if (Number(cooldowns[key] ?? 0) > now) return { ok: false, reason: 'on-cooldown', until: cooldowns[key] };

  return { ok: true, skill };
}

export function useSkill(data, raceId, category, now) {
  const check = canUseSkill(data, raceId, category, now, data?.resources?.mp ?? 0, data?.resources?.stamina ?? 0);
  if (!check.ok) return check;

  const skill = check.skill;
  if (!data.skillCooldowns) data.skillCooldowns = {};
  data.skillCooldowns[`${raceId}:${category}`] = now + skill.cooldownMs;

  if (skill.mpCost > 0) data.resources.mp = Math.max(0, (data.resources.mp ?? 0) - skill.mpCost);
  if (skill.staminaCost > 0) data.resources.stamina = Math.max(0, (data.resources.stamina ?? 0) - skill.staminaCost);

  return { ok: true, skill, cooldownUntil: data.skillCooldowns[`${raceId}:${category}`] };
}
