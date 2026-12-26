import {getItemDef} from '../../data/items';
import type {InventorySystem} from '../inventory/inventorySystem';

export interface ResourceNodeSpec {
  id: string;
  itemId: string;
  quantity: number;
  x: number;
  y: number;
  textureKey: string;
  label: string;
  actionHint: string;
  biomeLabel: string;
  freshness?: number;
}

export interface CollectResourceResult {
  ok: boolean;
  title: string;
  message: string;
}

/**
 * Deterministic gatherable natural & abandoned research resource nodes
 * placed on walkable terrain across all 10 biomes.
 * No trees are cut down and no wildlife is hunted.
 */
export const RESOURCE_NODE_SPECS: ResourceNodeSpec[] = [
  // Acampamento Veterinário (suprimentos seguros)
  {id: 'res_camp_wood_1', itemId: 'madeira_caida', quantity: 2, x: 1470, y: 1185, textureKey: 'res_wood', label: 'Madeira Caída', actionHint: 'Coletar lenha seca', biomeLabel: 'Acampamento'},
  {id: 'res_camp_fruit_1', itemId: 'fruta_amazonica', quantity: 1, x: 1175, y: 1110, textureKey: 'res_fruit', label: 'Frutas Amazônicas', actionHint: 'Coletar fruto maduro', biomeLabel: 'Acampamento', freshness: 98},
  {id: 'res_camp_nuts_1', itemId: 'castanha_para', quantity: 1, x: 1585, y: 1020, textureKey: 'res_nuts', label: 'Castanhas-do-Pará', actionHint: 'Coletar castanhas caídas', biomeLabel: 'Acampamento', freshness: 100},

  // Margem do Rio & Cais
  {id: 'res_river_fiber_1', itemId: 'fibra_vegetal', quantity: 2, x: 865, y: 1210, textureKey: 'res_fiber', label: 'Fibras Vegetais', actionHint: 'Coletar fibras naturais', biomeLabel: 'Margem do Rio'},
  {id: 'res_river_fruit_1', itemId: 'fruta_amazonica', quantity: 2, x: 950, y: 1320, textureKey: 'res_fruit', label: 'Frutas da Mata', actionHint: 'Coletar frutas seguras', biomeLabel: 'Margem do Rio', freshness: 95},
  {id: 'res_river_leaves_1', itemId: 'folhas_abrigo', quantity: 2, x: 910, y: 970, textureKey: 'res_leaves', label: 'Folhas de Palmeira', actionHint: 'Coletar folhas largas', biomeLabel: 'Margem do Rio'},

  // Trilha Norte & Área de Cachoeira
  {id: 'res_north_nuts_1', itemId: 'castanha_para', quantity: 2, x: 1495, y: 495, textureKey: 'res_nuts', label: 'Castanhas-do-Pará', actionHint: 'Coletar castanhas', biomeLabel: 'Trilhas da Mata', freshness: 98},
  {id: 'res_wf_fruit_1', itemId: 'fruta_amazonica', quantity: 2, x: 935, y: 390, textureKey: 'res_fruit', label: 'Frutas da Nascente', actionHint: 'Coletar frutas frescas', biomeLabel: 'Cachoeira', freshness: 100},
  {id: 'res_wf_leaves_1', itemId: 'folhas_abrigo', quantity: 2, x: 1080, y: 430, textureKey: 'res_leaves', label: 'Folhas Úmidas', actionHint: 'Coletar folhas para abrigo', biomeLabel: 'Cachoeira'},
  {id: 'res_wf_berry_unknown', itemId: 'baga_desconhecida', quantity: 1, x: 1185, y: 380, textureKey: 'res_berry_unknown', label: 'Baga Desconhecida', actionHint: 'Recolher amostra (não identificada)', biomeLabel: 'Cachoeira', freshness: 90},

  // Lagoa Amazônica
  {id: 'res_lagoon_fiber_1', itemId: 'fibra_vegetal', quantity: 2, x: 2290, y: 745, textureKey: 'res_fiber', label: 'Fibras Aquáticas', actionHint: 'Coletar fibras secas', biomeLabel: 'Lagoa Amazônica'},
  {id: 'res_lagoon_fruit_1', itemId: 'fruta_amazonica', quantity: 2, x: 2560, y: 735, textureKey: 'res_fruit', label: 'Frutos da Lagoa', actionHint: 'Coletar frutos maduros', biomeLabel: 'Lagoa Amazônica', freshness: 96},
  {id: 'res_lagoon_wood_1', itemId: 'madeira_caida', quantity: 2, x: 2150, y: 695, textureKey: 'res_wood', label: 'Galhos Secos', actionHint: 'Coletar madeira caída', biomeLabel: 'Lagoa Amazônica'},

  // Floresta Densa
  {id: 'res_deep_nuts_1', itemId: 'castanha_para', quantity: 2, x: 1920, y: 1040, textureKey: 'res_nuts', label: 'Castanhas-do-Pará', actionHint: 'Coletar castanhas', biomeLabel: 'Floresta Densa', freshness: 99},
  {id: 'res_deep_wood_1', itemId: 'madeira_caida', quantity: 2, x: 2110, y: 1150, textureKey: 'res_wood', label: 'Madeira Caída', actionHint: 'Coletar lenha seca', biomeLabel: 'Floresta Densa'},
  {id: 'res_deep_fungus', itemId: 'cogumelo_suspeito', quantity: 1, x: 2260, y: 1360, textureKey: 'res_fungus', label: 'Cogumelo Suspeito', actionHint: 'Recolher (risco tóxico)', biomeLabel: 'Floresta Densa', freshness: 85},
  {id: 'res_deep_fiber_1', itemId: 'fibra_vegetal', quantity: 2, x: 2430, y: 1180, textureKey: 'res_fiber', label: 'Fibras de Cipó', actionHint: 'Coletar fibras vegetais', biomeLabel: 'Floresta Densa'},

  // Trilhas da Mata (Sul)
  {id: 'res_trail_fruit_1', itemId: 'fruta_amazonica', quantity: 2, x: 1385, y: 1470, textureKey: 'res_fruit', label: 'Frutas Amazônicas', actionHint: 'Coletar frutas maduras', biomeLabel: 'Trilhas da Mata', freshness: 96},
  {id: 'res_trail_wood_1', itemId: 'madeira_caida', quantity: 2, x: 1560, y: 1730, textureKey: 'res_wood', label: 'Madeira Caída', actionHint: 'Coletar galhos secos', biomeLabel: 'Trilhas da Mata'},

  // Região de Igapó
  {id: 'res_igapo_leaves_1', itemId: 'folhas_abrigo', quantity: 2, x: 1295, y: 2080, textureKey: 'res_leaves', label: 'Folhas de Buriti', actionHint: 'Coletar folhas largas', biomeLabel: 'Igapó'},
  {id: 'res_igapo_fiber_1', itemId: 'fibra_vegetal', quantity: 2, x: 1255, y: 2200, textureKey: 'res_fiber', label: 'Fibras do Igapó', actionHint: 'Coletar fibras', biomeLabel: 'Igapó'},

  // Clareira de Pesquisa (suprimentos abandonados)
  {id: 'res_res_food_1', itemId: 'alimento_pesquisa', quantity: 2, x: 3115, y: 1165, textureKey: 'res_crate', label: 'Suprimentos de Pesquisa', actionHint: 'Recolher rações lacradas', biomeLabel: 'Clareira de Pesquisa'},
  {id: 'res_res_mat_1', itemId: 'material_pesquisa', quantity: 1, x: 3280, y: 1120, textureKey: 'res_crate', label: 'Material de Campo', actionHint: 'Coletar registros técnicos', biomeLabel: 'Clareira de Pesquisa'},
  {id: 'res_res_bottle_1', itemId: 'garrafa_vazia', quantity: 1, x: 3210, y: 1235, textureKey: 'res_crate', label: 'Frasco Vazio', actionHint: 'Coletar recipiente', biomeLabel: 'Clareira de Pesquisa'},

  // Área de Preservação
  {id: 'res_pres_fruit_1', itemId: 'fruta_amazonica', quantity: 2, x: 3090, y: 2110, textureKey: 'res_fruit', label: 'Frutos da Reserva', actionHint: 'Coletar frutos seguros', biomeLabel: 'Preservação', freshness: 100},
  {id: 'res_pres_nuts_1', itemId: 'castanha_para', quantity: 2, x: 3295, y: 2195, textureKey: 'res_nuts', label: 'Castanhas da Reserva', actionHint: 'Coletar castanhas', biomeLabel: 'Preservação', freshness: 100},

  // Zona de Incêndio (carvão natural útil para filtragem)
  {id: 'res_fire_charcoal_1', itemId: 'carvao_ativo', quantity: 2, x: 2060, y: 2245, textureKey: 'res_charcoal', label: 'Carvão Vegetal', actionHint: 'Coletar carvão para filtro', biomeLabel: 'Zona de Incêndio'},
  {id: 'res_fire_charcoal_2', itemId: 'carvao_ativo', quantity: 1, x: 2265, y: 2190, textureKey: 'res_charcoal', label: 'Carvão Limpo', actionHint: 'Coletar carvão para purificar', biomeLabel: 'Zona de Incêndio'},
];

