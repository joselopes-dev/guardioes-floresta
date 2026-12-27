import {getChapterById} from './chapters';
import {LocationId, type HudSnapshot} from '../engine/types';
import {getRiverCenterX, getRiverHalfWidth} from '../world/mapData';
import {ZONE_REGIONS} from '../world/zoneRegistry';

export interface WorldPoint {
  x: number;
  y: number;
  label: string;
}

export interface ChapterTargetMarker {
  x: number;
  y: number;
  label: string;
  biomeId: LocationId;
  kind: 'interact' | 'biome' | 'rescue' | 'count';
}

/**
 * Coordinates of the Veterinary Camp supply depot (Estoque de Suprimentos).
 * Matches `CAMP_VET_STATIONS` entry `estoque` and `storage_area` in mapData.ts.
 */
export const CAMP_SUPPLY_DEPOT_COORD: WorldPoint = {
  x: 1090,
  y: 925,
  label: 'Estoque de Suprimentos (Base VET-01)',
};

/**
 * Verified world coordinates for all campaign/world interactables (no Phaser import).
 * Sourced directly from CAMP_STRUCTURES, generateWorldLayout() and MainWorldScene.ts.
 */
export const INTERACTABLE_COORDS: Record<string, WorldPoint> = {
  interact_vet_tent: {x: 1295, y: 865, label: 'Tenda Veterinária'},
  interact_tent_east: {x: 1525, y: 925, label: 'Barraca da Equipe'},
  interact_storage: {x: 1090, y: 895, label: 'Área de Armazenamento'},
  interact_field_desk: {x: 1135, y: 1015, label: 'Mesa de Campo'},
  interact_campfire: {x: 1385, y: 1110, label: 'Fogueira Protegida'},
  interact_sign_camp: {x: 1230, y: 1150, label: 'Placa do Acampamento'},
  interact_sign_north: {x: 1365, y: 665, label: 'Placa — Trilha Norte'},
  interact_sign_river: {x: 878, y: 1160, label: 'Placa — Rio Verdejante'},
  interact_sign_fork: {x: 1410, y: 1610, label: 'Encruzilhada Sul'},
  interact_sign_research: {x: 2990, y: 1170, label: 'Placa — Pesquisa'},
  interact_canoe: {x: 615, y: 1185, label: 'Canoa Guardiã I'},
  interact_river_water: {x: 622, y: 1090, label: 'Cais — Água do Rio'},
  interact_lagoon_dock: {x: 2420, y: 690, label: 'Mirante da Lagoa Amazônica'},
  interact_research_tarp: {x: 3180, y: 1030, label: 'Abrigo Abandonado'},
  interact_sensor_tower: {x: 3290, y: 1020, label: 'Torre de Monitoramento'},
  interact_preserve_marker: {x: 3180, y: 2110, label: 'Marco de Preservação'},
};

/**
 * Verified initial spawn coordinates for all 7 veterinary rescue missions,
 * matching ECOSYSTEM_SPAWNS in wildlifeManager.ts with zero Phaser runtime dependency.
 */
export const RESCUE_ANIMAL_COORDS: Record<string, WorldPoint> = {
  mission_capy_river_2: {
    x: Math.round(getRiverCenterX(1365) + getRiverHalfWidth(1365) + 120),
    y: 1365,
    label: 'Capivara ferida (Margem do Rio)',
  },
  mission_jaguar_cub_deep: {
    x: 2310,
    y: 1290,
    label: 'Filhote de Onça (Floresta Densa)',
  },
  mission_sloth_igapo_1: {
    x: 1090,
    y: 2300,
    label: 'Preguiça exausta (Igapó)',
  },
  mission_tapir_fire_1: {
    x: 2050,
    y: 2190,
    label: 'Anta afetada pela fumaça (Incêndio)',
  },
  mission_cub_fire_1: {
    x: 2230,
    y: 2280,
    label: 'Filhote com queimadura (Incêndio)',
  },
  mission_macaw_fire_1: {
    x: 2150,
    y: 2140,
    label: 'Arara-vermelha deslocada (Incêndio)',
  },
  mission_monkey_fire_1: {
    x: 1990,
    y: 2290,
    label: 'Macaco-prego aprisionado (Incêndio)',
  },
};

