/**
 * Race Mastery progression.
 *
 * Mastery is stored per race and gates Awakening (Phase 4) and certain
 * Evolution requirements. Server-authoritative code calls addMastery after a
 * validated activity (skill use, monster kill, quest, boss, trial).
 */
export const MASTERY_THRESHOLDS = Object.freeze({
  skillUnlock: 100,
  passiveUpgrade: 250,
  awakening: 500,
});

export function addMastery(data, raceId, amount) {
  if (!Array.isArray(data?.race?.collection) || !data.race.collection.includes(raceId)) {
    return { ok: false, error: 'race not owned' };
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    return { ok: false, error: 'amount must be a positive integer' };
  }
  const current = Number(data.race.mastery[raceId] ?? 0);
  data.race.mastery[raceId] = current + amount;
  return { ok: true, mastery: data.race.mastery[raceId] };
}

export function hasMastery(data, raceId, threshold) {
  return Number(data?.race?.mastery?.[raceId] ?? 0) >= threshold;
}
