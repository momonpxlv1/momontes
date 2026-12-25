/**
 * Party System.
 *
 * Players can form parties for shared activities. The party leader can
 * invite, kick, and disband. XP and quest progress can be shared.
 * Party members have roles: Tank, Damage Dealer, Support, Archer.
 */

export const PARTY_ROLES = Object.freeze(['tank', 'damage_dealer', 'support', 'archer']);

export const PARTY_MAX_MEMBERS = 4;

export const PARTY_XP_SHARE_RADIUS = 50; // blocks

/**
 * Create a new party.
 * @param {string} leaderId
 * @param {string} leaderName
 * @returns {object} party state
 */
export function createParty(leaderId, leaderName) {
  return {
    id: `party_${leaderId}_${Date.now()}`,
    leader: leaderId,
    members: [{ id: leaderId, name: leaderName, role: null, joinedAt: Date.now() }],
    createdAt: Date.now(),
    sharedQuestProgress: true,
  };
}

/**
 * Invite a player to a party.
 * @param {object} party
 * @param {string} inviterId
 * @param {string} targetId
 * @param {string} targetName
 * @returns {{ok, reason?}}
 */
export function inviteToParty(party, inviterId, targetId, targetName) {
  if (!party) return { ok: false, reason: 'no party' };
  if (party.leader !== inviterId) return { ok: false, reason: 'not leader' };
  if (party.members.length >= PARTY_MAX_MEMBERS) return { ok: false, reason: 'party full' };
  if (party.members.some((m) => m.id === targetId)) return { ok: false, reason: 'already in party' };
  return { ok: true, targetId, targetName };
}

/**
 * Accept an invitation and join the party.
 * @param {object} party
 * @param {string} targetId
 * @param {string} targetName
 * @returns {{ok, reason?}}
 */
export function acceptInvite(party, targetId, targetName) {
  if (!party) return { ok: false, reason: 'no party' };
  if (party.members.length >= PARTY_MAX_MEMBERS) return { ok: false, reason: 'party full' };
  if (party.members.some((m) => m.id === targetId)) return { ok: false, reason: 'already in party' };
  party.members.push({ id: targetId, name: targetName, role: null, joinedAt: Date.now() });
  return { ok: true };
}

/**
 * Leave a party.
 * @param {object} party
 * @param {string} playerId
 * @returns {{ok, reason?, disbanded?}}
 */
export function leaveParty(party, playerId) {
  if (!party) return { ok: false, reason: 'no party' };
  const index = party.members.findIndex((m) => m.id === playerId);
  if (index === -1) return { ok: false, reason: 'not in party' };

  party.members.splice(index, 1);

  if (party.members.length === 0) {
    return { ok: true, disbanded: true };
  }

  // If leader left, promote next member
  if (party.leader === playerId) {
    party.leader = party.members[0].id;
  }

  return { ok: true, disbanded: false };
}

/**
 * Kick a member from the party (leader only).
 * @param {object} party
 * @param {string} leaderId
 * @param {string} targetId
 * @returns {{ok, reason?}}
 */
export function kickMember(party, leaderId, targetId) {
  if (!party) return { ok: false, reason: 'no party' };
  if (party.leader !== leaderId) return { ok: false, reason: 'not leader' };
  if (targetId === leaderId) return { ok: false, reason: 'cannot kick self' };
  const index = party.members.findIndex((m) => m.id === targetId);
  if (index === -1) return { ok: false, reason: 'not in party' };
  party.members.splice(index, 1);
  return { ok: true };
}

/**
 * Assign a role to a party member.
 * @param {object} party
 * @param {string} leaderId
 * @param {string} targetId
 * @param {string} role
 * @returns {{ok, reason?}}
 */
export function assignRole(party, leaderId, targetId, role) {
  if (!party) return { ok: false, reason: 'no party' };
  if (party.leader !== leaderId) return { ok: false, reason: 'not leader' };
  if (!PARTY_ROLES.includes(role)) return { ok: false, reason: 'invalid role' };
  const member = party.members.find((m) => m.id === targetId);
  if (!member) return { ok: false, reason: 'not in party' };
  member.role = role;
  return { ok: true };
}

/**
 * Calculate XP share for party members.
 * @param {number} totalXp
 * @param {number} memberCount
 * @param {boolean} shared
 * @returns {number} XP per member
 */
export function calculatePartyXpShare(totalXp, memberCount, shared = true) {
  if (!shared || memberCount <= 1) return totalXp;
  return Math.floor(totalXp / memberCount);
}

/**
 * Check if a player is in a party.
 * @param {object} party
 * @param {string} playerId
 * @returns {boolean}
 */
export function isInParty(party, playerId) {
  return !!party && Array.isArray(party.members) && party.members.some((m) => m.id === playerId);
}

/**
 * Get party info summary.
 * @param {object} party
 * @returns {{id, leader, memberCount, members}}
 */
export function getPartyInfo(party) {
  if (!party) return null;
  return {
    id: party.id,
    leader: party.leader,
    memberCount: party.members.length,
    maxMembers: PARTY_MAX_MEMBERS,
    members: party.members.map((m) => ({ id: m.id, name: m.name, role: m.role })),
  };
}
