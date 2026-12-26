import type {DialogueSequence} from '../engine/types';

/**
 * Interactive RPG dialogue sequences covering key story beats,
 * secondary character introductions, ethical decisions with real
 * consequences, the Research Clearing twist, and Season 1 finale.
 * Zero harmful choices toward wildlife; no soft-locks.
 */
export const DIALOGUE_SEQUENCES: Record<string, DialogueSequence> = {
  dlg_cap01_intro: {
    id: 'dlg_cap01_intro',
    title: 'Chamado na Frequência de Emergência',
    chapterId: 1,
    nodes: [
      {
        id: 'n1',
        speakerId: 'dra_clara',
        text: 'Atenção, Base VET-01! Aqui é a Dra. Clara. A tempestade desta madrugada derrubou a torre da Clareira de Pesquisa e perdemos o link estadual.',
        nextNodeId: 'n2',
      },
      {
        id: 'n2',
        speakerId: 'lucas_arara',
        text: 'Estou na margem do rio com a equipe da comunidade. O ar tem cheiro leve de fumaça vindo do sul, e vimos pegadas diferentes perto do cais.',
        nextNodeId: 'n3',
      },
      {
        id: 'n3',
        speakerId: 'dra_clara',
        text: 'Até restabelecermos a comunicação, você coordena a base em campo. Por onde prefere priorizar o reconhecimento inicial?',
        options: [
          {
            id: 'opt_cap01_clinic',
            label: 'Priorizar triagem e revisar a Mesa de Campo',
            decisionKey: 'cap01_priority',
            decisionValue: 'clinica',
            trustDelta: 8,
            xpBonus: 25,
            grantItemId: 'gazes',
            grantItemQty: 1,
            effectSummary: '+Confiança com Dra. Clara · +1 Gaze Estéril',
          },
          {
            id: 'opt_cap01_river',
            label: 'Apoiar imediatamente a vigilância da Margem do Rio',
            decisionKey: 'cap01_priority',
            decisionValue: 'comunidade',
            trustDelta: 8,
            xpBonus: 25,
            grantItemId: 'agua_potavel',
            grantItemQty: 1,
            effectSummary: '+Confiança com Lucas/Dona Iara · +1 Água Potável',
          },
        ],
      },
    ],
  },

  dlg_cap02_tracks: {
    id: 'dlg_cap02_tracks',
    title: 'Pegadas na Lama',
    chapterId: 2,
    nodes: [
      {
        id: 'n1',
        speakerId: 'lucas_arara',
        text: 'As marcas frescas na margem mostram uma capivara apoiando menos uma das patas. Mais à frente, ouvi o alarme das araras-vermelhas.',
        nextNodeId: 'n2',
      },
      {
        id: 'n2',
        speakerId: 'dona_iara',
        text: 'O rio fala antes dos aparelhos. Quando a fauna foge para a parte alta do barranco, algo incomoda a mata ao sul. Siga devagar e respeite o tempo dos animais.',
        nextNodeId: 'n3',
      },
      {
        id: 'n3',
        speakerId: 'protagonist',
        text: 'Vou documentar os sinais clínicos antes de qualquer intervenção e registrar as espécies que encontrarmos no caminho.',
      },
    ],
  },

  dlg_cap03_wings: {
    id: 'dlg_cap03_wings',
    title: 'Primeira Estabilização',
    chapterId: 3,
    nodes: [
      {
        id: 'n1',
        speakerId: 'dra_clara',
        text: 'Excelente trabalho na triagem! Lembrando: cada procedimento deve ser precedido de exame clínico e dos materiais corretos no acampamento.',
        nextNodeId: 'n2',
      },
      {
        id: 'n2',
        speakerId: 'lucas_arara',
        text: 'Se precisarem de ataduras ou caixa de transporte, o Estoque de Suprimentos da base está aberto. Vou vigiar as trilhas da mata enquanto isso.',
      },
    ],
  },

  dlg_cap04_smoke: {
    id: 'dlg_cap04_smoke',
    title: 'Fumaça no Horizonte',
    chapterId: 4,
    nodes: [
      {
        id: 'n1',
        speakerId: 'lucas_arara',
        text: 'Consegui ler os ventos da Encruzilhada Sul. Há fuligem seca cobrindo a trilha leste — e uma transmissão curta no rádio indicava que o Prof. Rafael voltou sozinho à Clareira de Pesquisa.',
        nextNodeId: 'n2',
      },
      {
        id: 'n2',
        speakerId: 'prof_rafael',
        text: '(Rádio com chiado) ...a bateria não falhou sozinha... os cabos da torre foram... preciso recuperar os cadernos antes da tempestade...',
        nextNodeId: 'n3',
      },
      {
        id: 'n3',
        speakerId: 'dra_clara',
        text: 'A comunicação caiu de novo. Como devemos organizar o alerta à região?',
        options: [
          {
            id: 'opt_cap04_warn_comm',
            label: 'Avisar a Comunidade da Ribanceira primeiro',
            decisionKey: 'cap04_alert',
            decisionValue: 'comunidade_primeiro',
            trustDelta: 10,
            xpBonus: 30,
            grantDocId: 'doc_smoke_notice',
            effectSummary: '+Confiança com Dona Iara · +Documento de alerta',
          },
          {
            id: 'opt_cap04_rescue_logs',
            label: 'Priorizar busca pelos registros da Clareira de Pesquisa',
            decisionKey: 'cap04_alert',
            decisionValue: 'dados_primeiro',
            trustDelta: 10,
            xpBonus: 30,
            grantItemId: 'curativos',
            grantItemQty: 1,
            effectSummary: '+Confiança com Dra. Clara · +1 Curativo Protetor',
          },
        ],
      },
    ],
  },

  dlg_cap05_alliance: {
    id: 'dlg_cap05_alliance',
    title: 'A Aldeia da Ribanceira',
    chapterId: 5,
    nodes: [
      {
        id: 'n1',
        speakerId: 'dona_iara',
        text: 'Nossa comunidade guarda este rio há gerações. Não somos espectadores da floresta — somos parte dela. Traga respeito, e compartilharemos cada mapa seguro das cheias e das plantas.',
        nextNodeId: 'n2',
      },
      {
        id: 'n2',
        speakerId: 'lucas_arara',
        text: 'Nossos jovens monitores podem reforçar os horários silenciosos no cais e ajudar a avisar sobre animais deslocados perto da Lagoa.',
        nextNodeId: 'n3',
      },
      {
        id: 'n3',
        speakerId: 'dona_iara',
        text: 'Você firma agora a parceria permanente entre a Base VET-01 e a Comunidade da Ribanceira?',
        options: [
          {
            id: 'opt_cap05_pact',
            label: 'Firmar aliança compartilhada e coautoria nos registros',
            decisionKey: 'cap05_alliance',
            decisionValue: 'coautoria',
            trustDelta: 15,
            xpBonus: 40,
            grantDocId: 'doc_boat_inventory',
            effectSummary: '+15 Confiança com Dona Iara · +Diário da Canoa',
          },
          {
            id: 'opt_cap05_supplies',
            label: 'Criar reserva conjunta de água filtrada e monitoramento',
            decisionKey: 'cap05_alliance',
            decisionValue: 'logistica',
            trustDelta: 12,
            xpBonus: 40,
            grantItemId: 'fruta_amazonica',
            grantItemQty: 2,
            effectSummary: '+12 Confiança com Dona Iara · +2 Frutas Amazônicas',
          },
        ],
      },
    ],
  },

  dlg_cap09_twist: {
    id: 'dlg_cap09_twist',
    title: 'A Verdade na Clareira de Pesquisa',
    chapterId: 9,
    nodes: [
      {
        id: 'n1',
        speakerId: 'prof_rafael',
        text: 'Você encontrou o abrigo! Eu preciso confessar uma coisa: achei que era apenas um defeito elétrico, mas quando subi à torre vi o cabo principal cortado de propósito.',
        nextNodeId: 'n2',
      },
      {
        id: 'n2',
        speakerId: 'prof_rafael',
        text: 'Uma frente ilegal abriu trilha próxima à encosta seca e desligou o sensor térmico para esconder a fumaça dos satélites durante o temporal. Sinto muito por ter ido sem avisar.',
        nextNodeId: 'n3',
      },
      {
        id: 'n3',
        speakerId: 'dra_clara',
        text: 'Rafael, o importante agora é reunir todas as provas e religar a telemetria. Qual abordagem seguimos com as evidências?',
        options: [
          {
            id: 'opt_cap09_report',
            label: 'Enviar cópia oficial e compartilhar com a comunidade local',
            decisionKey: 'cap09_evidence',
            decisionValue: 'transparencia_total',
            trustDelta: 14,
            xpBonus: 55,
            grantDocId: 'doc_rafael_notes',
            effectSummary: '+Confiança com toda a equipe · +Caderno do Prof. Rafael',
          },
          {
            id: 'opt_cap09_secure',
            label: 'Manter sigilo tático até evacuar todos os animais do sul',
            decisionKey: 'cap09_evidence',
            decisionValue: 'sigilo_resgate',
            trustDelta: 12,
            xpBonus: 55,
            grantItemId: 'antisseptico',
            grantItemQty: 1,
            effectSummary: '+Confiança com Prof. Rafael · +1 Antisséptico',
          },
        ],
      },
    ],
  },

  dlg_cap11_fire: {
    id: 'dlg_cap11_fire',
    title: 'Coração de Fogo',
    chapterId: 11,
    nodes: [
      {
        id: 'n1',
        speakerId: 'lucas_arara',
        text: 'A visibilidade na Zona de Incêndio está crítica. Identificamos quatro casos urgentes: uma anta com inalação de fumaça, um filhote de onça queimado, uma arara deslocada e um macaco-prego aprisionado.',
        nextNodeId: 'n2',
      },
      {
        id: 'n2',
        speakerId: 'dra_clara',
        text: 'Mantenha atenção à sua própria temperatura corporal e hidratação. Nenhuma vida é salva se a equipe desmaiar no campo.',
      },
    ],
  },

  dlg_cap15_finale: {
    id: 'dlg_cap15_finale',
    title: 'Guardiões da Vida — Encerramento da Temporada',
    chapterId: 15,
    nodes: [
      {
        id: 'n1',
        speakerId: 'dona_iara',
        text: 'O rio voltou a correr claro sob o silêncio das vitórias-régias. Nossas crianças, os pesquisadores e os animais respiram o mesmo amanhã.',
        nextNodeId: 'n2',
      },
      {
        id: 'n2',
        speakerId: 'prof_rafael',
        text: 'A torre de telemetria transmite novamente em sinal limpo. As evidências chegaram às autoridades competentes e a Área de Preservação agora é santuário reconhecido.',
        nextNodeId: 'n3',
      },
      {
        id: 'n3',
        speakerId: 'dra_clara',
        text: 'Você transformou uma emergência em esperança. Como deseja selar a Carta do Santuário Guardiões da Vida?',
        options: [
          {
            id: 'opt_cap15_edu',
            label: 'Consagrar como Centro Comunitário de Educação Ambiental',
            decisionKey: 'cap15_legacy',
            decisionValue: 'educacao_comunitaria',
            trustDelta: 20,
            xpBonus: 150,
            grantDocId: 'doc_sanctuary_charter',
            effectSummary: 'Final Guardiões da Comunidade · +Carta do Santuário',
          },
          {
            id: 'opt_cap15_sanctuary',
            label: 'Consagrar como Santuário Permanente de Reabilitação',
            decisionKey: 'cap15_legacy',
            decisionValue: 'santuario_permanente',
            trustDelta: 20,
            xpBonus: 150,
            grantDocId: 'doc_sanctuary_charter',
            effectSummary: 'Final Santuário Vivo · +Carta do Santuário',
          },
        ],
      },
    ],
  },
};

export function getDialogueById(id: string): DialogueSequence | undefined {
  return DIALOGUE_SEQUENCES[id];
}
