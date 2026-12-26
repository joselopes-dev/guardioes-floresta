import {
  AlertLevel,
  BehaviorState,
  type AnimalSpeciesDefinition,
} from '../../data/animals';
import {type AnimalHealthState} from './animalHealth';

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export interface AIPerceptionInput {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  homeRadius: number;
  playerX: number;
  playerY: number;
  playerSpeed: number;
  playerRunning: boolean;
  /** Multiplier based on vet traits (e.g., Eloá stealth in forest) */
  playerNoiseFactor: number;
  inFireZone: boolean;
  isCalmed: boolean;
  /** Optional Etapa 8 environmental hazard perception */
  fireX?: number;
  fireY?: number;
  poacherX?: number;
  poacherY?: number;
  inFloodWater?: boolean;
}

export interface AIDecision {
  state: BehaviorState;
  alertLevel: AlertLevel;
  targetX: number;
  targetY: number;
  speed: number;
  threatFactor: number;
}

/**
 * Modular finite-state wildlife AI engine.
 * - Uses only states biologically allowed by each species.
 * - Evaluates distance, movement noise, careful approach, injuries & Fire Zone threats.
 * - Supports all 5 alert levels: CALM -> ALERT -> STARTLED -> FLEEING -> DEFENSIVE.
 */
export class AnimalBrain {
  private species: AnimalSpeciesDefinition;
  state: BehaviorState;
  alertLevel: AlertLevel = AlertLevel.CALM;
  stateTimer = 0;
  targetX: number;
  targetY: number;
  private rngState: number;

  constructor(
    species: AnimalSpeciesDefinition,
    homeX: number,
    homeY: number,
    seed: number,
    initialState?: BehaviorState,
  ) {
    this.species = species;
    this.targetX = homeX;
    this.targetY = homeY;
    this.rngState = seed >>> 0 || 1337;
    this.state =
      initialState && species.allowedStates.includes(initialState)
        ? initialState
        : this.pickDefaultIdleState();
    this.stateTimer = 1.5 + this.rand() * 3.5;
  }

  private rand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  private can(st: BehaviorState): boolean {
    return this.species.allowedStates.includes(st);
  }

  private pickDefaultIdleState(): BehaviorState {
    if (this.species.locomotion === 'aquatic') return BehaviorState.SWIMMING;
    if (this.species.locomotion === 'aerial') {
      return this.rand() < 0.55 ? BehaviorState.FLYING : BehaviorState.RESTING;
    }
    if (this.species.id === 'preguica') return BehaviorState.RESTING;
    return BehaviorState.IDLE;
  }

  private pickTargetAround(cx: number, cy: number, radius: number): {x: number; y: number} {
    const a = this.rand() * Math.PI * 2;
    const d = (0.3 + this.rand() * 0.7) * radius;
    return {x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d};
  }

