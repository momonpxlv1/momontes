import { buildChoices } from './npc-dialogue.js';

/**
 * NPC System.
 *
 * NPCs are the center of world interaction. Each NPC has a type, dialogue,
 * interaction options, level/race requirements, quests, a shop, and optional
 * cooldowns. Data is stored per-NPC (static definition) and interaction state
 * is tracked per-player.
 */

export const NPC_TYPES = Object.freeze([
  'quest_giver', 'merchant', 'blacksmith', 'race_master', 'evolution_master',
  'awakening_master', 'skill_trainer', 'healer', 'banker', 'bounty_hunter',
  'arena_master', 'teleporter', 'guild_master', 'dungeon_keeper',
]);

export const NPC_TYPE_LABELS = Object.freeze({
  quest_giver: 'Pemberi Quest',
  merchant: 'Pedagang',
  blacksmith: 'Pandai Besi',
  race_master: 'Pemaster Ras',
  evolution_master: 'Pemaster Evolusi',
  awakening_master: 'Pemaster Awakening',
  skill_trainer: 'Pelatih Skill',
  healer: 'Penyembuh',
  banker: 'Perbankan',
  bounty_hunter: 'Pemburu Bayaran',
  arena_master: 'Pemaster Arena',
  teleporter: 'Penyeberang',
  guild_master: 'Pemaster Guild',
  dungeon_keeper: 'Penjaga Dungeon',
});

export const NPCS = Object.freeze([
  {
    id: 'alderon',
    name: 'Alderon',
    type: 'quest_giver',
    region: 'starter_village',
    dialogue: 'Selamat datang di Starter Village. Ada banyak yang harus dilakukan di sini.',
    minLevel: 1,
    raceRequirement: null,
    quests: ['daily_kill_20', 'daily_mine_10'],
    shop: null,
    cooldownMs: 0,
  },
  {
    id: 'lyra',
    name: 'Lyra',
    type: 'merchant',
    region: 'emerald_forest',
    dialogue: 'Barang terbaik dari hutan, langsung untukmu.',
    minLevel: 1,
    raceRequirement: null,
    quests: [],
    shop: ['return_stone', 'weapon_upgrade_stone'],
    cooldownMs: 0,
  },
  {
    id: 'gorim',
    name: 'Gorim',
    type: 'blacksmith',
    region: 'dragon_highlands',
    dialogue: 'Senjata kuat butuh besi yang kuat. Mau upgrade?',
    minLevel: 10,
    raceRequirement: null,
    quests: [],
    shop: ['weapon_upgrade_stone'],
    cooldownMs: 0,
  },
  {
    id: 'raizel',
    name: 'Raizel',
    type: 'race_master',
    region: 'starter_village',
    dialogue: 'Pilih ras dengan bijak. Setiap ras memiliki kekuatannya.',
    minLevel: 1,
    raceRequirement: null,
    quests: [],
    shop: null,
    cooldownMs: 0,
  },
  {
    id: 'veylan',
    name: 'Veylan',
    type: 'evolution_master',
    region: 'infernal_wasteland',
    dialogue: 'Evolusi memerlukan martabat dan bahan.',
    minLevel: 20,
    raceRequirement: null,
    quests: [],
    shop: ['evolution_core'],
    cooldownMs: 0,
  },
  {
    id: 'seraphina',
    name: 'Seraphina',
    type: 'awakening_master',
    region: 'divine_sanctuary',
    dialogue: 'Awakening membuka kekuatan tersembunyi.',
    minLevel: 30,
    raceRequirement: null,
    quests: ['awakening_trial'],
    shop: ['awakening_core'],
    cooldownMs: 0,
  },
  {
    id: 'kairo',
    name: 'Kairo',
    type: 'skill_trainer',
    region: 'emerald_forest',
    dialogue: 'Latih skill rasmu hingga sempurna.',
    minLevel: 5,
    raceRequirement: null,
    quests: [],
    shop: ['skill_reset_stone'],
    cooldownMs: 0,
  },
  {
    id: 'maria',
    name: 'Maria',
    type: 'healer',
    region: 'starter_village',
    dialogue: 'Biarkan lukamu sembuh, petualang.',
    minLevel: 1,
    raceRequirement: null,
    quests: [],
    shop: null,
    cooldownMs: 60000,
  },
  {
    id: 'banker_tom',
    name: 'Banker Tom',
    type: 'banker',
    region: 'starter_village',
    dialogue: 'Simpan emasmu di sini, aman dan terjamin.',
    minLevel: 1,
    raceRequirement: null,
    quests: [],
    shop: null,
    cooldownMs: 0,
  },
  {
    id: 'reyna',
    name: 'Reyna',
    type: 'bounty_hunter',
    region: 'bloodmoon_city',
    dialogue: 'Target wanted ada banyak. Mau buru?',
    minLevel: 15,
    raceRequirement: null,
    quests: [],
    shop: null,
    cooldownMs: 0,
  },
  {
    id: 'valtor',
    name: 'Valtor',
    type: 'arena_master',
    region: 'bloodmoon_city',
    dialogue: 'Arena adalah tempat pembela terbaik terbukti.',
    minLevel: 10,
    raceRequirement: null,
    quests: ['pvp_win_5'],
    shop: ['arena_pass'],
    cooldownMs: 0,
  },
  {
    id: 'sylas',
    name: 'Sylas',
    type: 'teleporter',
    region: 'starter_village',
    dialogue: 'Pergi ke mana saja yang telah kamu temukan.',
    minLevel: 5,
    raceRequirement: null,
    quests: [],
    shop: null,
    cooldownMs: 300000,
  },
  {
    id: 'elara',
    name: 'Elara',
    type: 'guild_master',
    region: 'emerald_forest',
    dialogue: 'Bergabunglah dengan guild untuk kekuatan bersama.',
    minLevel: 10,
    raceRequirement: null,
    quests: [],
    shop: null,
    cooldownMs: 0,
  },
  {
    id: 'thorak',
    name: 'Thorak',
    type: 'dungeon_keeper',
    region: 'ancient_ruins',
    dialogue: 'Dungeon menguji keberanian siapa saja.',
    minLevel: 20,
    raceRequirement: null,
    quests: ['dungeon_explore'],
    shop: ['dungeon_key'],
    cooldownMs: 0,
  },
]);

