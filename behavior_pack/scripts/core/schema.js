export const SCHEMA_VERSION = 2;

// Event constants (imported lazily to avoid circular deps)
const EVENT_STATES = ['scheduled', 'warning', 'active', 'completed', 'cancelled'];
const INVASION_STAGES = ['warning', 'invasion_start', 'monster_waves', 'elite_wave', 'final_boss', 'reward_distribution'];

export const STAT_KEYS = Object.freeze(['str', 'vit', 'agi', 'int', 'dex', 'luk']);

export const STAT_LABELS = Object.freeze({
  str: 'STR',
  vit: 'VIT',
  agi: 'AGI',
  int: 'INT',
  dex: 'DEX',
  luk: 'LUK',
});

export const MAX_STAT = 100;

export const RANKS = Object.freeze(['E', 'D', 'C', 'B', 'A']);

export const AWAKENING_STAGES = Object.freeze(['dormant', 'awakened', 'enhanced', 'transcendent']);

export const AWAKENING_STAGE_LABELS = Object.freeze({
  dormant: 'Dormant',
  awakened: 'Awakened',
  enhanced: 'Enhanced',
  transcendent: 'Transcendent',
});

export const WANTED_TIERS = Object.freeze([
  'innocent',
  'suspect',
  'criminal',
  'outlaw',
  'notorious',
  'most_wanted',
]);

export const WANTED_TIER_LABELS = Object.freeze({
  innocent: 'Innocent',
  suspect: 'Suspect',
  criminal: 'Criminal',
  outlaw: 'Outlaw',
  notorious: 'Notorious',
  most_wanted: 'Most Wanted',
});

export const ARENA_RANK_TIERS = Object.freeze([
  { id: 'bronze', min: 0, max: 499 },
  { id: 'silver', min: 500, max: 999 },
  { id: 'gold', min: 1000, max: 1499 },
  { id: 'platinum', min: 1500, max: 1999 },
  { id: 'diamond', min: 2000, max: 2499 },
  { id: 'master', min: 2500, max: 2999 },
  { id: 'grandmaster', min: 3000, max: 3499 },
  { id: 'mythic', min: 3500, max: Number.MAX_SAFE_INTEGER },
]);

