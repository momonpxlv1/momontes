/**
 * Optimization Utilities.
 *
 * Helpers for performance optimization: batched updates, throttled
 * operations, memory-efficient data structures, and anti-farming detection.
 */

/**
 * Throttle a function to run at most once per interval.
 * @param {Function} fn
 * @param {number} intervalMs
 * @returns {Function}
 */
export function throttle(fn, intervalMs) {
  let lastCall = 0;
  let pending = null;
  return function (...args) {
    const now = Date.now();
    if (now - lastCall >= intervalMs) {
      lastCall = now;
      return fn(...args);
    }
    if (!pending) {
      pending = setTimeout(() => {
        lastCall = Date.now();
        pending = null;
        fn(...args);
      }, intervalMs - (now - lastCall));
    }
    return undefined;
  };
}

/**
 * Debounce a function to run after a delay of inactivity.
 * @param {Function} fn
 * @param {number} delayMs
 * @returns {Function}
 */
export function debounce(fn, delayMs) {
  let timer = null;
  return function (...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, delayMs);
  };
}

/**
 * Batch multiple updates into a single operation.
 * @param {Function} flushFn - called with array of batched items
 * @param {number} delayMs - delay before flushing
 * @returns {{add: Function, flush: Function}}
 */
export function createBatcher(flushFn, delayMs = 100) {
  const queue = [];
  let timer = null;

  function scheduleFlush() {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      if (queue.length > 0) {
        const batch = queue.splice(0, queue.length);
        flushFn(batch);
      }
    }, delayMs);
  }

  return {
    add(item) {
      queue.push(item);
      scheduleFlush();
    },
    flush() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (queue.length > 0) {
        const batch = queue.splice(0, queue.length);
        flushFn(batch);
      }
    },
    size() {
      return queue.length;
    },
  };
}

/**
 * Anti-farming detection: track activity patterns and flag suspicious ones.
 * @param {object} tracker - {playerId: {actions: [{type, timestamp}]}}
 * @param {string} playerId
 * @param {string} actionType
 * @param {number} now
 * @param {object} limits - {maxPerMinute, maxPerHour}
 * @returns {{ok, reason?, suspicious?}}
 */
export function checkAntiFarming(tracker, playerId, actionType, now, limits = {}) {
  const maxPerMinute = limits.maxPerMinute ?? 30;
  const maxPerHour = limits.maxPerHour ?? 300;

  if (!tracker[playerId]) tracker[playerId] = { actions: [] };
  const state = tracker[playerId];

  // Prune old actions (older than 1 hour)
  state.actions = state.actions.filter((a) => now - a.timestamp < 3600000);

  const recentMinute = state.actions.filter((a) => a.type === actionType && now - a.timestamp < 60000);
  const recentHour = state.actions.filter((a) => a.type === actionType);

  if (recentMinute.length >= maxPerMinute) {
    return { ok: false, reason: 'too many actions per minute', suspicious: true };
  }
  if (recentHour.length >= maxPerHour) {
    return { ok: false, reason: 'too many actions per hour', suspicious: true };
  }

  state.actions.push({ type: actionType, timestamp: now });
  return { ok: true, suspicious: false };
}

/**
 * Memory-efficient map: auto-evict oldest entries when size exceeds limit.
 * @param {number} maxSize
 * @returns {Map}
 */
export function createBoundedMap(maxSize) {
  const map = new Map();
  const originalSet = map.set.bind(map);
  map.set = function (key, value) {
    if (map.size >= maxSize && !map.has(key)) {
      // Evict oldest entry
      const firstKey = map.keys().next().value;
      map.delete(firstKey);
    }
    return originalSet(key, value);
  };
  return map;
}

/**
 * Chunked processing: process large arrays in chunks to avoid blocking.
 * @param {Array} items
 * @param {Function} processFn - called with each chunk
 * @param {number} chunkSize
 * @returns {Promise<void>}
 */
export async function processInChunks(items, processFn, chunkSize = 50) {
  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    await processFn(chunk);
    // Yield to event loop
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/**
 * Deep clone without structuredClone (for older engines).
 * @param {any} value
 * @returns {any}
 */
export function deepClone(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(deepClone);
  const result = {};
  for (const key of Object.keys(value)) {
    result[key] = deepClone(value[key]);
  }
  return result;
}

/**
 * Safe JSON parse with fallback.
 * @param {string} str
 * @param {any} fallback
 * @returns {any}
 */
export function safeJsonParse(str, fallback = null) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

/**
 * Performance metrics tracker.
 */
export function createMetrics() {
  const metrics = new Map();

  return {
    record(name, value) {
      if (!metrics.has(name)) metrics.set(name, []);
      metrics.get(name).push({ value, timestamp: Date.now() });
      // Keep only last 100 entries
      if (metrics.get(name).length > 100) {
        metrics.get(name).shift();
      }
    },
    average(name) {
      const entries = metrics.get(name);
      if (!entries || entries.length === 0) return 0;
      return entries.reduce((sum, e) => sum + e.value, 0) / entries.length;
    },
    max(name) {
      const entries = metrics.get(name);
      if (!entries || entries.length === 0) return 0;
      return Math.max(...entries.map((e) => e.value));
    },
    count(name) {
      return metrics.get(name)?.length ?? 0;
    },
    reset(name) {
      if (name) metrics.delete(name);
      else metrics.clear();
    },
  };
}
