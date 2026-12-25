import { SCHEMA_VERSION } from './core/schema.js';

/**
 * Central configuration for MOMONPXL RACE STEALER.
 *
 * Design defaults only. Balancing values (EXP curves, drop rates, arena
 * ratings) are tuned in later phases and must stay in this file or a dedicated
 * config module so they can be changed without touching game logic.
 */
export const config = Object.freeze({
  namespace: 'mpx',
  schemaVersion: SCHEMA_VERSION,
  /** Dynamic property key that stores the JSON player payload. */
  dataKey: `mpx.data.v${SCHEMA_VERSION}`,
  maxLevel: 100,
  statPointsPerLevel: 5,
  maxStat: 100,
  /** Safety limit for a single dynamic property value (characters). */
  maxDynamicPropertyChars: 32000,
  /** Save all players every 10 minutes (12000 ticks at 20 ticks/second). */
  saveIntervalTicks: 12000,
  /**
   * Stable player IDs allowed to use admin commands.
   * Keep this empty until the server owner provides real IDs; usernames are
   * deliberately not accepted because they can change.
   */
  adminPlayerIds: Object.freeze([]),
});
