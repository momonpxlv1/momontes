/**
 * Invasion System.
 *
 * Monster invasions attack a specific region. Stages: Warning, Invasion Start,
 * Monster Waves, Elite Wave, Final Boss, Reward Distribution.
 */

export const INVASION_STAGES = Object.freeze([
  'warning', 'invasion_start', 'monster_waves', 'elite_wave', 'final_boss', 'reward_distribution',
]);

export const INVASION_STAGE_LABELS = Object.freeze({
  warning: 'Peringatan',
  invasion_start: 'Invasi Dimulai',
  monster_waves: 'Gelombang Monster',
  elite_wave: 'Gelombang Elite',
  final_boss: 'Boss Akhir',
  reward_distribution: 'Distribusi Hadiah',
});

/**
 * Invasion state per region.
 * data.invasions = { regionId: { stage, wave, startedAt, completedAt, contributions: {playerId: damage} } }
 */

export function getInvasionState(data, regionId) {
  return data?.invasions?.[regionId] ?? null;
}

export function startInvasion(data, regionId, now) {
  if (!data.invasions) data.invasions = {};
  if (data.invasions[regionId]) {
    return { ok: false, reason: 'invasion already active' };
  }
  data.invasions[regionId] = {
    stage: 'warning',
    wave: 0,
    startedAt: now,
    completedAt: null,
    contributions: {},
    totalWaves: 5,
  };
  return { ok: true, regionId, stage: 'warning' };
}

export function advanceInvasionStage(data, regionId) {
  const state = data?.invasions?.[regionId];
  if (!state) return { ok: false, reason: 'no active invasion' };

  const currentIndex = INVASION_STAGES.indexOf(state.stage);
  if (currentIndex === -1 || currentIndex >= INVASION_STAGES.length - 1) {
    return { ok: false, reason: 'cannot advance' };
  }

  const nextStage = INVASION_STAGES[currentIndex + 1];
  state.stage = nextStage;

  if (nextStage === 'monster_waves') {
    state.wave = 1;
  }

  return { ok: true, stage: nextStage };
}

export function advanceWave(data, regionId) {
  const state = data?.invasions?.[regionId];
  if (!state || state.stage !== 'monster_waves') {
    return { ok: false, reason: 'not in monster waves stage' };
  }
  state.wave += 1;
  if (state.wave > state.totalWaves) {
    state.stage = 'elite_wave';
    return { ok: true, stage: 'elite_wave', wave: state.wave };
  }
  return { ok: true, stage: 'monster_waves', wave: state.wave };
}

export function recordInvasionContribution(data, regionId, playerId, damage) {
  const state = data?.invasions?.[regionId];
  if (!state) return { ok: false, reason: 'no active invasion' };
  if (!state.contributions) state.contributions = {};
  if (!state.contributions[playerId]) {
    state.contributions[playerId] = { damage: 0, joinedAt: Date.now() };
  }
  state.contributions[playerId].damage += damage;
  return { ok: true, contribution: state.contributions[playerId] };
}

export function completeInvasion(data, regionId, now) {
  const state = data?.invasions?.[regionId];
  if (!state) return { ok: false, reason: 'no active invasion' };
  state.stage = 'reward_distribution';
  state.completedAt = now;
  return { ok: true, contributions: state.contributions };
}

export function distributeInvasionRewards(data, regionId, playerId, contributionScore) {
  const state = data?.invasions?.[regionId];
  if (!state) return { ok: false, reason: 'no invasion data' };

  const rewards = {};
  const scale = Math.max(0.1, contributionScore);

  if (!data.currencies) data.currencies = {};
  if (!data.pendingExp) data.pendingExp = 0;

  rewards.gold = Math.round(200 * scale);
  rewards.playerExp = Math.round(300 * scale);
  rewards.raceXp = Math.round(150 * scale);

  data.currencies.gold = (data.currencies.gold ?? 0) + rewards.gold;
  data.pendingExp += rewards.playerExp;

  const activeRace = data.race?.active;
  if (activeRace && rewards.raceXp) {
    if (!data.race.xp) data.race.xp = {};
    data.race.xp[activeRace] = (data.race.xp[activeRace] ?? 0) + rewards.raceXp;
  }

  return { ok: true, rewards };
}
