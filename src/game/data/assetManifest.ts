import heroMenuArt from '../../assets/images/amazon_menu_hero_1798255991923.jpg';
import pwaEmblemArt from '../../assets/images/amazon_pwa_icon_1798255992101.jpg';
import {VETERINARIAN_PROFILES} from './characters';

/**
 * Central asset manifest distinguishing finalized raster artwork from
 * procedural Canvas2D textures/spritesheets generated at runtime.
 */
export interface AssetManifestEntry {
  key: string;
  category: 'raster_final' | 'procedural_spritesheet' | 'procedural_texture' | 'audio_synthesized';
  description: string;
  replaceableInStage: string;
  src?: string;
}

export const UI_ARTWORK = {
  heroMenuBackdrop: heroMenuArt,
  appEmblem: pwaEmblemArt,
} as const;

export const ASSET_MANIFEST: AssetManifestEntry[] = [
  {
    key: 'ui_hero_backdrop',
    category: 'raster_final',
    description: 'Ilustração principal da tela inicial (acampamento veterinário amazônico ao entardecer).',
    replaceableInStage: 'Arte final integrada na Etapa 1',
    src: heroMenuArt,
  },
  ...VETERINARIAN_PROFILES.map((profile) => ({
    key: `ui_portrait_${profile.id}`,
    category: 'raster_final' as const,
    description: `Retrato 2D pintado de ${profile.name} (${profile.roleLabel}).`,
    replaceableInStage: 'Arte final integrada na Etapa 1/2',
    src: profile.portrait,
  })),
  ...VETERINARIAN_PROFILES.map((profile) => ({
    key: `ui_fullbody_${profile.id}`,
    category: 'raster_final' as const,
    description: `Modelo de corpo inteiro 2D de ${profile.name} com equipamentos veterinários, botas e mochila.`,
    replaceableInStage: 'Arte final integrada na Etapa 2',
    src: profile.fullBodyArt,
  })),
  {
    key: 'pwa_app_icon',
    category: 'raster_final',
    description: 'Emblema oficial convertido em PNG (192, 512, maskable 512 e apple-touch-icon 180).',
    replaceableInStage: 'Arte final integrada na Etapa 1',
    src: pwaEmblemArt,
  },
  {
    key: 'terrain_amazon_sector_01',
    category: 'procedural_texture',
    description:
      'Mapa de solo expandido (3840×2880 em 10 biomas: Acampamento, Floresta Densa, Margem do Rio, Lagoa Amazônica, Trilhas, Igapó, Cachoeira, Clareira de Pesquisa, Preservação e Zona de Incêndio).',
    replaceableInStage: 'Tileset ilustrado dedicado em etapas futuras (opcional)',
  },
  {
    key: 'spritesheets_veterinarians_8dir_v2',
    category: 'procedural_spritesheet',
    description:
      'Spritesheets individuais em 8 direções × 7 animações (parado, caminhando, correndo, interagindo, tratando animais, carregando animais, recebendo dano) para Eloise, Eloá e Noah.',
    replaceableInStage: 'Placeholders técnicos de alta qualidade — substituíveis por spritesheets autorais em etapas futuras',
  },
  {
    key: 'atlas_flora_amazonica',
    category: 'procedural_texture',
    description:
      'Sumaúma, Castanheira, Palmeira Açaí, Buriti, árvores/tocos queimados, cipós, juncos aquáticos, samambaias, bromélias, troncos ocos, pedras úmidas, poças de chuva e vitórias-régias.',
    replaceableInStage: 'Substituível por atlas ilustrado em etapas futuras',
  },
  {
    key: 'atlas_camp_structures',
    category: 'procedural_texture',
    description:
      'Tenda veterinária, barracas de expedição, caixas/lonas, mesa de campo, cais, pontes de madeira, torre de monitoramento abandonada, marco de preservação, canoa, lampiões e placas.',
    replaceableInStage: 'Substituível por atlas ilustrado em etapas futuras',
  },
  {
    key: 'spritesheets_wildlife_12_species',
    category: 'procedural_spritesheet',
    description:
      'Spritesheets anatômicos multi-quadros para as 12 espécies amazônicas (onça-pintada, filhote, arara-vermelha, macaco-prego, capivara, anta, peixe-boi, boto-cor-de-rosa, ariranha, preguiça, jacaré-açu e tucano).',
    replaceableInStage: 'Placeholders técnicos de alta qualidade — substituíveis por spritesheets autorais em etapas futuras',
  },
  {
    key: 'sprites_survival_resources_etapa5',
    category: 'procedural_texture',
    description:
      'Ícones pintados no mapa para coleta natural e suprimentos de pesquisa (frutas amazônicas, castanhas-do-Pará, madeira caída, folhas, fibras, carvão vegetal, baga desconhecida e cogumelo suspeito).',
    replaceableInStage: 'Substituível por sprites ilustrados dedicados em etapas futuras',
  },
  {
    key: 'etapa6_veterinary_rescue_system',
    category: 'procedural_texture',
    description:
      'Integração das 7 estações clínicas no Acampamento Veterinário, fichas clínicas individuais, protocolos de primeiros socorros e transporte seguro usando as estruturas e animações existentes.',
    replaceableInStage: 'Ícones ilustrados dedicados de equipamentos veterinários em etapas futuras (opcional)',
  },
  {
    key: 'etapa7_campaign_npc_portraits',
    category: 'raster_final',
    description:
      'Retratos 2D pintados dos 4 personagens secundários da campanha (Dra. Clara Mendonça, Dona Iara Tapajós, Lucas Arara e Prof. Rafael Teixeira).',
    replaceableInStage: 'Arte final integrada na Etapa 7',
  },
  {
    key: 'audio_rainforest_synth',
    category: 'audio_synthesized',
    description:
      'Paisagem sonora sintetizada via Web Audio API (brisa, correnteza, cantos distantes, passos e feedback de interface).',
    replaceableInStage: 'Trilhas e SFX gravados em estúdio em etapas futuras',
  },
];
