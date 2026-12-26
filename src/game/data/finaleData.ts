import {UI_ARTWORK} from './assetManifest';
import {CAMPAIGN_DOCUMENTS, SIDE_QUESTS} from './campaignDocs';
import {CHAPTER_REGISTRY} from './chapters';
import {getVeterinarianProfile} from './characters';
import {HAZARD_SIDE_MISSIONS} from './hazards';
import {NPC_CATALOG} from './npcs';
import {VeterinarianId, type HudSnapshot} from '../engine/types';

export const APP_VERSION = '1.0.0';
export const OFFICIAL_TITLE = 'Amazônia — Guardiões da Vida';
export const STORY_ARC_TITLE = 'O Silêncio do Rio Verdejante';
export const COMPLETION_STORAGE_KEY = 'amazonia_guardioes_v1_completion';

export interface CampaignCompletionStats {
  veterinarianId: VeterinarianId;
  playerName: string;
  playerRoleLabel: string;
  level: number;
  playTimeSeconds: number;
  chaptersCompleted: number;
  chaptersTotal: number;
  vetMissionsCompleted: number;
  vetMissionsTotal: number;
  rescuedCount: number;
  releasedCount: number;
  observedSpeciesCount: number;
  totalSpeciesCount: number;
  discoveredBiomesCount: number;
  totalBiomesCount: number;
  documentsFoundCount: number;
  documentsTotalCount: number;
  sideQuestsCompletedCount: number;
  sideQuestsTotalCount: number;
  trapsDisarmedCount: number;
  trapsTotalCount: number;
  evidencesCount: number;
  evidencesTotalCount: number;
  hazardMissionsCompletedCount: number;
  hazardMissionsTotalCount: number;
  activeFiresRemaining: number;
  legacyDecision: 'educacao_comunitaria' | 'santuario_permanente' | 'indefinido';
}

export interface CampaignCompletionRecord {
  version: string;
  completedAt: number;
  stats: CampaignCompletionStats;
}

export type FinaleBackdropMood =
  | 'dusk_smoke'
  | 'embers_memory'
  | 'allies_gather'
  | 'wildlife_sanctuary'
  | 'rain_clearing'
  | 'emerald_rebirth'
  | 'golden_river'
  | 'camp_reunion'
  | 'dawn_promise';

export interface FinaleScene {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  narration: string;
  quote?: {
    speaker: string;
    role: string;
    portrait: string;
    text: string;
  };
  castPortraits?: Array<{
    name: string;
    role: string;
    portrait: string;
  }>;
  badgeText?: string;
  mood: FinaleBackdropMood;
  imageSrc: string;
  durationSec: number;
}

export function buildCompletionStats(hud: HudSnapshot): CampaignCompletionStats {
  const profile = getVeterinarianProfile(hud.veterinarianId);
  const vetMissionsCompleted = hud.vetMissions.filter((m) => m.status === 'concluida').length;
  const legacyRaw = hud.campaign.decisions?.cap15_legacy;
  const legacyDecision =
    legacyRaw === 'educacao_comunitaria' || legacyRaw === 'santuario_permanente'
      ? legacyRaw
      : 'indefinido';

  return {
    veterinarianId: profile.id,
    playerName: hud.playerName || profile.name,
    playerRoleLabel: profile.roleLabel,
    level: hud.level,
    playTimeSeconds: hud.playTimeSeconds,
    chaptersCompleted: hud.campaign.completedChapterIds.length,
    chaptersTotal: CHAPTER_REGISTRY.length,
    vetMissionsCompleted,
    vetMissionsTotal: hud.vetMissions.length || 7,
    rescuedCount: hud.rescuedCount,
    releasedCount: hud.releasedCount,
    observedSpeciesCount: hud.observedSpeciesCount,
    totalSpeciesCount: hud.totalSpeciesCount,
    discoveredBiomesCount: hud.discoveredCount,
    totalBiomesCount: hud.totalLocations,
    documentsFoundCount: hud.campaign.discoveredDocumentIds.length,
    documentsTotalCount: CAMPAIGN_DOCUMENTS.length,
    sideQuestsCompletedCount: hud.campaign.completedSideQuestIds.length,
    sideQuestsTotalCount: SIDE_QUESTS.length,
    trapsDisarmedCount: hud.hazards.trapsDisarmedCount,
    trapsTotalCount: hud.hazards.trapsTotalCount,
    evidencesCount: hud.hazards.evidencesCount,
    evidencesTotalCount: hud.hazards.evidencesTotalCount,
    hazardMissionsCompletedCount: hud.hazards.completedMissionIds.length,
    hazardMissionsTotalCount: HAZARD_SIDE_MISSIONS.length,
    activeFiresRemaining: hud.hazards.activeFiresCount,
    legacyDecision,
  };
}

