/**
 * Race Stealer: stealing a race through normal PvP (never in the Arena).
 *
 * Pure logic. Callers supply the current epoch milliseconds and whether the
 * fight happened inside an Arena instance. Server-authoritative code is
 * responsible for awarding the stolen race only after this check passes.
 */

const STEAL_COOLDOWN_MS = 30 * 60 * 1000;
const TARGET_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const MAX_HISTORY = 50;

export function canStealRace({ attacker, victim, victimId, now, isArena }) {
  if (isArena) return { ok: false, reason: 'arena-no-steal' };
  if (!victim?.race?.active) return { ok: false, reason: 'victim-has-no-active-race' };

  const raceId = victim.race.active;
  if (raceId === 'human') return { ok: false, reason: 'cannot-steal-human' };
  if (Array.isArray(attacker?.race?.collection) && attacker.race.collection.includes(raceId)) {
    return { ok: false, reason: 'already-owned' };
  }
  if (Number(attacker?.race?.stealCooldownUntil ?? 0) > now) {
    return { ok: false, reason: 'steal-cooldown' };
  }
  if (Number(victim?.race?.protectionUntil ?? 0) > now) {
    return { ok: false, reason: 'protected' };
  }

  const key = victimId ?? victim?.id ?? 'unknown';
  const history = attacker?.race?.stealHistory ?? {};
  const last = history[key];
  if (last && now - Number(last) < TARGET_COOLDOWN_MS) {
    return { ok: false, reason: 'target-cooldown' };
  }

  return { ok: true, raceId };
}

export function performRaceSteal(attacker, victim, victimId, now, isArena = false) {
  const check = canStealRace({ attacker, victim, victimId, now, isArena });
  if (!check.ok) return check;

  const raceId = check.raceId;
  if (!Array.isArray(attacker.race.collection)) attacker.race.collection = [];
  if (!attacker.race.collection.includes(raceId)) {
    attacker.race.collection.push(raceId);
    attacker.race.ranks[raceId] = 'E';
    attacker.race.mastery[raceId] = 0;
    attacker.awakening[raceId] = { stage: 'dormant', unlocked: false };
  }

  attacker.race.stealCooldownUntil = now + STEAL_COOLDOWN_MS;

  const key = victimId ?? victim?.id ?? 'unknown';
  const history = attacker.race.stealHistory ?? {};
  history[key] = now;
  const keys = Object.keys(history);
  if (keys.length > MAX_HISTORY) {
    keys.sort((a, b) => Number(history[a]) - Number(history[b]));
    for (const stale of keys.slice(0, keys.length - MAX_HISTORY)) delete history[stale];
  }
  attacker.race.stealHistory = history;

  return { ok: true, stolen: true, raceId };
}

export const STEAL_COOLDOWN = STEAL_COOLDOWN_MS;
export const TARGET_COOLDOWN = TARGET_COOLDOWN_MS;
