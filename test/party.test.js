import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createParty,
  inviteToParty,
  acceptInvite,
  leaveParty,
  kickMember,
  assignRole,
  calculatePartyXpShare,
  isInParty,
  getPartyInfo,
  PARTY_ROLES,
  PARTY_MAX_MEMBERS,
} from '../behavior_pack/scripts/systems/party-system.js';

test('createParty initializes leader', () => {
  const party = createParty('p1', 'Alice');
  assert.equal(party.leader, 'p1');
  assert.equal(party.members.length, 1);
  assert.equal(party.members[0].id, 'p1');
  assert.equal(party.members[0].role, null);
});

test('inviteToParty checks leader and capacity', () => {
  const party = createParty('p1', 'Alice');
  const ok = inviteToParty(party, 'p1', 'p2', 'Bob');
  assert.equal(ok.ok, true);

  const notLeader = inviteToParty(party, 'p2', 'p3', 'Charlie');
  assert.equal(notLeader.ok, false);
  assert.equal(notLeader.reason, 'not leader');

  const alreadyIn = inviteToParty(party, 'p1', 'p1', 'Alice');
  assert.equal(alreadyIn.ok, false);
  assert.equal(alreadyIn.reason, 'already in party');
});

test('acceptInvite adds member', () => {
  const party = createParty('p1', 'Alice');
  const result = acceptInvite(party, 'p2', 'Bob');
  assert.equal(result.ok, true);
  assert.equal(party.members.length, 2);
  assert.equal(party.members[1].id, 'p2');
});

test('acceptInvite rejects when full', () => {
  const party = createParty('p1', 'Alice');
  acceptInvite(party, 'p2', 'Bob');
  acceptInvite(party, 'p3', 'Charlie');
  acceptInvite(party, 'p4', 'Dave');
  const full = acceptInvite(party, 'p5', 'Eve');
  assert.equal(full.ok, false);
  assert.equal(full.reason, 'party full');
});

test('leaveParty removes member and promotes leader', () => {
  const party = createParty('p1', 'Alice');
  acceptInvite(party, 'p2', 'Bob');
  const result = leaveParty(party, 'p1');
  assert.equal(result.ok, true);
  assert.equal(result.disbanded, false);
  assert.equal(party.leader, 'p2');
  assert.equal(party.members.length, 1);
});

test('leaveParty disbands when empty', () => {
  const party = createParty('p1', 'Alice');
  const result = leaveParty(party, 'p1');
  assert.equal(result.ok, true);
  assert.equal(result.disbanded, true);
});

test('kickMember works for leader', () => {
  const party = createParty('p1', 'Alice');
  acceptInvite(party, 'p2', 'Bob');
  const result = kickMember(party, 'p1', 'p2');
  assert.equal(result.ok, true);
  assert.equal(party.members.length, 1);
});

test('kickMember rejects non-leader', () => {
  const party = createParty('p1', 'Alice');
  acceptInvite(party, 'p2', 'Bob');
  const result = kickMember(party, 'p2', 'p1');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'not leader');
});

test('kickMember cannot kick self', () => {
  const party = createParty('p1', 'Alice');
  const result = kickMember(party, 'p1', 'p1');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'cannot kick self');
});

test('assignRole validates', () => {
  const party = createParty('p1', 'Alice');
  acceptInvite(party, 'p2', 'Bob');
  assert.equal(assignRole(party, 'p1', 'p2', 'tank').ok, true);
  assert.equal(party.members[1].role, 'tank');
  assert.equal(assignRole(party, 'p1', 'p2', 'invalid').ok, false);
  assert.equal(assignRole(party, 'p2', 'p1', 'tank').ok, false);
});

test('calculatePartyXpShare divides evenly', () => {
  assert.equal(calculatePartyXpShare(100, 4, true), 25);
  assert.equal(calculatePartyXpShare(100, 1, true), 100);
  assert.equal(calculatePartyXpShare(100, 4, false), 100);
});

test('isInParty checks membership', () => {
  const party = createParty('p1', 'Alice');
  assert.equal(isInParty(party, 'p1'), true);
  assert.equal(isInParty(party, 'p2'), false);
  assert.equal(isInParty(null, 'p1'), false);
});

test('getPartyInfo returns summary', () => {
  const party = createParty('p1', 'Alice');
  const info = getPartyInfo(party);
  assert.equal(info.leader, 'p1');
  assert.equal(info.memberCount, 1);
  assert.equal(info.maxMembers, PARTY_MAX_MEMBERS);
});