export function getBiomeCenter(id: LocationId): WorldPoint {
  const zone = ZONE_REGIONS.find((z) => z.id === id);
  return {
    x: zone?.x ?? 1320,
    y: zone?.y ?? 1000,
    label: id,
  };
}

/**
 * Resolves the active chapter's real world target position for HUD/Minimap navigation.
 */
export function resolveChapterTargetMarker(hud: HudSnapshot): ChapterTargetMarker | null {
  const chapter = getChapterById(hud.campaign.currentChapterId);
  if (!chapter) return null;
  if (hud.campaign.completedChapterIds.includes(15)) return null;

  const obj = chapter.mainObjective;
  if (obj.type === 'interact') {
    const pt = INTERACTABLE_COORDS[obj.target];
    if (pt) {
      return {
        x: pt.x,
        y: pt.y,
        label: pt.label,
        biomeId: chapter.locationId,
        kind: 'interact',
      };
    }
  }
  if (obj.type === 'vet_mission_completed') {
    const mission = hud.vetMissions.find((m) => m.id === obj.target);
    if (
      mission &&
      (mission.status === 'em_tratamento' ||
        mission.status === 'recuperacao' ||
        mission.status === 'transporte_necessario')
    ) {
      // Guide player back to the Veterinary Camp when recovering/transporting
      return {
        x: 1320,
        y: 1000,
        label: `Base VET-01 (${mission.title})`,
        biomeId: LocationId.VET_CAMP,
        kind: 'rescue',
      };
    }
    const pt = RESCUE_ANIMAL_COORDS[obj.target];
    if (pt) {
      return {
        x: pt.x,
        y: pt.y,
        label: pt.label,
        biomeId: chapter.locationId,
        kind: 'rescue',
      };
    }
  }
  if (obj.type === 'visit_biome') {
    const center = getBiomeCenter(obj.target as LocationId);
    return {
      x: center.x,
      y: center.y,
      label: obj.label,
      biomeId: obj.target as LocationId,
      kind: 'biome',
    };
  }
  if (obj.type === 'discovered_biomes_count') {
    const nextUndiscovered = ZONE_REGIONS.find(
      (z) => z.isPrimaryBiome && !hud.discoveredLocationIds.includes(z.id),
    );
    if (nextUndiscovered) {
      return {
        x: nextUndiscovered.x,
        y: nextUndiscovered.y,
        label: 'Próximo bioma inexplorado',
        biomeId: nextUndiscovered.id,
        kind: 'count',
      };
    }
  }
  const fallback = getBiomeCenter(chapter.locationId);
  return {
    x: fallback.x,
    y: fallback.y,
    label: obj.label,
    biomeId: chapter.locationId,
    kind: 'biome',
  };
}

/**
 * Returns a short Portuguese cardinal/intercardinal direction from (fx, fy) to (tx, ty).
 */
export function getCardinalDirectionLabel(
  fx: number,
  fy: number,
  tx: number,
  ty: number,
): string {
  const dx = tx - fx;
  const dy = ty - fy;
  const dist = Math.hypot(dx, dy);
  if (dist < 110) return 'No local';
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angle >= -22.5 && angle < 22.5) return 'Leste';
  if (angle >= 22.5 && angle < 67.5) return 'Sudeste';
  if (angle >= 67.5 && angle < 112.5) return 'Sul';
  if (angle >= 112.5 && angle < 157.5) return 'Sudoeste';
  if (angle >= -67.5 && angle < -22.5) return 'Nordeste';
  if (angle >= -112.5 && angle < -67.5) return 'Norte';
  if (angle >= -157.5 && angle < -112.5) return 'Noroeste';
  return 'Oeste';
}