import Phaser from 'phaser';
import {soundEngine} from '../audio/soundEngine';
import {getVeterinarianProfile} from '../data/characters';
import {DEPTH_LAYERS, WORLD_CONFIG} from '../engine/constants';
import {
  Direction8,
  PlayerAnimState,
  VeterinarianId,
  type InputSnapshot,
} from '../engine/types';
import {FRAMES_PER_DIR, getPlayerAnimKey} from '../rendering/characterTextures';
import {isPointOnPier} from '../world/mapData';

/**
 * Converts a normalized (dx, dy) input vector into one of 8 compass directions.
 * World coordinate convention: +X = East, -X = West, +Y = South, -Y = North.
 */
export function vectorToDirection8(dx: number, dy: number, fallback: Direction8): Direction8 {
  if (Math.hypot(dx, dy) < 0.1) return fallback;
  const angle = Math.atan2(dy, dx);
  const octant = Math.round((angle - Math.PI / 2) / (Math.PI / 4)) % 8;
  return (((octant % 8) + 8) % 8) as Direction8;
}

/**
 * Playable veterinarian entity with 8-direction movement, individual speed
 * traits (Noah +14%), real Arcade Physics collider aligned to feet, and all
 * 7 animation states: idle, walk, run, interact, treat, carry, hurt.
 */
