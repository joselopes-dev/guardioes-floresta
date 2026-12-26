import Phaser from 'phaser';
import {
  ANIMAL_CATALOG,
  AlertLevel,
  BehaviorState,
  type AnimalSpeciesDefinition,
  type SpeciesId,
} from '../data/animals';
import {DEPTH_LAYERS, WORLD_CONFIG} from '../engine/constants';
import {type SavedAnimalSnapshot, WeatherPreset} from '../engine/types';
import {AnimalBrain, type AIPerceptionInput} from '../systems/wildlife/animalAI';
import {
  AnimalHealthState,
  CLINICAL_STATUS_LABELS,
  INJURY_LABELS,
  type InjuryType,
} from '../systems/wildlife/animalHealth';
import {
  CAMP_STRUCTURES,
  FIRE_ZONE_AREA,
  IGAPO_POOL,
  LAGOON_ELLIPSE,
  getRiverCenterX,
  getRiverHalfWidth,
  isInsideEllipse,
  isPointInDeepWater,
} from '../world/mapData';

export interface AnimalSpawnSpec {
  id: string;
  speciesId: SpeciesId;
  x: number;
  y: number;
  homeRadius: number;
  injuries?: InjuryType[];
  initialState?: BehaviorState;
  labelSuffix?: string;
}

/**
 * Reusable pooled wildlife entity binding:
 * - Animated species spritesheet
 * - Ground/water shadow
 * - Subtle clinical care dot (only for animals needing attention)
 * - Alert pulse ring (for Alert/Defensive states)
 * - AnimalBrain AI + AnimalHealthState physiology + obstacle-aware steering
 */
export class AnimalEntity {
  id: string;
  species: AnimalSpeciesDefinition;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  careDot: Phaser.GameObjects.Arc;
  alertRing: Phaser.GameObjects.Arc;
  brain: AnimalBrain;
  health: AnimalHealthState;

  homeX: number;
  homeY: number;
  homeRadius: number;
  isCalmed = false;
  labelSuffix = '';
  active = true;

  private aiAccum = 0;
  private vx = 0;
  private vy = 0;
  private currentAnimKey = '';
  private stuckTimer = 0;
  private lastX = 0;
  private lastY = 0;

  constructor(scene: Phaser.Scene, spec: AnimalSpawnSpec, seed: number) {
    this.id = spec.id;
    this.species = ANIMAL_CATALOG[spec.speciesId];
    this.homeX = spec.x;
    this.homeY = spec.y;
    this.homeRadius = spec.homeRadius;
    this.labelSuffix = spec.labelSuffix ?? '';
    this.lastX = spec.x;
    this.lastY = spec.y;

    this.health = new AnimalHealthState(spec.speciesId, spec.injuries ?? []);
    this.brain = new AnimalBrain(this.species, spec.x, spec.y, seed, spec.initialState);

    this.shadow = scene.add
      .ellipse(spec.x, spec.y + 12, this.species.bodyRadius * 2.1, this.species.bodyRadius * 0.9, 0x05140c, 0.34)
      .setDepth(DEPTH_LAYERS.SHADOWS);

    this.sprite = scene.add
      .sprite(spec.x, spec.y, `animal_${spec.speciesId}`, 0)
      .setScale(this.species.scale)
      .setDepth(DEPTH_LAYERS.Y_SORT_BASE + spec.y);

    this.alertRing = scene.add
      .circle(spec.x, spec.y, this.species.bodyRadius + 10, 0xf2c95d, 0)
      .setStrokeStyle(2, 0xf2c95d, 0.0)
      .setDepth(DEPTH_LAYERS.GROUND_DECALS + 4);

    this.careDot = scene.add
      .circle(spec.x, spec.y - 26, 4.5, 0xf0a642, 0.95)
      .setStrokeStyle(1.2, 0x102016, 0.9)
      .setVisible(this.health.needsCare)
      .setDepth(DEPTH_LAYERS.INTERACTION_WORLD_HINT - 10);

    this.playBehaviorAnim(this.brain.state, false);
  }

