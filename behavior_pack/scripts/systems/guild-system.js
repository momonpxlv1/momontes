/**
 * Guild System.
 *
 * Players can create and join guilds with role-based permissions.
 * Guilds have levels, EXP, bank, quests, shop, and ranking.
 * Guild wars are a later-phase feature.
 */

export const GUILD_ROLES = Object.freeze(['leader', 'officer', 'member']);

export const GUILD_ROLE_LABELS = Object.freeze({
  leader: 'Leader',
  officer: 'Officer',
  member: 'Member',
});

export const GUILD_MAX_NAME_LENGTH = 20;
export const GUILD_MIN_NAME_LENGTH = 3;
export const GUILD_CREATE_COST = 1000; // gold

export const GUILD_LEVEL_EXP = Object.freeze([
  0, 1000, 3000, 7000, 15000, 30000, 60000, 120000, 240000, 500000,
]);

export const GUILD_MAX_LEVEL = 10;

/**
 * Validate a guild name.
 * @param {string} name
 * @returns {{ok, reason?}}
 */
export function validateGuildName(name) {
  if (typeof name !== 'string') return { ok: false, reason: 'name must be a string' };
  const trimmed = name.trim();
  if (trimmed.length < GUILD_MIN_NAME_LENGTH) {
    return { ok: false, reason: 'name too short' };
  }
  if (trimmed.length > GUILD_MAX_NAME_LENGTH) {
    return { ok: false, reason: 'name too long' };
  }
  if (!/^[a-zA-Z0-9 _-]+$/.test(trimmed)) {
    return { ok: false, reason: 'invalid characters' };
  }
  return { ok: true, name: trimmed };
}

/**
 * Create a new guild.
 * @param {string} leaderId
 * @param {string} leaderName
 * @param {string} name
 * @param {string} description
 * @returns {{ok, guild?, reason?}}
 */
export function createGuild(leaderId, leaderName, name, description = '') {
  const validation = validateGuildName(name);
  if (!validation.ok) return validation;

  const guild = {
    id: `guild_${leaderId}_${Date.now()}`,
    name: validation.name,
    description: description.trim().slice(0, 200),
    leader: leaderId,
    officers: [],
    members: [leaderId],
    level: 1,
    exp: 0,
    bank: 0,
    createdAt: Date.now(),
    questProgress: {},
    rank: 0,
  };

  return { ok: true, guild };
}

/**
 * Join a guild.
 * @param {object} guild
 * @param {string} playerId
 * @returns {{ok, reason?}}
 */
export function joinGuild(guild, playerId) {
  if (!guild) return { ok: false, reason: 'no guild' };
  if (guild.members.includes(playerId)) return { ok: false, reason: 'already a member' };
  guild.members.push(playerId);
  return { ok: true };
}

/**
 * Leave a guild.
 * @param {object} guild
 * @param {string} playerId
 * @returns {{ok, reason?, disbanded?}}
 */
export function leaveGuild(guild, playerId) {
  if (!guild) return { ok: false, reason: 'no guild' };
  if (!guild.members.includes(playerId)) return { ok: false, reason: 'not a member' };
  if (guild.leader === playerId) return { ok: false, reason: 'leader cannot leave (transfer leadership first)' };

  guild.members = guild.members.filter((id) => id !== playerId);
  guild.officers = guild.officers.filter((id) => id !== playerId);

  if (guild.members.length === 0) {
    return { ok: true, disbanded: true };
  }

  return { ok: true, disbanded: false };
}

/**
 * Promote a member to officer (leader only).
 * @param {object} guild
 * @param {string} leaderId
 * @param {string} targetId
 * @returns {{ok, reason?}}
 */
export function promoteToOfficer(guild, leaderId, targetId) {
  if (!guild) return { ok: false, reason: 'no guild' };
  if (guild.leader !== leaderId) return { ok: false, reason: 'not leader' };
  if (!guild.members.includes(targetId)) return { ok: false, reason: 'not a member' };
  if (guild.officers.includes(targetId)) return { ok: false, reason: 'already officer' };
  guild.officers.push(targetId);
  return { ok: true };
}

/**
 * Demote an officer to member (leader only).
 * @param {object} guild
 * @param {string} leaderId
 * @param {string} targetId
 * @returns {{ok, reason?}}
 */
export function demoteOfficer(guild, leaderId, targetId) {
  if (!guild) return { ok: false, reason: 'no guild' };
  if (guild.leader !== leaderId) return { ok: false, reason: 'not leader' };
  const index = guild.officers.indexOf(targetId);
  if (index === -1) return { ok: false, reason: 'not an officer' };
  guild.officers.splice(index, 1);
  return { ok: true };
}

/**
 * Kick a member from the guild (leader or officer).
 * @param {object} guild
 * @param {string} actorId
 * @param {string} targetId
 * @returns {{ok, reason?}}
 */
