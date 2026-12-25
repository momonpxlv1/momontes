/**
 * Race Awakening system.
 *
 * Awakening is distinct from Evolution: it unlocks a special form, aura,
 * transformation and additional abilities. Four stages: dormant, awakened,
 * enhanced, transcendent.
 *
 * Phase 4 implements stage progression driven by race rank, player level,
 * race mastery, materials and an Awakening Trial. Activation of the awakened
 * form is time-limited with an MP cost and cooldown.
 */

import { AWAKENING_STAGES } from '../core/schema.js';
import { getRace } from '../races/registry.js';

export const AWAKENING_REQUIREMENTS = Object.freeze({
  'dormant->awakened': { minRank: 'C', playerLevel: 30, mastery: 500 },
  'awakened->enhanced': { minRank: 'B', playerLevel: 50, mastery: 1000 },
  'enhanced->transcendent': { minRank: 'A', playerLevel: 80, mastery: 2000 },
});

export const AWAKENING_EFFECTS = Object.freeze({
  awakened: { durationMs: 45000, mpCost: 100, cooldownMs: 180000, damageBonus: 0.25, fireBonus: 0.20, resistanceBonus: 0.15 },
  enhanced: { durationMs: 60000, mpCost: 150, cooldownMs: 150000, damageBonus: 0.35, fireBonus: 0.30, resistanceBonus: 0.20 },
  transcendent: { durationMs: 90000, mpCost: 200, cooldownMs: 120000, damageBonus: 0.50, fireBonus: 0.40, resistanceBonus: 0.30 },
});

const RANK_ORDER = Object.freeze(['E', 'D', 'C', 'B', 'A']);

function rankIndex(rank) {
  const i = RANK_ORDER.indexOf(rank);
  return i === -1 ? 0 : i;
}

export function nextAwakeningStage(stage) {
  const index = AWAKENING_STAGES.indexOf(stage);
  if (index === -1 || index >= AWAKENING_STAGES.length - 1) return null;
  return AWAKENING_STAGES[index + 1];
}

export function canAwaken(data, raceId, materials = {}, trialCompleted = false) {
  const race = getRace(raceId);
  if (!race || !race.awakening) return { ok: false, reason: 'not-an-awakening-race' };
  if (!Array.isArray(data?.race?.collection) || !data.race.collection.includes(raceId)) {
    return { ok: false, reason: 'race not owned' };
  }

  const awakening = data.awakening?.[raceId] ?? { stage: 'dormant', unlocked: false };
  const currentStage = awakening.stage ?? 'dormant';
  const targetStage = nextAwakeningStage(currentStage);
  if (!targetStage) return { ok: false, reason: 'already-transcendent' };

  const rank = data.race.ranks[raceId] ?? 'E';
  const requirement = AWAKENING_REQUIREMENTS[`${currentStage}->${targetStage}`];
  if (rankIndex(rank) < rankIndex(requirement.minRank)) {
    return { ok: false, reason: 'insufficient-rank', needed: requirement.minRank, have: rank };
  }
  if (Number(data.player?.level ?? 1) < requirement.playerLevel) {
    return { ok: false, reason: 'insufficient-player-level', needed: requirement.playerLevel, have: data.player.level };
  }
  if (Number(data.race?.mastery?.[raceId] ?? 0) < requirement.mastery) {
    return { ok: false, reason: 'insufficient-mastery', needed: requirement.mastery, have: data.race.mastery[raceId] ?? 0 };
  }

  // Material checks are best-effort in Phase 4: callers pass a map of
  // materialId -> count. An empty/missing map skips the check so the ladder
  // can be exercised before the item system lands.
  if (materials && Object.keys(materials).length > 0) {
    const requiredMaterials = (race.awakening.materials ?? {})[`${currentStage}->${targetStage}`] ?? {};
    for (const [materialId, needed] of Object.entries(requiredMaterials)) {
      if (Number(materials[materialId] ?? 0) < needed) {
        return { ok: false, reason: 'insufficient-materials', material: materialId, needed, have: materials[materialId] ?? 0 };
      }
    }
  }

  if (!trialCompleted) {
    return { ok: false, reason: 'trial-not-completed' };
  }

  return { ok: true, from: currentStage, to: targetStage };
}

export function awaken(data, raceId, trialCompleted = false, materials = {}) {
  const check = canAwaken(data, raceId, materials, trialCompleted);
  if (!check.ok) return check;

  if (!data.awakening) data.awakening = {};
  data.awakening[raceId] = {
    stage: check.to,
    unlocked: true,
    activeUntil: 0,
    cooldownUntil: 0,
  };

  return { ok: true, from: check.from, to: check.to };
}

export function activateAwakening(data, raceId, now, mpAvailable) {
  const awakening = data?.awakening?.[raceId];
  if (!awakening || !awakening.unlocked || awakening.stage === 'dormant') {
    return { ok: false, reason: 'awakening-not-unlocked' };
  }
  if (Number(awakening.cooldownUntil ?? 0) > now) {
    return { ok: false, reason: 'on-cooldown' };
  }
  const effects = AWAKENING_EFFECTS[awakening.stage];
  if (!effects) return { ok: false, reason: 'unknown-stage' };
  if (Number(mpAvailable ?? 0) < effects.mpCost) {
    return { ok: false, reason: 'insufficient-mp', needed: effects.mpCost, have: mpAvailable };
  }

  awakening.activeUntil = now + effects.durationMs;
  awakening.cooldownUntil = now + effects.cooldownMs;
  return { ok: true, stage: awakening.stage, effects, activeUntil: awakening.activeUntil, cooldownUntil: awakening.cooldownUntil };
}

export function isAwakeningActive(data, raceId, now) {
  const awakening = data?.awakening?.[raceId];
  if (!awakening || !awakening.unlocked) return false;
  return Number(awakening.activeUntil ?? 0) > now;
}

export function getAwakeningEffects(stage) {
  return AWAKENING_EFFECTS[stage] ?? null;
}
