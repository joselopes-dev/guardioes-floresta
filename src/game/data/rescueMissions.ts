import {LocationId, type CampStationId, type RescueMissionRecord} from '../engine/types';
import {type InjuryType} from '../systems/wildlife/animalHealth';

export interface VeterinaryProcedureDefinition {
  id: InjuryType;
  name: string;
  gameDescription: string;
  steps: string[];
  requiredItems: Array<{itemId: string; quantity: number; consume: boolean}>;
  recommendedTools: string[];
  healthGain: number;
  thirstGain: number;
  energyGain: number;
  stressReduce: number;
  xpReward: number;
  requiresCampForFullRecovery: boolean;
  recoverySecondsNeeded: number;
}

/**
 * Contextual, game-safe first aid protocols for all 7 clinical conditions
 * present in Etapa 4. No dangerous real-world instructions are given.
 */
export const VETERINARY_PROCEDURES: Record<InjuryType, VeterinaryProcedureDefinition> = {
  ferimento_pata: {
    id: 'ferimento_pata',
    name: 'Atendimento de Ferimento em Membro',
    gameDescription: 'Protocolo de higienização e proteção temporária de membro lesionado.',
    steps: [
      'Examinar o membro lesionado',
      'Higienizar com solução antisséptica',
      'Aplicar gaze e atadura protetora',
      'Monitorar evolução no acampamento',
    ],
    requiredItems: [
      {itemId: 'gazes', quantity: 1, consume: true},
      {itemId: 'ataduras', quantity: 1, consume: true},
      {itemId: 'antisseptico', quantity: 1, consume: true},
    ],
    recommendedTools: ['luvas_protecao', 'kit_veterinario'],
    healthGain: 24,
    thirstGain: 0,
    energyGain: 4,
    stressReduce: 18,
    xpReward: 75,
    requiresCampForFullRecovery: true,
    recoverySecondsNeeded: 26,
  },
  desidratacao: {
    id: 'desidratacao',
    name: 'Protocolo de Reidratação',
    gameDescription: 'Avaliação e reposição hídrica segura para fauna afetada pelo calor ou fumaça.',
    steps: [
      'Avaliar nível de hidratação',
      'Oferecer água limpa no recipiente apropriado',
      'Manter em área sombreada e tranquila',
      'Monitorar recuperação hídrica',
    ],
    requiredItems: [{itemId: 'agua_potavel', quantity: 1, consume: true}],
    recommendedTools: ['recipiente_agua_vet', 'termometro_vet'],
    healthGain: 14,
    thirstGain: 46,
    energyGain: 12,
    stressReduce: 16,
    xpReward: 65,
    requiresCampForFullRecovery: false,
    recoverySecondsNeeded: 18,
  },
  exaustao: {
    id: 'exaustao',
    name: 'Estabilização de Exaustão Física',
    gameDescription: 'Redução de estímulos, ambiente calmo e recuperação monitorada.',
    steps: [
      'Reduzir ruídos e aproximação brusca',
      'Posicionar em local fresco e protegido',
      'Acompanhar recuperação de energia',
    ],
    requiredItems: [{itemId: 'curativos', quantity: 1, consume: false}],
    recommendedTools: ['monitor_clinico', 'lanterna_exame'],
    healthGain: 12,
    thirstGain: 10,
    energyGain: 48,
    stressReduce: 26,
    xpReward: 60,
    requiresCampForFullRecovery: true,
    recoverySecondsNeeded: 22,
  },
  queimadura: {
    id: 'queimadura',
    name: 'Primeiros Socorros em Queimadura',
    gameDescription: 'Avaliação da gravidade, proteção inicial e encaminhamento ao centro veterinário.',
    steps: [
      'Avaliar área afetada com cautela',
      'Aplicar curativo protetor estéril',
      'Encaminhar para área de recuperação do acampamento',
    ],
    requiredItems: [
      {itemId: 'curativos', quantity: 1, consume: true},
      {itemId: 'antisseptico', quantity: 1, consume: true},
    ],
    recommendedTools: ['kit_veterinario', 'luvas_protecao', 'maca_veterinaria'],
    healthGain: 22,
    thirstGain: 8,
    energyGain: 6,
    stressReduce: 18,
    xpReward: 95,
    requiresCampForFullRecovery: true,
    recoverySecondsNeeded: 36,
  },
  inalacao_fumaca: {
    id: 'inalacao_fumaca',
    name: 'Atendimento por Exposição à Fumaça',
    gameDescription: 'Remoção da área de risco, ambiente arejado e acompanhamento respiratório.',
    steps: [
      'Afastar o animal da Zona de Incêndio',
      'Garantir ambiente seguro e ventilado',
      'Avaliar condição respiratória',
      'Monitorar sinais clínicos no acampamento',
    ],
    requiredItems: [{itemId: 'gazes', quantity: 1, consume: true}],
    recommendedTools: ['protecao_fumaca', 'monitor_clinico'],
    healthGain: 18,
    thirstGain: 14,
    energyGain: 10,
    stressReduce: 22,
    xpReward: 85,
    requiresCampForFullRecovery: true,
    recoverySecondsNeeded: 30,
  },
  aprisionamento: {
    id: 'aprisionamento',
    name: 'Liberação de Animal Preso',
    gameDescription: 'Remoção cuidadosa de cipós e entulho sem causar novas lesões.',
    steps: [
      'Identificar o mecanismo de aprisionamento',
      'Estabilizar o animal com luvas e contenção segura',
      'Liberar cuidadosamente do entulho',
      'Avaliar estado clínico após liberação',
    ],
    requiredItems: [{itemId: 'curativos', quantity: 1, consume: true}],
    recommendedTools: ['luvas_protecao', 'contencao_segura'],
    healthGain: 16,
    thirstGain: 6,
    energyGain: 8,
    stressReduce: 24,
    xpReward: 90,
    requiresCampForFullRecovery: true,
    recoverySecondsNeeded: 24,
  },
  separado_grupo: {
    id: 'separado_grupo',
    name: 'Reaproximação Segura ao Habitat',
    gameDescription: 'Acalmar o indivíduo, reduzir estresse e conduzir para área segura da espécie.',
    steps: [
      'Avaliar estresse e idade do indivíduo',
      'Reduzir ruídos para acalmar o animal',
      'Transportar ou conduzir até área segura do habitat',
    ],
    requiredItems: [],
    recommendedTools: ['caixa_transporte', 'luvas_protecao'],
    healthGain: 10,
    thirstGain: 10,
    energyGain: 10,
    stressReduce: 30,
    xpReward: 70,
    requiresCampForFullRecovery: false,
    recoverySecondsNeeded: 16,
  },
};