export function kickFromGuild(guild, actorId, targetId) {
  if (!guild) return { ok: false, reason: 'no guild' };
  if (targetId === guild.leader) return { ok: false, reason: 'cannot kick leader' };
  const isLeader = guild.leader === actorId;
  const isOfficer = guild.officers.includes(actorId);
  if (!isLeader && !isOfficer) return { ok: false, reason: 'insufficient permission' };
  if (!guild.members.includes(targetId)) return { ok: false, reason: 'not a member' };
  // Officers cannot kick other officers
  if (isOfficer && !isLeader && guild.officers.includes(targetId)) {
    return { ok: false, reason: 'officer cannot kick officer' };
  }
  guild.members = guild.members.filter((id) => id !== targetId);
  guild.officers = guild.officers.filter((id) => id !== targetId);
  return { ok: true };
}

/**
 * Get the role of a player in a guild.
 * @param {object} guild
 * @param {string} playerId
 * @returns {string|null}
 */
export function getGuildRole(guild, playerId) {
  if (!guild) return null;
  if (guild.leader === playerId) return 'leader';
  if (guild.officers.includes(playerId)) return 'officer';
  if (guild.members.includes(playerId)) return 'member';
  return null;
}

/**
 * Add EXP to a guild and level up if threshold reached.
 * @param {object} guild
 * @param {number} amount
 * @returns {{ok, leveledUp, newLevel, newExp}}
 */
export function addGuildExp(guild, amount) {
  if (!guild) return { ok: false, error: 'no guild' };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: 'amount must be positive integer' };
  guild.exp += amount;
  let leveledUp = false;
  while (guild.level < GUILD_MAX_LEVEL) {
    const nextLevelExp = GUILD_LEVEL_EXP[guild.level] ?? Infinity;
    if (guild.exp < nextLevelExp) break;
    guild.level += 1;
    guild.exp -= nextLevelExp;
    leveledUp = true;
  }
  if (guild.level >= GUILD_MAX_LEVEL) {
    guild.exp = 0;
  }
  return { ok: true, leveledUp, newLevel: guild.level, newExp: guild.exp };
}

/**
 * Deposit gold to guild bank.
 * @param {object} guild
 * @param {object} playerData
 * @param {number} amount
 * @returns {{ok, reason?, balance?}}
 */
export function depositToGuildBank(guild, playerData, amount) {
  if (!guild) return { ok: false, reason: 'no guild' };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, reason: 'amount must be positive integer' };
  const playerGold = playerData?.currencies?.gold ?? 0;
  if (playerGold < amount) return { ok: false, reason: 'insufficient funds' };
  playerData.currencies.gold -= amount;
  guild.bank += amount;
  return { ok: true, balance: guild.bank };
}

/**
 * Withdraw gold from guild bank (leader/officer only).
 * @param {object} guild
 * @param {string} actorId
 * @param {object} playerData
 * @param {number} amount
 * @returns {{ok, reason?, balance?}}
 */
export function withdrawFromGuildBank(guild, actorId, playerData, amount) {
  if (!guild) return { ok: false, reason: 'no guild' };
  const role = getGuildRole(guild, actorId);
  if (role !== 'leader' && role !== 'officer') return { ok: false, reason: 'insufficient permission' };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, reason: 'amount must be positive integer' };
  if (guild.bank < amount) return { ok: false, reason: 'insufficient guild funds' };
  guild.bank -= amount;
  if (!playerData.currencies) playerData.currencies = {};
  playerData.currencies.gold = (playerData.currencies.gold ?? 0) + amount;
  return { ok: true, balance: guild.bank };
}

/**
 * Get guild info summary.
 * @param {object} guild
 * @returns {object|null}
 */
export function getGuildInfo(guild) {
  if (!guild) return null;
  return {
    id: guild.id,
    name: guild.name,
    description: guild.description,
    leader: guild.leader,
    memberCount: guild.members.length,
    officerCount: guild.officers.length,
    level: guild.level,
    exp: guild.exp,
    bank: guild.bank,
    rank: guild.rank,
  };
}

/**
 * Get guild leaderboard entries.
 * @param {Array<{id, guild}>} guilds
 * @param {string} sortBy - 'level' | 'exp' | 'bank' | 'rank'
 * @returns {Array}
 */
export function getGuildLeaderboard(guilds, sortBy = 'level') {
  const entries = guilds
    .filter((g) => g.guild)
    .map((g) => ({
      id: g.id,
      name: g.guild.name,
      level: g.guild.level,
      exp: g.guild.exp,
      bank: g.guild.bank,
      memberCount: g.guild.members.length,
      rank: g.guild.rank,
    }));

  const sortFns = {
    level: (a, b) => b.level - a.level || b.exp - a.exp,
    exp: (a, b) => b.exp - a.exp,
    bank: (a, b) => b.bank - a.bank,
    rank: (a, b) => b.rank - a.rank,
  };

  entries.sort(sortFns[sortBy] ?? sortFns.level);
  return entries;
}
