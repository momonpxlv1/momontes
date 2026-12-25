/**
 * Main Menu Definition.
 *
 * The MOMONPXL SYSTEM main menu is the central navigation hub.
 * Each section maps to a UI page. The structure is defined here as data
 * so the UI layer can render it consistently.
 */

export const MAIN_MENU_SECTIONS = Object.freeze([
  {
    id: 'character',
    title: 'Character',
    items: [
      { id: 'status', label: 'Status', page: 'status' },
      { id: 'attributes', label: 'Attributes', page: 'stats' },
      { id: 'class', label: 'Class', page: 'character' },
      { id: 'title', label: 'Title', page: 'character' },
    ],
  },
  {
    id: 'race',
    title: 'Race',
    items: [
      { id: 'collection', label: 'Collection', page: 'race' },
      { id: 'active_race', label: 'Active Race', page: 'race' },
      { id: 'evolution', label: 'Evolution', page: 'evolution' },
      { id: 'awakening', label: 'Awakening', page: 'awakening' },
    ],
  },
  {
    id: 'combat',
    title: 'Combat',
    items: [
      { id: 'skills', label: 'Skills', page: 'skills' },
      { id: 'weapons', label: 'Weapons', page: 'inventory' },
      { id: 'equipment', label: 'Equipment', page: 'inventory' },
    ],
  },
  {
    id: 'world',
    title: 'World',
    items: [
      { id: 'world_map', label: 'World Map', page: 'world_map' },
      { id: 'discovery', label: 'Discovery', page: 'world_map' },
      { id: 'dungeon', label: 'Dungeon', page: 'dungeon' },
      { id: 'boss', label: 'Boss', page: 'dungeon' },
    ],
  },
  {
    id: 'activities',
    title: 'Activities',
    items: [
      { id: 'quest', label: 'Quest', page: 'quest' },
      { id: 'bounty', label: 'Bounty', page: 'bounty' },
      { id: 'arena', label: 'Arena', page: 'arena' },
      { id: 'event', label: 'Event', page: 'settings' },
    ],
  },
  {
    id: 'social',
    title: 'Social',
    items: [
      { id: 'party', label: 'Party', page: 'party' },
      { id: 'guild', label: 'Guild', page: 'guild' },
    ],
  },
  {
    id: 'inventory',
    title: 'Inventory',
    items: [
      { id: 'materials', label: 'Materials', page: 'inventory' },
      { id: 'special_items', label: 'Special Items', page: 'inventory' },
      { id: 'cosmetics', label: 'Cosmetics', page: 'inventory' },
    ],
  },
  {
    id: 'settings',
    title: 'Settings',
    items: [
      { id: 'settings', label: 'Settings', page: 'settings' },
    ],
  },
]);

export const MAIN_MENU_TITLE = 'MOMONPXL SYSTEM';
export const MAIN_MENU_SUBTITLE = 'WELCOME TO YOUR RPG WORLD';

/**
 * Flatten the main menu into a list of (section, item) pairs.
 * @returns {Array<{section: string, id: string, label: string, page: string}>}
 */
export function flattenMainMenu() {
  const result = [];
  for (const section of MAIN_MENU_SECTIONS) {
    for (const item of section.items) {
      result.push({ section: section.title, id: item.id, label: item.label, page: item.page });
    }
  }
  return result;
}

/**
 * Find a menu item by its id.
 * @param {string} itemId
 * @returns {{section: string, id: string, label: string, page: string} | null}
 */
export function findMenuItem(itemId) {
  return flattenMainMenu().find((entry) => entry.id === itemId) ?? null;
}
