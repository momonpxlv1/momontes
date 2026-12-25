/**
 * Race registry: the 15 races from the master blueprint, including the nine
 * evolution chains (rank E -> A) and their awakening forms.
 *
 * Pure data with a self-check. Systems import `getRace` and should call
 * `validateRegistry()` at startup so a bad edit fails loudly instead of
 * producing broken in-game behavior.
 */
export const RACES = Object.freeze([
  {
    id: 'human',
    name: 'Human',
    epithet: 'The Balanced',
    weapon: 'Human Sword',
    role: 'All-rounder',
    passive: 'Adaptability',
    active: 'Battle Instinct',
    evolution: null,
    awakening: null,
  },
  {
    id: 'elf',
    name: 'Elf',
    epithet: 'The Forest Archer',
    weapon: 'Elven Bow',
    role: 'Archer / Ranger',
    passive: 'Forest Walker',
    active: 'Eagle Sight',
    evolution: null,
    awakening: null,
  },
  {
    id: 'demon',
    name: 'Demon',
    epithet: 'The Infernal',
    weapon: 'Infernal Blade',
    role: 'Aggressive / Damage Dealer',
    passive: 'Hellborn',
    active: 'Hellfire Burst',
    evolution: {
      chain: ['Demon', 'Greater Demon', 'Hell Demon', 'Archdemon', 'Demon Lord'],
      ultimate: 'Apocalypse Flame',
    },
    awakening: { name: 'Infernal Awakening', form: 'Infernal Aura' },
  },
  {
    id: 'angel',
    name: 'Angel',
    epithet: 'The Divine Guardian',
    weapon: 'Divine Sword',
    role: 'Support / Guardian',
    passive: 'Divine Protection',
    active: 'Holy Blessing',
    evolution: {
      chain: ['Angel', 'Holy Angel', 'Archangel', 'Seraphim', 'Supreme Angel'],
      ultimate: "Heaven's Wrath",
    },
    awakening: { name: 'Divine Awakening', form: 'Divine Wings' },
  },
  {
    id: 'vampire',
    name: 'Vampire',
    epithet: 'The Blood Hunter',
    weapon: 'Blood Dagger',
    role: 'Assassin / Lifesteal',
    passive: 'Bloodlust',
    active: 'Blood Drain',
    evolution: {
      chain: ['Vampire', 'Noble Vampire', 'Blood Knight', 'Vampire Lord', 'Ancient Vampire'],
      ultimate: 'Crimson Dominion',
    },
    awakening: { name: 'Blood Awakening', form: 'Blood Domain' },
  },
  {
    id: 'dragon',
    name: 'Dragon',
    epithet: 'The Ancient Dragon',
    weapon: 'Dragon Greatsword',
    role: 'Tank / Heavy Damage',
    passive: 'Dragon Scales',
    active: 'Dragon Breath',
    evolution: {
      chain: ['Dragon', 'Young Dragon', 'Elder Dragon', 'Ancient Dragon', 'Dragon King'],
      ultimate: 'Cataclysm',
    },
    awakening: { name: 'Dragon Awakening', form: 'Dragon Form' },
  },
  {
    id: 'mermaid',
    name: 'Mermaid',
    epithet: 'The Ocean Guardian',
    weapon: 'Ocean Trident',
    role: 'Aquatic / Mobility',
    passive: 'Aquatic Adaptation',
    active: 'Tidal Wave',
    evolution: null,
    awakening: null,
  },
  {
    id: 'kitsune',
    name: 'Kitsune',
    epithet: 'The Nine-Tailed Fox',
    weapon: 'Foxfire Katana',
    role: 'Trickster / Assassin',
    passive: 'Fox Spirit',
    active: 'Illusion Step',
    evolution: null,
    awakening: null,
  },
  {
    id: 'werewolf',
    name: 'Werewolf',
    epithet: 'The Moon Predator',
    weapon: 'Beast Claws',
    role: 'Melee / Berserker',
    passive: 'Lunar Power',
    active: 'Beast Transformation',
    evolution: null,
    awakening: null,
  },
  {
    id: 'undead',
    name: 'Undead',
    epithet: 'The Eternal Dead',
    weapon: 'Soul Reaper',
    role: 'Necromancer / Sustain',
    passive: 'Deathless',
    active: 'Soul Harvest',
    evolution: {
      chain: ['Undead', 'Revenant', 'Death Knight', 'Lich', 'Undead Overlord'],
      ultimate: 'Army of the Dead',
    },
    awakening: { name: 'Death Awakening', form: 'Death Aura' },
  },
  {
    id: 'shadow',
    name: 'Shadow',
    epithet: 'The Dark Assassin',
    weapon: 'Shadow Daggers',
    role: 'Stealth / Assassin',
    passive: 'Dark Presence',
    active: 'Shadow Vanish',
    evolution: {
      chain: ['Shadow', 'Shadow Stalker', 'Shadow Assassin', 'Shadow Wraith', 'Shadow Monarch'],
      ultimate: 'Eternal Darkness',
    },
    awakening: { name: 'Shadow Awakening', form: 'Absolute Stealth' },
  },
  {
    id: 'celestial',
    name: 'Celestial',
    epithet: 'The Starborn',
    weapon: 'Astral Sword',
    role: 'Mage / Area Damage',
    passive: 'Star Blessing',
    active: 'Starfall',
    evolution: {
      chain: ['Celestial', 'Astral', 'Stellar Guardian', 'Astral Lord', 'Celestial Deity'],
      ultimate: 'Supernova',
    },
    awakening: { name: 'Astral Awakening', form: 'Astral Domain' },
  },
  {
    id: 'golem',
    name: 'Golem',
    epithet: 'The Stone Colossus',
    weapon: 'Titan Hammer',
    role: 'Tank / Defender',
    passive: 'Stone Body',
    active: 'Earthquake',
    evolution: null,
    awakening: null,
  },
  {
    id: 'ghost',
    name: 'Ghost',
    epithet: 'The Phantom',
    weapon: 'Phantom Scythe',
    role: 'Phantom / Evasion',
    passive: 'Ethereal Body',
    active: 'Phase Shift',
    evolution: {
      chain: ['Ghost', 'Phantom', 'Wraith', 'Reaper', 'Phantom King'],
      ultimate: "Death's Embrace",
    },
    awakening: { name: 'Phantom Awakening', form: 'Ethereal Form' },
  },
  {
    id: 'oni',
    name: 'Oni',
    epithet: 'The Demon Samurai',
    weapon: 'Oni Katana',
    role: 'Berserker / Melee Fighter',
    passive: 'Oni Blood',
    active: 'Berserker Rage',
    evolution: {
      chain: ['Oni', 'Lesser Oni Lord', 'Greater Oni', 'Oni Warlord', 'Supreme Oni'],
      ultimate: 'Worldbreaker',
    },
    awakening: { name: 'Oni Awakening', form: 'Demon Overdrive' },
  },
]);

