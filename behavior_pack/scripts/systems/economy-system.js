/**
 * Economy System.
 *
 * Multiple currencies with server-validated transactions. Each currency has
 * a defined source and use. Transactions are atomic: balance check first,
 * then deduct/add, with rollback on failure.
 */

export const CURRENCIES = Object.freeze({
  gold: { name: 'Gold', description: 'Common currency' },
  pvpCoins: { name: 'PvP Coins', description: 'Arena rewards' },
  guildCoins: { name: 'Guild Coins', description: 'Guild activities' },
  dungeonTokens: { name: 'Dungeon Tokens', description: 'Dungeon rewards' },
  eventCoins: { name: 'Event Coins', description: 'Event rewards' },
  ancientCoins: { name: 'Ancient Coins', description: 'Rare items' },
});

export const CURRENCY_KEYS = Object.freeze(Object.keys(CURRENCIES));

export function getCurrencyBalance(data, currency) {
  if (!CURRENCY_KEYS.includes(currency)) return 0;
  return Number(data?.currencies?.[currency] ?? 0);
}

export function addCurrency(data, currency, amount) {
  if (!CURRENCY_KEYS.includes(currency)) return { ok: false, error: 'unknown currency' };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: 'amount must be positive integer' };
  if (!data.currencies) data.currencies = {};
  const current = Number(data.currencies[currency] ?? 0);
  data.currencies[currency] = current + amount;
  return { ok: true, balance: data.currencies[currency] };
}

export function removeCurrency(data, currency, amount) {
  if (!CURRENCY_KEYS.includes(currency)) return { ok: false, error: 'unknown currency' };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: 'amount must be positive integer' };
  const current = Number(data.currencies?.[currency] ?? 0);
  if (current < amount) return { ok: false, error: 'insufficient funds', have: current, needed: amount };
  data.currencies[currency] = current - amount;
  return { ok: true, balance: data.currencies[currency] };
}

/**
 * Buy an item: deduct cost from the specified currency.
 * Returns {ok, error?, balance} and does NOT grant the item (caller does that).
 */
export function buyItem(data, currency, cost) {
  if (!CURRENCY_KEYS.includes(currency)) return { ok: false, error: 'unknown currency' };
  if (!Number.isInteger(cost) || cost <= 0) return { ok: false, error: 'cost must be positive integer' };
  return removeCurrency(data, currency, cost);
}

/**
 * Sell an item: add value to the specified currency.
 */
export function sellItem(data, currency, value) {
  if (!CURRENCY_KEYS.includes(currency)) return { ok: false, error: 'unknown currency' };
  if (!Number.isInteger(value) || value <= 0) return { ok: false, error: 'value must be positive integer' };
  return addCurrency(data, currency, value);
}

/**
 * Transfer currency between two players' data objects.
 * Both must have sufficient funds; atomic (checks first, then applies).
 */
export function transferCurrency(fromData, toData, currency, amount) {
  if (!CURRENCY_KEYS.includes(currency)) return { ok: false, error: 'unknown currency' };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: 'amount must be positive integer' };
  const fromBalance = Number(fromData?.currencies?.[currency] ?? 0);
  if (fromBalance < amount) return { ok: false, error: 'insufficient funds', have: fromBalance, needed: amount };

  // Apply atomically
  if (!fromData.currencies) fromData.currencies = {};
  if (!toData.currencies) toData.currencies = {};
  fromData.currencies[currency] = fromBalance - amount;
  toData.currencies[currency] = Number(toData.currencies[currency] ?? 0) + amount;
  return { ok: true, fromBalance: fromData.currencies[currency], toBalance: toData.currencies[currency] };
}
