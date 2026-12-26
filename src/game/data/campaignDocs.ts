import {
  LocationId,
  type CampaignDocument,
  type SideQuestDefinition,
} from '../engine/types';

/**
 * 10 discoverable scientific, community, and field-evidence documents
 * anchored strictly to real existing interactables and biomes.
 */
export const CAMPAIGN_DOCUMENTS: CampaignDocument[] = [
  {
    id: 'doc_log_base_01',
    title: 'Boletim de Isolamento — Base VET-01',
    category: 'protocolo',
    locationId: LocationId.VET_CAMP,
    author: 'Dra. Clara Mendonça',
    summary: 'Registro da queda de sinal após a tempestade e plano inicial de proteção da fauna.',
    content:
      'Às 03h18 da madrugada, a repetidora principal da Clareira de Pesquisa parou de responder. As baterias solares do Acampamento Veterinário seguem ativas, mas sem telemetria externa não conseguimos confirmar se a fumaça ao sul vem de foco natural ou abertura irregular de trilha. Prioridade absoluta: preservar vidas, manter reservas de água limpa e documentar cada evidência.',
    chapterId: 1,
    interactableTriggerId: 'interact_field_desk',
  },
  {
    id: 'doc_river_cycles',
    title: 'Caderno das Cheias do Rio Verdejante',
    category: 'comunidade',
    locationId: LocationId.RIVER_BANK,
    author: 'Dona Iara Tapajós',
    summary: 'Observações comunitárias sobre margens, cardumes, capivaras e pontos seguros de coleta.',
    content:
      'Há trinta anos anotamos o dia em que o rio encobre os bancos de areia. Quando a água sobe depressa antes do tempo, filhotes de capivara e ariranhas ficam isolados nos barrancos mais baixos. Sempre fervemos ou filtramos a água retirada perto da margem leste e jamais deixamos resíduos próximos aos ninhos de quelônios.',
    chapterId: 2,
    interactableTriggerId: 'interact_river_water',
  },
  {
    id: 'doc_canary_trails',
    title: 'Mapa de Trilhas e Aves Indicadoras',
    category: 'pesquisa',
    locationId: LocationId.FOREST_TRAILS,
    author: 'Lucas Arara',
    summary: 'Correlação entre deslocamento de araras-vermelhas, tucanos e alterações no dossel.',
    content:
      'Araras e tucanos funcionam como sentinelas da floresta: quando silenciam ou voam em bandos apressados no sentido norte, há perturbação acústica ou calor intenso ao sul. Marquei os corredores de sombra das trilhas para facilitar o retorno das equipes sem estressar os grupos.',
    chapterId: 3,
    interactableTriggerId: 'interact_sign_north',
  },
  {
    id: 'doc_smoke_notice',
    title: 'Aviso de Fumaça — Encruzilhada Sul',
    category: 'evidencia',
    locationId: LocationId.FOREST_TRAILS,
    author: 'Lucas Arara',
    summary: 'Primeiro alerta sobre fuligem seca encontrada junto à saída para o Igapó e Zona de Incêndio.',
    content:
      'Encontrei cinzas leves e pegadas de botas pesadas seguindo para leste da encruzilhada sul, em direção oposta à comunidade ribeirinha. Vento de fim de tarde empurra a fumaça diretamente para os abrigos de preguiças e primatas.',
    chapterId: 4,
    interactableTriggerId: 'interact_sign_fork',
  },
  {
    id: 'doc_boat_inventory',
    title: 'Diário de Bordo — Canoa Guardiã I',
    category: 'comunidade',
    locationId: LocationId.RIVER_BANK,
    author: 'Dona Iara Tapajós',
    summary: 'Rotas seguras entre o cais, as várzeas do Igapó e os bancos de reprodução do peixe-boi.',
    content:
      'O casco da Guardiã I carrega dois remos de cedro reaproveitado e corda trançada de fibra vegetal. A comunidade combina horários silenciosos de travessia ao amanhecer para que botos-cor-de-rosa e peixes-boi não se assustem nos canais mais estreitos.',
    chapterId: 5,
    interactableTriggerId: 'interact_canoe',
  },
  {
    id: 'doc_lagoon_balance',
    title: 'Ficha da Lagoa das Vitórias-Régias',
    category: 'pesquisa',
    locationId: LocationId.AMAZON_LAGOON,
    author: 'Dra. Clara Mendonça',
    summary: 'Importância da lagoa como berçário silencioso para peixes-boi e aves aquáticas.',
    content:
      'A Lagoa Amazônica apresenta baixa correnteza e abundante vegetação flutuante, servindo como refúgio natural durante picos de calor e fumaça. O mirante foi posicionado para permitir observação científica à distância sem invadir a linha de alimentação.',
    chapterId: 7,
    interactableTriggerId: 'interact_lagoon_dock',
  },
  {
    id: 'doc_rafael_notes',
    title: 'Caderno Úmido da Clareira de Pesquisa',
    category: 'evidencia',
    locationId: LocationId.RESEARCH_CLEARING,
    author: 'Prof. Rafael Teixeira',
    summary: 'Anotações interrompidas sobre cortes intencionais no cabo de energia da torre.',
    content:
      'Voltei ao abrigo abandonado às pressas. O fusível não queimou por raio: alguém desconectou o painel solar e levou a placa de telemetria antes da tempestade. Deixei cópia do mapa de sensores térmicos no depósito da torre caso a Dra. Clara consiga enviar reforço.',
    chapterId: 9,
    interactableTriggerId: 'interact_research_tarp',
  },
  {
    id: 'doc_sensor_blueprint',
    title: 'Relatório de Telemetria — Torre Antiga',
    category: 'protocolo',
    locationId: LocationId.RESEARCH_CLEARING,
    author: 'Prof. Rafael Teixeira',
    summary: 'Protocolo técnico para religar o monitoramento de temperatura, fumaça e corredor de fauna.',
    content:
      'Com o painel reserva da Base VET-01 e o cabo de diagnóstico intacto, a antena pode operar em baixa potência por rádio VHF local. Assim que o sinal voltar, conseguiremos emitir alertas automáticos para a comunidade da Ribanceira antes de qualquer frente de calor.',
    chapterId: 10,
    interactableTriggerId: 'interact_sensor_tower',
  },
  {
    id: 'doc_supply_manifest',
    title: 'Protocolo de Suprimentos Éticos',
    category: 'protocolo',
    locationId: LocationId.VET_CAMP,
    author: 'Equipe VET-01',
    summary: 'Diretrizes de estoque, água potável e uso responsável de kits de resgate.',
    content:
      'Cada ferramenta retirada do depósito deve ser registrada na ficha veterinária correspondente. Evite excesso de peso na mochila para não comprometer o deslocamento nas trilhas alagadas e priorize sempre a segurança do animal e da equipe.',
    chapterId: 1,
    interactableTriggerId: 'interact_storage',
  },
  {
    id: 'doc_sanctuary_charter',
    title: 'Carta do Santuário Guardiões da Vida',
    category: 'comunidade',
    locationId: LocationId.PRESERVATION_AREA,
    author: 'Dona Iara & Dra. Clara',
    summary: 'Acordo conjunto entre cientistas e ribeirinhos declarando a Área de Preservação como refúgio permanente.',
    content:
      'Este marco sela o compromisso entre a Estação VET-01 e a Comunidade da Ribanceira: proteger os corredores de onça-pintada, os berçários aquáticos da lagoa e as trilhas de alimentação. A floresta permanece viva porque é cuidada por todos que nela habitam e trabalham com respeito.',
    chapterId: 15,
    interactableTriggerId: 'interact_preserve_marker',
  },
];

