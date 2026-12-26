import {SURVIVAL_CONSTANTS} from '../../engine/constants';
import {
  TimeOfDayPreset,
  WeatherPreset,
  type ConditionLevel,
  type SurvivalVitals,
  type VeterinarianModifiers,
} from '../../engine/types';

export interface SurvivalTickContext {
  dt: number;
  isMoving: boolean;
  isRunning: boolean;
  nearRiver: boolean;
  underCanopyShade: boolean;
  weather: WeatherPreset;
  timeOfDay: TimeOfDayPreset;
  /** Optional Etapa 5 environmental factors (safe defaults when omitted) */
  worldTimeHour?: number;
  inFireZone?: boolean;
  nearCampfire?: boolean;
  inShelter?: boolean;
  inWater?: boolean;
  hasRainPoncho?: boolean;
  canteenNeedsPurify?: boolean;
  /** Optional Etapa 8 dynamic hazard exposure (0..1) */
  fireDangerLevel?: number;
  smokeExposure?: number;
}

export interface ConsumeEffectInput {
  hungerRestore?: number;
  thirstRestore?: number;
  hydrationRestore?: number;
  energyRestore?: number;
  healthDelta?: number;
  stressDelta?: number;
}

export interface RestSafetyContext {
  inDeepWater: boolean;
  inFireZone: boolean;
  nearDangerousPredator: boolean;
  inCampOrShelter: boolean;
  hasHammock: boolean;
  isRaining: boolean;
}

export interface RestSafetyResult {
  canRest: boolean;
  reason: string | null;
}

const DEFAULT_MODIFIERS: VeterinarianModifiers = {
  medicalKitEfficiency: 1,
  stabilizationBonus: 1,
  maxStamina: 100,
  staminaDrainMultiplier: 1,
  staminaRegenMultiplier: 1,
  hydrationDrainMultiplier: 1,
  moveSpeedMultiplier: 1,
  carryCapacitySlots: 12,
  carryCapacityKg: 20,
};

const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

const CONDITION_LABELS: Record<string, string> = {
  hipotermia: 'Frio intenso — busque abrigo ou fogueira',
  exaustao_calor: 'Calor excessivo — hidrate-se e procure sombra',
  desidratacao: 'Desidratação — beba água purificada',
  chuva_prolongada: 'Exposição à chuva — procure abrigo',
  inalacao_fumaca: 'Fumaça na zona de incêndio — afaste-se',
  fadiga_severa: 'Fadiga elevada — descanse no acampamento',
  fome_intensa: 'Fome elevada — consuma um alimento seguro',
};

function hydrateMissingVitals(v: SurvivalVitals, maxStamina: number): SurvivalVitals {
  return {
    ...v,
    maxStamina,
    stamina: clamp(v.stamina, 0, maxStamina),
    hunger: clamp(v.hunger ?? 92, 0, 100),
    thirst: clamp(v.thirst ?? v.hydration ?? 92, 0, 100),
    energy: clamp(v.energy ?? 94, 0, 100),
    sleep: clamp(v.sleep ?? 95, 0, 100),
    stress: clamp(v.stress ?? 8, 0, 100),
    bodyTempC: clamp(v.bodyTempC ?? SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C, 33, 41),
    conditionStatus: v.conditionStatus ?? 'otima',
    activeConditions: v.activeConditions ? [...v.activeConditions] : [],
  };
}

/**
 * Survival vitals controller applying the chosen veterinarian's passive traits:
 * - Eloise: higher medical kit restoration & stabilization efficiency
 * - Eloá: higher max stamina, lower drain, faster recovery & hydration/rain resistance
 * - Noah: balanced stamina profile supporting faster exploration & heavier gear
 */
export class SurvivalSystem {
  private vitals: SurvivalVitals;
  private modifiers: VeterinarianModifiers;
  private rainExposureSec = 0;

  constructor(initial: SurvivalVitals, modifiers: VeterinarianModifiers = DEFAULT_MODIFIERS) {
    this.modifiers = {...modifiers};
    this.vitals = hydrateMissingVitals(initial, this.modifiers.maxStamina);
    this.recomputeConditionState(false, false);
  }

  getVitals(): SurvivalVitals {
    return {
      ...this.vitals,
      activeConditions: [...(this.vitals.activeConditions ?? [])],
    };
  }

  getModifiers(): VeterinarianModifiers {
    return {...this.modifiers};
  }

