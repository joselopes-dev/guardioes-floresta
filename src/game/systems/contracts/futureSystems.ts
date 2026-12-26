import type {LocationId, PlayerClassId, SaveSlotData} from '../../engine/types';

/**
 * Architectural extension contracts for future stages (Etapas 2–15).
 * No mock implementations are mounted here — these interfaces define the
 * exact integration boundaries so upcoming modules plug in without refactoring.
 */

export interface CharacterClassDefinition {
  id: PlayerClassId;
  name: string;
  baseSpeedBonus: number;
  staminaEfficiency: number;
  veterinarySkillBonus: number;
  trackingSkillBonus: number;
}

export enum AnimalAIState {
  IDLE = 'idle',
  FORAGING = 'foraging',
  FLEEING = 'fleeing',
  INJURED = 'injured',
  TRAPPED = 'trapped',
  FOLLOWING_RESCUER = 'following_rescuer',
  SAFE_AT_CAMP = 'safe_at_camp',
}

export interface AnimalEntityContract {
  speciesId: string;
  commonName: string;
  scientificName: string;
  state: AnimalAIState;
  stressLevel: number;
  healthPercent: number;
  locationId: LocationId;
}

export interface VeterinaryCaseContract {
  caseId: string;
  animalSpeciesId: string;
  symptoms: string[];
  requiredSupplies: string[];
  stabilizationProgress: number;
}

export interface InventoryItemContract {
  itemId: string;
  name: string;
  category: 'medical' | 'survival' | 'tool' | 'document' | 'material';
  quantity: number;
  maxStack: number;
}

export interface CraftingRecipeContract {
  recipeId: string;
  outputItemId: string;
  outputQuantity: number;
  ingredients: Array<{itemId: string; quantity: number}>;
  requiresStation?: 'vet_tent' | 'workbench' | 'campfire';
}

export interface BuildableStructureContract {
  structureId: string;
  kind: 'shelter' | 'enclosure' | 'watchtower' | 'solar_station' | 'water_filter';
  x: number;
  y: number;
  integrity: number;
}

export interface HazardEventContract {
  hazardId: string;
  type: 'wildfire' | 'poacher_patrol' | 'flood' | 'storm';
  severity: 1 | 2 | 3;
  centerX: number;
  centerY: number;
  radius: number;
  active: boolean;
}

export interface MissionContract {
  missionId: string;
  chapterId: number;
  title: string;
  status: 'locked' | 'active' | 'completed';
  objectives: Array<{id: string; description: string; completed: boolean}>;
}

export interface RpgProgressionContract {
  level: number;
  experience: number;
  skillPoints: number;
  unlockedPerks: string[];
}

export interface AutosaveServiceContract {
  intervalMs: number;
  schedule(getSnapshot: () => SaveSlotData): void;
  flushNow(): Promise<void>;
  stop(): void;
}