  reconfigure(spec: AnimalSpawnSpec, seed: number): void {
    this.id = spec.id;
    this.species = ANIMAL_CATALOG[spec.speciesId];
    this.homeX = spec.x;
    this.homeY = spec.y;
    this.homeRadius = spec.homeRadius;
    this.labelSuffix = spec.labelSuffix ?? '';
    this.isCalmed = false;
    this.vx = 0;
    this.vy = 0;
    this.stuckTimer = 0;
    this.lastX = spec.x;
    this.lastY = spec.y;
    this.health = new AnimalHealthState(spec.speciesId, spec.injuries ?? []);
    this.brain = new AnimalBrain(this.species, spec.x, spec.y, seed, spec.initialState);
    this.sprite.setTexture(`animal_${spec.speciesId}`, 0).setScale(this.species.scale).setPosition(spec.x, spec.y);
    this.shadow.setSize(this.species.bodyRadius * 2.1, this.species.bodyRadius * 0.9);
    this.currentAnimKey = '';
    this.setActive(true);
    this.playBehaviorAnim(this.brain.state, false);
  }

  setActive(active: boolean): void {
    this.active = active;
    this.sprite.setVisible(active);
    this.shadow.setVisible(active && this.species.locomotion !== 'aquatic');
    this.careDot.setVisible(active && this.health.needsCare);
    this.alertRing.setVisible(active);
  }

  getDisplayName(): string {
    return this.labelSuffix ? `${this.species.name} (${this.labelSuffix})` : this.species.name;
  }

  private resolveAnimKey(state: BehaviorState, inWater: boolean): string {
    const base = `animal_${this.species.id}`;
    switch (this.species.id) {
      case 'onca_pintada':
      case 'filhote_onca':
        if (state === BehaviorState.RUNNING || state === BehaviorState.FLEEING) return `${base}_run`;
        if (state === BehaviorState.WALKING || state === BehaviorState.WANDERING || state === BehaviorState.FOLLOWING) return `${base}_walk`;
        if (state === BehaviorState.INVESTIGATING) {
          return this.brain.alertLevel === AlertLevel.DEFENSIVE ? `${base}_defend` : `${base}_observe`;
        }
        if (state === BehaviorState.RESTING || state === BehaviorState.SLEEPING || state === BehaviorState.INJURED) return `${base}_rest`;
        return `${base}_idle`;
      case 'arara_vermelha':
      case 'tucano':
        if (state === BehaviorState.FLYING || state === BehaviorState.FLEEING) return `${base}_fly`;
        if (state === BehaviorState.EATING || state === BehaviorState.DRINKING) return `${base}_eat`;
        if (state === BehaviorState.WANDERING) return `${base}_land`;
        return `${base}_idle`;
      case 'macaco_prego':
        if (state === BehaviorState.RUNNING || state === BehaviorState.FLEEING) return `${base}_run`;
        if (state === BehaviorState.CLIMBING) return `${base}_climb`;
        if (state === BehaviorState.EATING) return `${base}_eat`;
        if (state === BehaviorState.RESTING || state === BehaviorState.SLEEPING || state === BehaviorState.INJURED) return `${base}_rest`;
        return `${base}_walk`;
      case 'capivara':
      case 'anta':
        if (inWater || state === BehaviorState.SWIMMING) return `${base}_swim`;
        if (state === BehaviorState.RUNNING || state === BehaviorState.FLEEING) return `${base}_run`;
        if (state === BehaviorState.EATING || state === BehaviorState.DRINKING) return `${base}_eat`;
        if (state === BehaviorState.RESTING || state === BehaviorState.SLEEPING || state === BehaviorState.INJURED) return `${base}_rest`;
        return `${base}_walk`;
      case 'peixe_boi':
      case 'boto_cor_de_rosa':
      case 'ariranha':
        if (state === BehaviorState.FLEEING) return `${base}_dive`;
        if (state === BehaviorState.EATING) return `${base}_eat`;
        if (state === BehaviorState.INVESTIGATING || state === BehaviorState.IDLE) return `${base}_surface`;
        return `${base}_swim`;
      case 'preguica':
        if (state === BehaviorState.CLIMBING) return `${base}_climb`;
        if (state === BehaviorState.WANDERING) return `${base}_branch`;
        return `${base}_rest`;
      case 'jacare_acu':
        if (state === BehaviorState.SWIMMING || inWater) return `${base}_swim`;
        if (state === BehaviorState.INVESTIGATING) return `${base}_stalk`;
        if (state === BehaviorState.FLEEING) return `${base}_dive`;
        return `${base}_bask`;
    }
  }