/**
 * Exact 7 rescue missions matching the 7 genuine clinical cases in ECOSYSTEM_SPAWNS.
 * Healthy wildlife remains protected and undisturbed.
 */
export const INITIAL_RESCUE_MISSIONS: RescueMissionRecord[] = [
  {
    id: 'mission_capy_river_2',
    animalId: 'capy_river_2',
    speciesId: 'capivara',
    title: 'Capivara com Ferimento na Pata',
    description: 'Uma capivara foi vista manca na margem leste do Rio Verdejante. Avalie o ferimento e proteja o membro.',
    locationId: LocationId.RIVER_BANK,
    severity: 'moderada',
    status: 'disponivel',
    completedStepIds: [],
    xpReward: 140,
    rewardClaimed: false,
  },
  {
    id: 'mission_jaguar_cub_deep',
    animalId: 'jaguar_cub_deep',
    speciesId: 'filhote_onca',
    title: 'Filhote de Onça Separado',
    description: 'Um filhote de onça-pintada está desorientado na Floresta Densa. Aproxime-se em silêncio e garanta segurança.',
    locationId: LocationId.DEEP_FOREST,
    severity: 'alta',
    status: 'disponivel',
    completedStepIds: [],
    xpReward: 180,
    rewardClaimed: false,
  },
  {
    id: 'mission_sloth_igapo_1',
    animalId: 'sloth_igapo_1',
    speciesId: 'preguica',
    title: 'Preguiça em Exaustão no Igapó',
    description: 'Uma preguiça apresentou sinais de cansaço extremo nas bordas alagadas do Igapó. Leve-a para recuperação.',
    locationId: LocationId.IGAPO_SWAMP,
    severity: 'moderada',
    status: 'disponivel',
    completedStepIds: [],
    xpReward: 150,
    rewardClaimed: false,
  },
  {
    id: 'mission_tapir_fire_1',
    animalId: 'tapir_fire_1',
    speciesId: 'anta',
    title: 'Anta Exposta à Fumaça',
    description: 'Uma anta desidratada e afetada pela fumaça foi avistada na Zona de Incêndio. Priorize remoção segura e hidratação.',
    locationId: LocationId.FIRE_ZONE,
    severity: 'critica',
    status: 'disponivel',
    completedStepIds: [],
    xpReward: 240,
    rewardClaimed: false,
  },
  {
    id: 'mission_cub_fire_1',
    animalId: 'cub_fire_1',
    speciesId: 'filhote_onca',
    title: 'Filhote com Queimadura no Fogo',
    description: 'Caso prioritário: um filhote isolado na Zona de Incêndio sofreu queimadura superficial e precisa de atendimento imediato.',
    locationId: LocationId.FIRE_ZONE,
    severity: 'critica',
    status: 'disponivel',
    completedStepIds: [],
    xpReward: 280,
    rewardClaimed: false,
  },
  {
    id: 'mission_macaw_fire_1',
    animalId: 'macaw_fire_1',
    speciesId: 'arara_vermelha',
    title: 'Arara-vermelha Deslocada',
    description: 'Uma arara-vermelha inalou fumaça residual e não retornou às copas seguras. Examine e reabilite.',
    locationId: LocationId.FIRE_ZONE,
    severity: 'alta',
    status: 'disponivel',
    completedStepIds: [],
    xpReward: 175,
    rewardClaimed: false,
  },
  {
    id: 'mission_monkey_fire_1',
    animalId: 'monkey_fire_1',
    speciesId: 'macaco_prego',
    title: 'Macaco-prego Aprisionado',
    description: 'Um macaco-prego ficou preso entre galhos e entulho na Zona de Incêndio. Libere-o com cuidado antes de tratar.',
    locationId: LocationId.FIRE_ZONE,
    severity: 'critica',
    status: 'disponivel',
    completedStepIds: [],
    xpReward: 250,
    rewardClaimed: false,
  },
];

