import {WORLD_CONFIG} from '../engine/constants';
import type {InteractionPrompt} from '../engine/types';
import {createSeededRandom} from '../rendering/noise';

/**
 * Deterministic world data for Etapa 3 (3840 × 2880 seamless Amazon sector).
 * Preserves Etapa 1/2 Veterinary Camp & Pier coordinates intact while adding
 * 10 connected biomes: Camp, Dense Forest, Riverbank, Amazon Lagoon,
 * Forest Trails, Igapó Flooded Forest, Waterfall, Research Clearing,
 * Preservation Sanctuary, and Fire Zone (ready for Etapa 8).
 */

export interface TreePlacement {
  id: string;
  kind:
    | 'sumauma'
    | 'castanheira'
    | 'palm'
    | 'buriti'
    | 'tree_charred'
    | 'bush'
    | 'fern'
    | 'bromeliad'
    | 'cipo'
    | 'reed';
  x: number;
  y: number;
  scale: number;
  tint: number;
  hasCollider: boolean;
  colliderRadius?: number;
  colliderOffsetY?: number;
  swayPhase: number;
  flipX: boolean;
}

export interface PropPlacement {
  id: string;
  kind:
    | 'rock_large'
    | 'rock_small'
    | 'rock_wet'
    | 'log_fallen'
    | 'stump'
    | 'stump_charred'
    | 'lilypad_giant'
    | 'lilypad_flower'
    | 'puddle'
    | 'research_ruin'
    | 'preserve_marker';
  x: number;
  y: number;
  scale: number;
  rotation: number;
  hasCollider: boolean;
  colliderWidth?: number;
  colliderHeight?: number;
  colliderOffsetY?: number;
  interaction?: CampStructure['interaction'];
}

export interface BridgePlacement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angleDeg?: number;
}

export interface CampStructure {
  id: string;
  kind:
    | 'vet_tent'
    | 'explorer_tent_a'
    | 'explorer_tent_b'
    | 'storage_tarp'
    | 'field_desk'
    | 'supply_crates'
    | 'solar_panel'
    | 'lantern_post'
    | 'signpost'
    | 'campfire_ring'
    | 'canoe';
  x: number;
  y: number;
  label?: string;
  signText?: string;
  collider?: {width: number; height: number; offsetX?: number; offsetY?: number};
  interaction?: {
    id: string;
    label: string;
    actionHint: string;
    category: InteractionPrompt['category'];
    feedbackTitle: string;
    feedbackMessage: string;
  };
}

/** Smooth winding centerline of the Rio Verdejante running full height (0..2880) */
export function getRiverCenterX(y: number): number {
  const t = y / WORLD_CONFIG.HEIGHT;
  return 410 + Math.sin(t * Math.PI * 2.8 - 0.55) * 145 + Math.cos(t * Math.PI * 5.2) * 38;
}

/** Half-width of the river channel at world Y */
export function getRiverHalfWidth(y: number): number {
  const t = y / WORLD_CONFIG.HEIGHT;
  const waterfallWiden = Math.max(0, 1 - y / 520) * 65;
  return 205 + waterfallWiden + Math.sin(t * Math.PI * 3.8 + 0.8) * 28;
}

export function getDistanceEastOfRiverBank(x: number, y: number): number {
  return x - (getRiverCenterX(y) + getRiverHalfWidth(y));
}

/** Major biome feature centers */
export const LAGOON_ELLIPSE = {x: 2420, y: 540, rx: 315, ry: 205};
export const IGAPO_POOL = {x: 1020, y: 2190, rx: 340, ry: 210};
export const WATERFALL_POOL = {x: 560, y: 265, rx: 225, ry: 120};
export const FIRE_ZONE_AREA = {x: 2120, y: 2240, rx: 370, ry: 270};
export const RESEARCH_AREA = {x: 3180, y: 1120, rx: 260, ry: 200};
export const PRESERVATION_AREA = {x: 3180, y: 2140, rx: 320, ry: 240};

export function isInsideEllipse(
  x: number,
  y: number,
  el: {x: number; y: number; rx: number; ry: number},
  pad = 0,
): boolean {
  const nx = (x - el.x) / (el.rx + pad);
  const ny = (y - el.y) / (el.ry + pad);
  return nx * nx + ny * ny <= 1;
}

/** Pier (preserved exactly from Etapa 1/2!) */
export const PIER_RECT = {
  x: 690,
  y: 1090,
  width: 220,
  height: 78,
};

