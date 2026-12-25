/**
 * Race collection helpers.
 *
 * Pure data operations. Server-authoritative code calls these after validating
 * the request, then persists the mutated payload through the database layer.
 */
import { getRace } from '../races/registry.js';

export function hasRace(data, raceId) {
  return Array.isArray(data?.race?.collection) && data.race.collection.includes(raceId);
}

export function addRaceToCollection(data, raceId) {
  const race = getRace(raceId);
  if (!race) return { ok: false, error: 'unknown race' };
  if (hasRace(data, raceId)) return { ok: true, added: false };

  data.race.collection.push(raceId);
  data.race.ranks[raceId] = 'E';
  data.race.mastery[raceId] = 0;
  data.awakening[raceId] = { stage: 'dormant', unlocked: false };
  return { ok: true, added: true };
}

export function setActiveRace(data, raceId) {
  if (!hasRace(data, raceId)) return { ok: false, error: 'race not owned' };
  data.race.active = raceId;
  return { ok: true };
}

export function listRaces(data) {
  return (data?.race?.collection ?? []).map((id) => ({
    id,
    name: getRace(id)?.name ?? id,
    rank: data.race.ranks[id] ?? 'E',
    mastery: data.race.mastery[id] ?? 0,
    active: data.race.active === id,
  }));
}
