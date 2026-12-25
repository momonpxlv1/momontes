import { config } from '../config.js';
import {
  AWAKENING_STAGE_LABELS,
  MAX_STAT,
  STAT_KEYS,
  validatePlayerData,
  WANTED_TIERS,
} from './schema.js';
import { createDefaultPlayerData } from './defaults.js';
import { deepMerge, migrateData } from './migration.js';
import { RACES, getRace } from '../races/registry.js';

export const MAX_LEVEL = config.maxLevel;
export const STAT_POINTS_PER_LEVEL = config.statPointsPerLevel;

/** Maximum HP/MP/stamina for a set of stats and a level. */
export function computeMaxResources(stats, level) {
  const safeLevel = Number.isInteger(level) && level >= 1 ? level : 1;
  const vit = Number.isFinite(stats?.vit) ? stats.vit : 0;
  const int = Number.isFinite(stats?.int) ? stats.int : 0;
  return {
    maxHp: 20 + 10 * vit + 2 * (safeLevel - 1),
    maxMp: 10 + 5 * int,
    maxStamina: 20 + 5 * vit + (safeLevel - 1),
  };
}

/** EXP required to go from `level` to `level + 1` (0 at the maximum level). */
export function xpToNext(level) {
  if (level >= MAX_LEVEL) return 0;
  return 100 + 100 * (level - 1);
}

function syncResources(data) {
  const max = computeMaxResources(data.player.stats, data.player.level);
  data.resources.maxHp = max.maxHp;
  data.resources.maxMp = max.maxMp;
  data.resources.maxStamina = max.maxStamina;
  data.resources.hp = Math.min(data.resources.hp, max.maxHp);
  data.resources.mp = Math.min(data.resources.mp, max.maxMp);
  data.resources.stamina = Math.min(data.resources.stamina, max.maxStamina);
}

/**
 * Grant EXP, leveling up as needed and awarding stat points per level.
 *
 * Mutates `data` and returns the same object so callers can persist it after
 * a successful operation. EXP is capped at 0 on the maximum level.
 */
export function addExp(data, amount) {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, data, levelsGained: 0 };
  }

  let remaining = Math.floor(amount);
  let levelsGained = 0;
  let guard = 0;

  while (data.player.level < MAX_LEVEL && remaining > 0) {
    const needed = xpToNext(data.player.level);
    if (remaining < needed) break;
    remaining -= needed;
    data.player.level += 1;
    data.player.statPoints += STAT_POINTS_PER_LEVEL;
    levelsGained += 1;
    if (++guard > MAX_LEVEL) break;
  }

  data.player.exp = data.player.level >= MAX_LEVEL ? 0 : remaining;
  return { ok: true, data, levelsGained, remainingExp: data.player.exp };
}

/**
 * Spend stat points on one attribute.
 *
 * Respects the 100-point cap and validates server-side; the caller must persist
 * the returned data only when `ok` is true.
 */
export function upgradeStat(data, stat, amount = 1) {
  if (!STAT_KEYS.includes(stat)) return { ok: false, error: `unknown stat "${stat}"` };
  if (!Number.isInteger(amount) || amount <= 0) {
    return { ok: false, error: 'amount must be a positive integer' };
  }

  const current = data.player.stats[stat];
  const applied = Math.min(amount, MAX_STAT - current);
  if (applied <= 0) return { ok: false, error: `${stat} is already at max (${MAX_STAT})` };
  if (data.player.statPoints < applied) {
    return { ok: false, error: `not enough stat points: need ${applied}, have ${data.player.statPoints}` };
  }

  data.player.stats[stat] = current + applied;
  data.player.statPoints -= applied;
  syncResources(data);
  return { ok: true, data, applied };
}

/**
 * Fill missing sections from defaults, migrate the schema, validate and clamp
 * derived resources. Never returns a payload that fails validation.
 */
export function normalizePlayerData(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['root: expected an object'] };
  }

  let merged;
  try {
    merged = deepMerge(createDefaultPlayerData(), input);
    merged = migrateData(merged);
  } catch (error) {
    return { ok: false, errors: [`migration: ${error.message}`] };
  }

  const result = validatePlayerData(merged);
  if (!result.ok) return result;

  syncResources(merged);
  if (merged.player.level >= MAX_LEVEL) merged.player.exp = 0;
  return { ok: true, data: merged };
}

function wantedLabel(level) {
  return WANTED_TIERS[level] ?? 'unknown';
}

/** Human-readable status lines for the /mpx status command. Pure and testable. */
export function buildStatusLines(data) {
  const lines = [];
  const player = data.player;

  lines.push('§8§lMOMONPXL §f§lSTATUS');
  lines.push(`§7Level §f${player.level}/${MAX_LEVEL}   §7EXP §f${player.exp}`);

  const raceId = data.race.active;
  const race = raceId ? getRace(raceId) : null;
  if (race) {
    const rank = data.race.ranks[raceId] ?? 'E';
    const mastery = data.race.mastery[raceId] ?? 0;
    const awakening = data.awakening[raceId];
    const awakeningText =
      awakening && awakening.unlocked && awakening.stage !== 'dormant'
        ? AWAKENING_STAGE_LABELS[awakening.stage] ?? awakening.stage
        : 'belum aktif';
    lines.push(`§7Race §f${race.name}   §7Rank §f${rank}   §7Mastery §f${mastery}`);
    lines.push(`§7Awakening §f${awakeningText}   §7Koleksi §f${data.race.collection.length}/${RACES.length}`);
  } else {
    lines.push('§7Race §fbelum dipilih');
  }

  lines.push(
    `§7HP §f${data.resources.hp}/${data.resources.maxHp}   §7MP §f${data.resources.mp}/${data.resources.maxMp}   §7Sta §f${data.resources.stamina}/${data.resources.maxStamina}`,
  );
  lines.push(
    `§7STR ${player.stats.str}   §7VIT ${player.stats.vit}   §7AGI ${player.stats.agi}   §7INT ${player.stats.int}   §7DEX ${player.stats.dex}   §7LUK ${player.stats.luk}`,
  );
  lines.push(
    `§7Stat points §f${player.statPoints}   §7Wanted §f${wantedLabel(data.bounty.wantedLevel)} (${data.bounty.bountyValue} gold)`,
  );
  lines.push(`§7Arena §f${data.arena.rank} ${data.arena.rating}   §7Season §f${data.arena.season}`);

  return lines;
}
