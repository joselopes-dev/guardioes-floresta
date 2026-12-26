import type {FoodFreshness, WaterPurityState} from '../engine/types';

/**
 * Complete item catalog for Etapa 5 survival, nutrition, water purification,
 * natural foraging, shelter preparation, and field medical care.
 * Zero predatory animal hunting — all foods are botanical or expedition supplies.
 */

export type ItemCategory =
  | 'food'
  | 'water'
  | 'container'
  | 'material'
  | 'purification'
  | 'shelter'
  | 'protection'
  | 'medical'
  | 'equipment';

export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  weightKg: number;
  maxStack: number;
  consumable: boolean;
  /** Distinguishes safe identified food from unknown or unsafe items */
  safety?: 'safe' | 'unknown' | 'unsafe';
  nutrition?: number;
  hungerRestore?: number;
  thirstRestore?: number;
  hydrationRestore?: number;
  energyRestore?: number;
  healthRestore?: number;
  stressReduce?: number;
  perishable?: boolean;
  decayRatePerMin?: number;
  waterPurityResult?: WaterPurityState;
  /** Optional Etapa 6 veterinary equipment metadata */
  maxDurability?: number;
  procedureTags?: string[];
  requirements?: string;
  transportMaxSize?: 'small' | 'medium' | 'large';
  supportsAquatic?: boolean;
}

export const WATER_PURITY_LABELS: Record<WaterPurityState, string> = {
  contaminada: 'Contaminada (não beber)',
  coletada: 'Coletada (precisa purificar)',
  filtrada: 'Filtrada (segura)',
  fervida: 'Fervida (potável)',
  potavel: 'Potável (lacrada)',
};

export function getFreshnessLabel(freshness?: number): FoodFreshness {
  if (freshness === undefined || freshness >= 75) return 'fresco';
  if (freshness >= 45) return 'maduro';
  if (freshness >= 18) return 'deteriorando';
  return 'estragado';
}

export const FRESHNESS_DISPLAY: Record<FoodFreshness, string> = {
  fresco: 'Fresco',
  maduro: 'Maduro',
  deteriorando: 'Deteriorando',
  estragado: 'Estragado',
};

