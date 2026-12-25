import { config } from '../config.js';

/**
 * Admin access is based on stable player IDs only.
 *
 * Keep `adminPlayerIds` empty until the server owner supplies real IDs;
 * never grant access by username because names can be reassigned.
 */
export function isAdmin(playerId) {
  return typeof playerId === 'string' && config.adminPlayerIds.includes(playerId);
}

export function requireAdmin(playerId) {
  return isAdmin(playerId) ? null : 'admin-only';
}
