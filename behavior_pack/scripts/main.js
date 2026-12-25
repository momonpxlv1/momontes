import { CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, system, world } from '@minecraft/server';
import { config } from './config.js';
import { logError, logInfo, logWarn } from './core/logger.js';
import { ensurePlayerData, savePlayerData, writePlayerData } from './core/database.js';
import { buildStatusLines } from './core/player-data.js';
import { createEventManager } from './core/event-manager.js';
import { getRace } from './races/registry.js';
import { getSkills } from './systems/ability-system.js';
import { recordMatchResult, getArenaLeaderboard, calculateArenaReward, seasonReset } from './systems/arena-system.js';
import { interactWithNPC, getNPC, getNPCsByRegion, healPlayer } from './systems/npc-system.js';
import { NPC_TYPE_LABELS } from './systems/npc-system.js';
import { getRegion, getAllRegions, regionDangerLabel, discoverRegion, discoverLocation, isRegionDiscovered, getDiscoveryProgress } from './systems/region-system.js';
import { canEnterDungeon, startDungeon, completeDungeon, getDungeonStatus, getDungeon, getDungeonsByRegion } from './systems/dungeon-system.js';
import { getBoss, getBossesByRegion, recordBossContribution, distributeBossReward } from './systems/boss-system.js';
import { startEvent, completeEvent, claimEventReward, getActiveEvents } from './systems/event-system.js';
import { startInvasion, advanceInvasionStage, advanceWave, recordInvasionContribution, completeInvasion, distributeInvasionRewards, getInvasionState } from './systems/invasion-system.js';
import { getPortal, getPortalsByRegion, canEnterPortal, activatePortal, getPortalStatus } from './systems/portal-system.js';
import { canFastTravel, fastTravel, canReturnStone, returnStone, getFastTravelDestinations } from './systems/teleport-system.js';
import { getCosmetic, equipCosmetic, unequipCosmetic, grantCosmetic, getOwnedCosmetics, getEquippedCosmetics } from './systems/cosmetic-system.js';
import { getTitle, unlockTitles, setActiveTitle, getActiveTitle, TITLE_DEFINITIONS } from './systems/title-system.js';
import { updateAchievementProgress, claimAchievementReward, getAchievementSummary, getAchievementsByCategoryWithProgress } from './systems/achievement-system.js';
import { createParty, getPartyInfo, leaveParty } from './systems/party-system.js';
import { createGuild, validateGuildName, getGuildInfo, getGuildRole } from './systems/guild-system.js';
import { getItem, useItem, getItemTooltip, hasItemCount } from './systems/item-interaction.js';
import { createUIManager } from './systems/ui-manager.js';
import { flattenMainMenu, MAIN_MENU_TITLE } from './ui/main-menu.js';
import { buildHudData, getVisibleHudElements } from './ui/hud-manager.js';
import { addWantedPoints, isWanted, payFine, reduceWantedPoints, wantedNameForLevel } from './systems/wanted-system.js';
import { canClaimBounty, claimBounty, getBountyBoard } from './systems/bounty-system.js';
import { getActiveQuests, acceptQuest, claimQuestReward, updateQuestProgress } from './systems/quest-system.js';
import { addRaceToCollection, listRaces, setActiveRace } from './systems/race-collection.js';
import { activateProtection } from './systems/race-protection.js';
import { canEvolve, evolve } from './systems/race-evolution.js';
import { awaken, activateAwakening } from './systems/race-awakening.js';
import { validateRegistry } from './races/registry.js';
import { createDefaultPlayerData } from './core/defaults.js';
import { isAdmin, validateAdminAction, adminSetLevel, adminSetRace, adminSetRank, adminAddExp, adminGivePoints, adminResetStats, adminResetPlayer, adminSetWanted, adminSetRating, adminSetMastery, adminSetAwakening, adminSetRegion, adminAddItem } from './admin/admin-commands.js';
import { createAuditLog, formatLogEntry } from './admin/audit-log.js';
import { validateSecurity, checkRateLimit, sanitizePlayerId } from './core/security.js';

const events = createEventManager();
const uiManager = createUIManager();
const auditLog = createAuditLog();
const rateLimits = {};

