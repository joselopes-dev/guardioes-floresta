import draClaraPortrait from '../../assets/images/portrait_dra_clara_clean_1798297722885.jpg';
import donaIaraPortrait from '../../assets/images/portrait_dona_iara_1798297701140.jpg';
import lucasAraraPortrait from '../../assets/images/portrait_lucas_arara_1798297702180.jpg';
import profRafaelPortrait from '../../assets/images/portrait_prof_rafael_1798297702467.jpg';
import type {NpcId, NpcProfile} from '../engine/types';

/**
 * Secondary campaign characters of Amazônia — Guardiões da Vida.
 * Portrayed respectfully with authentic roles combining field science,
 * wildlife conservation, and Amazonian riverside community leadership.
 */
export const NPC_CATALOG: Record<NpcId, NpcProfile> = {
  dra_clara: {
    id: 'dra_clara',
    name: 'Dra. Clara Mendonça',
    role: 'Coordenadora de Pesquisa',
    origin: 'Estação Ecológica Rio Verdejante',
    personality: 'Analítica, acolhedora e firme em protocolos éticos',
    backstory:
      'Bióloga de campo há vinte anos na bacia amazônica. Estava em coleta a montante quando a tempestade derrubou a repetidora e deixou a Base VET-01 isolada. Orienta a equipe pelo rádio portátil e valida os dados científicos para a proteção oficial da reserva.',
    portrait: draClaraPortrait,
    initialTrust: 65,
    relatedChapterIds: [1, 3, 4, 8, 10, 12, 13, 15],
  },
  dona_iara: {
    id: 'dona_iara',
    name: 'Dona Iara Tapajós',
    role: 'Liderança Comunitária Ribeirinha',
    origin: 'Comunidade da Ribanceira',
    personality: 'Serena, sábia e profundamente ligada ao rio',
    backstory:
      'Nasceu às margens do Rio Verdejante e conhece cada ciclo de cheia, vazante e flora medicinal segura da região. Sua liderança articula os moradores na vigilância ambiental e garante que ciência e saber ribeirinho caminhem juntos na defesa da fauna.',
    portrait: donaIaraPortrait,
    initialTrust: 60,
    relatedChapterIds: [2, 5, 7, 12, 14, 15],
  },
  lucas_arara: {
    id: 'lucas_arara',
    name: 'Lucas Arara',
    role: 'Guia Florestal e Monitor Ambiental',
    origin: 'Comunidade da Ribanceira',
    personality: 'Observador, ágil e bem-humorado',
    backstory:
      'Jovem monitor capacitado em mapeamento por trilhas e identificação de pegadas. Foi o primeiro a notar o avanço silencioso de fumaça ao sul e atua como elo prático entre o acampamento veterinário e as clareiras mais fechadas da mata.',
    portrait: lucasAraraPortrait,
    initialTrust: 58,
    relatedChapterIds: [1, 2, 3, 5, 6, 8, 9, 11, 13, 14],
  },
  prof_rafael: {
    id: 'prof_rafael',
    name: 'Prof. Rafael Teixeira',
    role: 'Engenheiro Ambiental e Telecomunicações',
    origin: 'Antigo Posto da Clareira de Pesquisa',
    personality: 'Pragmático, autocrítico e dedicado',
    backstory:
      'Projetou a torre de telemetria instalada na Clareira de Pesquisa para detectar calor anormal em tempo real. Quando descobriu que relatórios anteriores foram arquivados sem resposta, decidiu voltar sozinho à mata — e descobriu indícios preocupantes de sabotagem no painel solar.',
    portrait: profRafaelPortrait,
    initialTrust: 45,
    relatedChapterIds: [4, 6, 9, 10, 11, 12, 15],
  },
};

export const NPC_LIST: NpcProfile[] = [
  NPC_CATALOG.dra_clara,
  NPC_CATALOG.dona_iara,
  NPC_CATALOG.lucas_arara,
  NPC_CATALOG.prof_rafael,
];

export function getNpcProfile(id: NpcId): NpcProfile {
  return NPC_CATALOG[id];
}