  private playBehaviorAnim(state: BehaviorState, inWater: boolean): void {
    const key = this.resolveAnimKey(state, inWater);
    if (key !== this.currentAnimKey && this.sprite.anims.animationManager.exists(key)) {
      this.currentAnimKey = key;
      this.sprite.play(key, true);
    }
  }

  private isPositionValid(x: number, y: number): boolean {
    if (x < 95 || x > WORLD_CONFIG.WIDTH - 95 || y < 85 || y > WORLD_CONFIG.HEIGHT - 85) {
      return false;
    }
    if (this.species.locomotion === 'aerial') return true;

    const inDeepWater = isPointInDeepWater(x, y);
    const inIgapoWater = isInsideEllipse(x, y, IGAPO_POOL, -15);
    const inRiverChannel = Math.abs(x - getRiverCenterX(y)) < getRiverHalfWidth(y) - 24;
    const inLagoonChannel = isInsideEllipse(x, y, LAGOON_ELLIPSE, -45);

    if (this.species.locomotion === 'aquatic') {
      if (this.species.id === 'ariranha') return inRiverChannel || inLagoonChannel || inIgapoWater;
      return inRiverChannel || inLagoonChannel;
    }

    // Never spawn or wander dangerously inside the Veterinary Camp core
    if (this.species.isDangerous && Math.hypot(x - 1310, y - 1010) < 340) {
      return false;
    }

    // Keep land animals out of camp structures
    for (const st of CAMP_STRUCTURES) {
      if (st.collider && Math.hypot(x - st.x, y - st.y) < Math.max(st.collider.width, st.collider.height) * 0.56 + this.species.bodyRadius) {
        return false;
      }
    }

    if (this.species.locomotion === 'amphibious') {
      return true;
    }

    // Strictly terrestrial / arboreal stay on land
    return !inDeepWater;
  }