function sendLines(player, lines) {
  for (const line of lines) {
    try {
      player.sendMessage(line);
    } catch (error) {
      logError('Failed to send message', { message: String(error?.message ?? error) });
    }
  }
}

function registerCommands(customCommandRegistry) {
  customCommandRegistry.registerCommand(
    {
      name: 'mpx:status',
      description: 'Show the MOMONPXL character status',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;

      const result = ensurePlayerData(player);
      if (!result.ok) {
        player.sendMessage('§c[MOMONPXL] Data pemain tidak siap. Hubungi admin.');
        logError('Player data unavailable', {
          playerId: player.id,
          reason: result.reason,
          errors: result.errors,
        });
        return CustomCommandStatus.Error;
      }

      sendLines(player, buildStatusLines(result.data));
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:races',
      description: 'List owned races',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const rows = listRaces(result.data).map((entry) => {
        const marker = entry.active ? '§a[AKTIF] ' : '';
        return `§7${marker}${entry.name} §8- §f${entry.rank} §7(Mastery ${entry.mastery})`;
      });
      sendLines(player, ['§8§lMOMONPXL §f§lRACE COLLECTION', ...rows]);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:race',
      description: 'Activate an owned race',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'raceId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const raceId = String(args.raceId).toLowerCase();
      const race = getRace(raceId);
      if (!race) {
        player.sendMessage(`§c[MOMONPXL] Ras "${raceId}" tidak dikenal.`);
        return CustomCommandStatus.Error;
      }
      const switchResult = setActiveRace(result.data, raceId);
      if (!switchResult.ok) {
        player.sendMessage(`§c[MOMONPXL] ${switchResult.error}`);
        return CustomCommandStatus.Error;
      }
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan data.');
        return CustomCommandStatus.Error;
      }
      player.sendMessage(`§a[MOMONPXL] Ras aktif: ${race.name}`);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:protect',
      description: 'Activate race protection',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const now = Date.now();
      const protection = activateProtection(result.data, now);
      if (!protection.ok) {
        player.sendMessage(`§c[MOMONPXL] ${protection.error}`);
        return CustomCommandStatus.Error;
      }
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan data.');
        return CustomCommandStatus.Error;
      }
      player.sendMessage('§a[MOMONPXL] Perlindungan ras aktif.');
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:evolve',
      description: 'Evolve an owned race to the next rank',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'raceId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const raceId = String(args.raceId).toLowerCase();
      const evolution = evolve(result.data, raceId);
      if (!evolution.ok) {
        player.sendMessage(`§c[MOMONPXL] ${evolution.reason}`);
        return CustomCommandStatus.Error;
      }
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan data.');
        return CustomCommandStatus.Error;
      }
      player.sendMessage(`§a[MOMONPXL] ${raceId} berevolusi: ${evolution.from} -> ${evolution.to}`);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:awaken',
      description: 'Awaken a race to the next stage',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'raceId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const raceId = String(args.raceId).toLowerCase();
      const awakening = awaken(result.data, raceId, true);
      if (!awakening.ok) {
        player.sendMessage(`§c[MOMONPXL] ${awakening.reason}`);
        return CustomCommandStatus.Error;
      }
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan data.');
        return CustomCommandStatus.Error;
      }
      player.sendMessage(`§a[MOMONPXL] ${raceId} awakened: ${awakening.from} -> ${awakening.to}`);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:skills',
      description: 'Show skills for the active race',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const raceId = result.data.race.active;
      if (!raceId) {
        player.sendMessage('§c[MOMONPXL] Tidak ada ras aktif.');
        return CustomCommandStatus.Error;
      }
      const skills = getSkills(raceId);
      if (!skills) {
        player.sendMessage('§c[MOMONPXL] Skill tidak tersedia.');
        return CustomCommandStatus.Error;
      }
      const lines = [`§8§lMOMONPXL §f§lSKILLS - ${getRace(raceId)?.name ?? raceId}`];
      lines.push(`§7Passive: §f${skills.passive.name}`);
      lines.push(`§7Active: §f${skills.active.name} §7(MP ${skills.active.mpCost}, Sta ${skills.active.staminaCost}, CD ${skills.active.cooldownMs / 1000}s)`);
      if (skills.ultimate) {
        lines.push(`§7Ultimate: §f${skills.ultimate.name} §7(MP ${skills.ultimate.mpCost}, CD ${skills.ultimate.cooldownMs / 1000}s)`);
      } else {
        lines.push('§7Ultimate: §8terkunci (Rank A)');
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:quest',
      description: 'Show active quests',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const active = getActiveQuests(result.data);
      if (active.length === 0) {
        player.sendMessage('§7[MOMONPXL] Tidak ada quest aktif. Gunakan /mpx quest accept <id>.');
        return CustomCommandStatus.Success;
      }
      const lines = ['§8§lMOMONPXL §f§lQUESTS'];
      for (const q of active) {
        const progress = q.progress.map((p, i) => `${p}/${q.progress.length > 0 ? '' : ''}`).join(', ');
        const status = q.completed ? '§a[SELESAI]' : '§7[PROGRES]';
        lines.push(`${status} §f${q.name} §7(${q.type})`);
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:wanted',
      description: 'Show your wanted status',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const b = result.data.bounty;
      const lines = ['§8§lMOMONPXL §f§lWANTED STATUS'];
      lines.push(`§7Level: §f${b.wantedLevel} (${wantedNameForLevel(b.wantedLevel)})`);
      lines.push(`§7Points: §f${b.wantedPoints}`);
      lines.push(`§7Bounty: §f${b.bountyValue} Gold`);
      lines.push(`§7Claims: §f${b.totalBountyClaims}`);
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:bounty',
      description: 'Show the bounty board',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const allPlayers = world.getAllPlayers();
      const entries = allPlayers.map((p) => {
        const r = ensurePlayerData(p);
        return { id: p.id, name: p.name, data: r.ok ? r.data : null };
      });
      const board = getBountyBoard(entries);
      if (board.length === 0) {
        player.sendMessage('§7[MOMONPXL] Tidak ada target wanted.');
        return CustomCommandStatus.Success;
      }
      const lines = ['§8§lMOMONPXL §f§lBOUNTY BOARD'];
      for (const entry of board.slice(0, 10)) {
        lines.push(`§c${entry.name} §7- ${entry.wantedName} §f(${entry.bounty} Gold)`);
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:arena',
      description: 'Show arena status and leaderboard',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const a = result.data.arena;
      const lines = ['§8§lMOMONPXL §f§lARENA'];
      lines.push(`§7Rank: §f${a.rank} §7Rating: §f${a.rating}`);
      lines.push(`§7Wins: §f${a.wins} §7Losses: §f${a.losses} §7Streak: §f${a.winStreak}`);
      lines.push(`§7Season: §f${a.season} §7Peak: §f${a.peakRating ?? a.rating} (${a.peakRank ?? a.rank})`);
      const reward = calculateArenaReward(true, a.rank);
      lines.push(`§7Win reward: §f${reward.gold} Gold, ${reward.pvpCoins} PvP Coins`);
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:world',
      description: 'List all world regions and danger',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const lines = ['§8§lMOMONPXL §f§lWORLD REGIONS'];
      for (const region of getAllRegions()) {
        const discovered = isRegionDiscovered(result.data, region.id);
        const marker = discovered ? '§a[DITEMUKAN] ' : '§7[TERKUNCI] ';
        const label = regionDangerLabel(region.danger);
        const lvl = `${region.recommendedLevel.min}-${region.recommendedLevel.max}`;
        lines.push(`${marker}§f${region.name} §7(${region.theme})`);
        lines.push(`   §7Bahaya: ${label}   §7Level: ${lvl}`);
      }
      const progress = getDiscoveryProgress(result.data);
      lines.push(`§7Progres: ${progress.regionsDiscovered}/${progress.regionsTotal} wilayah`);
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:map',
      description: 'Show discovery progress',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const progress = getDiscoveryProgress(result.data);
      const lines = ['§8§lMOMONPXL §f§lWORLD MAP', `§7Wilayah ditemukan: ${progress.regionsDiscovered}/${progress.regionsTotal}`, `§7Lokasi ditemukan: ${progress.locationsDiscovered}`];
      if (progress.discoveredRegions.length > 0) {
        lines.push(`§7Ditemukan: ${progress.discoveredRegions.join(', ')}`);
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:npc',
      description: 'Interact with an NPC',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'npcId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const npcId = String(args.npcId).toLowerCase();
      const npc = getNPC(npcId);
      if (!npc) {
        player.sendMessage(`§c[MOMONPXL] NPC "${npcId}" tidak ditemukan.`);
        return CustomCommandStatus.Error;
      }
      const now = Date.now();
      const interaction = interactWithNPC(npc, result.data, now);
      if (!interaction.ok) {
        if (interaction.reason === 'npc cooldown') {
          const minutes = Math.ceil(interaction.remainingMs / 60000);
          player.sendMessage(`§c[MOMONPXL] NPC masih dalam cooldown. Tunggu ${minutes} menit.`);
        } else {
          player.sendMessage(`§c[MOMONPXL] ${interaction.reason}`);
        }
        return CustomCommandStatus.Error;
      }
      const lines = [`§8§lMOMONPXL §f§lNPC - ${npc.name} §7(${NPC_TYPE_LABELS[npc.type]})`, `§7${npc.dialogue}`];
      if (interaction.choices.length > 0) {
        lines.push('§7Pilihan:');
        for (const choice of interaction.choices) {
          lines.push(`   - ${choice.label}`);
        }
      }
      // Heal if chosen via direct argument (for command simplicity)
      if (args._ && args._heal && npc.type === 'healer') {
        const heal = healPlayer(result.data);
        if (heal.ok) {
          lines.push(`§aDisembuhkan: +${heal.healedHp} HP, +${heal.healedMp} MP`);
        }
      }
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan interaksi.');
        return CustomCommandStatus.Error;
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:dungeon',
      description: 'List or enter a dungeon',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'dungeonId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const dungeonId = String(args.dungeonId).toLowerCase();
      const dungeon = getDungeon(dungeonId);
      if (!dungeon) {
        player.sendMessage(`§c[MOMONPXL] Dungeon "${dungeonId}" tidak ditemukan.`);
        return CustomCommandStatus.Error;
      }
      const now = Date.now();
      const status = getDungeonStatus(result.data, dungeonId, now);
      if (!status.ok) {
        player.sendMessage(`§c[MOMONPXL] ${status.reason}`);
        return CustomCommandStatus.Error;
      }
      const lines = ['§8§lMOMONPXL §f§lDUNGEON', `§f${dungeon.name} §7(${dungeon.type})`, `§7Level: ${dungeon.recommendedLevel.min}-${dungeon.recommendedLevel.max}`, `§7Bahaya: ${dungeon.difficulties.join(', ')}`, `§7Max anggota: ${dungeon.maxMembers}`];
      if (!status.canEnter) {
        lines.push(`§cCooldown: tersisa ${status.remainingMinutes} menit`);
      } else {
        const start = startDungeon(result.data, dungeonId, now);
        if (!start.ok) {
          player.sendMessage(`§c[MOMONPXL] ${start.reason}`);
          return CustomCommandStatus.Error;
        }
        lines.push(`§aInstance dimulai: ${start.instanceId}`);
      }
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan data dungeon.');
        return CustomCommandStatus.Error;
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:boss',
      description: 'Show boss info for a region',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const lines = ['§8§lMOMONPXL §f§lBOSSES'];
      for (const boss of getBossesByRegion(result.data.world?.discoveredRegions?.[0] ?? 'starter_village')) {
        lines.push(`§c${boss.name} §7(${boss.type}) HP:${boss.baseHp}`);
      }
      lines.push('§7Gunakan /mpx bosscontribute <bossId> <damage> untuk mencatat kontribusi.');
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:portal',
      description: 'List or use a portal',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'portalId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const portalId = String(args.portalId).toLowerCase();
      const portal = getPortal(portalId);
      if (!portal) {
        player.sendMessage(`§c[MOMONPXL] Portal "${portalId}" tidak ditemukan.`);
        return CustomCommandStatus.Error;
      }
      const now = Date.now();
      const status = getPortalStatus(result.data, portalId, now);
      if (!status.ok) {
        player.sendMessage(`§c[MOMONPXL] ${status.reason}`);
        return CustomCommandStatus.Error;
      }
      const lines = ['§8§lMOMONPXL §f§lPORTAL', `§f${portal.name} §7(${portal.type})`, `§7Tujuan: ${portal.toRegion}`];
      if (!status.canEnter) {
        lines.push(`§cCooldown: tersisa ${status.remainingMinutes} menit`);
      } else {
        const check = canEnterPortal(portal, result.data, now, result.data.materials ?? {});
        if (!check.ok) {
          player.sendMessage(`§c[MOMONPXL] ${check.reason}`);
          return CustomCommandStatus.Error;
        }
        const activated = activatePortal(result.data, portalId, now);
        if (!activated.ok) {
          player.sendMessage(`§c[MOMONPXL] ${activated.reason}`);
          return CustomCommandStatus.Error;
        }
        lines.push(`§aTerteleport ke ${portal.toRegion}`);
      }
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan data portal.');
        return CustomCommandStatus.Error;
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:teleport',
      description: 'Fast travel or return stone',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'type', type: CustomCommandParamType.String }],
      optionalParameters: [{ name: 'locationId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const type = String(args.type).toLowerCase();
      const now = Date.now();
      let teleportResult;

      if (type === 'return') {
        teleportResult = returnStone(result.data, now);
      } else if (type === 'fast') {
        const locationId = String(args.locationId ?? 'spawn_point');
        teleportResult = fastTravel(result.data, locationId, now);
      } else {
        player.sendMessage('§c[MOMONPXL] Tipe teleport: return atau fast <locationId>.');
        return CustomCommandStatus.Error;
      }

      if (!teleportResult.ok) {
        if (teleportResult.reason === 'teleport cooldown') {
          player.sendMessage(`§c[MOMONPXL] Cooldown teleport: tersisa ${teleportResult.remainingSeconds} detik.`);
        } else if (teleportResult.reason === 'location not discovered') {
          player.sendMessage(`§c[MOMONPXL] Lokasi belum ditemukan. Jelajahi terlebih dahulu.`);
        } else {
          player.sendMessage(`§c[MOMONPXL] ${teleportResult.reason}`);
        }
        return CustomCommandStatus.Error;
      }

      const lines = ['§8§lMOMONPXL §f§lTELEPORT', `§7Tujuan: ${teleportResult.destination.region ?? teleportResult.destination}`, `§7Tipe: ${teleportResult.type}`, `§7Cooldown tersisa: ${Math.ceil((teleportResult.cooldownUntil - now) / 1000)} detik`];
      sendLines(player, lines);

      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan data teleport.');
        return CustomCommandStatus.Error;
      }
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:iteminfo',
      description: 'Show item tooltip and info',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'itemId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const itemId = String(args.itemId).toLowerCase();
      const item = getItem(itemId);
      if (!item) {
        player.sendMessage(`§c[MOMONPXL] Item "${itemId}" tidak dikenal.`);
        return CustomCommandStatus.Error;
      }
      sendLines(player, getItemTooltip(item).split('\n'));
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:useitem',
      description: 'Use a special item',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'itemId', type: CustomCommandParamType.String }],
      optionalParameters: [{ name: 'bossId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const itemId = String(args.itemId).toLowerCase();
      const context = {};
      if (args.bossId) context.bossId = String(args.bossId);
      const now = Date.now();
      const useResult = useItem(result.data, itemId, now, context);
      if (!useResult.ok) {
        if (useResult.reason === 'item cooldown') {
          const minutes = Math.ceil(useResult.remainingMs / 60000);
          player.sendMessage(`§c[MOMONPXL] Item masih dalam cooldown. Tunggu ${minutes} menit.`);
        } else if (useResult.reason === 'insufficient item count') {
          player.sendMessage('§c[MOMONPXL] Item tidak cukup di inventory.');
        } else {
          player.sendMessage(`§c[MOMONPXL] ${useResult.reason}`);
        }
        return CustomCommandStatus.Error;
      }
      const lines = ['§8§lMOMONPXL §f§lITEM USED', `§7${useResult.item.name}`];
      if (useResult.consumed) lines.push('§7Item dikonsumsi.');
      if (useResult.action === 'return_to_town') lines.push('§aKembali ke spawn town.');
      if (useResult.action === 'reset_stats') {
        lines.push(`§aStat di-reset. Stat points dikembalikan: ${useResult.refundedStatPoints ?? 0}`);
      }
      if (useResult.action === 'activate_protection') lines.push('§aPerlindungan ras diaktifkan.');
      if (useResult.action === 'summon_boss') lines.push(`§aBoss dipanggil: ${useResult.summonBoss ?? '-'}`);
      sendLines(player, lines);
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan data item.');
        return CustomCommandStatus.Error;
      }
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:menu',
      description: 'Open the MOMONPXL main menu',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      if (!uiManager.canOpen(player.id)) {
        player.sendMessage('§c[MOMONPXL] UI sudah terbuka.');
        return CustomCommandStatus.Error;
      }
      uiManager.open(player.id, 'main_menu');
      const lines = [`§8§l${MAIN_MENU_TITLE}`, '§7WELCOME TO YOUR RPG WORLD', ''];
      const sections = flattenMainMenu();
      let currentSection = '';
      for (const item of sections) {
        if (item.section !== currentSection) {
          currentSection = item.section;
          lines.push(`§6§l${currentSection}`);
        }
        lines.push(`  §7- ${item.label}`);
      }
      sendLines(player, lines);
      uiManager.close(player.id);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:hud',
      description: 'Show HUD data',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const hudData = buildHudData(result.data, { now: Date.now() });
      const visible = getVisibleHudElements({ skillActive: false, bossNearby: false, awakeningActive: hudData.awakeningActive });
      const lines = ['§8§lMOMONPXL §f§lHUD DATA'];
      lines.push(`§7Level: §f${hudData.level} §7EXP: §f${hudData.exp}/${hudData.xpToNext}`);
      lines.push(`§7HP: §f${hudData.hp}/${hudData.maxHp} §7MP: §f${hudData.mp}/${hudData.maxMp} §7Sta: §f${hudData.stamina}/${hudData.maxStamina}`);
      lines.push(`§7Race: §f${hudData.activeRace ?? 'none'} §7Rank: §f${hudData.raceRank ?? '-'}`);
      lines.push(`§7Visible elements: §f${visible.map((e) => e.id).join(', ')}`);
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:party',
      description: 'Show party status or create a party',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const partyId = result.data.social.partyId;
      const lines = ['§8§lMOMONPXL §f§lPARTY'];
      if (!partyId) {
        lines.push('§7Tidak dalam party.');
        lines.push('§7Gunakan /mpx party create untuk membuat party.');
      } else {
        lines.push(`§7Party ID: §f${partyId}`);
        lines.push(`§7Anggota: §f${result.data.social.partyId ? 'aktif' : 'tidak aktif'}`);
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:guild',
      description: 'Show guild status',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const guildId = result.data.social.guildId;
      const lines = ['§8§lMOMONPXL §f§lGUILD'];
      if (!guildId) {
        lines.push('§7Tidak dalam guild.');
        lines.push('§7Gunakan /mpx guild create <nama> untuk membuat guild.');
      } else {
        lines.push(`§7Guild ID: §f${guildId}`);
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:event',
      description: 'Start or view events',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const active = getActiveEvents(result.data);
      const lines = ['§8§lMOMONPXL §f§lEVENTS'];
      if (active.length === 0) {
        lines.push('§7Tidak ada event aktif.');
      } else {
        for (const ev of active) {
          lines.push(`§a${ev.name} §7(${ev.type})`);
        }
      }
      lines.push('§7Gunakan /mpx event start <eventId> untuk memulai event.');
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:invasion',
      description: 'Start or view invasions',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'regionId', type: CustomCommandParamType.String }],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const regionId = String(args.regionId).toLowerCase();
      const now = Date.now();
      const state = getInvasionState(result.data, regionId);
      const lines = ['§8§lMOMONPXL §f§lINVASION'];
      if (!state) {
        const start = startInvasion(result.data, regionId, now);
        if (!start.ok) {
          player.sendMessage(`§c[MOMONPXL] ${start.reason}`);
          return CustomCommandStatus.Error;
        }
        lines.push(`§aInvasi dimulai di ${regionId}. Tahap: ${start.stage}`);
      } else {
        lines.push(`§7Tahap: ${state.stage}`);
        lines.push(`§7Gelombang: ${state.wave}/${state.totalWaves}`);
      }
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan data invasion.');
        return CustomCommandStatus.Error;
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:cosmetics',
      description: 'Show cosmetics',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const owned = getOwnedCosmetics(result.data);
      const equipped = getEquippedCosmetics(result.data);
      const lines = ['§8§lMOMONPXL §f§lCOSMETICS'];
      lines.push(`§7Dimiliki: §f${owned.length}`);
      if (Object.keys(equipped).length > 0) {
        lines.push('§7Terpasang:');
        for (const [type, id] of Object.entries(equipped)) {
          lines.push(`  §f${type}: ${id}`);
        }
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:titles',
      description: 'Show titles',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const newlyUnlocked = unlockTitles(result.data);
      const active = getActiveTitle(result.data);
      const lines = ['§8§lMOMONPXL §f§lTITLES'];
      lines.push(`§7Aktif: §f${active ?? 'tidak ada'}`);
      lines.push(`§7Terbuka: §f${result.data.titles.unlocked.length}/${TITLE_DEFINITIONS.length}`);
      if (newlyUnlocked.length > 0) {
        lines.push(`§aBaru terbuka: ${newlyUnlocked.join(', ')}`);
      }
      const write = writePlayerData(player, result.data);
      if (!write.ok) {
        player.sendMessage('§c[MOMONPXL] Gagal menyimpan title.');
        return CustomCommandStatus.Error;
      }
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:achievements',
      description: 'Show achievement summary',
      permissionLevel: CommandPermissionLevel.Player,
    },
    (origin) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const result = ensurePlayerData(player);
      if (!result.ok) return CustomCommandStatus.Error;
      const summary = getAchievementSummary(result.data);
      const lines = ['§8§lMOMONPXL §f§lACHIEVEMENTS'];
      lines.push(`§7Selesai: §f${summary.completed}/${summary.total}`);
      lines.push(`§7Diklaim: §f${summary.claimed}`);
      lines.push(`§7Poin: §f${summary.points}`);
      sendLines(player, lines);
      return CustomCommandStatus.Success;
    },
  );

  customCommandRegistry.registerCommand(
    {
      name: 'mpx:admin',
      description: 'Admin dashboard (requires admin ID)',
      permissionLevel: CommandPermissionLevel.Player,
      mandatoryParameters: [{ name: 'action', type: CustomCommandParamType.String }],
      optionalParameters: [
        { name: 'targetId', type: CustomCommandParamType.String },
        { name: 'value', type: CustomCommandParamType.String },
      ],
    },
    (origin, args) => {
      const player = origin.player;
      if (!player) return CustomCommandStatus.Error;
      const action = String(args.action).toLowerCase();
      const targetId = args.targetId ? sanitizePlayerId(String(args.targetId)) : player.id;
      const value = args.value ? String(args.value) : '';

      // Find target player data
      let targetData = null;
      if (targetId === player.id) {
        const result = ensurePlayerData(player);
        if (!result.ok) {
          player.sendMessage('§c[MOMONPXL] Data tidak siap.');
          return CustomCommandStatus.Error;
        }
        targetData = result.data;
      } else {
        // Admin must have target player online
        const targetPlayer = world.getAllPlayers().find((p) => p.id === targetId);
        if (!targetPlayer) {
          player.sendMessage('§c[MOMONPXL] Target tidak online.');
          return CustomCommandStatus.Error;
        }
        const tResult = ensurePlayerData(targetPlayer);
        if (!tResult.ok) {
          player.sendMessage('§c[MOMONPXL] Data target tidak siap.');
          return CustomCommandStatus.Error;
        }
        targetData = tResult.data;
      }

      const validation = validateAdminAction(player.id, action, config.adminPlayerIds);
      if (!validation.ok) {
        player.sendMessage(`§c[MOMONPXL] Akses ditolak: ${validation.reason}`);
        return CustomCommandStatus.Error;
      }

      let actionResult = { ok: false, reason: 'unknown action' };
      const now = Date.now();

      switch (action) {
        case 'setlevel':
          actionResult = adminSetLevel(targetData, parseInt(value, 10));
          break;
        case 'setrace':
          actionResult = adminSetRace(targetData, value.toLowerCase());
          break;
        case 'setrank':
          actionResult = adminSetRank(targetData, value.split(':')[0].toLowerCase(), value.split(':')[1]);
          break;
        case 'addexp':
          actionResult = adminAddExp(targetData, parseInt(value, 10));
          break;
        case 'givepoints':
          actionResult = adminGivePoints(targetData, parseInt(value, 10));
          break;
        case 'resetstats':
          actionResult = adminResetStats(targetData);
          break;
        case 'resetplayer':
          actionResult = adminResetPlayer(targetData);
          if (actionResult.ok && actionResult.reset) {
            // Replace data with default
            const defaultData = createDefaultPlayerData();
            Object.assign(targetData, defaultData);
          }
          break;
        case 'setwanted':
          actionResult = adminSetWanted(targetData, parseInt(value, 10));
          break;
        case 'setrating':
          actionResult = adminSetRating(targetData, parseInt(value, 10));
          break;
        case 'setmastery':
          actionResult = adminSetMastery(targetData, value.split(':')[0].toLowerCase(), parseInt(value.split(':')[1], 10));
          break;
        case 'setawakening':
          actionResult = adminSetAwakening(targetData, value.split(':')[0].toLowerCase(), value.split(':')[1]);
          break;
        case 'setregion':
          actionResult = adminSetRegion(targetData, value.toLowerCase());
          break;
        case 'additem':
          actionResult = adminAddItem(targetData, value.split(':')[0], parseInt(value.split(':')[1], 10));
          break;
        default:
          player.sendMessage(`§c[MOMONPXL] Aksi admin tidak dikenal: ${action}`);
          return CustomCommandStatus.Error;
      }

      if (!actionResult.ok) {
        player.sendMessage(`§c[MOMONPXL] Gagal: ${actionResult.reason}`);
        return CustomCommandStatus.Error;
      }

      // Audit log
      auditLog.log(player.id, action, targetId, { value, result: actionResult }, now);

      // Persist target data
      const targetPlayer = world.getAllPlayers().find((p) => p.id === targetId);
      if (targetPlayer) {
        const write = writePlayerData(targetPlayer, targetData);
        if (!write.ok) {
          player.sendMessage('§c[MOMONPXL] Gagal menyimpan data target.');
          return CustomCommandStatus.Error;
        }
      }

      player.sendMessage(`§a[MOMONPXL] Admin action "${action}" berhasil pada ${targetId}.`);
      return CustomCommandStatus.Success;
    },
  );
}

