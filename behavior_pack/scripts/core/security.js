/**
 * Security & Validation System.
 *
 * Server-authoritative validation for all critical operations.
 * Anti-exploit measures: rate limiting, cooldown bypass detection,
 * duplicate transaction prevention, stat manipulation checks.
 */

export const SECURITY_LIMITS = Object.freeze({
  maxActionsPerSecond: 10,
  maxActionsPerMinute: 120,
  maxStatPointsPerLevel: 5,
  maxLevel: 100,
  maxStat: 100,
  maxRaceMastery: 100000,
  maxCurrency: 1000000000,
  maxMaterialStack: 9999,
});

/**
 * Rate limiter per player.
 * @param {object} rateLimits - {playerId: {count, windowStart}}
 * @param {string} playerId
 * @param {number} now
 * @returns {{ok, reason?}}
 */
export function checkRateLimit(rateLimits, playerId, now) {
  if (!rateLimits[playerId]) {
    rateLimits[playerId] = { count: 0, windowStart: now };
  }
  const state = rateLimits[playerId];
  const windowMs = 60000; // 1 minute

  if (now - state.windowStart > windowMs) {
    state.count = 0;
    state.windowStart = now;
  }

  if (state.count >= SECURITY_LIMITS.maxActionsPerMinute) {
    return { ok: false, reason: 'rate limit exceeded' };
  }

  state.count += 1;
  return { ok: true };
}

/**
 * Validate stat allocation doesn't exceed limits.
 * @param {object} data
 * @returns {{ok, reason?}}
 */
export function validateStatAllocation(data) {
  if (!data?.player) return { ok: false, reason: 'no player data' };
  const stats = data.player.stats ?? {};
  for (const [key, value] of Object.entries(stats)) {
    if (typeof value !== 'number' || value < 0 || value > SECURITY_LIMITS.maxStat) {
      return { ok: false, reason: `invalid stat value: ${key}=${value}` };
    }
  }
  const totalSpent = Object.values(stats).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0);
  const maxPossible = data.player.level * SECURITY_LIMITS.maxStatPointsPerLevel;
  if (totalSpent > maxPossible) {
    return { ok: false, reason: 'stat points exceed maximum possible' };
  }
  return { ok: true };
}

/**
 * Validate level consistency.
 * @param {object} data
 * @returns {{ok, reason?}}
 */
export function validateLevel(data) {
  if (!data?.player) return { ok: false, reason: 'no player data' };
  const level = data.player.level;
  if (!Number.isInteger(level) || level < 1 || level > SECURITY_LIMITS.maxLevel) {
    return { ok: false, reason: `invalid level: ${level}` };
  }
  return { ok: true };
}

/**
 * Validate currency doesn't exceed limits.
 * @param {object} data
 * @returns {{ok, reason?}}
 */
export function validateCurrency(data) {
  if (!data?.currencies) return { ok: true };
  for (const [currency, amount] of Object.entries(data.currencies)) {
    if (typeof amount !== 'number' || amount < 0 || amount > SECURITY_LIMITS.maxCurrency) {
      return { ok: false, reason: `invalid currency: ${currency}=${amount}` };
    }
  }
  return { ok: true };
}

/**
 * Validate material stacks don't exceed limits.
 * @param {object} data
 * @returns {{ok, reason?}}
 */
export function validateMaterials(data) {
  if (!data?.materials) return { ok: true };
  for (const [material, count] of Object.entries(data.materials)) {
    if (typeof count !== 'number' || count < 0 || count > SECURITY_LIMITS.maxMaterialStack) {
      return { ok: false, reason: `invalid material stack: ${material}=${count}` };
    }
  }
  return { ok: true };
}

/**
 * Full security validation of player data.
 * @param {object} data
 * @returns {{ok, reason?, errors?}}
 */
export function validateSecurity(data) {
  const errors = [];
  const levelCheck = validateLevel(data);
  if (!levelCheck.ok) errors.push(levelCheck.reason);
  const statCheck = validateStatAllocation(data);
  if (!statCheck.ok) errors.push(statCheck.reason);
  const currencyCheck = validateCurrency(data);
  if (!currencyCheck.ok) errors.push(currencyCheck.reason);
  const materialCheck = validateMaterials(data);
  if (!materialCheck.ok) errors.push(materialCheck.reason);
  return { ok: errors.length === 0, errors };
}

/**
 * Sanitize a player ID to prevent injection.
 * @param {string} playerId
 * @returns {string}
 */
export function sanitizePlayerId(playerId) {
  if (typeof playerId !== 'string') return '';
  return playerId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

/**
 * Validate a transaction is not a duplicate.
 * Uses a simple hash of transaction parameters + timestamp.
 * @param {Array} transactionLog
 * @param {string} hash
 * @returns {boolean}
 */
export function isDuplicateTransaction(transactionLog, hash) {
  return transactionLog.includes(hash);
}

/**
 * Record a transaction hash.
 * @param {Array} transactionLog
 * @param {string} hash
 * @param {number} maxSize
 */
export function recordTransaction(transactionLog, hash, maxSize = 1000) {
  transactionLog.push(hash);
  if (transactionLog.length > maxSize) {
    transactionLog.shift();
  }
}
