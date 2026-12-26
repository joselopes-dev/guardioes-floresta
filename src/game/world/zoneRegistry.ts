import {LocationId, type LocationInfo} from '../engine/types';

export interface ZonePolygonBounds {
  id: LocationId;
  x: number;
  y: number;
  radius: number;
  priority: number;
  /** True for the 10 primary biomes shown on the minimap & discovery counter */
  isPrimaryBiome?: boolean;
  markerColor?: string;
}

export const LOCATION_CATALOG: Record<LocationId, LocationInfo> = {
  [LocationId.VET_CAMP]: {
    id: LocationId.VET_CAMP,
    name: 'Acampamento Veterinário',
    regionLabel: 'Base Principal · Setor 01',
    description: 'Posto avançado de triagem, suprimentos médicos e coordenação de resgates.',
  },
  [LocationId.DEEP_FOREST]: {
    id: LocationId.DEEP_FOREST,
    name: 'Floresta Densa',
    regionLabel: 'Setor 02 · Dossel Fechado',
    description: 'Árvores gigantes, raízes sapopemas, cipós e sub-bosque úmido.',
  },
  [LocationId.RIVER_BANK]: {
    id: LocationId.RIVER_BANK,
    name: 'Margem do Rio',
    regionLabel: 'Setor 03 · Rio Verdejante',
    description: 'Praias naturais de areia, seixos, barrancos e vegetação aquática.',
  },
  [LocationId.AMAZON_LAGOON]: {
    id: LocationId.AMAZON_LAGOON,
    name: 'Lagoa Amazônica',
    regionLabel: 'Setor 04 · Águas Calmas',
    description: 'Espelho d’água cercado por vitórias-régias, juncos e áreas alagadas.',
  },
  [LocationId.FOREST_TRAILS]: {
    id: LocationId.FOREST_TRAILS,
    name: 'Trilhas da Mata',
    regionLabel: 'Setor 05 · Conexões',
    description: 'Caminhos estreitos e clareiras interligando todas as regiões do setor.',
  },
  [LocationId.IGAPO_SWAMP]: {
    id: LocationId.IGAPO_SWAMP,
    name: 'Região de Igapó',
    regionLabel: 'Setor 06 · Mata Alagada',
    description: 'Floresta parcialmente inundada com lama fértil, palmeiras buriti e passarelas.',
  },
  [LocationId.WATERFALL_AREA]: {
    id: LocationId.WATERFALL_AREA,
    name: 'Área de Cachoeira',
    regionLabel: 'Setor 07 · Nascente Norte',
    description: 'Queda d’água sobre rochas musgosas, névoa constante e correnteza forte.',
  },
  [LocationId.RESEARCH_CLEARING]: {
    id: LocationId.RESEARCH_CLEARING,
    name: 'Clareira de Pesquisa',
    regionLabel: 'Setor 08 · Posto Abandonado',
    description: 'Antigo acampamento científico com equipamentos e estruturas desativadas.',
  },
  [LocationId.PRESERVATION_AREA]: {
    id: LocationId.PRESERVATION_AREA,
    name: 'Área de Preservação',
    regionLabel: 'Setor 09 · Santuário',
    description: 'Região protegida e silenciosa reservada para futuras missões de soltura.',
  },
  [LocationId.FIRE_ZONE]: {
    id: LocationId.FIRE_ZONE,
    name: 'Zona de Incêndio',
    regionLabel: 'Setor 10 · Área Afetada',
    description: 'Trecho parcialmente devastado com solo de cinzas e fumaça residual (Etapa 8).',
  },
  // Secondary sub-landmarks kept for backwards compatibility with Etapa 1/2 saves
  [LocationId.RIVER_PIER]: {
    id: LocationId.RIVER_PIER,
    name: 'Cais do Rio Verdejante',
    regionLabel: 'Margem do Rio · Ancoradouro',
    description: 'Ancoradouro de madeira com canoa de expedição.',
  },
  [LocationId.NORTH_CLEARING]: {
    id: LocationId.NORTH_CLEARING,
    name: 'Clareira da Sumaúma',
    regionLabel: 'Trilhas da Mata · Norte',
    description: 'Abertura natural iluminada por raios de sol e cercada de samambaias.',
  },
  [LocationId.SOUTH_TRAIL]: {
    id: LocationId.SOUTH_TRAIL,
    name: 'Trilha Sul',
    regionLabel: 'Trilhas da Mata · Sul',
    description: 'Caminho batido rumo ao igapó e à zona de incêndio.',
  },
  [LocationId.EAST_CANOPY]: {
    id: LocationId.EAST_CANOPY,
    name: 'Dossel das Castanheiras',
    regionLabel: 'Floresta Densa · Leste',
    description: 'Corredor sombreado com raízes expostas e troncos caídos.',
  },
};