  evaluate(dt: number, input: AIPerceptionInput, health: AnimalHealthState): AIDecision {
    this.stateTimer -= dt;

    // Trapped or severely injured animals stay localized in distress states
    if (health.injuries.includes('aprisionamento') && this.can(BehaviorState.TRAPPED)) {
      this.state = BehaviorState.TRAPPED;
      this.alertLevel = AlertLevel.STARTLED;
      return {
        state: this.state,
        alertLevel: this.alertLevel,
        targetX: input.x,
        targetY: input.y,
        speed: 0,
        threatFactor: 0.72,
      };
    }

    if (this.state === BehaviorState.RESCUED) {
      return {
        state: BehaviorState.RESCUED,
        alertLevel: AlertLevel.CALM,
        targetX: input.x,
        targetY: input.y,
        speed: 0,
        threatFactor: 0,
      };
    }

    const dx = input.x - input.playerX;
    const dy = input.y - input.playerY;
    const dist = Math.hypot(dx, dy);

    // Perception noise increases when player runs and softens when moving carefully
    const speedNoise = input.playerRunning ? 1.48 : input.playerSpeed > 18 ? 1.05 : 0.66;
    const effectiveSight = this.species.sightRadius * (input.isCalmed ? 0.55 : 1.0);
    const effectiveHearing = this.species.hearingRadius * speedNoise * input.playerNoiseFactor;
    const detectRange = Math.max(effectiveSight, effectiveHearing);

    let threatFactor = 0;
    let threatOriginX = input.playerX;
    let threatOriginY = input.playerY;

    if (input.fireX !== undefined && input.fireY !== undefined) {
      const fDist = Math.hypot(input.x - input.fireX, input.y - input.fireY);
      if (fDist < 340) {
        threatFactor = Math.max(threatFactor, 0.92);
        threatOriginX = input.fireX;
        threatOriginY = input.fireY;
      }
    }
    if (input.poacherX !== undefined && input.poacherY !== undefined) {
      const pDist = Math.hypot(input.x - input.poacherX, input.y - input.poacherY);
      if (pDist < 260) {
        const pf = clamp01(1 - pDist / 260) * 0.95;
        if (pf >= threatFactor) {
          threatFactor = Math.max(threatFactor, pf);
          threatOriginX = input.poacherX;
          threatOriginY = input.poacherY;
        }
      }
    }
    if (input.inFireZone) {
      threatFactor = Math.max(threatFactor, 0.78);
    } else if (dist < detectRange && threatFactor < 0.75) {
      const playerThreat = Math.max(0, 1 - dist / Math.max(1, detectRange));
      const scaled = input.isCalmed ? playerThreat * 0.35 : input.playerRunning ? Math.min(1, playerThreat * 1.25) : playerThreat;
      if (scaled > threatFactor) {
        threatFactor = scaled;
        threatOriginX = input.playerX;
        threatOriginY = input.playerY;
      }
    }

    // Determine alert level
    const isInjured = health.health < 62 || health.injuries.includes('ferimento_pata');
    const externalDanger = input.inFireZone || input.fireX !== undefined || input.poacherX !== undefined;
    if (input.isCalmed && dist > 60 && !externalDanger) {
      this.alertLevel = AlertLevel.CALM;
    } else if (
      this.species.isDangerous &&
      this.species.defensiveRadius > 0 &&
      dist < this.species.defensiveRadius &&
      !input.isCalmed &&
      input.fireX === undefined
    ) {
      this.alertLevel = AlertLevel.DEFENSIVE;
    } else if (threatFactor > 0.58 || (input.inFireZone && this.species.temperament === 'timid')) {
      this.alertLevel = this.species.id === 'preguica' ? AlertLevel.ALERT : AlertLevel.FLEEING;
    } else if (threatFactor > 0.36) {
      this.alertLevel = AlertLevel.STARTLED;
    } else if (threatFactor > 0.14) {
      this.alertLevel = AlertLevel.ALERT;
    } else {
      this.alertLevel = AlertLevel.CALM;
    }

    // Save escape origin on instance via local variables used below
    const fleeDx = input.x - threatOriginX;
    const fleeDy = input.y - threatOriginY;
    const fleeLen = Math.hypot(fleeDx, fleeDy);

    // Following player only when calmed young/docile animal is rescued/following
    if (this.state === BehaviorState.FOLLOWING && this.can(BehaviorState.FOLLOWING)) {
      if (dist > 64 && dist < 340) {
        return {
          state: BehaviorState.FOLLOWING,
          alertLevel: AlertLevel.CALM,
          targetX: input.playerX,
          targetY: input.playerY,
          speed: this.species.walkSpeed * 1.15,
          threatFactor: 0.05,
        };
      }
      this.state = BehaviorState.IDLE;
    }

    // Injured animals limp/hide rather than sprinting across the map
    if (isInjured && this.can(BehaviorState.INJURED) && this.alertLevel < AlertLevel.FLEEING) {
      this.state = BehaviorState.INJURED;
      return {
        state: BehaviorState.INJURED,
        alertLevel: threatFactor > 0.2 ? AlertLevel.ALERT : AlertLevel.CALM,
        targetX: input.x,
        targetY: input.y,
        speed: 0,
        threatFactor,
      };
    }

    // Immediate threat reactions
    if (this.alertLevel === AlertLevel.DEFENSIVE && this.species.isDangerous) {
      // Defensive posture/stalking warning around territory
      this.state = BehaviorState.INVESTIGATING;
      return {
        state: this.state,
        alertLevel: AlertLevel.DEFENSIVE,
        targetX: input.playerX,
        targetY: input.playerY,
        speed: dist > 78 ? this.species.walkSpeed * 0.85 : 0,
        threatFactor: Math.max(threatFactor, 0.85),
      };
    }

    if (this.alertLevel === AlertLevel.FLEEING && this.can(BehaviorState.FLEEING)) {
      const nx = fleeLen > 1 ? fleeDx / fleeLen : 1;
      const ny = fleeLen > 1 ? fleeDy / fleeLen : 0;
      const fleeDist = this.species.locomotion === 'aerial' ? 360 : 280;
      this.targetX = input.x + nx * fleeDist;
      this.targetY = input.y + ny * fleeDist;
      this.state = BehaviorState.FLEEING;
      this.stateTimer = 2.6;
      const injuredSlow = isInjured ? 0.55 : 1.0;
      return {
        state: BehaviorState.FLEEING,
        alertLevel: AlertLevel.FLEEING,
        targetX: this.targetX,
        targetY: this.targetY,
        speed: this.species.fastSpeed * injuredSlow,
        threatFactor,
      };
    }

    if (this.alertLevel === AlertLevel.STARTLED) {
      if (this.can(BehaviorState.HIDING) && this.rand() < 0.25 && this.stateTimer <= 0) {
        this.state = BehaviorState.HIDING;
        this.stateTimer = 2.4;
      } else if (this.can(BehaviorState.INVESTIGATING) && this.species.temperament === 'neutral') {
        this.state = BehaviorState.INVESTIGATING;
        this.stateTimer = 2.0;
      }
      return {
        state: this.state,
        alertLevel: this.alertLevel,
        targetX: input.x,
        targetY: input.y,
        speed: 0,
        threatFactor,
      };
    }

    // Autonomous habitat behavior cycle when calm or mildly alert
    if (this.stateTimer <= 0) {
      this.pickNextCalmState(input, health);
    }

    let speed = 0;
    if (
      this.state === BehaviorState.WALKING ||
      this.state === BehaviorState.WANDERING ||
      this.state === BehaviorState.CLIMBING
    ) {
      speed = this.species.walkSpeed * (isInjured ? 0.5 : 1);
    } else if (this.state === BehaviorState.RUNNING) {
      speed = this.species.fastSpeed * 0.78;
    } else if (this.state === BehaviorState.SWIMMING) {
      speed = this.species.walkSpeed * (this.alertLevel === AlertLevel.ALERT ? 1.2 : 0.85);
    } else if (this.state === BehaviorState.FLYING) {
      speed = this.species.fastSpeed * 0.76;
    }

    // Reached destination early -> linger cleanly
    if (speed > 0 && Math.hypot(this.targetX - input.x, this.targetY - input.y) < 18) {
      const next = this.pickTargetAround(input.homeX, input.homeY, input.homeRadius);
      this.targetX = next.x;
      this.targetY = next.y;
      if (this.species.locomotion !== 'aquatic' && this.species.locomotion !== 'aerial') {
        this.state = this.can(BehaviorState.RESTING) ? BehaviorState.RESTING : BehaviorState.IDLE;
        this.stateTimer = 2.2 + this.rand() * 2.8;
        speed = 0;
      }
    }

    return {
      state: this.state,
      alertLevel: this.alertLevel,
      targetX: this.targetX,
      targetY: this.targetY,
      speed,
      threatFactor,
    };
  }

