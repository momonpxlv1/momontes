# MOMONPXL RACE STEALER

A Fantasy Open World RPG Progression Add-on for Minecraft Bedrock Edition 1.26.x

## Status: RELEASE 1 - CORE RPG (Phase 1-20 Complete)

MOMONPXL RACE STEALER is a comprehensive RPG add-on with 15 races, evolution,
awakening, combat, quest, economy, bounty, arena, open world, dungeon, boss,
NPC, portal, item, UI, party, guild, event, cosmetic, title, achievement,
and multiplayer security systems.

## Features

### Race System
- 15 races: Human, Elf, Demon, Angel, Vampire, Dragon, Mermaid, Kitsune, Werewolf, Undead, Shadow, Celestial, Golem, Ghost, Oni
- 9 races with evolution (Rank E to A)
- Race Stealer via normal PvP (not Arena)
- Race Protection system
- Race Collection tracking

### Progression
- Player Level 1-100 (5 stat points per level)
- 6 attributes: STR, VIT, AGI, INT, DEX, LUK
- HP, MP, Stamina resources
- Race Mastery per race
- Race Awakening (4 stages: Dormant, Awakened, Enhanced, Transcendent)

### Combat
- 15 race weapons with 6 upgrade tiers
- Passive, Active, and Ultimate skills per race
- Damage calculation with stat scaling, crit, and reduction
- Cooldown and resource cost management

### Quest & Economy
- 8 quest types (Daily, Weekly, Race, Evolution, PvP, Exploration, Boss, Awakening)
- 19 materials with 7 rarity tiers
- 6 currencies (Gold, PvP Coins, Guild Coins, Dungeon Tokens, Event Coins, Ancient Coins)
- Transaction validation and anti-duplication

### Bounty & Wanted
- 6 wanted levels (Innocent to Most Wanted)
- Bounty board and bounty hunting
- Anti-farming measures

### PvP Arena
- 8 arena ranks (Bronze to Mythic)
- ELO rating system
- Season reset with rewards
- Matchmaking and disconnect handling

### Open World
- 10 regions with themes and danger tiers
- World discovery tracking
- Portal system (13 portals)
- Fast travel and return stone

### Dungeon & Boss
- 8 dungeons with 6 difficulty tiers
- 6 bosses with phases and mechanics
- World boss contribution tracking
- Reward distribution by contribution

### NPC System
- 14 NPC types
- Dialogue trees and interaction choices
- Shop items and quest givers
- Cooldowns per NPC

### Item System
- 16 special items with unique identifiers
- Server-side usage validation
- Cooldowns and consumption rules

### UI & HUD
- Main menu with 8 sections
- UI manager with navigation stack
- HUD data model (HP/MP/Stamina/EXP/Level/Race/Skill Cooldown/Boss HP/Awakening)
- 10+ interactive commands

### Party & Guild
- Party system (4 max members, roles, XP sharing)
- Guild system (10 levels, bank, officers, leaderboard)

### Event System
- 8 event types
- Monster invasion with wave progression
- Contribution tracking and rewards

### Cosmetics & Achievements
- 18 cosmetics across 9 types
- 12 titles with unlock requirements
- 20 achievements across 10 categories

### Multiplayer Security
- Server-authoritative validation
- Rate limiting
- Anti-exploit measures
- Admin system with 15 commands
- Audit logging

## Development

```bash
npm test        # run all tests (27 test files)
npm run check   # syntax-check all scripts
```

## Loading in Bedrock

1. Copy `behavior_pack/` and `resource_pack/` into your world's `behavior_packs` / `resource_packs` directories.
2. Enable the packs and the Beta APIs experiment in world settings.
3. Commands available in chat: `/mpx status`, `/mpx menu`, `/mpx races`, `/mpx skills`, etc.

## Project Structure

```
behavior_pack/
  manifest.json
  pack_icon.png
  scripts/
    main.js          # Entry point
    config.js        # Configuration
    core/            # Database, schema, migration, validation, security, optimization
    races/           # Race registry (15 races)
    systems/         # All RPG systems (30+ modules)
    items/           # Item registry
    ui/              # UI definitions
    admin/           # Admin commands and audit log
  functions/         # MCFunction files (future)
  items/             # Item JSON definitions (future)
  entities/          # Entity definitions (future)

resource_pack/
  manifest.json
  pack_icon.png
  textures/          # Item textures (future)
  ui/                # Custom HUD JSON (future)
  texts/             # Language files (future)

test/                # 27 test files, 160+ tests
tools/               # Test runner and syntax checker
docs/                # Documentation (future)
```

## Commands

| Command | Description |
|---------|-------------|
| `/mpx status` | Character status |
| `/mpx menu` | Main menu |
| `/mpx races` | Race collection |
| `/mpx race <id>` | Activate race |
| `/mpx skills` | Show skills |
| `/mpx evolve <id>` | Evolve race |
| `/mpx awaken <id>` | Awaken race |
| `/mpx protect` | Activate protection |
| `/mpx quest` | Active quests |
| `/mpx wanted` | Wanted status |
| `/mpx bounty` | Bounty board |
| `/mpx arena` | Arena status |
| `/mpx world` | World regions |
| `/mpx map` | Discovery progress |
| `/mpx npc <id>` | Interact with NPC |
| `/mpx dungeon <id>` | Enter dungeon |
| `/mpx boss` | Boss info |
| `/mpx portal <id>` | Use portal |
| `/mpx teleport <type>` | Fast travel / return |
| `/mpx useitem <id>` | Use special item |
| `/mpx iteminfo <id>` | Item tooltip |
| `/mpx cosmetics` | Cosmetics |
| `/mpx titles` | Titles |
| `/mpx achievements` | Achievements |
| `/mpx admin <action>` | Admin commands |

## Known Limitations (Release 1)

- UI uses text-based commands; full Action/Modal/Message Forms integration requires @minecraft/server-ui in main.js (planned for Release 2).
- Custom HUD JSON (resource_pack/ui/custom_hud.json) is not yet included.
- Item textures, entity models, and particle effects are not yet included.
- Multiplayer testing has been unit-tested but not tested on a live Bedrock server.
- Balance values (EXP curves, damage formulas, cooldowns) are initial designs and need playtesting.

## License

MOMONPXL RACE STEALER - All rights reserved.