export const PRIMARY_BIOMES: LocationId[] = [
  LocationId.VET_CAMP,
  LocationId.DEEP_FOREST,
  LocationId.RIVER_BANK,
  LocationId.AMAZON_LAGOON,
  LocationId.FOREST_TRAILS,
  LocationId.IGAPO_SWAMP,
  LocationId.WATERFALL_AREA,
  LocationId.RESEARCH_CLEARING,
  LocationId.PRESERVATION_AREA,
  LocationId.FIRE_ZONE,
];

export const ZONE_REGIONS: ZonePolygonBounds[] = [
  {id: LocationId.VET_CAMP, x: 1320, y: 1000, radius: 370, priority: 5, isPrimaryBiome: true, markerColor: '#dfbc6d'},
  {id: LocationId.WATERFALL_AREA, x: 960, y: 340, radius: 380, priority: 4, isPrimaryBiome: true, markerColor: '#67c8e0'},
  {id: LocationId.AMAZON_LAGOON, x: 2420, y: 560, radius: 440, priority: 4, isPrimaryBiome: true, markerColor: '#48b8c9'},
  {id: LocationId.RESEARCH_CLEARING, x: 3180, y: 1120, radius: 380, priority: 4, isPrimaryBiome: true, markerColor: '#d49a6a'},
  {id: LocationId.PRESERVATION_AREA, x: 3180, y: 2140, radius: 440, priority: 4, isPrimaryBiome: true, markerColor: '#56d18a'},
  {id: LocationId.FIRE_ZONE, x: 2120, y: 2240, radius: 430, priority: 4, isPrimaryBiome: true, markerColor: '#e06c4b'},
  {id: LocationId.IGAPO_SWAMP, x: 1040, y: 2180, radius: 460, priority: 4, isPrimaryBiome: true, markerColor: '#5d9e8e'},
  {id: LocationId.RIVER_BANK, x: 820, y: 1120, radius: 420, priority: 3, isPrimaryBiome: true, markerColor: '#5ab4cc'},
  {id: LocationId.FOREST_TRAILS, x: 1680, y: 1480, radius: 360, priority: 2, isPrimaryBiome: true, markerColor: '#c9a66b'},
  {id: LocationId.DEEP_FOREST, x: 2200, y: 1220, radius: 480, priority: 1, isPrimaryBiome: true, markerColor: '#368a50'},
  // Sub-landmarks preserved for existing saves
  {id: LocationId.RIVER_PIER, x: 740, y: 1090, radius: 130, priority: 6},
  {id: LocationId.NORTH_CLEARING, x: 1480, y: 470, radius: 210, priority: 3},
];

export function resolveLocationAt(x: number, y: number): LocationInfo {
  let best: ZonePolygonBounds | null = null;
  for (const zone of ZONE_REGIONS) {
    const dist = Math.hypot(x - zone.x, y - zone.y);
    if (dist <= zone.radius) {
      if (!best || zone.priority > best.priority) {
        best = zone;
      }
    }
  }
  return LOCATION_CATALOG[best?.id ?? LocationId.DEEP_FOREST];
}