export interface VeterinaryCampStation {
  id: CampStationId;
  name: string;
  description: string;
  x: number;
  y: number;
  radius: number;
}

/**
 * 7 functional Veterinary Center stations integrated directly into the existing
 * Acampamento Veterinário structures without blocking existing colliders.
 */
export const CAMP_VET_STATIONS: VeterinaryCampStation[] = [
  {
    id: 'triagem',
    name: 'Área de Triagem',
    description: 'Recebimento de animais resgatados e avaliação clínica inicial.',
    x: 1295,
    y: 935,
    radius: 95,
  },
  {
    id: 'atendimento',
    name: 'Mesa de Atendimento',
    description: 'Consulta completa das fichas clínicas e execução de procedimentos.',
    x: 1135,
    y: 1015,
    radius: 95,
  },
  {
    id: 'primeiros_socorros',
    name: 'Área de Primeiros Socorros',
    description: 'Estabilização rápida de lesões, queimaduras e exposição à fumaça.',
    x: 1385,
    y: 1020,
    radius: 85,
  },
  {
    id: 'recuperacao',
    name: 'Área de Recuperação',
    description: 'Espaço silencioso onde animais estabilizados evoluem gradualmente.',
    x: 1525,
    y: 955,
    radius: 100,
  },
  {
    id: 'observacao',
    name: 'Área de Observação',
    description: 'Monitoramento contínuo de sinais vitais e comportamento natural.',
    x: 1515,
    y: 1110,
    radius: 95,
  },
  {
    id: 'estoque',
    name: 'Estoque de Suprimentos',
    description: 'Retirada de equipamentos de resgate, macas, caixas e materiais médicos.',
    x: 1090,
    y: 925,
    radius: 105,
  },
  {
    id: 'soltura',
    name: 'Preparação para Soltura',
    description: 'Avaliação final e retorno seguro de animais aptos ao seu habitat.',
    x: 1230,
    y: 1140,
    radius: 90,
  },
];

/** Equipment available for requisition at the camp's Estoque de Suprimentos */
export const CAMP_SUPPLY_STOCK: Array<{itemId: string; label: string; quantity: number}> = [
  {itemId: 'gazes', label: 'Gazes Estéreis', quantity: 2},
  {itemId: 'ataduras', label: 'Ataduras de Campo', quantity: 2},
  {itemId: 'curativos', label: 'Curativos Protetores', quantity: 2},
  {itemId: 'antisseptico', label: 'Solução Antisséptica', quantity: 1},
  {itemId: 'agua_potavel', label: 'Água Potável Lacrada', quantity: 1},
  {itemId: 'kit_veterinario', label: 'Kit Veterinário', quantity: 1},
  {itemId: 'luvas_protecao', label: 'Luvas de Proteção', quantity: 1},
  {itemId: 'termometro_vet', label: 'Termômetro Vet.', quantity: 1},
  {itemId: 'lanterna_exame', label: 'Lanterna de Exame', quantity: 1},
  {itemId: 'caixa_transporte', label: 'Caixa de Transporte', quantity: 1},
  {itemId: 'maca_veterinaria', label: 'Maca Veterinária', quantity: 1},
  {itemId: 'recipiente_agua_vet', label: 'Recipiente de Água Animal', quantity: 1},
  {itemId: 'protecao_fumaca', label: 'Proteção contra Fumaça', quantity: 1},
  {itemId: 'contencao_segura', label: 'Kit de Contenção Segura', quantity: 1},
  {itemId: 'monitor_clinico', label: 'Monitor Clínico', quantity: 1},
];