export function arenaRankForRating(rating) {
  if (!Number.isInteger(rating) || rating < 0) return null;
  const tier = ARENA_RANK_TIERS.find((entry) => rating >= entry.min && rating <= entry.max);
  return tier ? tier.id : null;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function describe(value) {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (typeof value === 'string') return `"${value}"`;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return Array.isArray(value) ? 'array' : typeof value;
}

function requireInteger(errors, path, value, min, max) {
  if (!Number.isInteger(value)) {
    errors.push(`${path}: expected an integer, got ${describe(value)}`);
    return;
  }
  if (value < min || value > max) {
    errors.push(`${path}: expected ${min}..${max}, got ${value}`);
  }
}

function requireStringOrNull(errors, path, value) {
  if (value !== null && typeof value !== 'string') {
    errors.push(`${path}: expected a string or null, got ${describe(value)}`);
  }
}

function requireUniqueStringList(errors, path, value) {
  if (!Array.isArray(value)) {
    errors.push(`${path}: expected an array, got ${describe(value)}`);
    return;
  }
  const seen = new Set();
  for (const entry of value) {
    if (typeof entry !== 'string' || entry.length === 0) {
      errors.push(`${path}: entries must be non-empty strings`);
      continue;
    }
    if (seen.has(entry)) errors.push(`${path}: duplicate entry "${entry}"`);
    seen.add(entry);
  }
}

/**
 * Validate a player payload against the Phase 1 rules.
 *
 * This is a pure function: it never mutates `data` and never reads the game
 * world, so it can be unit-tested in Node. Server-authoritative systems call
 * this before trusting any value loaded from Dynamic Properties.
 */
export function validatePlayerData(data) {
  const errors = [];
  const hasOwn = (target, key) => Object.prototype.hasOwnProperty.call(target, key);

  if (!isPlainObject(data)) return { ok: false, errors: ['root: expected an object'] };

  if (data.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`schemaVersion: expected ${SCHEMA_VERSION}, got ${describe(data.schemaVersion)}`);
  }

  const player = data.player;
  if (!isPlainObject(player)) {
    errors.push('player: expected an object');
  } else {
    requireInteger(errors, 'player.level', player.level, 1, 100);
    requireInteger(errors, 'player.exp', player.exp, 0, Number.MAX_SAFE_INTEGER);
    requireInteger(errors, 'player.statPoints', player.statPoints, 0, 100000);
    if (!isPlainObject(player.stats)) {
      errors.push('player.stats: expected an object');
    } else {
      for (const key of STAT_KEYS) {
        requireInteger(errors, `player.stats.${key}`, player.stats[key], 0, MAX_STAT);
      }
    }
  }

  const resources = data.resources;
  if (!isPlainObject(resources)) {
    errors.push('resources: expected an object');
  } else {
    for (const key of ['hp', 'mp', 'stamina']) {
      requireInteger(errors, `resources.${key}`, resources[key], 0, 1000000);
    }
    for (const key of ['maxHp', 'maxMp', 'maxStamina']) {
      requireInteger(errors, `resources.${key}`, resources[key], 1, 1000000);
    }
    if (resources.hp > resources.maxHp) errors.push('resources.hp: cannot exceed maxHp');
    if (resources.mp > resources.maxMp) errors.push('resources.mp: cannot exceed maxMp');
    if (resources.stamina > resources.maxStamina) {
      errors.push('resources.stamina: cannot exceed maxStamina');
    }
  }

  const race = data.race;
  if (!isPlainObject(race)) {
    errors.push('race: expected an object');
  } else {
    requireStringOrNull(errors, 'race.active', race.active);
    requireUniqueStringList(errors, 'race.collection', race.collection);
    if (!isPlainObject(race.ranks)) errors.push('race.ranks: expected an object');
    else {
      for (const [raceId, rank] of Object.entries(race.ranks)) {
        if (!RANKS.includes(rank)) errors.push(`race.ranks.${raceId}: invalid rank ${describe(rank)}`);
      }
    }
    if (!isPlainObject(race.mastery)) errors.push('race.mastery: expected an object');
    else {
      for (const [raceId, mastery] of Object.entries(race.mastery)) {
        requireInteger(errors, `race.mastery.${raceId}`, mastery, 0, Number.MAX_SAFE_INTEGER);
      }
    }

    if (!isPlainObject(race.xp)) errors.push('race.xp: expected an object');
    else {
      for (const [raceId, xp] of Object.entries(race.xp)) {
        requireInteger(errors, `race.xp.${raceId}`, xp, 0, Number.MAX_SAFE_INTEGER);
      }
    }

    requireInteger(errors, 'race.protectionUntil', race.protectionUntil, 0, Number.MAX_SAFE_INTEGER);
    requireInteger(errors, 'race.protectionCooldownUntil', race.protectionCooldownUntil, 0, Number.MAX_SAFE_INTEGER);
    requireInteger(errors, 'race.stealCooldownUntil', race.stealCooldownUntil, 0, Number.MAX_SAFE_INTEGER);
    if (!isPlainObject(race.stealHistory)) errors.push('race.stealHistory: expected an object');
    else {
      for (const [target, timestamp] of Object.entries(race.stealHistory)) {
        if (typeof target !== 'string' || target.length === 0) errors.push('race.stealHistory: keys must be non-empty strings');
        requireInteger(errors, `race.stealHistory.${target}`, timestamp, 0, Number.MAX_SAFE_INTEGER);
      }
    }

    if (isPlainObject(race.ranks) && Array.isArray(race.collection)) {
      if (race.active !== null && !race.collection.includes(race.active)) {
        errors.push('race.active: race is not present in race.collection');
      }
      for (const raceId of race.collection) {
        if (!hasOwn(race.ranks, raceId)) {
          errors.push(`race.ranks.${raceId}: missing rank for collected race`);
        }
        if (!isPlainObject(race.mastery) || !hasOwn(race.mastery, raceId)) {
          // Mastery is allowed to start at 0, but the key must exist so later
          // systems never have to guess a missing entry.
          errors.push(`race.mastery.${raceId}: missing mastery entry for collected race`);
        }
      }
      for (const raceId of Object.keys(race.ranks)) {
        if (!race.collection.includes(raceId)) {
          errors.push(`race.ranks.${raceId}: race is collected but not listed in race.collection`);
        }
      }
    }
  }

  const awakening = data.awakening;
  if (!isPlainObject(awakening)) {
    errors.push('awakening: expected an object');
  } else {
    for (const [raceId, entry] of Object.entries(awakening)) {
      if (!isPlainObject(entry)) {
        errors.push(`awakening.${raceId}: expected an object`);
        continue;
      }
      if (!AWAKENING_STAGES.includes(entry.stage)) {
        errors.push(`awakening.${raceId}.stage: invalid stage ${describe(entry.stage)}`);
      }
      if (typeof entry.unlocked !== 'boolean') {
        errors.push(`awakening.${raceId}.unlocked: expected a boolean`);
      }
      if (entry.activeUntil !== undefined) {
        requireInteger(errors, `awakening.${raceId}.activeUntil`, entry.activeUntil, 0, Number.MAX_SAFE_INTEGER);
      }
      if (entry.cooldownUntil !== undefined) {
        requireInteger(errors, `awakening.${raceId}.cooldownUntil`, entry.cooldownUntil, 0, Number.MAX_SAFE_INTEGER);
      }
    }
    if (Array.isArray(race?.collection)) {
      for (const raceId of Object.keys(awakening)) {
        if (!race.collection.includes(raceId)) {
          errors.push(`awakening.${raceId}: awakening exists for a race that is not collected`);
        }
      }
    }
  }

  const bounty = data.bounty;
  if (!isPlainObject(bounty)) {
    errors.push('bounty: expected an object');
  } else {
    requireInteger(errors, 'bounty.wantedLevel', bounty.wantedLevel, 0, WANTED_TIERS.length - 1);
    requireInteger(errors, 'bounty.wantedPoints', bounty.wantedPoints, 0, Number.MAX_SAFE_INTEGER);
    requireInteger(errors, 'bounty.bountyValue', bounty.bountyValue, 0, Number.MAX_SAFE_INTEGER);
    requireInteger(errors, 'bounty.totalBountyClaims', bounty.totalBountyClaims, 0, Number.MAX_SAFE_INTEGER);
  }

  const bountyHistory = data.bountyHistory;
  if (!isPlainObject(bountyHistory)) {
    errors.push('bountyHistory: expected an object');
  } else {
    for (const [targetId, timestamp] of Object.entries(bountyHistory)) {
      requireInteger(errors, `bountyHistory.${targetId}`, timestamp, 0, Number.MAX_SAFE_INTEGER);
    }
  }

  const arena = data.arena;
  if (!isPlainObject(arena)) {
    errors.push('arena: expected an object');
  } else {
    requireInteger(errors, 'arena.rating', arena.rating, 0, 1000000);
    requireInteger(errors, 'arena.wins', arena.wins, 0, Number.MAX_SAFE_INTEGER);
    requireInteger(errors, 'arena.losses', arena.losses, 0, Number.MAX_SAFE_INTEGER);
    requireInteger(errors, 'arena.winStreak', arena.winStreak, 0, Number.MAX_SAFE_INTEGER);
    requireInteger(errors, 'arena.season', arena.season, 1, Number.MAX_SAFE_INTEGER);
    const expectedRank = arenaRankForRating(arena.rating);
    if (expectedRank === null) {
      errors.push('arena.rating: expected a non-negative integer');
    } else if (arena.rank !== expectedRank) {
      errors.push(`arena.rank: expected "${expectedRank}" for rating ${arena.rating}, got "${describe(arena.rank)}"`);
    }
  }

  const world = data.world;
  if (!isPlainObject(world)) {
    errors.push('world: expected an object');
  } else {
    requireUniqueStringList(errors, 'world.discoveredRegions', world.discoveredRegions);
    requireUniqueStringList(errors, 'world.discoveredLocations', world.discoveredLocations);
  }

  const social = data.social;
  if (!isPlainObject(social)) {
    errors.push('social: expected an object');
  } else {
    requireStringOrNull(errors, 'social.guildId', social.guildId);
    requireStringOrNull(errors, 'social.partyId', social.partyId);
  }

  const skillCooldowns = data.skillCooldowns;
  if (!isPlainObject(skillCooldowns)) {
    errors.push('skillCooldowns: expected an object');
  } else {
    for (const [key, value] of Object.entries(skillCooldowns)) {
      requireInteger(errors, `skillCooldowns.${key}`, value, 0, Number.MAX_SAFE_INTEGER);
    }
  }

  const quests = data.quests;
  if (!isPlainObject(quests)) {
    errors.push('quests: expected an object');
  } else {
    for (const [questId, progress] of Object.entries(quests)) {
      if (!isPlainObject(progress)) {
        errors.push(`quests.${questId}: expected an object`);
        continue;
      }
      if (typeof progress.completed !== 'boolean') errors.push(`quests.${questId}.completed: expected boolean`);
      if (typeof progress.claimed !== 'boolean') errors.push(`quests.${questId}.claimed: expected boolean`);
      if (!Array.isArray(progress.progress)) errors.push(`quests.${questId}.progress: expected array`);
    }
  }

  const materials = data.materials;
  if (!isPlainObject(materials)) {
    errors.push('materials: expected an object');
  } else {
    for (const [materialId, count] of Object.entries(materials)) {
      requireInteger(errors, `materials.${materialId}`, count, 0, Number.MAX_SAFE_INTEGER);
    }
  }

  const currencies = data.currencies;
  if (!isPlainObject(currencies)) {
    errors.push('currencies: expected an object');
  } else {
    for (const [currency, balance] of Object.entries(currencies)) {
      requireInteger(errors, `currencies.${currency}`, balance, 0, Number.MAX_SAFE_INTEGER);
    }
  }

  requireInteger(errors, 'pendingExp', data.pendingExp, 0, Number.MAX_SAFE_INTEGER);

  const npcInteractions = data.npcInteractions;
  if (!isPlainObject(npcInteractions)) {
    errors.push('npcInteractions: expected an object');
  } else {
    for (const [npcId, timestamp] of Object.entries(npcInteractions)) {
      requireInteger(errors, `npcInteractions.${npcId}`, timestamp, 0, Number.MAX_SAFE_INTEGER);
    }
  }

  const dungeons = data.dungeons;
  if (!isPlainObject(dungeons)) {
    errors.push('dungeons: expected an object');
  } else {
    for (const [dungeonId, state] of Object.entries(dungeons)) {
      if (!isPlainObject(state)) {
        errors.push(`dungeons.${dungeonId}: expected an object`);
        continue;
      }
      requireInteger(errors, `dungeons.${dungeonId}.cooldownUntil`, state.cooldownUntil ?? 0, 0, Number.MAX_SAFE_INTEGER);
      requireInteger(errors, `dungeons.${dungeonId}.startedAt`, state.startedAt ?? 0, 0, Number.MAX_SAFE_INTEGER);
      requireInteger(errors, `dungeons.${dungeonId}.completedAt`, state.completedAt ?? 0, 0, Number.MAX_SAFE_INTEGER);
    }
  }

  const worldBosses = data.worldBosses;
  if (!isPlainObject(worldBosses)) {
    errors.push('worldBosses: expected an object');
  } else {
    for (const [bossId, entries] of Object.entries(worldBosses)) {
      if (!isPlainObject(entries)) {
        errors.push(`worldBosses.${bossId}: expected an object`);
        continue;
      }
      for (const [playerId, contribution] of Object.entries(entries)) {
        if (!isPlainObject(contribution)) {
          errors.push(`worldBosses.${bossId}.${playerId}: expected an object`);
          continue;
        }
        requireInteger(errors, `worldBosses.${bossId}.${playerId}.damage`, contribution.damage ?? 0, 0, Number.MAX_SAFE_INTEGER);
        requireInteger(errors, `worldBosses.${bossId}.${playerId}.healed`, contribution.healed ?? 0, 0, Number.MAX_SAFE_INTEGER);
      }
    }
  }

  const portals = data.portals;
  if (!isPlainObject(portals)) {
    errors.push('portals: expected an object');
  } else {
    for (const [portalId, state] of Object.entries(portals)) {
      if (!isPlainObject(state)) {
        errors.push(`portals.${portalId}: expected an object`);
        continue;
      }
      requireInteger(errors, `portals.${portalId}.cooldownUntil`, state.cooldownUntil ?? 0, 0, Number.MAX_SAFE_INTEGER);
      requireInteger(errors, `portals.${portalId}.lastUsed`, state.lastUsed ?? 0, 0, Number.MAX_SAFE_INTEGER);
    }
  }

  requireInteger(errors, 'teleportCooldownUntil', data.teleportCooldownUntil, 0, Number.MAX_SAFE_INTEGER);

  const events = data.events;
  if (!isPlainObject(events)) {
    errors.push('events: expected an object');
  } else {
    for (const [eventId, state] of Object.entries(events)) {
      if (!isPlainObject(state)) {
        errors.push(`events.${eventId}: expected an object`);
        continue;
      }
      if (!EVENT_STATES.includes(state.state)) {
        errors.push(`events.${eventId}.state: invalid state`);
      }
      requireInteger(errors, `events.${eventId}.startedAt`, state.startedAt ?? 0, 0, Number.MAX_SAFE_INTEGER);
      requireInteger(errors, `events.${eventId}.completedAt`, state.completedAt ?? 0, 0, Number.MAX_SAFE_INTEGER);
      if (typeof state.rewardsClaimed !== 'boolean') {
        errors.push(`events.${eventId}.rewardsClaimed: expected boolean`);
      }
    }
  }

  const invasions = data.invasions;
  if (!isPlainObject(invasions)) {
    errors.push('invasions: expected an object');
  } else {
    for (const [regionId, state] of Object.entries(invasions)) {
      if (!isPlainObject(state)) {
        errors.push(`invasions.${regionId}: expected an object`);
        continue;
      }
      if (!INVASION_STAGES.includes(state.stage)) {
        errors.push(`invasions.${regionId}.stage: invalid stage`);
      }
      requireInteger(errors, `invasions.${regionId}.wave`, state.wave ?? 0, 0, Number.MAX_SAFE_INTEGER);
      requireInteger(errors, `invasions.${regionId}.startedAt`, state.startedAt ?? 0, 0, Number.MAX_SAFE_INTEGER);
      requireInteger(errors, `invasions.${regionId}.completedAt`, state.completedAt ?? 0, 0, Number.MAX_SAFE_INTEGER);
      if (state.contributions && !isPlainObject(state.contributions)) {
        errors.push(`invasions.${regionId}.contributions: expected an object`);
      }
    }
  }

  const itemCooldowns = data.itemCooldowns;
  if (!isPlainObject(itemCooldowns)) {
    errors.push('itemCooldowns: expected an object');
  } else {
    for (const [itemId, timestamp] of Object.entries(itemCooldowns)) {
      requireInteger(errors, `itemCooldowns.${itemId}`, timestamp, 0, Number.MAX_SAFE_INTEGER);
    }
  }

  const cosmetics = data.cosmetics;
  if (!isPlainObject(cosmetics)) {
    errors.push('cosmetics: expected an object');
  } else {
    if (!Array.isArray(cosmetics.owned)) errors.push('cosmetics.owned: expected an array');
    if (!isPlainObject(cosmetics.equipped)) errors.push('cosmetics.equipped: expected an object');
  }

  const titles = data.titles;
  if (!isPlainObject(titles)) {
    errors.push('titles: expected an object');
  } else {
    if (!Array.isArray(titles.unlocked)) errors.push('titles.unlocked: expected an array');
    if (titles.active !== null && typeof titles.active !== 'string') {
      errors.push('titles.active: expected string or null');
    }
  }

  const achievements = data.achievements;
  if (!isPlainObject(achievements)) {
    errors.push('achievements: expected an object');
  } else {
    for (const [achId, progress] of Object.entries(achievements)) {
      if (!isPlainObject(progress)) {
        errors.push(`achievements.${achId}: expected an object`);
        continue;
      }
      requireInteger(errors, `achievements.${achId}.progress`, progress.progress ?? 0, 0, Number.MAX_SAFE_INTEGER);
      if (typeof progress.completed !== 'boolean') errors.push(`achievements.${achId}.completed: expected boolean`);
      if (typeof progress.claimed !== 'boolean') errors.push(`achievements.${achId}.claimed: expected boolean`);
    }
  }

  requireInteger(errors, 'achievementPoints', data.achievementPoints, 0, Number.MAX_SAFE_INTEGER);

  return { ok: errors.length === 0, errors };
}
