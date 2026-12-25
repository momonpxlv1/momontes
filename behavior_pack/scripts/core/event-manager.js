/**
 * Minimal typed event bus for internal lifecycle messages.
 *
 * Listener errors are isolated so one failing listener cannot break the
 * player-spawn or save path.
 */
export function createEventManager() {
  const listeners = new Map();

  return {
    on(eventName, handler) {
      if (!listeners.has(eventName)) listeners.set(eventName, new Set());
      listeners.get(eventName).add(handler);
      return () => listeners.get(eventName)?.delete(handler);
    },

    emit(eventName, payload) {
      const handlers = listeners.get(eventName);
      if (!handlers) return;
      for (const handler of [...handlers]) {
        try {
          handler(payload);
        } catch (error) {
          console.error(`[MOMONPXL] listener error for "${eventName}"`, error);
        }
      }
    },
  };
}