export function saveCompletionRecord(stats: CampaignCompletionStats): CampaignCompletionRecord {
  const record: CampaignCompletionRecord = {
    version: APP_VERSION,
    completedAt: Date.now(),
    stats,
  };
  try {
    localStorage.setItem(COMPLETION_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota / private browsing errors safely
  }
  return record;
}

export function loadCompletionRecord(): CampaignCompletionRecord | null {
  try {
    const raw = localStorage.getItem(COMPLETION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CampaignCompletionRecord;
    if (!parsed?.stats?.veterinarianId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getProtagonistFinaleRecognition(stats: CampaignCompletionStats): {
  title: string;
  line: string;
  quote: string;
} {
  switch (stats.veterinarianId) {
    case VeterinarianId.ELOISE:
      return {
        title: 'Mãos que Curam e Protegem',
        line: `Com precisão clínica e calma nos momentos mais difíceis, ${stats.playerName} transformou cada atendimento na Base VET-01 em uma segunda chance real para a fauna amazônica.`,
        quote:
          'Cada vida estabilizada lembrou a toda a equipe que a ciência só ganha sentido quando vem acompanhada de cuidado e respeito.',
      };
    case VeterinarianId.ELOA:
      return {
        title: 'Coragem que Atravessa a Mata',
        line: `Mesmo sob fumaça, chuva e trilhas alagadas, a resistência e a determinação de ${stats.playerName} mantiveram os corredores da floresta abertos para a esperança.`,
        quote:
          'Não foi pela força que vencemos o silêncio do rio — foi por nunca desistir de ouvir o que a floresta precisava.',
      };
    case VeterinarianId.NOAH:
      return {
        title: 'Olhar de Guia, Coração de Guardião',
        line: `Pelas trilhas fechadas e margens distantes, a agilidade e o senso de orientação de ${stats.playerName} levaram socorro a tempo onde poucos conseguiriam chegar.`,
        quote:
          'Conhecer cada curva da mata nos ensinou que explorar não é conquistar — é aprender a proteger o que já é vivo.',
      };
  }
}

/**
 * Generates the 9-scene emotional finale sequence reflecting strictly the
 * player's genuine, verified campaign statistics and protagonist choice.
 */
export function buildFinaleScenes(stats: CampaignCompletionStats): FinaleScene[] {
  const profile = getVeterinarianProfile(stats.veterinarianId);
  const recognition = getProtagonistFinaleRecognition(stats);

  const wildlifeLine =
    stats.rescuedCount > 0 || stats.releasedCount > 0
      ? `Durante a jornada, ${stats.rescuedCount} ${stats.rescuedCount === 1 ? 'animal foi acolhido' : 'animais foram acolhidos'} na Base VET-01 e ${stats.releasedCount} ${stats.releasedCount === 1 ? 'voltou livre' : 'voltaram livres'} ao seu habitat. ${stats.vetMissionsCompleted} de ${stats.vetMissionsTotal} protocolos veterinários foram concluídos.`
      : `A rede de proteção da Base VET-01 permaneceu ativa para os ${stats.vetMissionsTotal} casos críticos da região, pronta para receber cada atendimento que ainda precisa ser concluído em campo.`;

  const hazardsLine =
    stats.trapsDisarmedCount > 0 || stats.evidencesCount > 0
      ? `Foram desarmadas ${stats.trapsDisarmedCount} de ${stats.trapsTotalCount} armadilhas e registradas ${stats.evidencesCount} de ${stats.evidencesTotalCount} evidências para responsabilização ambiental. `
      : 'Os sinais clandestinos mapeados pela equipe continuam catalogados para que nenhum ponto da floresta fique sem vigilância. ';

  const fireLine =
    stats.activeFiresRemaining > 0
      ? `Ainda restam ${stats.activeFiresRemaining} focos monitorados na Zona de Incêndio — prova de que a guarda da Amazônia não termina com o fim da missão.`
      : 'A chuva e o monitoramento constante apagaram os focos ativos na região sul, trazendo alívio às clareiras atingidas.';

  const legacyLabel =
    stats.legacyDecision === 'educacao_comunitaria'
      ? 'Centro Comunitário de Educação Ambiental'
      : stats.legacyDecision === 'santuario_permanente'
        ? 'Santuário Permanente de Reabilitação'
        : 'Santuário Guardiões da Vida';

  return [
    {
      id: 'scene_01_arrival',
      stepNumber: 1,
      title: 'O Marco de Preservação',
      subtitle: 'Capítulo Final · Área de Preservação',
      badgeText: `${stats.chaptersCompleted}/${stats.chaptersTotal} capítulos`,
      narration: `${stats.playerName} chega ao Marco de Preservação quando o silêncio da floresta começa a mudar. Depois de atravessar ${stats.discoveredBiomesCount} de ${stats.totalBiomesCount} biomas conectados, a Carta do Santuário enfim está selada.`,
      mood: 'dusk_smoke',
      imageSrc: UI_ARTWORK.heroMenuBackdrop,
      durationSec: 7.5,
    },
    {
      id: 'scene_02_scars',
      stepNumber: 2,
      title: 'As Marcas da Jornada',
      subtitle: 'O preço do descuido e o valor da vigília',
      narration: `${hazardsLine}${fireLine}`,
      mood: 'embers_memory',
      imageSrc: UI_ARTWORK.heroMenuBackdrop,
      durationSec: 8,
    },
    {
      id: 'scene_03_allies',
      stepNumber: 3,
      title: 'Os Guardiões que Caminharam Juntos',
      subtitle: 'Ciência e comunidade lado a lado',
      narration:
        'Ninguém protege uma floresta sozinho. A coragem científica da Base VET-01 uniu-se à sabedoria de quem nasce, cresce e escuta as águas do Rio Verdejante há gerações.',
      castPortraits: [
        {
          name: NPC_CATALOG.dra_clara.name,
          role: NPC_CATALOG.dra_clara.role,
          portrait: NPC_CATALOG.dra_clara.portrait,
        },
        {
          name: NPC_CATALOG.dona_iara.name,
          role: NPC_CATALOG.dona_iara.role,
          portrait: NPC_CATALOG.dona_iara.portrait,
        },
        {
          name: NPC_CATALOG.lucas_arara.name,
          role: NPC_CATALOG.lucas_arara.role,
          portrait: NPC_CATALOG.lucas_arara.portrait,
        },
        {
          name: NPC_CATALOG.prof_rafael.name,
          role: NPC_CATALOG.prof_rafael.role,
          portrait: NPC_CATALOG.prof_rafael.portrait,
        },
      ],
      quote: {
        speaker: NPC_CATALOG.dona_iara.name,
        role: NPC_CATALOG.dona_iara.role,
        portrait: NPC_CATALOG.dona_iara.portrait,
        text: 'Quando o rio e a ciência se respeitam, até o vento muda de direção.',
      },
      mood: 'allies_gather',
      imageSrc: UI_ARTWORK.heroMenuBackdrop,
      durationSec: 8.5,
    },
    {
      id: 'scene_04_wildlife',
      stepNumber: 4,
      title: 'As Vidas Protegidas na Mata',
      subtitle: `${stats.observedSpeciesCount}/${stats.totalSpeciesCount} espécies catalogadas`,
      badgeText: `${stats.rescuedCount} resgatados · ${stats.releasedCount} soltos`,
      narration: wildlifeLine,
      mood: 'wildlife_sanctuary',
      imageSrc: UI_ARTWORK.heroMenuBackdrop,
      durationSec: 8,
    },
    {
      id: 'scene_05_recovery',
      stepNumber: 5,
      title: 'A Floresta Respira Outra Vez',
      subtitle: 'Da fuligem ao verde renovado',
      narration:
        'A chuva fina lava as folhas marcadas pela fumaça. A torre de telemetria volta a enviar sinais limpos e ${stats.documentsFoundCount} de ${stats.documentsTotalCount} documentos da expedição agora servem de memória viva para a região.'.replace(
          '${stats.documentsFoundCount}',
          String(stats.documentsFoundCount),
        ).replace('${stats.documentsTotalCount}', String(stats.documentsTotalCount)),
      mood: 'rain_clearing',
      imageSrc: UI_ARTWORK.heroMenuBackdrop,
      durationSec: 7.5,
    },
    {
      id: 'scene_06_life_returns',
      stepNumber: 6,
      title: 'O Retorno da Vida',
      subtitle: 'O dossel volta a cantar',
      narration:
        'Ao longe, araras-vermelhas cruzam o céu âmbar em direção às copas altas. Sem armadilhas silenciosas nos corredores principais, as trilhas voltam a pertencer a quem sempre viveu nelas.',
      mood: 'emerald_rebirth',
      imageSrc: UI_ARTWORK.heroMenuBackdrop,
      durationSec: 7.5,
    },
    {
      id: 'scene_07_river',
      stepNumber: 7,
      title: 'O Rio Volta a Cantar',
      subtitle: 'De silêncio a esperança',
      narration:
        'O Rio Verdejante reflete novamente as estrelas e as vitórias-régias. A água que alimenta ribeirinhos, capivaras, ariranhas, botos e peixes-boi volta a ser símbolo de continuidade e futuro.',
      quote: {
        speaker: NPC_CATALOG.prof_rafael.name,
        role: NPC_CATALOG.prof_rafael.role,
        portrait: NPC_CATALOG.prof_rafael.portrait,
        text: 'Desta vez o sinal não vai se perder. O mundo inteiro saberá que esta mata tem quem a defenda.',
      },
      mood: 'golden_river',
      imageSrc: UI_ARTWORK.heroMenuBackdrop,
      durationSec: 8,
    },
    {
      id: 'scene_08_camp_reunion',
      stepNumber: 8,
      title: recognition.title,
      subtitle: `Base VET-01 · ${stats.playerName}`,
      narration: recognition.line,
      quote: {
        speaker: stats.playerName,
        role: profile.roleLabel,
        portrait: profile.portrait,
        text: recognition.quote,
      },
      mood: 'camp_reunion',
      imageSrc: profile.fullBodyArt,
      durationSec: 8.5,
    },
    {
      id: 'scene_09_promise',
      stepNumber: 9,
      title: legacyLabel,
      subtitle: 'Amazônia — Guardiões da Vida',
      narration:
        'Proteger a Amazônia não é apenas salvar um animal por vez — é defender os rios que correm, as raízes que sustentam o céu, as comunidades que cuidam da terra e o equilíbrio que mantém toda a vida respirando junta.',
      mood: 'dawn_promise',
      imageSrc: UI_ARTWORK.heroMenuBackdrop,
      durationSec: 9,
    },
  ];
}

export interface CreditSection {
  heading: string;
  entries: Array<{label: string; value: string}>;
}

/**
 * Credits strictly honoring the fictional story cast, station entities,
 * and technical stack — zero invented real people or organizations.
 */
export const GAME_CREDITS: CreditSection[] = [
  {
    heading: 'Protagonistas (Veterinários de Campo)',
    entries: [
      {label: 'Eloise', value: 'Especialista em Tratamento e Estabilização Clínica'},
      {label: 'Eloá', value: 'Especialista em Sobrevivência e Resistência na Mata'},
      {label: 'Noah', value: 'Especialista em Exploração e Resgate Ágil'},
    ],
  },
  {
    heading: 'Guardiões da História',
    entries: [
      {label: NPC_CATALOG.dra_clara.name, value: NPC_CATALOG.dra_clara.role},
      {label: NPC_CATALOG.dona_iara.name, value: NPC_CATALOG.dona_iara.role},
      {label: NPC_CATALOG.lucas_arara.name, value: NPC_CATALOG.lucas_arara.role},
      {label: NPC_CATALOG.prof_rafael.name, value: NPC_CATALOG.prof_rafael.role},
    ],
  },
  {
    heading: 'Locais da Narrativa',
    entries: [
      {label: 'Base VET-01', value: 'Acampamento Veterinário do Rio Verdejante'},
      {label: 'Comunidade da Ribanceira', value: 'Parceria tradicional de vigilância e memória do rio'},
      {label: 'Área de Preservação', value: 'Santuário Guardiões da Vida'},
    ],
  },
  {
    heading: 'Arquitetura & Tecnologias Utilizadas',
    entries: [
      {label: 'Interface', value: 'React 19, TypeScript, Tailwind CSS v4, Lucide Icons'},
      {label: 'Motor 2D', value: 'Phaser e HTML5 Canvas'},
      {label: 'Áudio', value: 'Paisagem sonora e trilha original sintetizada via Web Audio API'},
      {label: 'Persistência & PWA', value: 'IndexedDB (esquema v6), Service Worker e Web App Manifest'},
      {label: 'Edição', value: `Versão ${APP_VERSION} — Edição de Lançamento`},
    ],
  },
];