/**
 * Pure, testable manager tracking collected resource IDs without duplicating
 * world items or allowing infinite farming on already-collected nodes.
 */
export class ResourceNodeManager {
  private collectedIds = new Set<string>();
  private readonly nodes: ResourceNodeSpec[];

  constructor(nodes: ResourceNodeSpec[] = RESOURCE_NODE_SPECS, initialCollected: string[] = []) {
    this.nodes = nodes;
    this.collectedIds = new Set(initialCollected);
  }

  getNodes(): ResourceNodeSpec[] {
    return this.nodes;
  }

  isCollected(nodeId: string): boolean {
    return this.collectedIds.has(nodeId);
  }

  exportCollectedIds(): string[] {
    return Array.from(this.collectedIds);
  }

  importCollectedIds(ids?: string[]): void {
    this.collectedIds = new Set(ids ?? []);
  }

  findNearest(px: number, py: number, maxDist: number): {node: ResourceNodeSpec; distance: number} | null {
    let best: {node: ResourceNodeSpec; distance: number} | null = null;
    for (const node of this.nodes) {
      if (this.collectedIds.has(node.id)) continue;
      const d = Math.hypot(px - node.x, py - node.y);
      if (d < maxDist && (!best || d < best.distance)) {
        best = {node, distance: d};
      }
    }
    return best;
  }

  collect(node: ResourceNodeSpec, inventory: InventorySystem): CollectResourceResult {
    if (this.collectedIds.has(node.id)) {
      return {
        ok: false,
        title: 'Recurso já coletado',
        message: 'Este ponto já foi recolhido nesta expedição.',
      };
    }
    const def = getItemDef(node.itemId);
    const added = inventory.addItem(node.itemId, node.quantity, node.freshness);
    if (!added.ok) {
      return {
        ok: false,
        title: 'Capacidade insuficiente',
        message: added.reason ?? 'Não há espaço ou peso disponível na mochila.',
      };
    }
    this.collectedIds.add(node.id);
    const safetyHint =
      def?.safety === 'unsafe'
        ? ' Atenção: impróprio para consumo.'
        : def?.safety === 'unknown'
          ? ' Atenção: espécie não identificada.'
          : '';
    return {
      ok: true,
      title: `Coletado: ${def?.name ?? node.label}`,
      message: `+${node.quantity}× adicionado à mochila (${node.biomeLabel}).${safetyHint}`,
    };
  }
}
