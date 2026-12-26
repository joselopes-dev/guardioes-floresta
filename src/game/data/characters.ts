import eloisePortrait from '../../assets/images/protagonist_portrait_1798255992359.jpg';
import eloaPortrait from '../../assets/images/portrait_eloa_1798257155173.jpg';
import noahPortrait from '../../assets/images/portrait_noah_1798257154941.jpg';
import eloiseFullBody from '../../assets/images/fullbody_eloise_1798257572004.jpg';
import eloaFullBody from '../../assets/images/fullbody_eloa_1798257573906.jpg';
import noahFullBody from '../../assets/images/fullbody_noah_1798257573214.jpg';
import {
  VeterinarianId,
  type VeterinarianAttributes,
  type VeterinarianModifiers,
  type VeterinarianSkill,
} from '../engine/types';

export interface VeterinarianSpritePalette {
  skinBase: string;
  skinShade: string;
  hairDark: string;
  hairHighlight: string;
  hairStyle: 'ponytail' | 'braid' | 'short_wavy';
  shirt: string;
  shirtShade: string;
  vest: string;
  vestShade: string;
  bandana: string;
  bandanaAccent: string;
  glove: string;
  gloveShade: string;
  pants: string;
  pantsShade: string;
  boot: string;
  packLeather: string;
  packShade: string;
  shoulderScale: number;
  hasStubble: boolean;
  accessory: 'stethoscope' | 'rope_radio' | 'binoculars';
}

export interface VeterinarianProfile {
  id: VeterinarianId;
  name: string;
  genderLabel: 'Feminino' | 'Masculino';
  roleLabel: string;
  specialty: string;
  personality: string;
  bio: string;
  portrait: string;
  fullBodyArt: string;
  sheetKey: string;
  attributes: VeterinarianAttributes;
  skills: VeterinarianSkill[];
  modifiers: VeterinarianModifiers;
  spritePalette: VeterinarianSpritePalette;
}

/**
 * Balanced roster of the three playable veterinarians (attribute sums = 375 each).
 * No character obsoletes the others: Eloise excels at medical stabilization,
 * Eloá at forest endurance/survival, and Noah at mobility & equipment carrying.
 */
