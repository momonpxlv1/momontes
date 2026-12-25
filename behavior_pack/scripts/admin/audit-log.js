/**
 * Audit Log System.
 *
 * All admin actions are logged with timestamp, admin ID, action, target,
 * and details. Logs are stored in-memory (per-session) and can be
 * exported for review.
 */

export function createAuditLog() {
  const entries = [];

  return {
    /**
     * Record an admin action.
     * @param {string} adminId
     * @param {string} action
     * @param {string} targetId
     * @param {object} details
     * @param {number} now
     */
    log(adminId, action, targetId, details = {}, now = Date.now()) {
      entries.push({
        timestamp: now,
        adminId,
        action,
        targetId,
        details,
      });
    },

    /**
     * Get all log entries.
     * @returns {Array}
     */
    getEntries() {
      return [...entries];
    },

    /**
     * Get entries for a specific admin.
     * @param {string} adminId
     * @returns {Array}
     */
    getEntriesByAdmin(adminId) {
      return entries.filter((e) => e.adminId === adminId);
    },

    /**
     * Get entries for a specific action.
     * @param {string} action
     * @returns {Array}
     */
    getEntriesByAction(action) {
      return entries.filter((e) => e.action === action);
    },

    /**
     * Get entries for a specific target.
     * @param {string} targetId
     * @returns {Array}
     */
    getEntriesByTarget(targetId) {
      return entries.filter((e) => e.targetId === targetId);
    },

    /**
     * Clear all log entries.
     */
    clear() {
      entries.length = 0;
    },

    /**
     * Get entry count.
     * @returns {number}
     */
    count() {
      return entries.length;
    },
  };
}

/**
 * Format a log entry for display.
 * @param {object} entry
 * @returns {string}
 */
export function formatLogEntry(entry) {
  const date = new Date(entry.timestamp).toISOString();
  return `[${date}] Admin ${entry.adminId} performed ${entry.action} on ${entry.targetId}: ${JSON.stringify(entry.details)}`;
}
