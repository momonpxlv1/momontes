/**
 * Event System.
 *
 * Events are server-scheduled activities that affect the whole world.
 * Types: Monster Invasion, Village Defense, World Boss, Treasure Hunt,
 * Double EXP, Rare Drop, Race Festival, Guild Event.
 */

export const EVENT_TYPES = Object.freeze([
  'monster_invasion', 'village_defense', 'world_boss', 'treasure_hunt',
  'double_exp', 'rare_drop', 'race_festival', 'guild_event',
]);

export const EVENT_STATES = Object.freeze([
  'scheduled', 'warning', 'active', 'completed', 'cancelled',
]);

export const EVENTS = Object.freeze([
  {
    id: 'monster_invasion_starter',
    type: 'monster_invasion',
    name: 'Monster Invasion - Starter Village',
    region: 'starter_village',
    minLevel: 1,
    durationMs: 30 * 60 * 1000, // 30 minutes
    waves: 5,
    rewards: { gold: 200, playerExp: 300, raceXp: 150 },
  },
  {
    id: 'double_exp_weekend',
    type: 'double_exp',
    name: 'Double EXP Weekend',
    region: null, // global
    minLevel: 1,
    durationMs: 48 * 60 * 60 * 1000, // 48 hours
    multiplier: 2.0,
    rewards: {},
  },
  {
    id: 'rare_drop_event',
    type: 'rare_drop',
    name: 'Rare Drop Event',
    region: null,
    minLevel: 1,
    durationMs: 24 * 60 * 60 * 1000, // 24 hours
    dropMultiplier: 2.0,
    rewards: {},
  },
  {
    id: 'race_festival',
    type: 'race_festival',
    name: 'Race Festival',
    region: 'emerald_forest',
    minLevel: 10,
    durationMs: 60 * 60 * 1000, // 1 hour
    rewards: { gold: 500, playerExp: 500, raceXp: 250, raceMastery: 100 },
  },
]);

export function getEvent(eventId) {
  return EVENTS.find((e) => e.id === eventId) ?? null;
}

export function getEventsByType(type) {
  return EVENTS.filter((e) => e.type === type);
}

/**
 * Event state tracking per player/world.
 * data.events = { eventId: { state, startedAt, completedAt, rewardsClaimed } }
 */

export function getEventState(data, eventId) {
  return data?.events?.[eventId] ?? { state: 'scheduled', startedAt: null, completedAt: null, rewardsClaimed: false };
}

export function startEvent(data, eventId, now) {
  const event = getEvent(eventId);
  if (!event) return { ok: false, reason: 'unknown event' };
  if (!data.events) data.events = {};
  const existing = data.events[eventId];
  if (existing && existing.state === 'active') {
    return { ok: false, reason: 'event already active' };
  }
  data.events[eventId] = {
    state: 'active',
    startedAt: now,
    completedAt: null,
    rewardsClaimed: false,
  };
  return { ok: true, event, state: data.events[eventId] };
}

export function completeEvent(data, eventId, now) {
  const event = getEvent(eventId);
  if (!event) return { ok: false, reason: 'unknown event' };
  if (!data.events) data.events = {};
  const state = data.events[eventId];
  if (!state || state.state !== 'active') {
    return { ok: false, reason: 'event not active' };
  }
  state.state = 'completed';
  state.completedAt = now;
  return { ok: true, event, state };
}

export function claimEventReward(data, eventId) {
  const event = getEvent(eventId);
  if (!event) return { ok: false, reason: 'unknown event' };
  const state = data?.events?.[eventId];
  if (!state || state.state !== 'completed') {
    return { ok: false, reason: 'event not completed' };
  }
  if (state.rewardsClaimed) {
    return { ok: false, reason: 'already claimed' };
  }

  const rewards = event.rewards ?? {};
  if (!data.currencies) data.currencies = {};
  if (rewards.gold) data.currencies.gold = (data.currencies.gold ?? 0) + rewards.gold;
  if (rewards.playerExp) {
    if (!data.pendingExp) data.pendingExp = 0;
    data.pendingExp += rewards.playerExp;
  }
  if (rewards.raceXp) {
    const activeRace = data.race?.active;
    if (activeRace) {
      if (!data.race.xp) data.race.xp = {};
      data.race.xp[activeRace] = (data.race.xp[activeRace] ?? 0) + rewards.raceXp;
    }
  }
  if (rewards.raceMastery) {
    const activeRace = data.race?.active;
    if (activeRace) {
      if (!data.race.mastery) data.race.mastery = {};
      data.race.mastery[activeRace] = (data.race.mastery[activeRace] ?? 0) + rewards.raceMastery;
    }
  }

  state.rewardsClaimed = true;
  return { ok: true, rewards };
}

export function isEventActive(data, eventId) {
  return data?.events?.[eventId]?.state === 'active';
}

export function getActiveEvents(data) {
  if (!data.events) return [];
  return Object.entries(data.events)
    .filter(([, state]) => state.state === 'active')
    .map(([eventId]) => getEvent(eventId))
    .filter(Boolean);
}