  setVitals(next: SurvivalVitals, modifiers?: VeterinarianModifiers): void {
    if (modifiers) {
      this.modifiers = {...modifiers};
    }
    this.vitals = hydrateMissingVitals(next, this.modifiers.maxStamina);
    this.rainExposureSec = 0;
    this.recomputeConditionState(false, false);
  }

  restoreHydration(amount: number): void {
    this.vitals.hydration = clamp(this.vitals.hydration + amount, 0, this.vitals.maxHydration);
    this.vitals.thirst = clamp((this.vitals.thirst ?? this.vitals.hydration) + amount, 0, 100);
    this.recomputeConditionState(false, false);
  }

  /** Uses active veterinarian's medical kit efficiency (Eloise +25%). */
  applyMedicalTreatment(baseHealAmount: number): number {
    const effectiveHeal = Math.round(baseHealAmount * this.modifiers.medicalKitEfficiency);
    this.vitals.health = clamp(this.vitals.health + effectiveHeal, 0, this.vitals.maxHealth);
    this.vitals.stress = clamp((this.vitals.stress ?? 0) - 6, 0, 100);
    this.recomputeConditionState(false, false);
    return effectiveHeal;
  }

  restoreHealth(amount: number): void {
    this.vitals.health = clamp(this.vitals.health + amount, 0, this.vitals.maxHealth);
    this.recomputeConditionState(false, false);
  }

  /** Applies results from InventorySystem.consumeItem or drinkFromCanteen */
  applyConsumeEffect(effect: ConsumeEffectInput): void {
    if (effect.hungerRestore) {
      this.vitals.hunger = clamp((this.vitals.hunger ?? 80) + effect.hungerRestore, 0, 100);
    }
    if (effect.thirstRestore) {
      this.vitals.thirst = clamp((this.vitals.thirst ?? this.vitals.hydration) + effect.thirstRestore, 0, 100);
    }
    if (effect.hydrationRestore) {
      this.vitals.hydration = clamp(
        this.vitals.hydration + effect.hydrationRestore,
        0,
        this.vitals.maxHydration,
      );
    }
    if (effect.energyRestore) {
      this.vitals.energy = clamp((this.vitals.energy ?? 80) + effect.energyRestore, 0, 100);
    }
    if (effect.healthDelta) {
      this.vitals.health = clamp(this.vitals.health + effect.healthDelta, 5, this.vitals.maxHealth);
    }
    if (effect.stressDelta) {
      this.vitals.stress = clamp((this.vitals.stress ?? 0) + effect.stressDelta, 0, 100);
    }
    this.recomputeConditionState(false, false);
  }

  /** Evaluates whether sleeping/resting is safe at the current position */
  evaluateRestSafety(ctx: RestSafetyContext): RestSafetyResult {
    if (ctx.inDeepWater) {
      return {canRest: false, reason: 'Não é possível descansar dentro da água.'};
    }
    if (ctx.inFireZone) {
      return {canRest: false, reason: 'Zona de incêndio insegura para descanso.'};
    }
    if (ctx.nearDangerousPredator) {
      return {canRest: false, reason: 'Predador perigoso próximo — afaste-se primeiro.'};
    }
    if (!ctx.inCampOrShelter && !ctx.hasHammock) {
      return {
        canRest: false,
        reason: 'Vá até a tenda do acampamento, abrigo ou leve uma rede de descanso.',
      };
    }
    if (!ctx.inCampOrShelter && ctx.isRaining) {
      return {canRest: false, reason: 'Chuva forte — procure um abrigo coberto.'};
    }
    return {canRest: true, reason: null};
  }

  /** Recovers energy, sleep, stamina, stress and temperature after resting safely */
  applyRest(hours: number, inCampShelter: boolean): void {
    const safeHours = clamp(hours, 1, 10);
    const qualityMult = inCampShelter ? 1.0 : 0.82;
    this.vitals.sleep = clamp((this.vitals.sleep ?? 50) + safeHours * 18 * qualityMult, 0, 100);
    this.vitals.energy = clamp((this.vitals.energy ?? 50) + safeHours * 16 * qualityMult, 0, 100);
    this.vitals.stamina = this.vitals.maxStamina;
    this.vitals.isExhausted = false;
    this.vitals.stress = clamp((this.vitals.stress ?? 0) - safeHours * 9 * qualityMult, 0, 100);
    this.vitals.health = clamp(this.vitals.health + safeHours * 4 * qualityMult, 5, this.vitals.maxHealth);
    // Modest realistic metabolic cost of sleeping
    this.vitals.hunger = clamp((this.vitals.hunger ?? 80) - safeHours * 2.2, 8, 100);
    this.vitals.thirst = clamp((this.vitals.thirst ?? this.vitals.hydration) - safeHours * 2.6, 8, 100);
    this.vitals.hydration = clamp(this.vitals.hydration - safeHours * 2.6, 8, this.vitals.maxHydration);
    this.vitals.bodyTempC =
      (this.vitals.bodyTempC ?? SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C) +
      (SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C -
        (this.vitals.bodyTempC ?? SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C)) *
        0.75;
    this.rainExposureSec = 0;
    this.recomputeConditionState(false, false);
  }