export class PlayerEntity {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  private readonly body: Phaser.Physics.Arcade.Body;
  private direction: Direction8;
  private veterinarianId: VeterinarianId;
  private speedMultiplier = 1.0;
  private animState: PlayerAnimState = PlayerAnimState.IDLE;
  private carryingAnimal = false;
  private isCrouchingFlag = false;
  private isHiddenFlag = false;
  private actionLockTimer = 0;
  private footstepTimer = 0;
  private scene: Phaser.Scene;
  private isMovingFlag = false;
  private isRunningFlag = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    initialDir: Direction8,
    veterinarianId: VeterinarianId = VeterinarianId.ELOISE,
  ) {
    this.scene = scene;
    this.direction = initialDir;
    this.veterinarianId = veterinarianId;
    const profile = getVeterinarianProfile(veterinarianId);
    this.speedMultiplier = profile.modifiers.moveSpeedMultiplier;

    this.sprite = scene.physics.add.sprite(x, y, profile.sheetKey, initialDir * FRAMES_PER_DIR);
    this.sprite.setOrigin(0.5, 0.72);
    this.sprite.setScale(1.0);
    this.sprite.setCollideWorldBounds(true);

    this.body = this.sprite.body as Phaser.Physics.Arcade.Body;
    this.body.setCircle(WORLD_CONFIG.PLAYER_BODY_RADIUS, 16, 48);
    this.body.setMaxVelocity(WORLD_CONFIG.RUN_SPEED * 1.25);
    this.body.setDrag(WORLD_CONFIG.DRAG, WORLD_CONFIG.DRAG);

    this.sprite.play(getPlayerAnimKey(this.veterinarianId, 'idle', this.direction));
    this.syncDepth();
  }

  getVeterinarianId(): VeterinarianId {
    return this.veterinarianId;
  }

  getSpeedMultiplier(): number {
    return this.speedMultiplier;
  }

  isCarryingAnimal(): boolean {
    return this.carryingAnimal;
  }

  isCrouching(): boolean {
    return this.isCrouchingFlag;
  }

  setCrouching(crouching: boolean): void {
    this.isCrouchingFlag = crouching && !this.carryingAnimal;
    this.syncStealthVisual();
  }

  toggleCrouching(): boolean {
    if (this.carryingAnimal) {
      this.isCrouchingFlag = false;
    } else {
      this.isCrouchingFlag = !this.isCrouchingFlag;
    }
    this.syncStealthVisual();
    return this.isCrouchingFlag;
  }

  setHiddenInFoliage(hidden: boolean): void {
    if (this.isHiddenFlag === hidden) return;
    this.isHiddenFlag = hidden;
    this.syncStealthVisual();
  }

  private syncStealthVisual(): void {
    this.sprite.setScale(this.isCrouchingFlag ? 0.92 : 1.0, this.isCrouchingFlag ? 0.88 : 1.0);
    this.sprite.setAlpha(this.isHiddenFlag && this.isCrouchingFlag ? 0.62 : this.isHiddenFlag ? 0.82 : 1.0);
  }

  setVeterinarian(veterinarianId: VeterinarianId): void {
    this.veterinarianId = veterinarianId;
    const profile = getVeterinarianProfile(veterinarianId);
    this.speedMultiplier = profile.modifiers.moveSpeedMultiplier;
    this.sprite.setTexture(profile.sheetKey, this.direction * FRAMES_PER_DIR);
    this.sprite.play(getPlayerAnimKey(this.veterinarianId, this.animState, this.direction), true);
  }

  getDirection(): Direction8 {
    return this.direction;
  }

  getAnimState(): PlayerAnimState {
    return this.animState;
  }

  isMoving(): boolean {
    return this.isMovingFlag;
  }

  isRunning(): boolean {
    return this.isRunningFlag;
  }

  getPosition(): {x: number; y: number} {
    return {x: this.sprite.x, y: this.sprite.y};
  }

  getVelocity(): {vx: number; vy: number} {
    return {vx: this.body.velocity.x, vy: this.body.velocity.y};
  }

  triggerInteractAnimation(): void {
    this.actionLockTimer = 0.36;
    this.animState = PlayerAnimState.INTERACT;
    this.body.setVelocity(0, 0);
    this.sprite.play(getPlayerAnimKey(this.veterinarianId, 'interact', this.direction), true);
  }

  triggerTreatAnimation(durationSec = 0.85): void {
    this.actionLockTimer = durationSec;
    this.animState = PlayerAnimState.TREAT;
    this.body.setVelocity(0, 0);
    this.sprite.play(getPlayerAnimKey(this.veterinarianId, 'treat', this.direction), true);
  }

  triggerHurtAnimation(): void {
    this.actionLockTimer = 0.32;
    this.animState = PlayerAnimState.HURT;
    this.body.setVelocity(0, 0);
    this.sprite.play(getPlayerAnimKey(this.veterinarianId, 'hurt', this.direction), true);
  }

  setCarryingAnimal(carrying: boolean): void {
    this.carryingAnimal = carrying;
    if (carrying) {
      this.animState = PlayerAnimState.CARRY;
      this.sprite.play(getPlayerAnimKey(this.veterinarianId, 'carry', this.direction), true);
    } else if (this.actionLockTimer <= 0) {
      this.animState = PlayerAnimState.IDLE;
      this.sprite.play(getPlayerAnimKey(this.veterinarianId, 'idle', this.direction), true);
    }
  }

  spawnActionPulse(): void {
    this.triggerInteractAnimation();
    soundEngine.playPrimaryPulse();

    const ring = this.scene.add
      .circle(this.sprite.x, this.sprite.y + 8, 12, 0xd9b25f, 0)
      .setStrokeStyle(2.5, 0xffe49e, 0.9)
      .setDepth(DEPTH_LAYERS.GROUND_DECALS + 6);

    this.scene.tweens.add({
      targets: ring,
      radius: 112,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  update(dt: number, input: InputSnapshot, canRun: boolean): void {
    if (this.actionLockTimer > 0) {
      this.actionLockTimer -= dt;
      this.body.setVelocity(0, 0);
      this.isMovingFlag = false;
      this.isRunningFlag = false;
      if (this.actionLockTimer <= 0 && !this.carryingAnimal) {
        this.animState = PlayerAnimState.IDLE;
        this.sprite.play(getPlayerAnimKey(this.veterinarianId, 'idle', this.direction), true);
      }
      this.syncDepth();
      return;
    }

    const mag = Math.hypot(input.moveX, input.moveY);
    const moving = mag > 0.08;
    if (input.crouchPressed) {
      this.toggleCrouching();
    }
    if (input.running && moving && !this.carryingAnimal) {
      this.isCrouchingFlag = false;
      this.syncStealthVisual();
    }
    const running = moving && input.running && canRun && !this.carryingAnimal && !this.isCrouchingFlag;

    this.isMovingFlag = moving;
    this.isRunningFlag = running;

    if (moving) {
      const baseSpeed = this.carryingAnimal
        ? WORLD_CONFIG.WALK_SPEED * 0.78
        : this.isCrouchingFlag
          ? WORLD_CONFIG.WALK_SPEED * 0.56
          : running
            ? WORLD_CONFIG.RUN_SPEED
            : WORLD_CONFIG.WALK_SPEED;
      const targetSpeed = baseSpeed * this.speedMultiplier;
      const nx = input.moveX / Math.max(1, mag);
      const ny = input.moveY / Math.max(1, mag);

      const desiredVx = nx * targetSpeed * Math.min(1, mag);
      const desiredVy = ny * targetSpeed * Math.min(1, mag);
      const lerpFactor = Math.min(1, dt * 16);
      this.body.setVelocity(
        Phaser.Math.Linear(this.body.velocity.x, desiredVx, lerpFactor),
        Phaser.Math.Linear(this.body.velocity.y, desiredVy, lerpFactor),
      );

      const newDir = vectorToDirection8(nx, ny, this.direction);
      const nextState = this.carryingAnimal
        ? PlayerAnimState.CARRY
        : running
          ? PlayerAnimState.RUN
          : PlayerAnimState.WALK;
      if (newDir !== this.direction || nextState !== this.animState) {
        this.direction = newDir;
        this.animState = nextState;
        this.sprite.play(getPlayerAnimKey(this.veterinarianId, nextState, this.direction), true);
      }

      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = running ? 0.24 : 0.36;
        const onWood = isPointOnPier(this.sprite.x, this.sprite.y);
        soundEngine.playFootstep(onWood ? 'wood' : 'dirt', running);
        if (!onWood) {
          this.spawnFootstepDust(running);
        }
      }
    } else {
      const damp = Math.min(1, dt * 14);
      this.body.setVelocity(
        Phaser.Math.Linear(this.body.velocity.x, 0, damp),
        Phaser.Math.Linear(this.body.velocity.y, 0, damp),
      );
      const idleTarget = this.carryingAnimal ? PlayerAnimState.CARRY : PlayerAnimState.IDLE;
      if (this.animState !== idleTarget) {
        this.animState = idleTarget;
        this.sprite.play(getPlayerAnimKey(this.veterinarianId, idleTarget, this.direction), true);
      }
      this.footstepTimer = 0.08;
    }

    this.syncDepth();
  }

  private spawnFootstepDust(running: boolean): void {
    const dust = this.scene.add
      .circle(
        this.sprite.x + (Math.random() - 0.5) * 10,
        this.sprite.y + 8,
        running ? 4.5 : 3.2,
        0xd9c79c,
        running ? 0.34 : 0.22,
      )
      .setDepth(DEPTH_LAYERS.GROUND_DECALS + 2);

    this.scene.tweens.add({
      targets: dust,
      y: dust.y - 8,
      scale: 1.9,
      alpha: 0,
      duration: 380,
      ease: 'Quad.easeOut',
      onComplete: () => dust.destroy(),
    });
  }

  private syncDepth(): void {
    this.sprite.setDepth(DEPTH_LAYERS.Y_SORT_BASE + this.sprite.y);
  }
}