export const ITEM_CATALOG: Record<string, ItemDefinition> = {
  // --- Alimentos seguros e identificados ---
  fruta_amazonica: {
    id: 'fruta_amazonica',
    name: 'Frutas Amazônicas',
    category: 'food',
    description: 'Polpas identificadas de açaí e cupuaçu maduros. Fonte natural de energia e hidratação.',
    weightKg: 0.35,
    maxStack: 8,
    consumable: true,
    safety: 'safe',
    nutrition: 22,
    hungerRestore: 20,
    thirstRestore: 10,
    hydrationRestore: 10,
    energyRestore: 12,
    stressReduce: 4,
    perishable: true,
    decayRatePerMin: 2.2,
  },
  castanha_para: {
    id: 'castanha_para',
    name: 'Castanhas-do-Pará',
    category: 'food',
    description: 'Sementes ricas em calorias e minerais. Ótima conservação em expedição.',
    weightKg: 0.25,
    maxStack: 12,
    consumable: true,
    safety: 'safe',
    nutrition: 28,
    hungerRestore: 24,
    energyRestore: 16,
    perishable: true,
    decayRatePerMin: 0.5,
  },
  alimento_pesquisa: {
    id: 'alimento_pesquisa',
    name: 'Barra de Expedição',
    category: 'food',
    description: 'Suprimento lacrado recuperado na Clareira de Pesquisa.',
    weightKg: 0.2,
    maxStack: 6,
    consumable: true,
    safety: 'safe',
    nutrition: 32,
    hungerRestore: 28,
    energyRestore: 22,
    perishable: false,
  },
  racao_emergencia: {
    id: 'racao_emergencia',
    name: 'Ração de Emergência',
    category: 'food',
    description: 'Refeição desidratada equilibrada do kit veterinário de campo.',
    weightKg: 0.4,
    maxStack: 6,
    consumable: true,
    safety: 'safe',
    nutrition: 38,
    hungerRestore: 36,
    energyRestore: 24,
    stressReduce: 6,
    perishable: false,
  },
  refeicao_camp: {
    id: 'refeicao_camp',
    name: 'Refeição do Acampamento',
    category: 'food',
    description: 'Preparada na fogueira com frutas e castanhas. Restaura fome, energia e aquece.',
    weightKg: 0.45,
    maxStack: 4,
    consumable: true,
    safety: 'safe',
    nutrition: 52,
    hungerRestore: 48,
    thirstRestore: 14,
    hydrationRestore: 14,
    energyRestore: 30,
    healthRestore: 8,
    stressReduce: 14,
    perishable: true,
    decayRatePerMin: 1.4,
  },

  // --- Itens desconhecidos / impróprios (diferenciação de segurança) ---
  baga_desconhecida: {
    id: 'baga_desconhecida',
    name: 'Baga Desconhecida',
    category: 'food',
    description: 'Fruto silvestre ainda não catalogado. Consumo não recomendado sem identificação.',
    weightKg: 0.15,
    maxStack: 6,
    consumable: true,
    safety: 'unknown',
    nutrition: 6,
    hungerRestore: 6,
    perishable: true,
    decayRatePerMin: 3.0,
  },
  cogumelo_suspeito: {
    id: 'cogumelo_suspeito',
    name: 'Fungo Impróprio',
    category: 'food',
    description: 'Espécie potencialmente tóxica encontrada em troncos úmidos. Não consumir.',
    weightKg: 0.12,
    maxStack: 5,
    consumable: true,
    safety: 'unsafe',
    nutrition: 0,
    perishable: true,
    decayRatePerMin: 2.0,
  },

  // --- Água & Recipientes ---
  agua_potavel: {
    id: 'agua_potavel',
    name: 'Água Potável Lacrada',
    category: 'water',
    description: 'Água mineral limpa do acampamento, pronta para consumo imediato.',
    weightKg: 0.5,
    maxStack: 6,
    consumable: true,
    safety: 'safe',
    thirstRestore: 42,
    hydrationRestore: 42,
    energyRestore: 8,
    stressReduce: 5,
    waterPurityResult: 'potavel',
  },
  agua_filtrada: {
    id: 'agua_filtrada',
    name: 'Garrafa de Água Filtrada',
    category: 'water',
    description: 'Água passada pelo filtro de membrana. Segura para hidratação.',
    weightKg: 0.5,
    maxStack: 6,
    consumable: true,
    safety: 'safe',
    thirstRestore: 38,
    hydrationRestore: 38,
    waterPurityResult: 'filtrada',
  },
  agua_fervida: {
    id: 'agua_fervida',
    name: 'Garrafa de Água Fervida',
    category: 'water',
    description: 'Água fervida na fogueira e resfriada. Totalmente potável.',
    weightKg: 0.5,
    maxStack: 6,
    consumable: true,
    safety: 'safe',
    thirstRestore: 45,
    hydrationRestore: 45,
    stressReduce: 6,
    waterPurityResult: 'fervida',
  },
  agua_contaminada: {
    id: 'agua_contaminada',
    name: 'Água Não Tratada',
    category: 'water',
    description: 'Coletada em rio/lagoa. Precisa ser filtrada ou fervida antes de beber.',
    weightKg: 0.5,
    maxStack: 4,
    consumable: true,
    safety: 'unsafe',
    waterPurityResult: 'contaminada',
  },
  garrafa_vazia: {
    id: 'garrafa_vazia',
    name: 'Recipiente Vazio',
    category: 'container',
    description: 'Garrafa reutilizável para coleta e armazenamento de água.',
    weightKg: 0.15,
    maxStack: 4,
    consumable: false,
  },

  // --- Equipamentos de purificação, proteção, abrigo & médico ---
  filtro_portatil: {
    id: 'filtro_portatil',
    name: 'Filtro Portátil de Água',
    category: 'purification',
    description: 'Purifica água coletada do rio, lagoa ou chuva em água filtrada segura.',
    weightKg: 0.4,
    maxStack: 1,
    consumable: false,
  },
  estetoscopio: {
    id: 'estetoscopio',
    name: 'Estetoscópio de Campo',
    category: 'equipment',
    description: 'Instrumento essencial para triagem e observação clínica da fauna.',
    weightKg: 0.35,
    maxStack: 1,
    consumable: false,
  },
  kit_medico_vet: {
    id: 'kit_medico_vet',
    name: 'Kit Médico Pessoal',
    category: 'medical',
    description: 'Curativos e antissépticos. Eloise obtém +25% de eficiência ao utilizar.',
    weightKg: 0.55,
    maxStack: 5,
    consumable: true,
    safety: 'safe',
    healthRestore: 28,
    stressReduce: 10,
  },
  capa_chuva: {
    id: 'capa_chuva',
    name: 'Poncho Impermeável',
    category: 'protection',
    description: 'Reduz perda de temperatura corporal e desconforto durante chuva e neblina.',
    weightKg: 0.5,
    maxStack: 1,
    consumable: false,
  },
  rede_descanso: {
    id: 'rede_descanso',
    name: 'Rede de Expedição',
    category: 'shelter',
    description: 'Permite descanso mais confortável em abrigos seguros.',
    weightKg: 0.85,
    maxStack: 1,
    consumable: false,
  },
  diario_cap1: {
    id: 'diario_cap1',
    name: 'Diário de Campo — Cap. 1',
    category: 'equipment',
    description: 'Anotações de expedição sobre o setor e identificação de fauna.',
    weightKg: 0.3,
    maxStack: 1,
    consumable: false,
  },

  // --- Materiais naturais ---
  madeira_caida: {
    id: 'madeira_caida',
    name: 'Madeira Caída',
    category: 'material',
    description: 'Lenha seca coletada do chão sem derrubar árvores. Útil para fogueira e abrigo.',
    weightKg: 0.9,
    maxStack: 10,
    consumable: false,
  },
  folhas_abrigo: {
    id: 'folhas_abrigo',
    name: 'Folhas de Palmeira',
    category: 'material',
    description: 'Folhas largas caídas naturalmente, ideais para cobertura de abrigo.',
    weightKg: 0.4,
    maxStack: 12,
    consumable: false,
  },
  fibra_vegetal: {
    id: 'fibra_vegetal',
    name: 'Fibra Vegetal',
    category: 'material',
    description: 'Fibras resistentes para amarrações, reparos e filtragem improvisada.',
    weightKg: 0.25,
    maxStack: 12,
    consumable: false,
  },
  carvao_ativo: {
    id: 'carvao_ativo',
    name: 'Carvão Vegetal Natural',
    category: 'purification',
    description: 'Auxilia na filtragem improvisada de água coletada em áreas remotas.',
    weightKg: 0.3,
    maxStack: 8,
    consumable: false,
  },
  material_pesquisa: {
    id: 'material_pesquisa',
    name: 'Amostra de Pesquisa',
    category: 'material',
    description: 'Equipamento e dados encontrados na Clareira de Pesquisa.',
    weightKg: 0.5,
    maxStack: 6,
    consumable: false,
  },

  // --- Etapa 6: Equipamentos e materiais veterinários ---
  kit_veterinario: {
    id: 'kit_veterinario',
    name: 'Kit Veterinário de Campo',
    category: 'medical',
    description: 'Conjunto completo de triagem e primeiros socorros em campo para fauna silvestre.',
    weightKg: 1.2,
    maxStack: 3,
    consumable: false,
    maxDurability: 6,
    procedureTags: ['triagem', 'ferimento_pata', 'queimadura', 'desidratacao'],
    requirements: 'Compatível com procedimentos básicos no jogo.',
  },
  luvas_protecao: {
    id: 'luvas_protecao',
    name: 'Luvas de Proteção',
    category: 'protection',
    description: 'Luvas reforçadas para manuseio seguro e redução de estresse durante o exame.',
    weightKg: 0.25,
    maxStack: 3,
    consumable: false,
    maxDurability: 10,
    procedureTags: ['exame', 'aprisionamento', 'contencao'],
    requirements: 'Recomendado antes de examinar ou liberar animais.',
  },
  gazes: {
    id: 'gazes',
    name: 'Gazes Estéreis',
    category: 'medical',
    description: 'Material absorvente usado em limpeza e cuidados iniciais de ferimentos.',
    weightKg: 0.1,
    maxStack: 12,
    consumable: false,
    procedureTags: ['ferimento_pata', 'queimadura'],
  },
  ataduras: {
    id: 'ataduras',
    name: 'Ataduras de Campo',
    category: 'medical',
    description: 'Faixas elásticas usadas na proteção temporária de membros lesionados.',
    weightKg: 0.15,
    maxStack: 10,
    consumable: false,
    procedureTags: ['ferimento_pata'],
  },
  curativos: {
    id: 'curativos',
    name: 'Curativos Protetores',
    category: 'medical',
    description: 'Coberturas estéreis próprias para estabilização inicial de lesões e queimaduras.',
    weightKg: 0.12,
    maxStack: 12,
    consumable: false,
    procedureTags: ['ferimento_pata', 'queimadura'],
  },
  antisseptico: {
    id: 'antisseptico',
    name: 'Solução Antisséptica',
    category: 'medical',
    description: 'Auxilia na higienização segura de ferimentos durante o protocolo de campo.',
    weightKg: 0.25,
    maxStack: 6,
    consumable: false,
    procedureTags: ['ferimento_pata', 'queimadura'],
  },
  termometro_vet: {
    id: 'termometro_vet',
    name: 'Termômetro Veterinário',
    category: 'equipment',
    description: 'Permite aferir temperatura corporal precisa na ficha clínica do animal.',
    weightKg: 0.15,
    maxStack: 1,
    consumable: false,
    maxDurability: 30,
    procedureTags: ['exame'],
  },
  lanterna_exame: {
    id: 'lanterna_exame',
    name: 'Lanterna de Exame',
    category: 'equipment',
    description: 'Iluminação suave para inspeção clínica em mata fechada ou período noturno.',
    weightKg: 0.2,
    maxStack: 1,
    consumable: false,
    maxDurability: 25,
    procedureTags: ['exame'],
  },
  caixa_transporte: {
    id: 'caixa_transporte',
    name: 'Caixa de Transporte Ventilada',
    category: 'equipment',
    description: 'Compartimento acolchoado para animais pequenos e médios (aves, primatas, filhotes, preguiças).',
    weightKg: 2.2,
    maxStack: 1,
    consumable: false,
    maxDurability: 20,
    procedureTags: ['transporte'],
    transportMaxSize: 'medium',
    requirements: 'Compatível com espécies pequenas e médias não aquáticas.',
  },
  maca_veterinaria: {
    id: 'maca_veterinaria',
    name: 'Maca Veterinária Reforçada',
    category: 'equipment',
    description: 'Estrutura de transporte estabilizado para espécies de grande porte (anta, onça, jacaré).',
    weightKg: 4.0,
    maxStack: 1,
    consumable: false,
    maxDurability: 15,
    procedureTags: ['transporte'],
    transportMaxSize: 'large',
    requirements: 'Exige contenção segura prévia para predadores perigosos.',
  },
  recipiente_agua_vet: {
    id: 'recipiente_agua_vet',
    name: 'Recipiente de Hidratação Animal',
    category: 'water',
    description: 'Suporte úmido e seguro para reidratação de campo e transporte de espécies aquáticas.',
    weightKg: 1.5,
    maxStack: 2,
    consumable: false,
    maxDurability: 10,
    procedureTags: ['desidratacao', 'transporte_aquatico'],
    transportMaxSize: 'large',
    supportsAquatic: true,
    requirements: 'Essencial para casos de desidratação e transporte aquático.',
  },
  protecao_fumaca: {
    id: 'protecao_fumaca',
    name: 'Proteção contra Fumaça',
    category: 'protection',
    description: 'Filtro e suporte respiratório de campo para atendimento na Zona de Incêndio.',
    weightKg: 0.45,
    maxStack: 2,
    consumable: false,
    maxDurability: 8,
    procedureTags: ['inalacao_fumaca'],
  },
  contencao_segura: {
    id: 'contencao_segura',
    name: 'Kit de Contenção Segura',
    category: 'equipment',
    description: 'Equipamento especializado de segurança para espécies defensivas (onça-pintada e jacaré-açu).',
    weightKg: 1.6,
    maxStack: 1,
    consumable: false,
    maxDurability: 10,
    procedureTags: ['contencao', 'aprisionamento'],
    requirements: 'Obrigatório para manejo de predadores perigosos.',
  },
  monitor_clinico: {
    id: 'monitor_clinico',
    name: 'Monitor de Sinais Clínicos',
    category: 'equipment',
    description: 'Acelera o acompanhamento da recuperação no Centro Veterinário do acampamento.',
    weightKg: 0.9,
    maxStack: 1,
    consumable: false,
    maxDurability: 20,
    procedureTags: ['monitoramento', 'exaustao', 'inalacao_fumaca'],
  },
};

export function getItemDef(itemId: string): ItemDefinition | undefined {
  return ITEM_CATALOG[itemId];
}
