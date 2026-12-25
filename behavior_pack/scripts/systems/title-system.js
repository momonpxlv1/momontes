/**
 * Title & Achievement System.
 *
 * Titles are unlocked through achievements and other milestones.
 * Achievements track progress across categories and grant rewards.
 */

export const TITLE_DEFINITIONS = Object.freeze([
  { id: 'beginner_adventurer', name: 'Beginner Adventurer', requirement: 'new_player', description: 'Pemain baru.' },
  { id: 'race_collector', name: 'Race Collector', requirement: 'collect_5_races', description: 'Mengumpulkan 5 ras.' },
  { id: 'demon_lord', name: 'Demon Lord', requirement: 'demon_rank_a', description: 'Demon Rank A.' },
  { id: 'dragon_king', name: 'Dragon King', requirement: 'dragon_rank_a', description: 'Dragon Rank A.' },
  { id: 'shadow_monarch', name: 'Shadow Monarch', requirement: 'shadow_rank_a', description: 'Shadow Rank A.' },
  { id: 'bounty_hunter', name: 'Bounty Hunter', requirement: 'claim_10_bounties', description: 'Menyelesaikan 10 bounty.' },
  { id: 'arena_champion', name: 'Arena Champion', requirement: 'arena_mythic', description: 'Mencapai rank Mythic Arena.' },
  { id: 'world_explorer', name: 'World Explorer', requirement: 'discover_all_regions', description: 'Menemukan seluruh wilayah.' },
  { id: 'dungeon_conqueror', name: 'Dungeon Conqueror', requirement: 'complete_nightmare_dungeon', description: 'Menyelesaikan dungeon Nightmare.' },
  { id: 'world_savior', name: 'World Savior', requirement: 'defeat_world_boss', description: 'Menyelesaikan World Boss Event.' },
  { id: 'race_master', name: 'Race Master', requirement: 'all_races_rank_a', description: 'Semua ras Rank A.' },
  { id: 'pvp_legend', name: 'PvP Legend', requirement: 'pvp_100_wins', description: '100 kemenangan PvP.' },
]);

export function getTitle(id) {
  return TITLE_DEFINITIONS.find((t) => t.id === id) ?? null;
}

export function getAllTitles() {
  return TITLE_DEFINITIONS;
}

/**
 * Check if a title requirement is met based on player data.
 * @param {object} data
 * @param {string} requirement
 * @returns {boolean}
 */
export function checkTitleRequirement(data, requirement) {
  switch (requirement) {
    case 'new_player':
      return true;
    case 'collect_5_races':
      return (data?.race?.collection?.length ?? 0) >= 5;
    case 'demon_rank_a':
      return data?.race?.ranks?.demon === 'A';
    case 'dragon_rank_a':
      return data?.race?.ranks?.dragon === 'A';
    case 'shadow_rank_a':
      return data?.race?.ranks?.shadow === 'A';
    case 'claim_10_bounties':
      return (data?.bounty?.totalBountyClaims ?? 0) >= 10;
    case 'arena_mythic':
      return data?.arena?.rank === 'mythic';
    case 'discover_all_regions':
      return (data?.world?.discoveredRegions?.length ?? 0) >= 10;
    case 'complete_nightmare_dungeon':
      return Object.values(data?.dungeons ?? {}).some((d) => d.status === 'completed');
    case 'defeat_world_boss':
      return Object.keys(data?.worldBosses ?? {}).length > 0;
    case 'all_races_rank_a':
      return (data?.race?.collection ?? []).every((id) => data?.race?.ranks?.[id] === 'A');
    case 'pvp_100_wins':
      return (data?.arena?.wins ?? 0) >= 100;
    default:
      return false;
  }
}

/**
 * Unlock titles that meet requirements.
 * @param {object} data
 * @returns {string[]} list of newly unlocked title ids
 */
export function unlockTitles(data) {
  if (!data.titles) data.titles = { unlocked: [], active: null };
  if (!data.titles.unlocked) data.titles.unlocked = [];
  const newlyUnlocked = [];
  for (const title of TITLE_DEFINITIONS) {
    if (data.titles.unlocked.includes(title.id)) continue;
    if (checkTitleRequirement(data, title.requirement)) {
      data.titles.unlocked.push(title.id);
      newlyUnlocked.push(title.id);
    }
  }
  return newlyUnlocked;
}

/**
 * Set active title.
 * @param {object} data
 * @param {string} titleId
 * @returns {{ok, reason?}}
 */
export function setActiveTitle(data, titleId) {
  if (!data.titles) data.titles = { unlocked: [], active: null };
  if (!data.titles.unlocked.includes(titleId)) {
    return { ok: false, reason: 'title not unlocked' };
  }
  data.titles.active = titleId;
  return { ok: true };
}

/**
 * Get active title name.
 * @param {object} data
 * @returns {string|null}
 */
export function getActiveTitle(data) {
  const titleId = data?.titles?.active;
  if (!titleId) return null;
  const title = getTitle(titleId);
  return title ? title.name : null;
}