/**
 * 8 optional exploration, research, biodiversity, and camp-support side quests
 * strictly bound to existing biomes, interactables, species, and items.
 */
export const SIDE_QUESTS: SideQuestDefinition[] = [
  {
    id: 'sq_camp_audit',
    title: 'Check-list da Base VET-01',
    description: 'Revise a tenda veterinária, o depósito de suprimentos e a fogueira segura para garantir a operação do acampamento.',
    locationId: LocationId.VET_CAMP,
    npcId: 'dra_clara',
    objectives: [
      {id: 'sq_camp_tent', label: 'Inspecionar a Tenda Veterinária', type: 'interact', target: 'interact_vet_tent'},
      {id: 'sq_camp_storage', label: 'Conferir o Depósito de Suprimentos', type: 'interact', target: 'interact_storage'},
      {id: 'sq_camp_fire', label: 'Verificar a Fogueira Protegida', type: 'interact', target: 'interact_campfire'},
    ],
    reward: {
      xp: 90,
      items: [{itemId: 'gazes', quantity: 2}],
      campUpgradeId: 'triagem_organizada',
      campUpgradeLabel: 'Triagem Organizada (+eficiência)',
    },
    biodiversityFact:
      'Bases de pesquisa na Amazônia reduzem drasticamente o impacto humano usando energia solar e contenção rigorosa de brasas.',
  },
  {
    id: 'sq_fauna_atlas_1',
    title: 'Atlas Vivo da Amazônia I',
    description: 'Observe e registre ao menos 5 espécies silvestres diferentes sem perturbar seus comportamentos naturais.',
    locationId: LocationId.RIVER_BANK,
    npcId: 'lucas_arara',
    objectives: [
      {id: 'sq_obs_5', label: 'Registrar 5 espécies no campo', type: 'observe_species_count', target: 'any', requiredCount: 5},
    ],
    reward: {
      xp: 120,
      items: [{itemId: 'castanha_para', quantity: 2}],
    },
    biodiversityFact:
      'A bacia amazônica abriga mais de 1.300 espécies de aves e cerca de 430 de mamíferos registradas pela ciência.',
  },
  {
    id: 'sq_fauna_atlas_2',
    title: 'Atlas Vivo da Amazônia II',
    description: 'Amplie o levantamento de biodiversidade observando todas as 12 espécies catalogadas na região.',
    locationId: LocationId.PRESERVATION_AREA,
    npcId: 'dra_clara',
    objectives: [
      {id: 'sq_obs_12', label: 'Registrar todas as 12 espécies', type: 'observe_species_count', target: 'any', requiredCount: 12},
    ],
    reward: {
      xp: 260,
      items: [{itemId: 'monitor_clinico', quantity: 1}],
      campUpgradeId: 'atlas_completo',
      campUpgradeLabel: 'Acervo de Biodiversidade Completo',
    },
    biodiversityFact:
      'Predadores de topo como a onça-pintada e dispersores como a anta e a arara mantêm o equilíbrio inteiro das florestas tropicais.',
  },
  {
    id: 'sq_explore_north',
    title: 'Nascentes do Norte',
    description: 'Visite a Área de Cachoeira e o mirante da Lagoa Amazônica para mapear fontes hídricas limpas.',
    locationId: LocationId.WATERFALL_AREA,
    npcId: 'dona_iara',
    objectives: [
      {id: 'sq_visit_wf', label: 'Chegar à Área de Cachoeira', type: 'visit_biome', target: LocationId.WATERFALL_AREA},
      {id: 'sq_visit_lagoon', label: 'Visitar o Mirante da Lagoa', type: 'interact', target: 'interact_lagoon_dock'},
    ],
    reward: {
      xp: 110,
      items: [{itemId: 'agua_potavel', quantity: 2}],
    },
    biodiversityFact:
      'Áreas alagadas e lagoas amazônicas atuam como filtros naturais e regulam a temperatura e a umidade das regiões vizinhas.',
  },
  {
    id: 'sq_research_archive',
    title: 'Arquivos Perdidos da Pesquisa',
    description: 'Encontre os registros deixados pelo Prof. Rafael no Abrigo Abandonado e na Torre de Monitoramento.',
    locationId: LocationId.RESEARCH_CLEARING,
    npcId: 'prof_rafael',
    objectives: [
      {id: 'sq_doc_rafael', label: 'Examinar o Abrigo Abandonado', type: 'interact', target: 'interact_research_tarp'},
      {id: 'sq_doc_tower', label: 'Inspecionar a Torre de Monitoramento', type: 'interact', target: 'interact_sensor_tower'},
    ],
    reward: {
      xp: 150,
      items: [{itemId: 'antisseptico', quantity: 1}],
      campUpgradeId: 'telemetria_recuperada',
      campUpgradeLabel: 'Telemetria de Baixa Potência',
    },
    biodiversityFact:
      'Sensores acústicos e térmicos permitem detectar incêndios precocemente e acompanhar animais sem capturas invasivas.',
  },
  {
    id: 'sq_full_exploration',
    title: 'Cartógrafo do Setor Verdejante',
    description: 'Explore e registre todas as 10 regiões conectadas do mapa amazônico.',
    locationId: LocationId.FOREST_TRAILS,
    npcId: 'lucas_arara',
    objectives: [
      {id: 'sq_biomes_10', label: 'Descobrir os 10 biomas', type: 'discovered_biomes_count', target: 'all', requiredCount: 10},
    ],
    reward: {
      xp: 220,
      items: [{itemId: 'racao_emergencia', quantity: 2}],
    },
    biodiversityFact:
      'Conectar fragmentos de mata preservada cria corredores ecológicos indispensáveis para o deslocamento seguro da fauna.',
  },
  {
    id: 'sq_river_tradition',
    title: 'Aliança das Águas',
    description: 'Inspecione a canoa Guardiã I e leia os sinais da encruzilhada sul para apoiar a vigilância ribeirinha.',
    locationId: LocationId.RIVER_BANK,
    npcId: 'dona_iara',
    objectives: [
      {id: 'sq_canoe', label: 'Inspecionar a Canoa Guardiã I', type: 'interact', target: 'interact_canoe'},
      {id: 'sq_fork', label: 'Ler a placa da Encruzilhada Sul', type: 'interact', target: 'interact_sign_fork'},
    ],
    reward: {
      xp: 100,
      items: [{itemId: 'fruta_amazonica', quantity: 2}],
    },
    biodiversityFact:
      'O conhecimento tradicional ribeirinho sobre cheias, árvores frutíferas e rotas silenciosas é essencial para a conservação.',
  },
  {
    id: 'sq_botanical_prep',
    title: 'Reserva de Campo Sustentável',
    description: 'Mantenha ao menos um recipiente de hidratação ou kit veterinário pronto e registre a placa do santuário.',
    locationId: LocationId.PRESERVATION_AREA,
    npcId: 'dona_iara',
    objectives: [
      {id: 'sq_marker', label: 'Ler o Marco de Preservação', type: 'interact', target: 'interact_preserve_marker'},
      {id: 'sq_vet_item', label: 'Possuir Curativos Protetores', type: 'has_item', target: 'curativos', requiredCount: 1},
    ],
    reward: {
      xp: 130,
      items: [{itemId: 'ataduras', quantity: 2}],
    },
    biodiversityFact:
      'Coletar apenas frutas maduras e madeira caída garante que a floresta continue alimentando cutias, araras e macacos.',
  },
];

export function getDocumentById(id: string): CampaignDocument | undefined {
  return CAMPAIGN_DOCUMENTS.find((d) => d.id === id);
}

export function getSideQuestById(id: string): SideQuestDefinition | undefined {
  return SIDE_QUESTS.find((q) => q.id === id);
}