/** Walkable wooden bridges & boardwalks spanning wet zones */
export const WOODEN_BRIDGES: BridgePlacement[] = [
  // Boardwalk crossing the flooded Igapó from East to South-West bank
  {id: 'bridge_igapo_main', x: 1040, y: 2140, width: 420, height: 74, angleDeg: 0},
  // Viewing deck extending over the Amazon Lagoon
  {id: 'bridge_lagoon_dock', x: 2420, y: 745, width: 84, height: 155, angleDeg: 0},
  // Scenic creek footbridge entering Preservation Sanctuary
  {id: 'bridge_preserve_entry', x: 2860, y: 2140, width: 150, height: 72, angleDeg: 0},
];

export function isPointOnPier(x: number, y: number): boolean {
  return (
    x >= PIER_RECT.x - PIER_RECT.width / 2 - 12 &&
    x <= PIER_RECT.x + PIER_RECT.width / 2 + 12 &&
    y >= PIER_RECT.y - PIER_RECT.height / 2 - 6 &&
    y <= PIER_RECT.y + PIER_RECT.height / 2 + 6
  );
}

export function isPointOnAnyBridge(x: number, y: number): boolean {
  if (isPointOnPier(x, y)) return true;
  return WOODEN_BRIDGES.some(
    (b) =>
      x >= b.x - b.width / 2 - 8 &&
      x <= b.x + b.width / 2 + 8 &&
      y >= b.y - b.height / 2 - 8 &&
      y <= b.y + b.height / 2 + 8,
  );
}

export function isPointInDeepWater(x: number, y: number): boolean {
  if (isPointOnAnyBridge(x, y)) return false;
  if (getDistanceEastOfRiverBank(x, y) < 8) return true;
  if (isInsideEllipse(x, y, LAGOON_ELLIPSE, -26)) return true;
  if (isInsideEllipse(x, y, WATERFALL_POOL, -24)) return true;
  return false;
}

export function isPointNearRiver(x: number, y: number): boolean {
  if (getDistanceEastOfRiverBank(x, y) < 190) return true;
  if (isInsideEllipse(x, y, LAGOON_ELLIPSE, 120)) return true;
  if (isInsideEllipse(x, y, IGAPO_POOL, 80)) return true;
  return false;
}

export const CAMP_CLEARINGS = [
  {x: 1320, y: 1000, rx: 370, ry: 270}, // 1. Vet camp (preserved!)
  {x: 1480, y: 450, rx: 220, ry: 155}, // North Sumaúma clearing
  {x: 1960, y: 980, rx: 195, ry: 150}, // Dense forest trail clearing
  {x: 1310, y: 1560, rx: 165, ry: 175}, // South trail crossroads
  {x: RESEARCH_AREA.x, y: RESEARCH_AREA.y, rx: 260, ry: 200}, // 8. Research clearing
  {x: PRESERVATION_AREA.x, y: PRESERVATION_AREA.y, rx: 300, ry: 225}, // 9. Preservation sanctuary
  {x: FIRE_ZONE_AREA.x, y: FIRE_ZONE_AREA.y, rx: 340, ry: 245}, // 10. Fire zone
];

/** Connected dirt trails linking all 10 biomes seamlessly */
export const TRAIL_PATHS: Array<Array<{x: number; y: number}>> = [
  // Camp → Pier (Riverbank)
  [
    {x: 1290, y: 1055},
    {x: 1120, y: 1080},
    {x: 960, y: 1090},
    {x: 800, y: 1090},
  ],
  // Camp → North Clearing → Waterfall overlook
  [
    {x: 1295, y: 980},
    {x: 1330, y: 780},
    {x: 1450, y: 480},
    {x: 1180, y: 430},
    {x: 870, y: 380},
  ],
  // North Clearing → Amazon Lagoon deck
  [
    {x: 1480, y: 470},
    {x: 1850, y: 560},
    {x: 2180, y: 720},
    {x: 2420, y: 800},
  ],
  // Camp → Dense Forest → Research Clearing
  [
    {x: 1370, y: 1040},
    {x: 1660, y: 1020},
    {x: 1960, y: 980},
    {x: 2460, y: 1060},
    {x: 2890, y: 1110},
    {x: 3180, y: 1120},
  ],
  // Camp → South Crossroads → Fire Zone → Preservation Sanctuary
  [
    {x: 1290, y: 1090},
    {x: 1315, y: 1340},
    {x: 1340, y: 1580},
    {x: 1640, y: 1820},
    {x: 1940, y: 2100},
    {x: 2140, y: 2210},
    {x: 2560, y: 2180},
    {x: 2860, y: 2140},
    {x: 3180, y: 2140},
  ],
  // South Crossroads → Igapó Boardwalk
  [
    {x: 1340, y: 1580},
    {x: 1330, y: 1840},
    {x: 1270, y: 2120},
    {x: 1040, y: 2140},
  ],
  // Research Clearing ↔ Preservation Sanctuary (East Loop)
  [
    {x: 3180, y: 1180},
    {x: 3250, y: 1540},
    {x: 3210, y: 1880},
    {x: 3180, y: 2120},
  ],
  // Lagoon → Research Clearing (NE link)
  [
    {x: 2480, y: 800},
    {x: 2820, y: 920},
    {x: 3140, y: 1080},
  ],
];

