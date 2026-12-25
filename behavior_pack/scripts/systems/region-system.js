/**
 * Region System.
 *
 * The world is divided into regions, each with a theme, recommended level,
 * danger tier, and discovery state. Server-authoritative code tracks which
 * regions and locations each player has discovered.
 */

export const REGIONS = Object.freeze([
  {
    id: 'starter_village',
    name: 'Starter Village',
    theme: 'Desa awal',
    recommendedLevel: { min: 1, max: 10 },
    danger: 'safe',
  },
  {
    id: 'emerald_forest',
    name: 'Emerald Forest',
    theme: 'Hutan elf',
    recommendedLevel: { min: 10, max: 20 },
    danger: 'low',
  },
  {
    id: 'infernal_wasteland',
    name: 'Infernal Wasteland',
    theme: 'Wilayah Demon',
    recommendedLevel: { min: 20, max: 35 },
    danger: 'medium',
  },
  {
    id: 'divine_sanctuary',
    name: 'Divine Sanctuary',
    theme: 'Wilayah Angel',
    recommendedLevel: { min: 30, max: 45 },
    danger: 'medium',
  },
  {
    id: 'bloodmoon_city',
    name: 'Bloodmoon City',
    theme: 'Kota Vampire',
    recommendedLevel: { min: 35, max: 50 },
    danger: 'high',
  },
  {
    id: 'dragon_highlands',
    name: 'Dragon Highlands',
    theme: 'Pegunungan Dragon',
    recommendedLevel: { min: 45, max: 60 },
    danger: 'high',
  },
  {
    id: 'abyssal_ocean',
    name: 'Abyssal Ocean',
    theme: 'Laut Mermaid',
    recommendedLevel: { min: 40, max: 60 },
    danger: 'medium',
  },
  {
    id: 'shadow_realm',
    name: 'Shadow Realm',
    theme: 'Dimensi Shadow',
    recommendedLevel: { min: 55, max: 70 },
    danger: 'extreme',
  },
  {
    id: 'ancient_ruins',
    name: 'Ancient Ruins',
    theme: 'Reruntuhan kuno',
    recommendedLevel: { min: 65, max: 85 },
    danger: 'extreme',
  },
  {
    id: 'celestial_realm',
    name: 'Celestial Realm',
    theme: 'Dunia akhir',
    recommendedLevel: { min: 85, max: 100 },
    danger: 'forbidden',
  },
]);

export const DANGER_TIERS = Object.freeze([
  'safe', 'low', 'medium', 'high', 'extreme', 'forbidden',
]);

export const DANGER_LABELS = Object.freeze({
  safe: 'Aman',
  low: 'Rendah',
  medium: 'Menengah',
  high: 'Tinggi',
  extreme: 'Ekstrem',
  forbidden: 'Terlarang',
});

export function getRegion(regionId) {
  return REGIONS.find((r) => r.id === regionId) ?? null;
}

export function getAllRegions() {
  return REGIONS;
}

export function regionDangerLabel(danger) {
  return DANGER_LABELS[danger] ?? 'Tidak diketahui';
}

/**
 * World Discovery tracking.
 * @param {object} data - player world data
 * @param {string} regionId
 * @returns {{ok, error?}}
 */
export function discoverRegion(data, regionId) {
  if (!getRegion(regionId)) return { ok: false, error: 'unknown region' };
  if (!data.world) data.world = { discoveredRegions: [], discoveredLocations: [] };
  if (!data.world.discoveredRegions) data.world.discoveredRegions = [];
  if (data.world.discoveredRegions.includes(regionId)) {
    return { ok: false, error: 'already discovered' };
  }
  data.world.discoveredRegions.push(regionId);
  return { ok: true };
}

export function discoverLocation(data, locationId) {
  if (!data.world) data.world = { discoveredRegions: [], discoveredLocations: [] };
  if (!data.world.discoveredLocations) data.world.discoveredLocations = [];
  if (data.world.discoveredLocations.includes(locationId)) {
    return { ok: false, error: 'already discovered' };
  }
  data.world.discoveredLocations.push(locationId);
  return { ok: true };
}

export function isRegionDiscovered(data, regionId) {
  return data?.world?.discoveredRegions?.includes(regionId) ?? false;
}

export function isLocationDiscovered(data, locationId) {
  return data?.world?.discoveredLocations?.includes(locationId) ?? false;
}

export function getDiscoveryProgress(data) {
  const regions = data?.world?.discoveredRegions ?? [];
  const locations = data?.world?.discoveredLocations ?? [];
  return {
    regionsDiscovered: regions.length,
    regionsTotal: REGIONS.length,
    locationsDiscovered: locations.length,
    discoveredRegions: regions,
    discoveredLocations: locations,
  };
}