export function getNPC(npcId) {
  return NPCS.find((n) => n.id === npcId) ?? null;
}

export function getNPCsByRegion(regionId) {
  return NPCS.filter((n) => n.region === regionId);
}

export function getNPCsByType(type) {
  return NPCS.filter((n) => n.type === type);
}

/**
 * Check if a player can interact with an NPC.
 * @param {object} npc
 * @param {object} data - player data
 * @returns {{ok, reason?}}
 */
export function canInteract(npc, data) {
  if (!npc) return { ok: false, reason: 'unknown npc' };
  if (!data?.player) return { ok: false, reason: 'no player data' };
  if (Number(data.player.level) < Number(npc.minLevel)) {
    return { ok: false, reason: 'insufficient level', needed: npc.minLevel };
  }
  if (npc.raceRequirement && data.race.active !== npc.raceRequirement) {
    return { ok: false, reason: 'race requirement', required: npc.raceRequirement };
  }
  return { ok: true };
}

/**
 * Attempt to interact with an NPC, respecting cooldowns.
 * @param {object} npc - NPC definition
 * @param {object} data - player data
 * @param {number} now - epoch ms
 * @returns {{ok, reason?, nextChoices?}}
 */
export function interactWithNPC(npc, data, now) {
  const can = canInteract(npc, data);
  if (!can.ok) return can;

  if (npc.cooldownMs > 0) {
    const last = Number(data?.npcInteractions?.[npc.id] ?? 0);
    if (now - last < npc.cooldownMs) {
      const remaining = npc.cooldownMs - (now - last);
      return { ok: false, reason: 'npc cooldown', remainingMs: remaining };
    }
    if (!data.npcInteractions) data.npcInteractions = {};
    data.npcInteractions[npc.id] = now;
  }

  const choices = buildChoices(npc, data);
  return { ok: true, npc, choices };
}

/**
 * Heal a player to full HP/MP/stamina via a healer NPC.
 * @param {object} data
 * @returns {{ok, healedHp, healedMp, healedStamina}}
 */
export function healPlayer(data) {
  if (!data.resources) return { ok: false, error: 'no resources' };
  const beforeHp = data.resources.hp;
  const beforeMp = data.resources.mp;
  const beforeStamina = data.resources.stamina;
  data.resources.hp = data.resources.maxHp;
  data.resources.mp = data.resources.maxMp;
  data.resources.stamina = data.resources.maxStamina;
  return {
    ok: true,
    healedHp: data.resources.hp - beforeHp,
    healedMp: data.resources.mp - beforeMp,
    healedStamina: data.resources.stamina - beforeStamina,
  };
}