export const VETERINARIAN_PROFILES: VeterinarianProfile[] = [
  {
    id: VeterinarianId.ELOISE,
    name: 'Eloise',
    genderLabel: 'Feminino',
    roleLabel: 'Veterinária Clínica',
    specialty: 'Tratamento e Estabilização de Animais',
    personality: 'Cuidadosa e determinada',
    bio: 'Especialista em triagem médica na mata, extrai o máximo rendimento dos kits veterinários e estabiliza animais feridos com precisão.',
    portrait: eloisePortrait,
    fullBodyArt: eloiseFullBody,
    sheetKey: 'player_sheet_eloise',
    attributes: {
      medicine: 94,
      survival: 72,
      stamina: 69,
      speed: 70,
      carrying: 70,
    },
    skills: [
      {
        id: 'eloise_medkit_efficiency',
        name: 'Mãos Precisas',
        description: 'Maior eficiência no uso de kits médicos e curativos.',
        bonusLabel: '+25% kits médicos',
      },
      {
        id: 'eloise_stabilization',
        name: 'Protocolo de Triagem',
        description: 'Bônus na estabilização de animais feridos.',
        bonusLabel: '+28% estabilização',
      },
    ],
    modifiers: {
      medicalKitEfficiency: 1.25,
      stabilizationBonus: 1.28,
      maxStamina: 100,
      staminaDrainMultiplier: 1.0,
      staminaRegenMultiplier: 1.0,
      hydrationDrainMultiplier: 1.0,
      moveSpeedMultiplier: 1.0,
      carryCapacitySlots: 12,
      carryCapacityKg: 20,
    },
    spritePalette: {
      skinBase: '#d69a70',
      skinShade: '#b2754e',
      hairDark: '#1c1816',
      hairHighlight: '#382d26',
      hairStyle: 'ponytail',
      shirt: '#2e6b46',
      shirtShade: '#1d472e',
      vest: '#bfa776',
      vestShade: '#927c51',
      bandana: '#238a7a',
      bandanaAccent: '#df9642',
      glove: '#6e4c34',
      gloveShade: '#4a3120',
      pants: '#4d5440',
      pantsShade: '#33382a',
      boot: '#4b301f',
      packLeather: '#7c4c2b',
      packShade: '#513019',
      shoulderScale: 1.0,
      hasStubble: false,
      accessory: 'stethoscope',
    },
  },
  {
    id: VeterinarianId.ELOA,
    name: 'Eloá',
    genderLabel: 'Feminino',
    roleLabel: 'Veterinária de Sobrevivência',
    specialty: 'Sobrevivência e Resistência na Floresta',
    personality: 'Corajosa e aventureira',
    bio: 'Habituada às trilhas úmidas e ao clima amazônico, suporta longos deslocamentos com fôlego elevado e rápida recuperação física.',
    portrait: eloaPortrait,
    fullBodyArt: eloaFullBody,
    sheetKey: 'player_sheet_eloa',
    attributes: {
      medicine: 70,
      survival: 94,
      stamina: 92,
      speed: 65,
      carrying: 54,
    },
    skills: [
      {
        id: 'eloa_endurance',
        name: 'Fôlego da Floresta',
        description: 'Maior resistência física e menor perda de hidratação.',
        bonusLabel: '+20 stamina · -16% gasto',
      },
      {
        id: 'eloa_recovery',
        name: 'Ritmo Constante',
        description: 'Recuperação de stamina mais eficiente ao descansar ou caminhar.',
        bonusLabel: '+28% recuperação',
      },
    ],
    modifiers: {
      medicalKitEfficiency: 1.0,
      stabilizationBonus: 1.0,
      maxStamina: 120,
      staminaDrainMultiplier: 0.84,
      staminaRegenMultiplier: 1.28,
      hydrationDrainMultiplier: 0.85,
      moveSpeedMultiplier: 1.03,
      carryCapacitySlots: 12,
      carryCapacityKg: 22,
    },
    spritePalette: {
      skinBase: '#bc7f58',
      skinShade: '#8f5b3a',
      hairDark: '#362119',
      hairHighlight: '#5e3c2b',
      hairStyle: 'braid',
      shirt: '#588c82',
      shirtShade: '#385f58',
      vest: '#c4aa7e',
      vestShade: '#947c56',
      bandana: '#d19b3e',
      bandanaAccent: '#7a4f22',
      glove: '#66452e',
      gloveShade: '#422c1d',
      pants: '#4e4b3c',
      pantsShade: '#333026',
      boot: '#4b2f1d',
      packLeather: '#754627',
      packShade: '#4c2c16',
      shoulderScale: 0.99,
      hasStubble: false,
      accessory: 'rope_radio',
    },
  },
  {
    id: VeterinarianId.NOAH,
    name: 'Noah',
    genderLabel: 'Masculino',
    roleLabel: 'Veterinário Explorador',
    specialty: 'Exploração Rápida e Resgate',
    personality: 'Inteligente e observador',
    bio: 'Especialista em navegação e logística de campo, desloca-se com agilidade superior e transporta mais equipamentos de resgate.',
    portrait: noahPortrait,
    fullBodyArt: noahFullBody,
    sheetKey: 'player_sheet_noah',
    attributes: {
      medicine: 66,
      survival: 63,
      stamina: 68,
      speed: 90,
      carrying: 88,
    },
    skills: [
      {
        id: 'noah_mobility',
        name: 'Passo Ágil',
        description: 'Maior velocidade de deslocamento em trilhas e clareiras.',
        bonusLabel: '+14% velocidade',
      },
      {
        id: 'noah_capacity',
        name: 'Logística de Campo',
        description: 'Maior capacidade de transporte de equipamentos e suprimentos.',
        bonusLabel: '16 espaços · 28 kg',
      },
    ],
    modifiers: {
      medicalKitEfficiency: 1.0,
      stabilizationBonus: 1.0,
      maxStamina: 105,
      staminaDrainMultiplier: 0.96,
      staminaRegenMultiplier: 1.04,
      hydrationDrainMultiplier: 0.96,
      moveSpeedMultiplier: 1.14,
      carryCapacitySlots: 16,
      carryCapacityKg: 28,
    },
    spritePalette: {
      skinBase: '#cc9168',
      skinShade: '#a16a45',
      hairDark: '#17191a',
      hairHighlight: '#323638',
      hairStyle: 'short_wavy',
      shirt: '#2a5f3b',
      shirtShade: '#1b3f27',
      vest: '#5c6966',
      vestShade: '#3d4745',
      bandana: '#a4643f',
      bandanaAccent: '#693d24',
      glove: '#4d463e',
      gloveShade: '#302c27',
      pants: '#3f4539',
      pantsShade: '#282c24',
      boot: '#40291b',
      packLeather: '#6b4226',
      packShade: '#442815',
      shoulderScale: 1.08,
      hasStubble: true,
      accessory: 'binoculars',
    },
  },
];

export const DEFAULT_VETERINARIAN_ID: VeterinarianId = VeterinarianId.ELOISE;

export function getVeterinarianProfile(id?: VeterinarianId | string): VeterinarianProfile {
  return (
    VETERINARIAN_PROFILES.find((profile) => profile.id === id) ?? VETERINARIAN_PROFILES[0]
  );
}