export function distanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function getDistanceToAnyTrail(x: number, y: number): number {
  let minDist = Infinity;
  for (const path of TRAIL_PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const d = distanceToSegment(x, y, path[i].x, path[i].y, path[i + 1].x, path[i + 1].y);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

export function isInsideClearing(x: number, y: number, pad = 0): boolean {
  return CAMP_CLEARINGS.some((c) => isInsideEllipse(x, y, c, pad));
}

export const CAMP_STRUCTURES: CampStructure[] = [
  {
    id: 'vet_tent_main',
    kind: 'vet_tent',
    x: 1295,
    y: 865,
    collider: {width: 228, height: 96, offsetY: 16},
    interaction: {
      id: 'interact_vet_tent',
      label: 'Tenda Veterinária',
      actionHint: 'Inspecionar posto de atendimento',
      category: 'camp',
      feedbackTitle: 'Tenda de Atendimento',
      feedbackMessage:
        'Mesa de triagem pronta com estetoscópio e espaço de recuperação. Retire gazes, ataduras, curativos, antisséptico, água potável e equipamentos de transporte na Área de Armazenamento (ou tecla V → Centro Vet.).',
    },
  },
  {
    id: 'explorer_tent_east',
    kind: 'explorer_tent_a',
    x: 1525,
    y: 925,
    collider: {width: 112, height: 62, offsetY: 10},
    interaction: {
      id: 'interact_tent_east',
      label: 'Barraca da Equipe',
      actionHint: 'Examinar barraca de expedição',
      category: 'camp',
      feedbackTitle: 'Barraca de Expedição',
      feedbackMessage:
        'Abrigo impermeável com mosquiteiro e rádio portátil carregando.',
    },
  },
  {
    id: 'explorer_tent_south',
    kind: 'explorer_tent_b',
    x: 1515,
    y: 1125,
    collider: {width: 106, height: 58, offsetY: 10},
  },
  {
    id: 'storage_area',
    kind: 'storage_tarp',
    x: 1090,
    y: 895,
    collider: {width: 146, height: 74, offsetY: 12},
    interaction: {
      id: 'interact_storage',
      label: 'Área de Armazenamento',
      actionHint: 'Verificar caixas e suprimentos',
      category: 'storage',
      feedbackTitle: 'Depósito de Suprimentos',
      feedbackMessage:
        'Estoque de Suprimentos aberto! Retire gazes, ataduras, curativos, antisséptico, água potável, caixas de transporte e macas veterinárias conforme a necessidade.',
    },
  },
  {
    id: 'field_desk_main',
    kind: 'field_desk',
    x: 1135,
    y: 1015,
    collider: {width: 78, height: 34, offsetY: 8},
    interaction: {
      id: 'interact_field_desk',
      label: 'Mesa de Campo',
      actionHint: 'Consultar mapas e rádio',
      category: 'equipment',
      feedbackTitle: 'Estação de Comunicação',
      feedbackMessage:
        'Mapa atualizado com as 10 regiões conectadas: Cachoeira ao norte, Lagoa a nordeste, Pesquisa a leste, Preservação a sudeste, Zona de Incêndio e Igapó ao sul.',
    },
  },
  {
    id: 'supply_crates_ne',
    kind: 'supply_crates',
    x: 1445,
    y: 880,
    collider: {width: 68, height: 42, offsetY: 8},
  },
  {
    id: 'solar_station',
    kind: 'solar_panel',
    x: 1030,
    y: 960,
    collider: {width: 64, height: 40, offsetY: 12},
  },
  {
    id: 'campfire_center',
    kind: 'campfire_ring',
    x: 1385,
    y: 1110,
    collider: {width: 48, height: 30, offsetY: 4},
    interaction: {
      id: 'interact_campfire',
      label: 'Fogueira Protegida',
      actionHint: 'Verificar cinzas e braseiro',
      category: 'camp',
      feedbackTitle: 'Área de Convivência',
      feedbackMessage:
        'Pedras dispostas corretamente contêm as brasas para evitar risco de incêndio florestal.',
    },
  },
  {id: 'lantern_west', kind: 'lantern_post', x: 1185, y: 945, collider: {width: 18, height: 18, offsetY: 22}},
  {id: 'lantern_east', kind: 'lantern_post', x: 1405, y: 945, collider: {width: 18, height: 18, offsetY: 22}},
  {id: 'lantern_pier', kind: 'lantern_post', x: 805, y: 1042, collider: {width: 16, height: 16, offsetY: 22}},
  {
    id: 'lantern_preserve',
    kind: 'lantern_post',
    x: 3020,
    y: 2070,
    collider: {width: 16, height: 16, offsetY: 22},
  },
  {
    id: 'sign_camp',
    kind: 'signpost',
    x: 1230,
    y: 1150,
    signText: 'BASE VET-01',
    collider: {width: 24, height: 16, offsetY: 18},
    interaction: {
      id: 'interact_sign_camp',
      label: 'Placa de Sinalização',
      actionHint: 'Ler direções das 10 regiões',
      category: 'sign',
      feedbackTitle: 'Placa do Acampamento',
      feedbackMessage:
        'Norte: Cachoeira · Nordeste: Lagoa Amazônica · Leste: Floresta Densa e Pesquisa · Sul: Igapó e Zona de Incêndio.',
    },
  },
  {
    id: 'sign_north',
    kind: 'signpost',
    x: 1365,
    y: 665,
    signText: 'CACHOEIRA',
    collider: {width: 24, height: 16, offsetY: 18},
    interaction: {
      id: 'interact_sign_north',
      label: 'Placa — Trilha Norte',
      actionHint: 'Ler aviso da nascente',
      category: 'sign',
      feedbackTitle: 'Rumo à Cachoeira',
      feedbackMessage:
        'Caminho úmido entre rochas musgosas até a Área de Cachoeira e acesso leste para a Lagoa Amazônica.',
    },
  },
  {
    id: 'sign_river',
    kind: 'signpost',
    x: 878,
    y: 1160,
    signText: 'CAIS',
    collider: {width: 24, height: 16, offsetY: 18},
    interaction: {
      id: 'interact_sign_river',
      label: 'Placa — Rio Verdejante',
      actionHint: 'Ler aviso fluvial',
      category: 'sign',
      feedbackTitle: 'Margem do Rio Verdejante',
      feedbackMessage:
        'Água fresca própria para hidratação após filtragem. Atenção à profundidade além do cais.',
    },
  },
  {
    id: 'sign_south_fork',
    kind: 'signpost',
    x: 1410,
    y: 1610,
    signText: 'IGAPÓ / FOGO',
    collider: {width: 24, height: 16, offsetY: 18},
    interaction: {
      id: 'interact_sign_fork',
      label: 'Encruzilhada Sul',
      actionHint: 'Ler indicações dos setores',
      category: 'sign',
      feedbackTitle: 'Trilhas do Sul',
      feedbackMessage:
        'Oeste: Passarela do Igapó · Leste: Zona de Incêndio (monitoramento) e Área de Preservação.',
    },
  },
  {
    id: 'sign_research',
    kind: 'signpost',
    x: 2990,
    y: 1170,
    signText: 'PESQUISA',
    collider: {width: 24, height: 16, offsetY: 18},
    interaction: {
      id: 'interact_sign_research',
      label: 'Placa — Pesquisa',
      actionHint: 'Ler registro do posto',
      category: 'sign',
      feedbackTitle: 'Clareira de Pesquisa',
      feedbackMessage:
        'Antiga base de coleta científica desativada durante o temporal. Investigue o abrigo e a torre para recuperar os registros.',
    },
  },
  {
    id: 'canoe_moored',
    kind: 'canoe',
    x: 615,
    y: 1185,
    interaction: {
      id: 'interact_canoe',
      label: 'Canoa de Expedição',
      actionHint: 'Inspecionar embarcação',
      category: 'water',
      feedbackTitle: 'Canoa — Guardiã I',
      feedbackMessage:
        'Casco de madeira selado e remos preservados pela comunidade da Ribanceira. A embarcação serve de referência fluvial e registro comunitário neste setor.',
    },
  },
  // Abandoned research camp props in Clareira de Pesquisa
  {
    id: 'research_tarp',
    kind: 'storage_tarp',
    x: 3180,
    y: 1030,
    collider: {width: 146, height: 74, offsetY: 12},
    interaction: {
      id: 'interact_research_tarp',
      label: 'Abrigo Abandonado',
      actionHint: 'Examinar equipamentos antigos',
      category: 'equipment',
      feedbackTitle: 'Clareira de Pesquisa',
      feedbackMessage:
        'Lona rasgada pelo vento, caixas de amostras vazias e cadernos umedecidos com anotações antigas da fauna local.',
    },
  },
  {
    id: 'research_crates',
    kind: 'supply_crates',
    x: 3295,
    y: 1140,
    collider: {width: 68, height: 42, offsetY: 8},
  },
  {
    id: 'research_desk',
    kind: 'field_desk',
    x: 3120,
    y: 1175,
    collider: {width: 78, height: 34, offsetY: 8},
  },
];

export interface GeneratedWorldLayout {
  trees: TreePlacement[];
  props: PropPlacement[];
}

const FOLIAGE_TINTS = [0xffffff, 0xe8f5df, 0xd8ebd2, 0xf2f0d4, 0xd1e6d8, 0xe6ebd0];

export function generateWorldLayout(): GeneratedWorldLayout {
  const rng = createSeededRandom(20261228);
  const trees: TreePlacement[] = [];
  const props: PropPlacement[] = [];
  const pickTint = () => FOLIAGE_TINTS[Math.floor(rng() * FOLIAGE_TINTS.length)];

  // Hand-placed landmark giant Sumaúma (North Clearing)
  trees.push({
    id: 'landmark_sumauma_north',
    kind: 'sumauma',
    x: 1490,
    y: 340,
    scale: 1.28,
    tint: 0xf4f7df,
    hasCollider: true,
    colliderRadius: 46,
    colliderOffsetY: 36,
    swayPhase: 0.4,
    flipX: false,
  });

  // Landmark giant trees framing Preservation Sanctuary
  trees.push(
    {
      id: 'landmark_preserve_a',
      kind: 'sumauma',
      x: 3340,
      y: 1960,
      scale: 1.24,
      tint: 0xecf5da,
      hasCollider: true,
      colliderRadius: 44,
      colliderOffsetY: 36,
      swayPhase: 1.1,
      flipX: true,
    },
    {
      id: 'landmark_preserve_b',
      kind: 'castanheira',
      x: 3020,
      y: 2300,
      scale: 1.16,
      tint: 0xe6f2dc,
      hasCollider: true,
      colliderRadius: 28,
      colliderOffsetY: 32,
      swayPhase: 2.2,
      flipX: false,
    },
  );

  // Framing trees around Veterinary Camp (preserved!)
  const framingTrees: Array<{x: number; y: number; kind: TreePlacement['kind']; scale: number}> = [
    {x: 990, y: 780, kind: 'castanheira', scale: 1.02},
    {x: 1680, y: 810, kind: 'sumauma', scale: 1.08},
    {x: 1690, y: 1170, kind: 'castanheira', scale: 0.98},
    {x: 1030, y: 1255, kind: 'palm', scale: 1.05},
    {x: 1180, y: 740, kind: 'palm', scale: 0.95},
    {x: 1445, y: 730, kind: 'castanheira', scale: 0.94},
    {x: 1960, y: 850, kind: 'sumauma', scale: 1.12},
    {x: 1850, y: 1160, kind: 'palm', scale: 1.02},
  ];
  framingTrees.forEach((ft, idx) => {
    trees.push({
      id: `frame_tree_${idx}`,
      kind: ft.kind,
      x: ft.x,
      y: ft.y,
      scale: ft.scale,
      tint: pickTint(),
      hasCollider: true,
      colliderRadius: ft.kind === 'palm' ? 16 : ft.kind === 'sumauma' ? 36 : 26,
      colliderOffsetY: ft.kind === 'palm' ? 28 : 30,
      swayPhase: rng() * Math.PI * 2,
      flipX: rng() > 0.5,
    });
  });

  // Landmark special biome props
  props.push(
    {
      id: 'research_sensor_tower',
      kind: 'research_ruin',
      x: 3290,
      y: 1020,
      scale: 1.05,
      rotation: 0,
      hasCollider: true,
      colliderWidth: 68,
      colliderHeight: 44,
      colliderOffsetY: 20,
      interaction: {
        id: 'interact_sensor_tower',
        label: 'Torre de Monitoramento',
        actionHint: 'Inspecionar antena desativada',
        category: 'equipment',
        feedbackTitle: 'Sensor Ambiental Antigo',
        feedbackMessage:
          'Painel de telemetria com cabos danificados. Os protocolos de recuperação permitem retomar o monitoramento de fumaça e fauna em rádio VHF local.',
      },
    },
    {
      id: 'preserve_stone_marker',
      kind: 'preserve_marker',
      x: 3180,
      y: 2110,
      scale: 1.0,
      rotation: 0,
      hasCollider: true,
      colliderWidth: 46,
      colliderHeight: 28,
      colliderOffsetY: 16,
      interaction: {
        id: 'interact_preserve_marker',
        label: 'Marco de Preservação',
        actionHint: 'Ler placa do santuário',
        category: 'sign',
        feedbackTitle: 'Área de Preservação',
        feedbackMessage:
          'Santuário ecológico da bacia do Rio Verdejante. Ponto oficial para acolhimento, soltura de fauna reabilitada e selo final da Carta dos Guardiões.',
      },
    },
  );

  // Waterfall cliff boulders framing the north cascade
  const waterfallRocks = [
    {x: 340, y: 170, s: 1.55},
    {x: 420, y: 145, s: 1.45},
    {x: 690, y: 148, s: 1.5},
    {x: 765, y: 195, s: 1.38},
    {x: 735, y: 290, s: 1.1},
    {x: 800, y: 310, s: 0.92},
  ];
  waterfallRocks.forEach((wr, i) => {
    props.push({
      id: `waterfall_rock_${i}`,
      kind: 'rock_wet',
      x: wr.x,
      y: wr.y,
      scale: wr.s,
      rotation: (rng() - 0.5) * 0.25,
      hasCollider: wr.x > 650,
      colliderWidth: 52,
      colliderHeight: 32,
      colliderOffsetY: 8,
    });
  });

  // River & Lagoon animated Vitória-régia lily pads
  for (let i = 0; i < 42; i++) {
    const y = 390 + rng() * (WORLD_CONFIG.HEIGHT - 480);
    const center = getRiverCenterX(y);
    const hw = getRiverHalfWidth(y);
    const sideBias = rng() < 0.7 ? 0.52 + rng() * 0.36 : -0.75 + rng() * 1.4;
    const x = center + sideBias * hw;
    if (Math.hypot(x - PIER_RECT.x, y - PIER_RECT.y) < 145) continue;
    if (Math.hypot(x - 615, y - 1185) < 95) continue;
    props.push({
      id: `river_lily_${i}`,
      kind: rng() < 0.32 ? 'lilypad_flower' : 'lilypad_giant',
      x,
      y,
      scale: 0.62 + rng() * 0.52,
      rotation: rng() * Math.PI * 2,
      hasCollider: false,
    });
  }
  for (let i = 0; i < 24; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 0.8;
    const x = LAGOON_ELLIPSE.x + Math.cos(a) * LAGOON_ELLIPSE.rx * d;
    const y = LAGOON_ELLIPSE.y + Math.sin(a) * LAGOON_ELLIPSE.ry * d;
    if (isPointOnAnyBridge(x, y)) continue;
    props.push({
      id: `lagoon_lily_${i}`,
      kind: rng() < 0.42 ? 'lilypad_flower' : 'lilypad_giant',
      x,
      y,
      scale: 0.65 + rng() * 0.6,
      rotation: rng() * Math.PI * 2,
      hasCollider: false,
    });
  }

  // Natural rain puddles along trails (shown cleanly during wet/rain weather)
  let puddleCount = 0;
  for (let i = 0; i < 160 && puddleCount < 22; i++) {
    const path = TRAIL_PATHS[Math.floor(rng() * TRAIL_PATHS.length)];
    if (path.length < 2) continue;
    const segIdx = Math.floor(rng() * (path.length - 1));
    const t = 0.15 + rng() * 0.7;
    const a = path[segIdx];
    const b = path[segIdx + 1];
    const x = a.x + (b.x - a.x) * t + (rng() - 0.5) * 32;
    const y = a.y + (b.y - a.y) * t + (rng() - 0.5) * 26;
    if (isPointInDeepWater(x, y) || isPointOnAnyBridge(x, y)) continue;
    if (isInsideEllipse(x, y, FIRE_ZONE_AREA, -30)) continue;
    if (props.some((p) => p.kind === 'puddle' && Math.hypot(p.x - x, p.y - y) < 120)) continue;
    props.push({
      id: `puddle_${puddleCount}`,
      kind: 'puddle',
      x,
      y,
      scale: 0.75 + rng() * 0.65,
      rotation: (rng() - 0.5) * 0.35,
      hasCollider: false,
    });
    puddleCount++;
  }

  const occupiedSpots: Array<{x: number; y: number; r: number}> = [
    ...CAMP_STRUCTURES.map((s) => ({x: s.x, y: s.y, r: 95})),
    ...WOODEN_BRIDGES.map((b) => ({x: b.x, y: b.y, r: Math.max(b.width, b.height) * 0.52})),
    ...trees.map((t) => ({x: t.x, y: t.y, r: 85})),
    {x: WORLD_CONFIG.PLAYER_SPAWN_X, y: WORLD_CONFIG.PLAYER_SPAWN_Y, r: 105},
    {x: PIER_RECT.x, y: PIER_RECT.y, r: 165},
    {x: 3290, y: 1020, r: 90},
    {x: 3180, y: 2110, r: 85},
  ];
  const isFree = (x: number, y: number, minDist: number) => {
    for (const s of occupiedSpots) {
      if (Math.hypot(x - s.x, y - s.y) < Math.max(minDist, s.r)) return false;
    }
    return true;
  };

  // Fire zone charred trunks & stumps (prepared for Etapa 8)
  let firePlaced = 0;
  for (let i = 0; i < 70 && firePlaced < 22; i++) {
    const a = rng() * Math.PI * 2;
    const d = 0.22 + rng() * 0.74;
    const x = FIRE_ZONE_AREA.x + Math.cos(a) * FIRE_ZONE_AREA.rx * d;
    const y = FIRE_ZONE_AREA.y + Math.sin(a) * FIRE_ZONE_AREA.ry * d;
    if (getDistanceToAnyTrail(x, y) < 64) continue;
    if (!isFree(x, y, 82)) continue;
    const placeTree = firePlaced < 2 ? firePlaced === 0 : rng() < 0.55;
    if (placeTree) {
      trees.push({
        id: `charred_tree_${i}`,
        kind: 'tree_charred',
        x,
        y,
        scale: 0.85 + rng() * 0.35,
        tint: 0xffffff,
        hasCollider: true,
        colliderRadius: 20,
        colliderOffsetY: 26,
        swayPhase: 0,
        flipX: rng() > 0.5,
      });
    } else {
      props.push({
        id: `charred_stump_${i}`,
        kind: 'stump_charred',
        x,
        y,
        scale: 0.9 + rng() * 0.35,
        rotation: (rng() - 0.5) * 0.2,
        hasCollider: true,
        colliderWidth: 42,
        colliderHeight: 26,
        colliderOffsetY: 6,
      });
    }
    occupiedSpots.push({x, y, r: 78});
    firePlaced++;
  }

  // Mossy boulders & wet stones across forest biomes
  for (let i = 0; i < 72; i++) {
    const x = 680 + rng() * (WORLD_CONFIG.WIDTH - 760);
    const y = 90 + rng() * (WORLD_CONFIG.HEIGHT - 180);
    if (isPointInDeepWater(x, y) || getDistanceEastOfRiverBank(x, y) < 28) continue;
    if (isPointOnAnyBridge(x, y)) continue;
    if (getDistanceToAnyTrail(x, y) < 64) continue;
    if (isInsideClearing(x, y, -65)) continue;
    if (!isFree(x, y, 78)) continue;

    const large = rng() < 0.55;
    const isWet = isInsideEllipse(x, y, WATERFALL_POOL, 220) || isInsideEllipse(x, y, IGAPO_POOL, 120);
    props.push({
      id: `rock_${i}`,
      kind: isWet && large ? 'rock_wet' : large ? 'rock_large' : 'rock_small',
      x,
      y,
      scale: 0.78 + rng() * 0.48,
      rotation: (rng() - 0.5) * 0.24,
      hasCollider: large,
      colliderWidth: large ? 54 : 28,
      colliderHeight: large ? 32 : 18,
      colliderOffsetY: large ? 8 : 4,
    });
    if (large) occupiedSpots.push({x, y, r: 72});
  }

  // Fallen hollow logs & stumps
  for (let i = 0; i < 30; i++) {
    const x = 760 + rng() * (WORLD_CONFIG.WIDTH - 860);
    const y = 120 + rng() * (WORLD_CONFIG.HEIGHT - 240);
    if (isPointInDeepWater(x, y) || getDistanceEastOfRiverBank(x, y) < 88) continue;
    if (getDistanceToAnyTrail(x, y) < 76) continue;
    if (isInsideClearing(x, y, -20)) continue;
    if (!isFree(x, y, 92)) continue;

    const isLog = rng() < 0.6;
    props.push({
      id: `wood_${i}`,
      kind: isLog ? 'log_fallen' : 'stump',
      x,
      y,
      scale: 0.84 + rng() * 0.36,
      rotation: isLog ? (rng() - 0.5) * 0.5 : 0,
      hasCollider: true,
      colliderWidth: isLog ? 86 : 42,
      colliderHeight: isLog ? 26 : 26,
      colliderOffsetY: 6,
    });
    occupiedSpots.push({x, y, r: 90});
  }

  // Dense multi-species Amazon forest trees across the 3840 × 2880 world
  for (let attempt = 0; attempt < 2100; attempt++) {
    const x = 90 + rng() * (WORLD_CONFIG.WIDTH - 150);
    const y = 70 + rng() * (WORLD_CONFIG.HEIGHT - 140);

    const isWestBank = x < getRiverCenterX(y) - getRiverHalfWidth(y) - 34;
    const isEastLand = getDistanceEastOfRiverBank(x, y) > 54;
    if (!isWestBank && !isEastLand) continue;
    if (isInsideEllipse(x, y, LAGOON_ELLIPSE, 38)) continue;
    if (isInsideEllipse(x, y, WATERFALL_POOL, 42)) continue;
    if (isInsideEllipse(x, y, FIRE_ZONE_AREA, -20)) continue;
    if (isPointOnAnyBridge(x, y)) continue;

    if (isEastLand) {
      if (getDistanceToAnyTrail(x, y) < 86) continue;
      if (isInsideClearing(x, y, 10)) continue;
    }

    const inWetBiome = isInsideEllipse(x, y, IGAPO_POOL, 140) || isInsideEllipse(x, y, LAGOON_ELLIPSE, 150);
    const r = rng();
    const kind: TreePlacement['kind'] = inWetBiome
      ? r < 0.52
        ? 'buriti'
        : r < 0.82
          ? 'palm'
          : 'castanheira'
      : r < 0.22
        ? 'sumauma'
        : r < 0.58
          ? 'castanheira'
          : r < 0.82
            ? 'palm'
            : 'buriti';

    const minSpacing = kind === 'sumauma' ? 148 : kind === 'castanheira' ? 118 : 92;
    if (!isFree(x, y, minSpacing)) continue;

    trees.push({
      id: `tree_${attempt}`,
      kind,
      x,
      y,
      scale: 0.8 + rng() * 0.38,
      tint: pickTint(),
      hasCollider: isEastLand && !isInsideEllipse(x, y, IGAPO_POOL, -20),
      colliderRadius: kind === 'palm' || kind === 'buriti' ? 15 : kind === 'sumauma' ? 34 : 24,
      colliderOffsetY: kind === 'palm' || kind === 'buriti' ? 28 : 30,
      swayPhase: rng() * Math.PI * 2,
      flipX: rng() > 0.5,
    });
    occupiedSpots.push({x, y, r: minSpacing * 0.82});
    if (trees.length > 340) break;
  }

  // Aquatic reeds ringing Lagoon, Igapó & River shores
  for (let i = 0; i < 65; i++) {
    const pick = i % 3;
    let x = 0;
    let y = 0;
    if (pick === 0) {
      const a = rng() * Math.PI * 2;
      x = LAGOON_ELLIPSE.x + Math.cos(a) * (LAGOON_ELLIPSE.rx + (rng() - 0.5) * 28);
      y = LAGOON_ELLIPSE.y + Math.sin(a) * (LAGOON_ELLIPSE.ry + (rng() - 0.5) * 28);
    } else if (pick === 1) {
      const a = rng() * Math.PI * 2;
      x = IGAPO_POOL.x + Math.cos(a) * (IGAPO_POOL.rx * (0.6 + rng() * 0.45));
      y = IGAPO_POOL.y + Math.sin(a) * (IGAPO_POOL.ry * (0.6 + rng() * 0.45));
    } else {
      y = 380 + rng() * (WORLD_CONFIG.HEIGHT - 460);
      x = getRiverCenterX(y) + getRiverHalfWidth(y) + (rng() - 0.25) * 32;
    }
    if (isPointOnAnyBridge(x, y)) continue;
    trees.push({
      id: `reed_${i}`,
      kind: 'reed',
      x,
      y,
      scale: 0.78 + rng() * 0.45,
      tint: pickTint(),
      hasCollider: false,
      swayPhase: rng() * Math.PI * 2,
      flipX: rng() > 0.5,
    });
  }

  // Understory ferns, bushes, bromeliads & hanging cipó vines
  for (let i = 0; i < 360; i++) {
    const x = 80 + rng() * (WORLD_CONFIG.WIDTH - 140);
    const y = 70 + rng() * (WORLD_CONFIG.HEIGHT - 140);
    if (isPointInDeepWater(x, y)) continue;
    if (isPointOnAnyBridge(x, y)) continue;
    if (isInsideEllipse(x, y, FIRE_ZONE_AREA, -30)) continue;
    if (getDistanceToAnyTrail(x, y) < 42) continue;
    if (isInsideClearing(x, y, -40)) continue;

    const r = rng();
    const kind: TreePlacement['kind'] =
      r < 0.36 ? 'fern' : r < 0.66 ? 'bush' : r < 0.85 ? 'bromeliad' : 'cipo';
    trees.push({
      id: `understory_${i}`,
      kind,
      x,
      y,
      scale: 0.72 + rng() * 0.54,
      tint: pickTint(),
      hasCollider: false,
      swayPhase: rng() * Math.PI * 2,
      flipX: rng() > 0.5,
    });
  }

  // Hand-curated ferns framing Veterinary Camp
  const campFerns = [
    {x: 1175, y: 1150, k: 'fern' as const},
    {x: 1418, y: 1175, k: 'bromeliad' as const},
    {x: 930, y: 1030, k: 'fern' as const},
    {x: 935, y: 1155, k: 'bromeliad' as const},
    {x: 1020, y: 890, k: 'bush' as const},
    {x: 1595, y: 960, k: 'fern' as const},
    {x: 1430, y: 585, k: 'bromeliad' as const},
    {x: 1545, y: 560, k: 'fern' as const},
  ];
  campFerns.forEach((f, i) => {
    trees.push({
      id: `camp_flora_${i}`,
      kind: f.k,
      x: f.x,
      y: f.y,
      scale: 0.9,
      tint: 0xf4f9eb,
      hasCollider: false,
      swayPhase: i * 0.9,
      flipX: i % 2 === 0,
    });
  });

  return {trees, props};
}
