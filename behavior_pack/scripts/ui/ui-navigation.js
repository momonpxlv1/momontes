/**
 * UI Navigation helpers.
 *
 * Provides standard navigation actions (Back, Close, Confirm, Cancel, Next,
 * Previous, Refresh) and a navigation stack for consistent UI flow.
 */

export const NAVIGATION_LABELS = Object.freeze({
  back: 'Kembali',
  close: 'Tutup',
  confirm: 'Konfirmasi',
  cancel: 'Batal',
  next: 'Selanjutnya',
  previous: 'Sebelumnya',
  refresh: 'Refresh',
});

export function createNavigationStack() {
  const stack = [];

  return {
    push(page) {
      stack.push(page);
    },
    pop() {
      return stack.pop() ?? null;
    },
    peek() {
      return stack.length > 0 ? stack[stack.length - 1] : null;
    },
    clear() {
      stack.length = 0;
    },
    size() {
      return stack.length;
    },
    isEmpty() {
      return stack.length === 0;
    },
  };
}

/**
 * Standard confirmation dialog result.
 * @param {boolean} confirmed
 * @returns {{confirmed, action}}
 */
export function confirmationResult(confirmed) {
  return { confirmed, action: confirmed ? 'confirm' : 'cancel' };
}
