/**
 * UI Manager.
 *
 * Central manager for all UI interactions. Prevents multiple forms from
 * opening simultaneously, maintains a navigation stack for Back/Close
 * behavior, and tracks per-player UI state.
 *
 * In Bedrock, forms are shown via @minecraft/server-ui (ActionFormData,
 * ModalFormData, MessageFormData). This module manages the state and
 * navigation logic; the actual form rendering is done by the caller.
 */

export const UI_PAGES = Object.freeze({
  MAIN_MENU: 'main_menu',
  STATUS: 'status',
  CHARACTER: 'character',
  STATS: 'stats',
  RACE: 'race',
  EVOLUTION: 'evolution',
  AWAKENING: 'awakening',
  SKILLS: 'skills',
  QUEST: 'quest',
  INVENTORY: 'inventory',
  WORLD_MAP: 'world_map',
  SHOP: 'shop',
  NPC: 'npc',
  DUNGEON: 'dungeon',
  PARTY: 'party',
  GUILD: 'guild',
  BOUNTY: 'bounty',
  ARENA: 'arena',
  PVP_RANKING: 'pvp_ranking',
  SETTINGS: 'settings',
  ADMIN: 'admin',
});

export const UI_NAVIGATION = Object.freeze({
  BACK: 'back',
  CLOSE: 'close',
  CONFIRM: 'confirm',
  CANCEL: 'cancel',
  NEXT: 'next',
  PREVIOUS: 'previous',
  REFRESH: 'refresh',
});

/**
 * Create a UI manager instance.
 * @returns {object} manager with open/close/back/navigate methods
 */
export function createUIManager() {
  // Per-player state: { page, stack, busy }
  const state = new Map();

  function getState(playerId) {
    if (!state.has(playerId)) {
      state.set(playerId, { page: null, stack: [], busy: false });
    }
    return state.get(playerId);
  }

  return {
    /**
     * Check if a player can open a new form.
     * @param {string} playerId
     * @returns {boolean}
     */
    canOpen(playerId) {
      const s = getState(playerId);
      return !s.busy;
    },

    /**
     * Mark a player as busy (form is open).
     * @param {string} playerId
     * @param {string} page
     */
    open(playerId, page) {
      const s = getState(playerId);
      if (s.busy) return false;
      s.busy = true;
      s.stack.push(s.page);
      s.page = page;
      return true;
    },

    /**
     * Mark a player as not busy (form closed).
     * @param {string} playerId
     */
    close(playerId) {
      const s = getState(playerId);
      s.busy = false;
      s.page = s.stack.pop() ?? null;
      return s.page;
    },

    /**
     * Navigate back to the previous page.
     * @param {string} playerId
     * @returns {string|null} previous page
     */
    back(playerId) {
      const s = getState(playerId);
      if (s.stack.length === 0) {
        s.busy = false;
        s.page = null;
        return null;
      }
      s.busy = false;
      s.page = s.stack.pop();
      return s.page;
    },

    /**
     * Get the current page for a player.
     * @param {string} playerId
     * @returns {string|null}
     */
    currentPage(playerId) {
      return getState(playerId).page;
    },

    /**
     * Check if a player has a form open.
     * @param {string} playerId
     * @returns {boolean}
     */
    isBusy(playerId) {
      return getState(playerId).busy;
    },

    /**
     * Reset a player's UI state (e.g., on disconnect).
     * @param {string} playerId
     */
    reset(playerId) {
      state.delete(playerId);
    },
  };
}
