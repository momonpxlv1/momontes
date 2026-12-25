/**
 * Race Evolution: rank E -> A for the nine evolution races.
 *
 * Phase 3 implements the rank ladder driven by Race XP and player level.
 * Material costs and Evolution Quests are validated by the caller (item and
 * quest systems land in later phases); this module exposes the requirement
 * table so those systems can check against it.
 */

import { RANKS } from '../core/schema.js';
import { getRace } from '../races/registry.js';

export const EVOLUTION_REQUIREMENTS = Object.freeze({
  'E->D': { raceXp: 500, playerLevel: 5 },
  'D->C': { raceXp: 1500, playerLevel: 15 },
  'C->B': { raceXp: 4000, playerLevel: 30 },
  'B->A': { raceXp: 10000, playerLevel: 50 },
});

export const RANK_ORDER = Object.freeze(['E', 'D', 'C', 'B', 'A']);

export function currentRankIndex(rank) {
  const index = RANK_ORDER.indexOf(rank);
  return index === -1 ? 0 : index;
}

export function nextRank(rank) {
  const index = currentRankIndex(rank);
  if (index >= RANK_ORDER.length - 1) return null;
  return RANK_ORDER[index + 1];
}

export function addRaceXp(data, raceId, amount) {
  if (!Array.isArray(data?.race?.collection) || !data.race.collection.includes(raceId)) {
    return { ok: false, error: 'race not owned' };
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    return { ok: false, error: 'amount must be a positive integer' };
  }
  const current = Number(data.race.xp[raceId] ?? 0);
  data.race.xp[raceId] = current + amount;
  return { ok: true, xp: data.race.xp[raceId] };
}

export function canEvolve(data, raceId, materials = {}) {
  const race = getRace(raceId);
  if (!race || !race.evolution) return { ok: false, reason: 'not-an-evolution-race' };
  if (!Array.isArray(data?.race?.collection) || !data.race.collection.includes(raceId)) {
    return { ok: false, reason: 'race not owned' };
  }

  const rank = data.race.ranks[raceId] ?? 'E';
  const target = nextRank(rank);
  if (!target) return { ok: false, reason: 'already-max-rank' };

  const requirement = EVOLUTION_REQUIREMENTS[`${rank}->${target}`];
  const raceXp = Number(data.race.xp[raceId] ?? 0);
  if (raceXp < requirement.raceXp) {
    return { ok: false, reason: 'insufficient-race-xp', needed: requirement.raceXp, have: raceXp };
  }
  if (Number(data.player?.level ?? 1) < requirement.playerLevel) {
    return { ok: false, reason: 'insufficient-player-level', needed: requirement.playerLevel, have: data.player.level };
  }

  // Material checks are best-effort in Phase 3: callers pass a map of
  // materialId -> count the player actually holds. An empty/missing map skips
  // the check so the ladder can be exercised before the item system lands.
  if (materials && Object.keys(materials).length > 0) {
    const requiredMaterials = (race.evolution.materials ?? {})[`${rank}->${target}`] ?? {};
    for (const [materialId, needed] of Object.entries(requiredMaterials)) {
      if (Number(materials[materialId] ?? 0) < needed) {
        return { ok: false, reason: 'insufficient-materials', material: materialId, needed, have: materials[materialId] ?? 0 };
      }
    }
  }

  return { ok: true, from: rank, to: target };
}

export function evolve(data, raceId) {
  const check = canEvolve(data, raceId);
  if (!check.ok) return check;

  const from = check.from;
  const to = check.to;
  const requirement = EVOLUTION_REQUIREMENTS[`${from}->${to}`];

  data.race.ranks[raceId] = to;
  data.race.xp[raceId] = Math.max(0, Number(data.race.xp[raceId] ?? 0) - requirement.raceXp);
  return { ok: true, from, to };
}