export const RACE_IDS = Object.freeze(RACES.map((race) => race.id));

export const RACE_BY_ID = Object.freeze(Object.fromEntries(RACES.map((race) => [race.id, race])));

export const EVOLUTION_RACE_IDS = Object.freeze(RACES.filter((race) => race.evolution !== null).map((race) => race.id));

export const AWAKENING_RACE_IDS = Object.freeze(RACES.filter((race) => race.awakening !== null).map((race) => race.id));

export function getRace(raceId) {
  if (typeof raceId !== 'string') return null;
  return RACE_BY_ID[raceId] ?? null;
}

export function getEvolutionChain(raceId) {
  return getRace(raceId)?.evolution?.chain ?? null;
}

export function isEvolutionRace(raceId) {
  return getRace(raceId)?.evolution != null;
}

/** Self-check used at startup and in tests. */
export function validateRaces(races = RACES) {
  const errors = [];

  if (races.length !== 15) errors.push(`expected 15 races, got ${races.length}`);

  const seenIds = new Set();
  for (const race of races) {
    if (seenIds.has(race.id)) errors.push(`duplicate race id "${race.id}"`);
    seenIds.add(race.id);

    for (const field of ['id', 'name', 'weapon', 'role', 'passive', 'active']) {
      if (typeof race[field] !== 'string' || race[field].length === 0) {
        errors.push(`${race.id ?? '<unknown>'}: "${field}" must be a non-empty string`);
      }
    }

    if (race.evolution) {
      const chain = race.evolution.chain;
      if (!Array.isArray(chain) || chain.length !== 5) {
        errors.push(`${race.id}.evolution.chain: expected exactly 5 entries`);
      } else {
        if (chain[0] !== race.name) errors.push(`${race.id}.evolution.chain: first entry must equal the race name`);
        if (new Set(chain).size !== chain.length) errors.push(`${race.id}.evolution.chain: entries must be unique`);
      }
      if (typeof race.evolution.ultimate !== 'string' || race.evolution.ultimate.length === 0) {
        errors.push(`${race.id}.evolution.ultimate: required for evolution races`);
      }
    }

    if (race.awakening) {
      if (typeof race.awakening.name !== 'string' || race.awakening.name.length === 0) {
        errors.push(`${race.id}.awakening.name: required`);
      }
      if (typeof race.awakening.form !== 'string' || race.awakening.form.length === 0) {
        errors.push(`${race.id}.awakening.form: required`);
      }
    }

    if (race.evolution === null && race.awakening !== null) {
      errors.push(`${race.id}: non-evolution race cannot define an awakening`);
    }
  }

  const evolutionIds = races.filter((race) => race.evolution !== null).map((race) => race.id);
  const awakeningIds = races.filter((race) => race.awakening !== null).map((race) => race.id);

  if (evolutionIds.length !== 9) errors.push(`expected 9 evolution races, got ${evolutionIds.length}`);
  if (awakeningIds.length !== 9) errors.push(`expected 9 awakening races, got ${awakeningIds.length}`);
  if (evolutionIds.join(',') !== awakeningIds.join(',')) errors.push('evolution and awakening races must be the same nine races');

  return { ok: errors.length === 0, errors };
}

export function validateRegistry() {
  return validateRaces(RACES);
}