  update(
    dt: number,
    timeSec: number,
    playerX: number,
    playerY: number,
    playerSpeed: number,
    playerRunning: boolean,
    playerNoiseFactor: number,
    weather: WeatherPreset,
    cameraView: Phaser.Geom.Rectangle,
    reducedMotion: boolean,
    hazardQuery?: (ax: number, ay: number) => {
      fireX?: number;
      fireY?: number;
      poacherX?: number;
      poacherY?: number;
      inFloodWater?: boolean;
    },
  ): void {
    if (!this.active) return;

    const x = this.sprite.x;
    const y = this.sprite.y;
    const distCam = Math.hypot(x - cameraView.centerX, y - cameraView.centerY);

    // LOD AI update intervals to preserve mobile FPS
    const aiInterval = distCam > 900 ? 0.58 : distCam > 450 ? 0.24 : 0.08;
    this.aiAccum += dt;

    const hz = hazardQuery ? hazardQuery(x, y) : undefined;
    const inFireZone = isInsideEllipse(x, y, FIRE_ZONE_AREA, 0) || hz?.fireX !== undefined;
    const inWater = isPointInDeepWater(x, y) || Boolean(hz?.inFloodWater) || this.species.locomotion === 'aquatic';

    if (this.aiAccum >= aiInterval) {
      const stepDt = this.aiAccum;
      this.aiAccum = 0;

      const input: AIPerceptionInput = {
        x,
        y,
        homeX: this.homeX,
        homeY: this.homeY,
        homeRadius: this.homeRadius,
        playerX,
        playerY,
        playerSpeed,
        playerRunning,
        playerNoiseFactor,
        inFireZone,
        isCalmed: this.isCalmed,
        fireX: hz?.fireX,
        fireY: hz?.fireY,
        poacherX: hz?.poacherX,
        poacherY: hz?.poacherY,
        inFloodWater: hz?.inFloodWater,
      };

      const decision = this.brain.evaluate(stepDt, input, this.health);
      this.health.update({
        dt: stepDt,
        inWater,
        inFireZone,
        inShade: !inFireZone && !inWater,
        weather,
        isMovingFast: decision.speed > this.species.walkSpeed * 1.15,
        playerThreatFactor: decision.threatFactor,
      });

      if (decision.speed > 0) {
        const dx = decision.targetX - x;
        const dy = decision.targetY - y;
        const len = Math.hypot(dx, dy);
        if (len > 4) {
          this.vx = (dx / len) * decision.speed;
          this.vy = (dy / len) * decision.speed;
        }
      } else {
        this.vx = 0;
        this.vy = 0;
      }

      // Stuck recovery steering if blocked by shoreline/structure
      if (decision.speed > 10 && Math.hypot(x - this.lastX, y - this.lastY) < 2) {
        this.stuckTimer += stepDt;
        if (this.stuckTimer > 1.4) {
          this.brain.targetX = this.homeX;
          this.brain.targetY = this.homeY;
          this.stuckTimer = 0;
        }
      } else {
        this.stuckTimer = 0;
      }
      this.lastX = x;
      this.lastY = y;
    }

    // Apply smooth movement with multi-angle obstacle avoidance
    if (this.vx !== 0 || this.vy !== 0) {
      const nextX = x + this.vx * dt;
      const nextY = y + this.vy * dt;
      if (this.isPositionValid(nextX, nextY)) {
        this.sprite.setPosition(nextX, nextY);
      } else {
        // Slide/steer around obstacle edge
        const baseAngle = Math.atan2(this.vy, this.vx);
        const speed = Math.hypot(this.vx, this.vy);
        let moved = false;
        for (const offset of [0.85, -0.85, 1.55, -1.55]) {
          const sx = x + Math.cos(baseAngle + offset) * speed * dt;
          const sy = y + Math.sin(baseAngle + offset) * speed * dt;
          if (this.isPositionValid(sx, sy)) {
            this.sprite.setPosition(sx, sy);
            moved = true;
            break;
          }
        }
        if (!moved) {
          this.vx = -this.vx * 0.5;
          this.vy = -this.vy * 0.5;
        }
      }
      if (Math.abs(this.vx) > 3) {
        this.sprite.setFlipX(this.vx < 0);
      }
    }

    // Viewport animation & visual culling
    const inView =
      this.sprite.x >= cameraView.x - 120 &&
      this.sprite.x <= cameraView.right + 120 &&
      this.sprite.y >= cameraView.y - 120 &&
      this.sprite.y <= cameraView.bottom + 120;

    this.sprite.setVisible(inView);
    if (!inView) {
      this.shadow.setVisible(false);
      this.careDot.setVisible(false);
      this.alertRing.setVisible(false);
      return;
    }

    this.playBehaviorAnim(this.brain.state, inWater);
    if (reducedMotion) {
      this.sprite.anims.pause();
    } else if (this.sprite.anims.isPaused) {
      this.sprite.anims.resume();
    }

    const flyingLift =
      this.species.locomotion === 'aerial' && this.brain.state === BehaviorState.FLYING
        ? -26 - Math.sin(timeSec * 3.2 + this.homeX) * 5
        : 0;

    this.sprite.setDepth(
      this.species.locomotion === 'aquatic'
        ? DEPTH_LAYERS.WATER_DETAILS + 1
        : flyingLift < 0
          ? DEPTH_LAYERS.CANOPY_OVERHANG + 12
          : DEPTH_LAYERS.Y_SORT_BASE + this.sprite.y,
    );

    this.shadow
      .setVisible(this.species.locomotion !== 'aquatic')
      .setPosition(this.sprite.x, this.sprite.y + (flyingLift < 0 ? 18 : 14))
      .setScale(flyingLift < 0 ? 0.72 : 1, flyingLift < 0 ? 0.65 : 1);

    // Subtle care beacon for animals needing observation/rescue
    if (this.health.needsCare) {
      const color = this.health.clinicalStatus === 'critico' ? 0xe85a48 : 0xf0b24a;
      this.careDot
        .setVisible(true)
        .setFillStyle(color, 0.85 + Math.sin(timeSec * 4.2) * 0.15)
        .setPosition(this.sprite.x, this.sprite.y - 26 + Math.sin(timeSec * 3.2) * 2 + flyingLift * 0.4);
    } else {
      this.careDot.setVisible(false);
    }

    // Subtle alert ring only when alert/defensive/startled near player
    if (this.brain.alertLevel >= AlertLevel.ALERT && distCam < 520) {
      const ringColor =
        this.brain.alertLevel === AlertLevel.DEFENSIVE
          ? 0xe85a48
          : this.brain.alertLevel >= AlertLevel.STARTLED
            ? 0xf09242
            : 0xf0cf72;
      this.alertRing
        .setVisible(true)
        .setPosition(this.sprite.x, this.sprite.y + 4)
        .setStrokeStyle(1.8, ringColor, 0.42 + Math.sin(timeSec * 6) * 0.18);
    } else {
      this.alertRing.setVisible(false);
    }
  }

