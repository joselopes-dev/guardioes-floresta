/**
 * Core types and architectural contracts for Amazônia — Guardiões da Vida.
 * Designed to scale cleanly across all 15 chapters and future gameplay stages.
 */

export enum GameScreenState {
  LOADING = 'LOADING',
  MAIN_MENU = 'MAIN_MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
}

export enum Direction8 {
  S = 0,
  SW = 1,
  W = 2,
  NW = 3,
  N = 4,
  NE = 5,
  E = 6,
  SE = 7,
}

export enum PlayerAnimState {
  IDLE = 'idle',
  WALK = 'walk',
  RUN = 'run',
  INTERACT = 'interact',
  TREAT = 'treat',
  CARRY = 'carry',
  HURT = 'hurt',
}

export enum GraphicsQuality {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

export enum WeatherPreset {
  CLEAR = 'clear',
  MIST = 'mist',
  RAIN = 'rain',
}

export enum TimeOfDayPreset {
  MORNING = 'morning',
  MIDDAY = 'midday',
  GOLDEN_HOUR = 'golden_hour',
  NIGHT = 'night',
}

export enum PlayerClassId {
  VETERINARIAN = 'veterinarian',
  BIOLOGIST = 'biologist',
  RANGER = 'ranger',
}

export enum VeterinarianId {
  ELOISE = 'eloise',
  ELOA = 'eloa',
  NOAH = 'noah',
}

export enum LocationId {
  VET_CAMP = 'vet_camp',
  RIVER_PIER = 'river_pier',
  RIVER_BANK = 'river_bank',
  NORTH_CLEARING = 'north_clearing',
  SOUTH_TRAIL = 'south_trail',
  EAST_CANOPY = 'east_canopy',
  DEEP_FOREST = 'deep_forest',
  AMAZON_LAGOON = 'amazon_lagoon',
  FOREST_TRAILS = 'forest_trails',
  IGAPO_SWAMP = 'igapo_swamp',
  WATERFALL_AREA = 'waterfall_area',
  RESEARCH_CLEARING = 'research_clearing',
  PRESERVATION_AREA = 'preservation_area',
  FIRE_ZONE = 'fire_zone',
}

export type WaterPurityState =
  | 'contaminada'
  | 'coletada'
  | 'filtrada'
  | 'fervida'
  | 'potavel';

export type FoodFreshness = 'fresco' | 'maduro' | 'deteriorando' | 'estragado';

export type ConditionLevel = 'otima' | 'estavel' | 'atencao' | 'critica';

export interface WaterCanteenState {
  purity: WaterPurityState;
  volumeMl: number;
  capacityMl: number;
}

export interface InventoryStack {
  itemId: string;
  quantity: number;
  /** 0..100 freshness for perishable foods */
  freshness?: number;
  /** Remaining durability uses for reusable vet gear */
  durability?: number;
}

export type RescueMissionStatus =
  | 'disponivel'
  | 'descoberta'
  | 'em_andamento'
  | 'animal_localizado'
  | 'atendimento_iniciado'
  | 'animal_estabilizado'
  | 'transporte_necessario'
  | 'em_tratamento'
  | 'recuperacao'
  | 'concluida'
  | 'falha';

export type AnimalCareStage =
  | 'aguardando_atendimento'
  | 'primeiros_socorros'
  | 'estabilizado'
  | 'em_tratamento'
  | 'em_recuperacao'
  | 'apto_soltura'
  | 'devolvido_natureza';

export type CampStationId =
  | 'triagem'
  | 'atendimento'
  | 'primeiros_socorros'
  | 'recuperacao'
  | 'observacao'
  | 'estoque'
  | 'soltura';

export interface ClinicalRecord {
  animalId: string;
  speciesId: string;
  observedSigns: string[];
  examined: boolean;
  respirationChecked: boolean;
  hydrationChecked: boolean;
  mobilityChecked: boolean;
  confirmedDiagnosis: string[];
  recommendedProcedureIds: string[];
  completedProcedureIds: string[];
  careStage: AnimalCareStage;
  recoveryProgress: number; // 0..100
  atCamp: boolean;
  releasedLocationId?: LocationId;
  lastUpdatedAt: number;
  notes: string[];
}

export interface RescueMissionRecord {
  id: string;
  animalId: string;
  speciesId: string;
  title: string;
  description: string;
  locationId: LocationId;
  severity: 'moderada' | 'alta' | 'critica';
  status: RescueMissionStatus;
  completedStepIds: string[];
  xpReward: number;
  rewardClaimed: boolean;
  completedAt?: number;
}

export interface VeterinaryLogEntry {
  id: string;
  timestamp: number;
  animalId: string;
  speciesName: string;
  action: string;
  details: string;
  vetName: string;
  xpEarned: number;
}

export interface TransportState {
  animalId: string;
  speciesId: string;
  speciesName: string;
  equipmentId: string;
  equipmentName: string;
  startedAt: number;
  safetyLevel: 'adequado' | 'atencao';
}

export interface SelectedAnimalHudSummary {
  id: string;
  speciesId: string;
  name: string;
  scientificName: string;
  health: number;
  thirst: number;
  energy: number;
  stress: number;
  bodyTempC: number;
  isDangerous: boolean;
  size: 'small' | 'medium' | 'large';
  locomotion: string;
  clinicalStatus: string;
  injuries: string[];
  distance: number;
}

export interface SurvivalVitals {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  hydration: number;
  maxHydration: number;
  /** Ambient felt temperature in Celsius */
  temperature: number;
  minSafeTemp: number;
  maxSafeTemp: number;
  isExhausted: boolean;
  /** Etapa 5 extended veterinarian physiology (optional for legacy saves) */
  hunger?: number;
  thirst?: number;
  energy?: number;
  sleep?: number;
  stress?: number;
  bodyTempC?: number;
  conditionStatus?: ConditionLevel;
  activeConditions?: string[];
}

export interface PlayerPositionState {
  x: number;
  y: number;
  direction: Direction8;
}

export enum FaunaDensity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

export interface InteractionPrompt {
  id: string;
  label: string;
  actionHint: string;
  category:
    | 'inspect'
    | 'camp'
    | 'water'
    | 'sign'
    | 'equipment'
    | 'storage'
    | 'wildlife'
    | 'resource'
    | 'shelter'
    | 'clinic';
  distance: number;
}

export interface InteractionFeedback {
  id: string;
  title: string;
  message: string;
  category: InteractionPrompt['category'];
}

export interface LocationInfo {
  id: LocationId;
  name: string;
  regionLabel: string;
  description: string;
}

export interface GameSettings {
  masterVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  weatherPreset: WeatherPreset;
  timeOfDay: TimeOfDayPreset;
  showTouchControls: 'auto' | 'always' | 'never';
  invertJoystick: boolean;
  reducedMotion: boolean;
  autoDayNightCycle?: boolean;
  faunaDensity?: FaunaDensity;
}

export interface VeterinarianAttributes {
  medicine: number;
  survival: number;
  stamina: number;
  speed: number;
  carrying: number;
}

export interface VeterinarianSkill {
  id: string;
  name: string;
  description: string;
  bonusLabel: string;
}

export interface VeterinarianModifiers {
  medicalKitEfficiency: number;
  stabilizationBonus: number;
  maxStamina: number;
  staminaDrainMultiplier: number;
  staminaRegenMultiplier: number;
  hydrationDrainMultiplier: number;
  moveSpeedMultiplier: number;
  carryCapacitySlots: number;
  carryCapacityKg: number;
}

export interface CharacterIndividualSettings {
  showNameplate: boolean;
  highlightInteractables: boolean;
}

export interface SavedAnimalSnapshot {
  id: string;
  speciesId: string;
  x: number;
  y: number;
  health: number;
  stress: number;
  hunger: number;
  thirst: number;
  energy: number;
  clinicalStatus: string;
  behaviorState: string;
  isCalmed: boolean;
  injuries: string[];
}

export interface SaveSlotData {
  slotId: string;
  schemaVersion: number;
  updatedAt: number;
  playTimeSeconds: number;
  chapterId: number;
  playerClass: PlayerClassId;
  veterinarianId: VeterinarianId;
  playerName: string;
  level: number;
  experience: number;
  attributes: VeterinarianAttributes;
  skills: VeterinarianSkill[];
  characterSettings: CharacterIndividualSettings;
  carryCapacitySlots: number;
  carryCapacityKg: number;
  position: PlayerPositionState;
  vitals: SurvivalVitals;
  discoveredLocations: LocationId[];
  completedInteractions: string[];
  observedSpeciesIds?: string[];
  wildlifeStates?: SavedAnimalSnapshot[];
  inventory?: InventoryStack[];
  collectedResourceIds?: string[];
  waterCanteen?: WaterCanteenState;
  worldTimeHour?: number;
  lastRestTimeSeconds?: number;
  vetMissions?: RescueMissionRecord[];
  clinicalRecords?: ClinicalRecord[];
  vetJournal?: VeterinaryLogEntry[];
  transportState?: TransportState | null;
  unlockedVetGear?: string[];
  rescuedCount?: number;
  releasedCount?: number;
  campaign?: CampaignSaveState;
  hazards?: HazardSaveState;
}

export interface ChapterDefinition {
  id: number;
  code: string;
  title: string;
  biome: string;
  summary: string;
  playableInCurrentStage: boolean;
}

export type NpcId = 'dra_clara' | 'dona_iara' | 'lucas_arara' | 'prof_rafael';

export type CampaignObjectiveType =
  | 'visit_biome'
  | 'interact'
  | 'vet_mission_completed'
  | 'vet_rescued_count'
  | 'vet_released_count'
  | 'observe_species_count'
  | 'discovered_biomes_count'
  | 'has_item'
  | 'dialogue_done'
  | 'decision_made'
  | 'discover_doc';

export interface CampaignObjective {
  id: string;
  label: string;
  type: CampaignObjectiveType;
  target: string;
  requiredCount?: number;
  optional?: boolean;
}

export interface CampaignReward {
  xp: number;
  items?: Array<{itemId: string; quantity: number}>;
  campUpgradeId?: string;
  campUpgradeLabel?: string;
  documentId?: string;
}

export interface ChapterNarrativeDefinition extends ChapterDefinition {
  intro: string;
  locationId: LocationId;
  characterIds: NpcId[];
  speciesIds: string[];
  requiredItems: string[];
  environmentalChallenge: string;
  eventSummary: string;
  eventId: string;
  mainObjective: CampaignObjective;
  secondaryObjectives: CampaignObjective[];
  rewards: CampaignReward;
  unlockRequiresChapterId: number | null;
  nextChapterId: number | null;
  dialogueId: string;
}

export interface NpcProfile {
  id: NpcId;
  name: string;
  role: string;
  origin: string;
  personality: string;
  backstory: string;
  portrait: string;
  initialTrust: number;
  relatedChapterIds: number[];
}

export interface DialogueOption {
  id: string;
  label: string;
  nextNodeId?: string;
  decisionKey?: string;
  decisionValue?: string;
  trustDelta?: number;
  xpBonus?: number;
  grantItemId?: string;
  grantItemQty?: number;
  grantDocId?: string;
  effectSummary?: string;
}

export interface DialogueNode {
  id: string;
  speakerId: NpcId | 'protagonist' | 'narrator';
  speakerName?: string;
  text: string;
  nextNodeId?: string;
  options?: DialogueOption[];
}

export interface DialogueSequence {
  id: string;
  title: string;
  chapterId?: number;
  nodes: DialogueNode[];
}

export interface CampaignDocument {
  id: string;
  title: string;
  category: 'pesquisa' | 'comunidade' | 'protocolo' | 'evidencia';
  locationId: LocationId;
  author: string;
  summary: string;
  content: string;
  chapterId: number;
  interactableTriggerId?: string;
}

export interface SideQuestDefinition {
  id: string;
  title: string;
  description: string;
  locationId: LocationId;
  npcId: NpcId;
  objectives: CampaignObjective[];
  reward: CampaignReward;
  biodiversityFact: string;
}

export interface NarrativeLogEntry {
  id: string;
  timestamp: number;
  chapterId: number;
  title: string;
  details: string;
  category: 'capitulo' | 'decisao' | 'documento' | 'missao' | 'evento';
}

export interface CampaignSaveState {
  currentChapterId: number;
  unlockedChapterIds: number[];
  completedChapterIds: number[];
  completedObjectiveIds: string[];
  completedSideQuestIds: string[];
  claimedRewardIds: string[];
  decisions: Record<string, string>;
  npcTrust: Record<NpcId, number>;
  completedDialogueIds: string[];
  discoveredDocumentIds: string[];
  triggeredEventIds: string[];
  campUpgrades: string[];
  narrativeJournal: NarrativeLogEntry[];
}

export interface CampaignHudSummary extends CampaignSaveState {
  currentChapterTitle: string;
  currentChapterCode: string;
  activeMainObjectiveLabel: string;
  activeMainObjectiveDone: boolean;
  progressPercent: number;
}

export type FireSeverity = 'extinto' | 'brando' | 'moderado' | 'intenso';

export interface FireFocusState {
  id: string;
  label: string;
  locationId: LocationId;
  x: number;
  y: number;
  radius: number;
  intensity: number; // 0..100
  smokeRadius: number;
  scorched: boolean;
  discovered: boolean;
  spreadCooldown: number;
}

export type PoacherAIState =
  | 'patrulhando'
  | 'observando'
  | 'investigando_ruido'
  | 'procurando_animais'
  | 'perseguindo'
  | 'preparando_armadilha'
  | 'recuando'
  | 'retornando';

export interface PoacherState {
  id: string;
  groupId: string;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  headingRad: number;
  state: PoacherAIState;
  stateTimer: number;
  routeIndex: number;
  patrolRoute: Array<{x: number; y: number}>;
  sightRange: number;
  hearingRange: number;
  suspicion: number; // 0..100
  targetX: number;
  targetY: number;
  retreated: boolean;
  alertedByGroup: boolean;
}

export type TrapType =
  | 'laco_captura'
  | 'rede_abandonada'
  | 'trilha_cacadores'
  | 'ponto_clandestino';

export interface TrapState {
  id: string;
  type: TrapType;
  label: string;
  locationId: LocationId;
  x: number;
  y: number;
  discovered: boolean;
  disarmed: boolean;
  evidenceRecorded: boolean;
  linkedAnimalId?: string;
  requiredToolId?: string;
  description: string;
}

export type FloodStage = 'normal' | 'cheia_leve' | 'cheia_moderada' | 'enchente';

export interface FloodState {
  level: number; // 0..1
  stage: FloodStage;
  rainAccumulated: number; // 0..100
  rising: boolean;
  blockedRouteLabels: string[];
}

export type HazardAlertSeverity = 'info' | 'warning' | 'danger' | 'resolved';

export interface HazardAlert {
  id: string;
  category: 'incendio' | 'fumaca' | 'cacadores' | 'armadilha' | 'enchente' | 'resgate' | 'rota';
  severity: HazardAlertSeverity;
  title: string;
  message: string;
  timestamp: number;
  locationId?: LocationId;
}

export interface HazardSideMissionDef {
  id: string;
  title: string;
  category: 'incendio' | 'cacadores' | 'enchente';
  description: string;
  locationId: LocationId;
  objectiveLabel: string;
  hint: string;
  rewardXp: number;
  rewardItemId?: string;
  rewardItemQty?: number;
}

export interface HazardSaveState {
  fires: Array<Pick<FireFocusState, 'id' | 'intensity' | 'scorched' | 'discovered'>>;
  traps: Array<Pick<TrapState, 'id' | 'discovered' | 'disarmed' | 'evidenceRecorded'>>;
  poachersRetreatedIds: string[];
  floodLevel: number;
  rainAccumulated: number;
  completedMissionIds: string[];
  claimedMissionIds: string[];
  recordedEventIds: string[];
  evidencesCount: number;
  trapsDisarmedCount: number;
  firesExtinguishedCount: number;
}

export interface HazardHudSummary {
  fireDangerLevel: number; // 0..1
  smokeExposure: number; // 0..1
  activeFiresCount: number;
  poacherAlertLevel: number; // 0..1
  nearbyPoachersCount: number;
  poacherNearestState: PoacherAIState | null;
  nearbyTrapId: string | null;
  nearbyTrapLabel: string | null;
  trapsDisarmedCount: number;
  trapsTotalCount: number;
  evidencesCount: number;
  evidencesTotalCount: number;
  flood: FloodState;
  isHiddenInFoliage: boolean;
  isCrouching: boolean;
  activeAlerts: HazardAlert[];
  completedMissionIds: string[];
  claimedMissionIds: string[];
}

export interface InputSnapshot {
  moveX: number;
  moveY: number;
  running: boolean;
  crouchPressed?: boolean;
  interactPressed: boolean;
  primaryActionPressed: boolean;
  source: 'keyboard' | 'touch' | 'idle';
}

export interface HudSnapshot {
  vitals: SurvivalVitals;
  location: LocationInfo;
  position: PlayerPositionState;
  isRunning: boolean;
  isCrouching: boolean;
  animState: PlayerAnimState;
  veterinarianId: VeterinarianId;
  playerName: string;
  level: number;
  experience: number;
  attributes: VeterinarianAttributes;
  skills: VeterinarianSkill[];
  carryCapacitySlots: number;
  carryCapacityKg: number;
  isCarryingAnimal: boolean;
  chapterId: number;
  chapterTitle: string;
  playTimeSeconds: number;
  activePrompt: InteractionPrompt | null;
  discoveredCount: number;
  totalLocations: number;
  discoveredLocationIds: LocationId[];
  worldTimeHour: number;
  weatherLabel: string;
  observedSpeciesCount: number;
  totalSpeciesCount: number;
  wildlifeActiveCount: number;
  wildlifeNeedsCareCount: number;
  inventory: InventoryStack[];
  inventoryUsedSlots: number;
  inventoryUsedKg: number;
  waterCanteen: WaterCanteenState;
  survivalAlerts: string[];
  nearCampfire: boolean;
  nearWaterSource: boolean;
  canRestHere: boolean;
  restBlockedReason: string | null;
  transportState: TransportState | null;
  activeCampStation: CampStationId | null;
  vetMissions: RescueMissionRecord[];
  clinicalRecords: ClinicalRecord[];
  vetJournal: VeterinaryLogEntry[];
  selectedAnimal: SelectedAnimalHudSummary | null;
  rescuedCount: number;
  releasedCount: number;
  campaign: CampaignHudSummary;
  hazards: HazardHudSummary;
  completedInteractions: string[];
  fps: number;
}

export interface BootProgressEvent {
  progress: number;
  stageLabel: string;
}