  canRun(): boolean {
    const energy = this.vitals.energy ?? 100;
    return !this.vitals.isExhausted && this.vitals.stamina > 2 && energy > 6;
  }

  /** Concise non-intrusive Portuguese survival alerts */
  getAlerts(canteenNeedsPurify = false): string[] {
    const out: string[] = [];
    for (const code of this.vitals.activeConditions ?? []) {
      const text = CONDITION_LABELS[code];
      if (text) out.push(text);
    }
    if (canteenNeedsPurify) {
      out.push('Cantil com água não purificada — filtre ou ferva');
    }
    return out;
  }

  update(ctx: SurvivalTickContext): void {
    const dt = Math.min(Math.max(0, ctx.dt), 0.25);
    const actuallyRunning = ctx.isMoving && ctx.isRunning && this.canRun();
    const isNight =
      ctx.worldTimeHour !== undefined
        ? ctx.worldTimeHour < 6 || ctx.worldTimeHour > 19.2
        : ctx.timeOfDay === TimeOfDayPreset.NIGHT;
    const isRaining = ctx.weather === WeatherPreset.RAIN;

    // Track gentle rain exposure (mitigated by shelter or poncho; Eloá resists better)
    if (isRaining && !ctx.inShelter && !ctx.hasRainPoncho) {
      const rainScale = this.modifiers.hydrationDrainMultiplier < 1 ? 0.65 : 1.0;
      this.rainExposureSec = Math.min(180, this.rainExposureSec + dt * rainScale);
    } else {
      this.rainExposureSec = Math.max(0, this.rainExposureSec - dt * (ctx.nearCampfire ? 3.5 : 1.5));
    }

    // Stamina dynamics scaled by character endurance & recovery traits
    const energy = this.vitals.energy ?? 100;
    const sleep = this.vitals.sleep ?? 100;
    const hunger = this.vitals.hunger ?? 100;
    const fatigueFactor = energy < 25 || sleep < 25 ? 0.65 : 1.0;

    if (actuallyRunning) {
      const drain =
        SURVIVAL_CONSTANTS.STAMINA_RUN_DRAIN_PER_SEC * this.modifiers.staminaDrainMultiplier;
      this.vitals.stamina = Math.max(0, this.vitals.stamina - drain * dt);
      if (this.vitals.stamina <= 0.1) {
        this.vitals.isExhausted = true;
      }
    } else {
      const baseRegen = ctx.isMoving
        ? SURVIVAL_CONSTANTS.STAMINA_WALK_REGEN_PER_SEC
        : SURVIVAL_CONSTANTS.STAMINA_IDLE_REGEN_PER_SEC;
      const hungerRegenPenalty = hunger < 20 ? 0.72 : 1.0;
      const regen =
        baseRegen * this.modifiers.staminaRegenMultiplier * fatigueFactor * hungerRegenPenalty;
      this.vitals.stamina = Math.min(this.vitals.maxStamina, this.vitals.stamina + regen * dt);
      if (
        this.vitals.isExhausted &&
        this.vitals.stamina >= SURVIVAL_CONSTANTS.EXHAUSTION_RECOVERY_THRESHOLD
      ) {
        this.vitals.isExhausted = false;
      }
    }

    // Hydration & thirst consumption scaled by heat, running, fire zone & vet traits
    const heatMult = ctx.inFireZone ? 1.55 : ctx.timeOfDay === TimeOfDayPreset.MIDDAY ? 1.2 : 1.0;
    const hydroDrain =
      (SURVIVAL_CONSTANTS.HYDRATION_PASSIVE_DRAIN_PER_SEC +
        (actuallyRunning ? SURVIVAL_CONSTANTS.HYDRATION_RUN_EXTRA_DRAIN_PER_SEC : 0)) *
      this.modifiers.hydrationDrainMultiplier *
      heatMult;
    this.vitals.hydration = clamp(
      this.vitals.hydration - hydroDrain * dt,
      0,
      this.vitals.maxHydration,
    );
    this.vitals.thirst = clamp(
      (this.vitals.thirst ?? this.vitals.hydration) - hydroDrain * dt * 1.05,
      0,
      100,
    );

    // Gradual hunger consumption
    const hungerDrain =
      (SURVIVAL_CONSTANTS.HUNGER_PASSIVE_DRAIN_PER_SEC +
        (actuallyRunning ? SURVIVAL_CONSTANTS.HUNGER_RUN_EXTRA_DRAIN_PER_SEC : 0)) *
      (this.modifiers.hydrationDrainMultiplier < 1 ? 0.88 : 1.0);
    this.vitals.hunger = clamp(hunger - hungerDrain * dt, 0, 100);

    // Gradual energy & sleep consumption (increases while fleeing active fire)
    const fireLevel = clamp(ctx.fireDangerLevel ?? (ctx.inFireZone ? 0.5 : 0), 0, 1);
    const smokeLevel = clamp(ctx.smokeExposure ?? (ctx.inFireZone ? 0.4 : 0), 0, 1);
    const fleeFireExtra = actuallyRunning && (fireLevel > 0.1 || smokeLevel > 0.2) ? 0.18 : 0;
    const energyDrain =
      (SURVIVAL_CONSTANTS.ENERGY_PASSIVE_DRAIN_PER_SEC +
        (actuallyRunning ? SURVIVAL_CONSTANTS.ENERGY_RUN_EXTRA_DRAIN_PER_SEC : 0) +
        fleeFireExtra +
        (isRaining && !ctx.inShelter ? 0.06 : 0)) *
      this.modifiers.staminaDrainMultiplier;
    const energyRecover = !ctx.isMoving && (ctx.inShelter || ctx.nearCampfire) ? 0.35 : 0;
    this.vitals.energy = clamp(energy - energyDrain * dt + energyRecover * dt, 0, 100);

    const sleepDrain =
      SURVIVAL_CONSTANTS.SLEEP_PASSIVE_DRAIN_PER_SEC * (isNight ? 1.35 : 1.0);
    this.vitals.sleep = clamp(sleep - sleepDrain * dt, 0, 100);

    // Environmental felt temperature
    let targetTemp = SURVIVAL_CONSTANTS.BASE_AMBIENT_TEMP_C;
    if (ctx.worldTimeHour !== undefined) {
      const h = ((ctx.worldTimeHour % 24) + 24) % 24;
      if (h < 6 || h > 20) targetTemp -= 4.4;
      else if (h < 9) targetTemp -= 2.0;
      else if (h >= 12 && h <= 15.5) targetTemp += 2.6;
      else if (h >= 16.5 && h <= 19) targetTemp += SURVIVAL_CONSTANTS.GOLDEN_HOUR_TEMP_OFFSET_C;
    } else if (ctx.timeOfDay === TimeOfDayPreset.GOLDEN_HOUR) {
      targetTemp += SURVIVAL_CONSTANTS.GOLDEN_HOUR_TEMP_OFFSET_C;
    } else if (ctx.timeOfDay === TimeOfDayPreset.MORNING) {
      targetTemp -= 2.0;
    } else if (ctx.timeOfDay === TimeOfDayPreset.NIGHT) {
      targetTemp -= 4.2;
    }
    if (isRaining) targetTemp += SURVIVAL_CONSTANTS.RAIN_TEMP_OFFSET_C;
    else if (ctx.weather === WeatherPreset.MIST) targetTemp -= 1.5;
    if (ctx.underCanopyShade) targetTemp += SURVIVAL_CONSTANTS.SHADE_TEMP_OFFSET_C;
    if (ctx.nearRiver || ctx.inWater) targetTemp += SURVIVAL_CONSTANTS.RIVER_COOLING_OFFSET_C;
    if (ctx.nearCampfire) targetTemp += 3.6;
    if (ctx.inFireZone || fireLevel > 0.1) targetTemp += 4.2 + fireLevel * 5.8;
    if (actuallyRunning) targetTemp += SURVIVAL_CONSTANTS.RUN_BODY_HEAT_OFFSET_C;

    this.vitals.temperature += (targetTemp - this.vitals.temperature) * Math.min(1, dt * 0.5);

    // Body temperature shifts smoothly toward thermal balance
    let targetBody = SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C;
    if (this.vitals.temperature < 21 || (isRaining && isNight && !ctx.inShelter)) {
      targetBody -= ctx.hasRainPoncho ? 0.6 : 1.5;
    } else if (ctx.inFireZone || fireLevel > 0.15 || this.vitals.temperature > 34) {
      targetBody += 1.0 + fireLevel * 1.6;
    }
    if (ctx.nearCampfire) {
      targetBody += (SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C - targetBody) * 0.65;
    }
    const bodyTemp = this.vitals.bodyTempC ?? SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C;
    this.vitals.bodyTempC = clamp(bodyTemp + (targetBody - bodyTemp) * Math.min(1, dt * 0.08), 33.5, 40.5);

    // Stress rises gently under hazards / severe deprivation, calms near camp
    let stressDelta = 0;
    if (ctx.inFireZone || smokeLevel > 0.25) stressDelta += 1.2 + smokeLevel * 1.2;
    if (isRaining && !ctx.inShelter && !ctx.hasRainPoncho) stressDelta += 0.35;
    if ((this.vitals.hunger ?? 100) < 22) stressDelta += 0.3;
    if (this.vitals.hydration < 22) stressDelta += 0.35;
    if (isNight && !ctx.nearCampfire && !ctx.inShelter) stressDelta += 0.25;
    if (ctx.nearCampfire || ctx.inShelter) stressDelta -= 1.2;
    else if (stressDelta === 0) stressDelta -= 0.35;
    this.vitals.stress = clamp((this.vitals.stress ?? 0) + stressDelta * dt, 0, 100);

    // Fair, gradual health impact only under severe prolonged hazards (never instant death!)
    let healthDelta = 0;
    if (this.vitals.hydration < 8 || (this.vitals.thirst ?? 100) < 8) healthDelta -= 0.55;
    if ((this.vitals.hunger ?? 100) < 8) healthDelta -= 0.4;
    if (ctx.inFireZone || fireLevel > 0.2) healthDelta -= 0.45 + fireLevel * 1.15;
    if (smokeLevel > 0.35) healthDelta -= smokeLevel * 0.5;
    if ((this.vitals.bodyTempC ?? 36.8) < 35.1 || (this.vitals.bodyTempC ?? 36.8) > 38.6) {
      healthDelta -= 0.3;
    }
    if (
      healthDelta === 0 &&
      (this.vitals.hunger ?? 100) > 65 &&
      this.vitals.hydration > 65 &&
      (ctx.nearCampfire || ctx.inShelter)
    ) {
      healthDelta = 0.22;
    }
    if (healthDelta !== 0) {
      this.vitals.health = clamp(this.vitals.health + healthDelta * dt, 5, this.vitals.maxHealth);
    }

    this.recomputeConditionState(Boolean(ctx.inFireZone || smokeLevel > 0.3), this.rainExposureSec > 25);
  }

