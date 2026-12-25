import test from 'node:test';
import assert from 'node:assert/strict';

import { createDefaultPlayerData } from '../behavior_pack/scripts/core/defaults.js';
import { normalizePlayerData } from '../behavior_pack/scripts/core/player-data.js';
import { WANTED_ACTIONS, wantedLevelForPoints, bountyForLevel, wantedNameForLevel, addWantedPoints, reduceWantedPoints, payFine, isWanted } from '../behavior_pack/scripts/systems/wanted-system.js';
import { canClaimBounty, claimBounty, getBountyBoard } from '../behavior_pack/scripts/systems/bounty-system.js';

function makePlayer() {
  return normalizePlayerData(createDefaultPlayerData()).data;
}

test('wantedLevelForPoints maps thresholds', () => {
  assert.equal(wantedLevelForPoints(0), 0);
  assert.equal(wantedLevelForPoints(1), 1);
  assert.equal(wantedLevelForPoints(50), 2);
  assert.equal(wantedLevelForPoints(150), 3);
  assert.equal(wantedLevelForPoints(300), 4);
  assert.equal(wantedLevelForPoints(500), 5);
  assert.equal(wantedLevelForPoints(999), 5);
});

test('bountyForLevel and wantedNameForLevel', () => {
  assert.equal(bountyForLevel(0), 0);
  assert.equal(bountyForLevel(1), 100);
  assert.equal(bountyForLevel(5), 3000);
  assert.equal(wantedNameForLevel(0), 'Innocent');
  assert.equal(wantedNameForLevel(5), 'Most Wanted');
});

test('addWantedPoints increases level', () => {
  const data = makePlayer();
  const result = addWantedPoints(data, 'raceSteal');
  assert.equal(result.ok, true);
  assert.equal(data.bounty.wantedPoints, 50);
  assert.equal(data.bounty.wantedLevel, 2);
  assert.equal(data.bounty.bountyValue, 300);
});

test('addWantedPoints with custom amount', () => {
  const data = makePlayer();
  addWantedPoints(data, 'custom', 300);
  assert.equal(data.bounty.wantedPoints, 300);
  assert.equal(data.bounty.wantedLevel, 4);
});

test('reduceWantedPoints decreases', () => {
  const data = makePlayer();
  addWantedPoints(data, 'raceSteal');
  addWantedPoints(data, 'raceSteal');
  assert.equal(data.bounty.wantedPoints, 100);
  const result = reduceWantedPoints(data, 60);
  assert.equal(result.ok, true);
  assert.equal(data.bounty.wantedPoints, 40);
  assert.equal(data.bounty.wantedLevel, 1);
});

test('payFine clears wanted', () => {
  const data = makePlayer();
  addWantedPoints(data, 'raceSteal');
  assert.equal(isWanted(data), true);
  const result = payFine(data, 200);
  assert.equal(result.ok, true);
  assert.equal(isWanted(data), false);
  assert.equal(data.bounty.wantedPoints, 0);
});

test('payFine fails when not wanted', () => {
  const data = makePlayer();
  const result = payFine(data, 100);
  assert.equal(result.ok, false);
});

test('canClaimBounty rejects self', () => {
  const hunter = makePlayer();
  const target = makePlayer();
  addWantedPoints(target, 'raceSteal');
  const result = canClaimBounty(hunter, target, 'target1', 'hunter1', Date.now());
  // different ids, so not self - but hunter id == target id check
  const selfResult = canClaimBounty(hunter, target, 'hunter1', 'hunter1', Date.now());
  assert.equal(selfResult.ok, false);
  assert.equal(selfResult.reason, 'cannot-hunt-self');
});

test('canClaimBounty requires wanted target', () => {
  const hunter = makePlayer();
  const target = makePlayer();
  const result = canClaimBounty(hunter, target, 'target1', 'hunter1', Date.now());
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'target-not-wanted');
});

test('claimBounty grants reward and reduces target', () => {
  const hunter = makePlayer();
  const target = makePlayer();
  addWantedPoints(target, 'raceSteal');
  const bounty = target.bounty.bountyValue;
  assert.equal(bounty, 300);
  const now = Date.now();
  const result = claimBounty(hunter, target, 'target1', 'hunter1', now);
  assert.equal(result.ok, true);
  assert.equal(result.reward, bounty);
  assert.equal(hunter.currencies.gold, bounty);
  assert.equal(hunter.bounty.totalBountyClaims, 1);
  // target wanted reduced
  assert.ok(target.bounty.wantedPoints < 50);
});

test('claimBounty anti-farming cooldown', () => {
  const hunter = makePlayer();
  const target = makePlayer();
  addWantedPoints(target, 'raceSteal');
  const now = Date.now();
  claimBounty(hunter, target, 'target1', 'hunter1', now);
  // re-add wanted points to target
  addWantedPoints(target, 'raceSteal');
  const result = canClaimBounty(hunter, target, 'target1', 'hunter1', now + 1000);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'target-on-claim-cooldown');
});

test('getBountyBoard lists wanted players', () => {
  const p1 = makePlayer();
  const p2 = makePlayer();
  addWantedPoints(p1, 'raceSteal');
  const players = [
    { id: 'p1', name: 'Alice', data: p1 },
    { id: 'p2', name: 'Bob', data: p2 },
  ];
  const board = getBountyBoard(players);
  assert.equal(board.length, 1);
  assert.equal(board[0].name, 'Alice');
  assert.equal(board[0].bounty, 300);
});