  buildClinicalReport(vetName: string, vetBonusText: string): {title: string; message: string} {
    const snap = this.health.snapshot();
    const statusText = CLINICAL_STATUS_LABELS[snap.clinicalStatus];
    const injurySummary =
      snap.injuries.length > 0
        ? `Sinais: ${snap.injuries.map((i) => INJURY_LABELS[i]).join(', ')}.`
        : 'Sem ferimentos visíveis.';
    return {
      title: `${this.getDisplayName()} — ${statusText}`,
      message: `${this.species.shortDescription} Vida: ${snap.health}% · Estresse: ${snap.stress}% · Hidratação: ${snap.thirst}% · Temp.: ${snap.bodyTempC}°C. ${injurySummary} (${vetName}: ${vetBonusText}).`,
    };
  }

  toSnapshot(): SavedAnimalSnapshot {
    const h = this.health.snapshot();
    return {
      id: this.id,
      speciesId: this.species.id,
      x: Math.round(this.sprite.x),
      y: Math.round(this.sprite.y),
      health: h.health,
      stress: h.stress,
      hunger: h.hunger,
      thirst: h.thirst,
      energy: h.energy,
      clinicalStatus: h.clinicalStatus,
      behaviorState: this.brain.state,
      isCalmed: this.isCalmed,
      injuries: [...h.injuries],
    };
  }

  applySnapshot(saved: SavedAnimalSnapshot): void {
    this.sprite.setPosition(saved.x, saved.y);
    this.health = new AnimalHealthState(
      saved.speciesId as SpeciesId,
      saved.injuries as InjuryType[],
      {
        health: saved.health,
        stress: saved.stress,
        hunger: saved.hunger,
        thirst: saved.thirst,
        energy: saved.energy,
      },
    );
    this.isCalmed = saved.isCalmed;
    if (this.species.allowedStates.includes(saved.behaviorState as BehaviorState)) {
      this.brain.state = saved.behaviorState as BehaviorState;
    }
    this.careDot.setVisible(this.health.needsCare);
  }
}
