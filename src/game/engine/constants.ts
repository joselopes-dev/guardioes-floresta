import {FaunaDensity, GraphicsQuality, TimeOfDayPreset, WeatherPreset, type GameSettings} from './types';

/**
 * Central gameplay, world, physics, and persistence constants.
 */

export const WORLD_CONFIG = {
  WIDTH: 3840,
  HEIGHT: 2880,
  TILE_SIZE: 64,
  PLAYER_SPAWN_X: 1290,
  PLAYER_SPAWN_Y: 1030,
  WALK_SPEED: 195,
  RUN_SPEED: 325,
  ACCELERATION: 1550,
  DRAG: 1450,
  INTERACTION_RADIUS: 118,
  PLAYER_BODY_RADIUS: 16,
  PLAYER_FOOT_OFFSET_Y: 22,
} as const;

export const SAVE_CONFIG = {
  DB_NAME: 'amazonia_guardioes_db',
  DB_VERSION: 1,
  SCHEMA_VERSION: 6,
  DEFAULT_SLOT_ID: 'slot_primary',
  SETTINGS_KEY: 'user_settings',
} as const;

export const HAZARDS_CONFIG = {
  MAX_FIRE_PARTICLES: 36,
  MAX_SMOKE_PARTICLES: 28,
  MAX_EMBER_PARTICLES: 24,
  POACHER_LOD_DIST: 1350,
  FIRE_SPREAD_INTERVAL_SEC: 4.5,
  FLOOD_WARNING_LEVEL: 0.35,
  FLOOD_HIGH_LEVEL: 0.65,
  FLOOD_CRITICAL_LEVEL: 0.85,
  CAMP_SAFE_X: 1300,
  CAMP_SAFE_Y: 1010,
  CAMP_SAFE_RADIUS: 410,
} as const;

export const SURVIVAL_CONSTANTS = {
  STAMINA_RUN_DRAIN_PER_SEC: 22,
  STAMINA_IDLE_REGEN_PER_SEC: 20,
  STAMINA_WALK_REGEN_PER_SEC: 11,
  EXHAUSTION_RECOVERY_THRESHOLD: 24,
  HYDRATION_PASSIVE_DRAIN_PER_SEC: 0.09,
  HYDRATION_RUN_EXTRA_DRAIN_PER_SEC: 0.22,
  HUNGER_PASSIVE_DRAIN_PER_SEC: 0.075,
  HUNGER_RUN_EXTRA_DRAIN_PER_SEC: 0.14,
  ENERGY_PASSIVE_DRAIN_PER_SEC: 0.05,
  ENERGY_RUN_EXTRA_DRAIN_PER_SEC: 0.2,
  SLEEP_PASSIVE_DRAIN_PER_SEC: 0.04,
  BASE_AMBIENT_TEMP_C: 28.4,
  RAIN_TEMP_OFFSET_C: -3.2,
  GOLDEN_HOUR_TEMP_OFFSET_C: -1.4,
  SHADE_TEMP_OFFSET_C: -1.1,
  RIVER_COOLING_OFFSET_C: -1.8,
  RUN_BODY_HEAT_OFFSET_C: 1.4,
  NORMAL_BODY_TEMP_C: 36.8,
} as const;

export const DEPTH_LAYERS = {
  GROUND: 0,
  GROUND_DECALS: 5,
  WATER: 10,
  WATER_DETAILS: 14,
  PIER_BASE: 18,
  SHADOWS: 20,
  /** Entities use dynamic Y sorting centered around BASE_Y_SORT */
  Y_SORT_BASE: 100,
  CANOPY_OVERHANG: 3200,
  ATMOSPHERE_RAYS: 3400,
  PARTICLES: 3500,
  LIGHTING_TINT: 3600,
  INTERACTION_WORLD_HINT: 3700,
} as const;

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.72,
  ambienceVolume: 0.65,
  sfxVolume: 0.8,
  muted: false,
  graphicsQuality: GraphicsQuality.HIGH,
  weatherPreset: WeatherPreset.CLEAR,
  timeOfDay: TimeOfDayPreset.GOLDEN_HOUR,
  showTouchControls: 'auto',
  invertJoystick: false,
  reducedMotion: false,
  autoDayNightCycle: true,
  faunaDensity: FaunaDensity.HIGH,
};