  private pickNextCalmState(input: AIPerceptionInput, health: AnimalHealthState): void {
    const r = this.rand();

    // Biological needs drive state choice first
    if (health.energy < 35 && this.can(BehaviorState.SLEEPING)) {
      this.state = BehaviorState.SLEEPING;
      this.stateTimer = 5.0 + this.rand() * 4.0;
      return;
    }
    if (health.thirst < 52 && this.can(BehaviorState.DRINKING)) {
      this.state = BehaviorState.DRINKING;
      this.stateTimer = 3.2 + this.rand() * 2.4;
      health.drink(26);
      return;
    }
    if (health.hunger < 58 && this.can(BehaviorState.EATING)) {
      this.state = BehaviorState.EATING;
      this.stateTimer = 3.6 + this.rand() * 2.8;
      health.feed(22);
      return;
    }

    // Species-specific natural routines
    if (this.species.locomotion === 'aquatic') {
      const next = this.pickTargetAround(input.homeX, input.homeY, input.homeRadius);
      this.targetX = next.x;
      this.targetY = next.y;
      if (r < 0.72) {
        this.state = BehaviorState.SWIMMING;
        this.stateTimer = 4.0 + this.rand() * 4.5;
      } else if (r < 0.88 && this.can(BehaviorState.EATING)) {
        this.state = BehaviorState.EATING;
        this.stateTimer = 2.8 + this.rand() * 2.2;
      } else {
        this.state = BehaviorState.RESTING;
        this.stateTimer = 3.0 + this.rand() * 2.5;
      }
      return;
    }

    if (this.species.locomotion === 'aerial') {
      if (r < 0.52 && this.can(BehaviorState.FLYING)) {
        const next = this.pickTargetAround(input.homeX, input.homeY, input.homeRadius * 1.15);
        this.targetX = next.x;
        this.targetY = next.y;
        this.state = BehaviorState.FLYING;
        this.stateTimer = 4.2 + this.rand() * 3.8;
      } else if (r < 0.74 && this.can(BehaviorState.EATING)) {
        this.state = BehaviorState.EATING;
        this.stateTimer = 3.0 + this.rand() * 2.5;
      } else {
        this.state = BehaviorState.RESTING;
        this.stateTimer = 3.5 + this.rand() * 3.5;
      }
      return;
    }

    if (this.species.id === 'preguica') {
      if (r < 0.44 && this.can(BehaviorState.CLIMBING)) {
        const next = this.pickTargetAround(input.homeX, input.homeY, input.homeRadius * 0.65);
        this.targetX = next.x;
        this.targetY = next.y;
        this.state = BehaviorState.CLIMBING;
        this.stateTimer = 5.5 + this.rand() * 3.5;
      } else if (r < 0.78) {
        this.state = BehaviorState.RESTING;
        this.stateTimer = 5.0 + this.rand() * 4.5;
      } else {
        this.state = BehaviorState.SLEEPING;
        this.stateTimer = 6.0 + this.rand() * 4.0;
      }
      return;
    }

    // Terrestrial, arboreal (monkey), amphibious (capybara, tapir, caiman)
    if (r < 0.42) {
      const next = this.pickTargetAround(input.homeX, input.homeY, input.homeRadius);
      this.targetX = next.x;
      this.targetY = next.y;
      this.state =
        this.species.locomotion === 'arboreal' && this.rand() < 0.4 && this.can(BehaviorState.CLIMBING)
          ? BehaviorState.CLIMBING
          : this.rand() < 0.5 && this.can(BehaviorState.WANDERING)
            ? BehaviorState.WANDERING
            : BehaviorState.WALKING;
      this.stateTimer = 3.2 + this.rand() * 3.5;
    } else if (r < 0.58 && this.can(BehaviorState.EATING)) {
      this.state = BehaviorState.EATING;
      this.stateTimer = 3.2 + this.rand() * 2.8;
    } else if (r < 0.72 && this.can(BehaviorState.RESTING)) {
      this.state = BehaviorState.RESTING;
      this.stateTimer = 4.0 + this.rand() * 3.5;
    } else if (r < 0.82 && this.can(BehaviorState.SLEEPING)) {
      this.state = BehaviorState.SLEEPING;
      this.stateTimer = 4.5 + this.rand() * 4.0;
    } else if (
      this.species.temperament === 'neutral' &&
      this.can(BehaviorState.RUNNING) &&
      this.rand() < 0.45
    ) {
      const next = this.pickTargetAround(input.homeX, input.homeY, input.homeRadius);
      this.targetX = next.x;
      this.targetY = next.y;
      this.state = BehaviorState.RUNNING;
      this.stateTimer = 2.0 + this.rand() * 1.6;
    } else {
      this.state = BehaviorState.IDLE;
      this.stateTimer = 2.2 + this.rand() * 2.8;
    }
  }
}
