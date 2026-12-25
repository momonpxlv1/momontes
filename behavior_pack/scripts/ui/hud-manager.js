/**
 * HUD Manager.
 *
 * Defines the planned HUD elements and their configuration. The actual
 * rendering is done via Resource Pack UI JSON (custom_hud.json) which
 * reads dynamic properties. This module defines the data model and
 * visibility rules.
 */

export const HUD_ELEMENTS = Object.freeze([
  { id: 'hp_bar', name: 'HP Bar', source: 'resources.hp / resources.maxHp', color: 'red' },
  { id: 'mp_bar', name: 'MP Bar', source: 'resources.mp / resources.maxMp', color: 'blue' },
  { id: 'stamina_bar', name: 'Stamina Bar', source: 'resources.stamina / resources.maxStamina', color: 'green' },
  { id: 'exp_bar', name: 'EXP Bar', source: 'player.exp / xpToNext(player.level)', color: 'yellow' },
  { id: 'level_indicator', name: 'Level Indicator', source: 'player.level', color: 'white' },
  { id: 'active_race', name: 'Active Race', source: 'race.active', color: 'white' },
  { id: 'race_rank', name: 'Race Rank', source: 'race.ranks[race.active]', color: 'gold' },
  { id: 'skill_cooldown', name: 'Skill Cooldown', source: 'skillCooldowns', color: 'cyan' },
  { id: 'boss_hp', name: 'Boss HP', source: 'boss.currentHp / boss.maxHp', color: 'red' },
  { id: 'awakening_duration', name: 'Awakening Duration', source: 'awakening[race.active].activeUntil', color: 'purple' },
]);

export const HUD_VISIBILITY_RULES = Object.freeze({
  hp_bar: 'always',
  mp_bar: 'always',
  stamina_bar: 'always',
  exp_bar: 'always',
  level_indicator: 'always',
  active_race: 'always',
  race_rank: 'always',
  skill_cooldown: 'when_skill_active',
  boss_hp: 'when_boss_nearby',
  awakening_duration: 'when_awakening_active',
});

export function getHudElement(id) {
  return HUD_ELEMENTS.find((e) => e.id === id) ?? null;
}

export function getVisibleHudElements(context = {}) {
  return HUD_ELEMENTS.filter((element) => {
    const rule = HUD_VISIBILITY_RULES[element.id];
    if (rule === 'always') return true;
    if (rule === 'when_skill_active') return context.skillActive === true;
    if (rule === 'when_boss_nearby') return context.bossNearby === true;
    if (rule === 'when_awakening_active') return context.awakeningActive === true;
    return false;
  });
}

/**
 * Build HUD data payload for the resource pack UI.
 * @param {object} data - player data
 * @param {object} context - {skillActive, bossNearby, awakeningActive, bossHp, bossMaxHp}
 * @returns {object} HUD state
 */
export function buildHudData(data, context = {}) {
  const player = data?.player ?? {};
  const resources = data?.resources ?? {};
  const raceId = data?.race?.active ?? null;
  const awakening = raceId ? data?.awakening?.[raceId] : null;

  return {
    level: player.level ?? 1,
    exp: player.exp ?? 0,
    xpToNext: 100 + 100 * ((player.level ?? 1) - 1),
    hp: resources.hp ?? 0,
    maxHp: resources.maxHp ?? 20,
    mp: resources.mp ?? 0,
    maxMp: resources.maxMp ?? 10,
    stamina: resources.stamina ?? 0,
    maxStamina: resources.maxStamina ?? 20,
    activeRace: raceId,
    raceRank: raceId ? (data?.race?.ranks?.[raceId] ?? 'E') : null,
    skillCooldowns: data?.skillCooldowns ?? {},
    awakeningActive: awakening ? Number(awakening.activeUntil ?? 0) > (context.now ?? Date.now()) : false,
    awakeningRemainingMs: awakening ? Math.max(0, Number(awakening.activeUntil ?? 0) - (context.now ?? Date.now())) : 0,
    bossHp: context.bossHp ?? null,
    bossMaxHp: context.bossMaxHp ?? null,
  };
}
