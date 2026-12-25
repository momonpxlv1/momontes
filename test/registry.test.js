import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AWAKENING_RACE_IDS,
  EVOLUTION_RACE_IDS,
  RACES,
  RACE_BY_ID,
  RACE_IDS,
  getEvolutionChain,
  getRace,
  isEvolutionRace,
  validateRaces,
  validateRegistry,
} from '../behavior_pack/scripts/races/registry.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('registry validates', () => {
  const result = validateRegistry();
  assert.equal(result.ok, true, result.errors.join('\n'));
});

test('there are 15 races and 9 evolution/awakening races', () => {
  assert.equal(RACES.length, 15);
  assert.equal(RACE_IDS.length, 15);
  assert.equal(new Set(RACE_IDS).size, 15);
  assert.equal(EVOLUTION_RACE_IDS.length, 9);
  assert.equal(AWAKENING_RACE_IDS.length, 9);
  assert.deepEqual([...EVOLUTION_RACE_IDS], [...AWAKENING_RACE_IDS]);
});

test('race lookups work', () => {
  const demon = getRace('demon');
  assert.equal(demon.name, 'Demon');
  assert.equal(demon.weapon, 'Infernal Blade');
  assert.deepEqual(getEvolutionChain('demon'), [
    'Demon',
    'Greater Demon',
    'Hell Demon',
    'Archdemon',
    'Demon Lord',
  ]);
  assert.equal(isEvolutionRace('human'), false);
  assert.equal(isEvolutionRace('oni'), true);
  assert.equal(RACE_BY_ID.human.name, 'Human');
});

test('every evolution chain has 5 unique names starting with the race name', () => {
  for (const race of RACES) {
    if (!race.evolution) continue;
    const chain = race.evolution.chain;
    assert.equal(chain.length, 5);
    assert.equal(chain[0], race.name);
    assert.equal(new Set(chain).size, 5);
    assert.equal(typeof race.evolution.ultimate, 'string');
  }
});

test('validateRaces catches a broken registry', () => {
  const broken = clone(RACES);
  broken[0].id = broken[1].id; // duplicate
  broken[0].evolution = {
    chain: ['Human', 'X', 'Y', 'Z', 'W'],
    ultimate: 'Foo',
  };
  const result = validateRaces(broken);
  assert.equal(result.ok, false);
  assert.ok(result.errors.length > 0);
});