system.beforeEvents.startup.subscribe((event) => {
  const registry = event.customCommandRegistry;
  if (!registry) {
    logWarn('Custom command registry unavailable; /mpx status is disabled');
    return;
  }

  const check = validateRegistry();
  if (!check.ok) {
    logError('Race registry is invalid', { errors: check.errors });
  }

  registerCommands(registry);
  logInfo('MOMONPXL Phase 1 loaded', {
    schemaVersion: config.schemaVersion,
    races: check.ok ? 15 : 0,
    commands: ['mpx:status'],
  });
});

world.afterEvents.playerSpawn.subscribe(({ player }) => {
  try {
    const result = ensurePlayerData(player);
    if (!result.ok) {
      logError('Could not load player data on spawn', {
        playerId: player.id,
        reason: result.reason,
        errors: result.errors,
      });
      return;
    }
    if (result.created) logInfo('Created player data', { playerId: player.id });
    events.emit('player:data-ready', { playerId: player.id, data: result.data, created: result.created });
  } catch (error) {
    logError('Unhandled error in playerSpawn', {
      playerId: player.id,
      message: String(error?.message ?? error),
    });
  }
});

world.afterEvents.playerLeave.subscribe(({ player }) => {
  try {
    const result = savePlayerData(player);
    if (!result.ok) {
      logWarn('Could not save player data on leave', { playerId: player.id, reason: result.reason });
    }
  } catch (error) {
    logWarn('Error while saving on leave', {
      playerId: player.id,
      message: String(error?.message ?? error),
    });
  }
});

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const result = savePlayerData(player);
    if (!result.ok) {
      logWarn('Periodic save failed', { playerId: player.id, reason: result.reason });
    }
  }
}, config.saveIntervalTicks);