  private recomputeConditionState(inFireZone: boolean, rainProlonged: boolean): void {
    const conditions: string[] = [];
    const bodyTemp = this.vitals.bodyTempC ?? SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C;
    if (bodyTemp < 35.4) conditions.push('hipotermia');
    if (bodyTemp > 38.2) conditions.push('exaustao_calor');
    if (this.vitals.hydration < 25 || (this.vitals.thirst ?? 100) < 25) {
      conditions.push('desidratacao');
    }
    if ((this.vitals.hunger ?? 100) < 25) conditions.push('fome_intensa');
    if ((this.vitals.energy ?? 100) < 22 || (this.vitals.sleep ?? 100) < 20) {
      conditions.push('fadiga_severa');
    }
    if (inFireZone) conditions.push('inalacao_fumaca');
    if (rainProlonged) conditions.push('chuva_prolongada');

    this.vitals.activeConditions = conditions;

    const avg =
      (this.vitals.health +
        this.vitals.hydration +
        (this.vitals.hunger ?? 90) +
        (this.vitals.energy ?? 90) +
        (this.vitals.sleep ?? 90)) /
      5;

    let status: ConditionLevel = 'otima';
    if (this.vitals.health < 35 || conditions.length >= 3 || avg < 35) {
      status = 'critica';
    } else if (this.vitals.health < 60 || conditions.length >= 1 || avg < 58) {
      status = 'atencao';
    } else if (avg < 80) {
      status = 'estavel';
    }
    this.vitals.conditionStatus = status;
  }
}

