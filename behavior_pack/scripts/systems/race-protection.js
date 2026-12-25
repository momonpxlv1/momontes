const PROTECTION_DURATION_MS = 24 * 60 * 60 * 1000;
const PROTECTION_COOLDOWN_MS = 6 * 60 * 60 * 1000;

export function isProtected(data, now) {
  return Number(data?.race?.protectionUntil ?? 0) > now;
}

export function activateProtection(data, now) {
  if (isProtected(data, now)) return { ok: false, error: 'already-protected' };
  if (Number(data.race.protectionCooldownUntil ?? 0) > now) {
    return { ok: false, error: 'protection-on-cooldown' };
  }
  data.race.protectionUntil = now + PROTECTION_DURATION_MS;
  data.race.protectionCooldownUntil = now + PROTECTION_COOLDOWN_MS;
  return { ok: true, until: data.race.protectionUntil };
}

export function deactivateProtection(data) {
  data.race.protectionUntil = 0;
  return { ok: true };
}

export const PROTECTION_DURATION = PROTECTION_DURATION_MS;
export const PROTECTION_COOLDOWN = PROTECTION_COOLDOWN_MS;
