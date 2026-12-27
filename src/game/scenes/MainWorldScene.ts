import Phaser from 'phaser';
import {soundEngine} from '../audio/soundEngine';
import {getChapterById} from '../data/chapters';
import {getVeterinarianProfile} from '../data/characters';
import {DEFAULT_SETTINGS, DEPTH_LAYERS, WORLD_CONFIG} from '../engine/constants';
import {gameEventBus} from '../engine/eventBus';
import {
  FaunaDensity,
  LocationId,
  WeatherPreset,
  type GameSettings,
  type HudSnapshot,
  type InteractionPrompt,
  type SaveSlotData,
} from '../engine/types';
import {type AnimalEntity} from '../entities/animal';
import {InteractableAnchor} from '../entities/interactable';
import {PlayerEntity} from '../entities/player';
import {AtmosphereController} from '../rendering/atmosphere';
import {CameraController} from '../systems/camera/cameraController';
import {inputManager} from '../systems/input/inputManager';
import {
  InventorySystem,
  createDefaultCanteen,
  createStarterInventory,
} from '../systems/inventory/inventorySystem';
import {saveDatabase} from '../systems/storage/saveDatabase';
import {
  ResourceNodeManager,
  type ResourceNodeSpec,
} from '../systems/survival/resourceNodes';
import {SurvivalSystem} from '../systems/survival/survivalSystem';
import {CampaignSystem} from '../systems/campaign/campaignSystem';
import {FLOODABLE_ZONES, HazardSystem} from '../systems/hazards/hazardSystem';
import {ensureHazardTextures} from '../rendering/hazardTextures';
import {HAZARDS_CONFIG} from '../engine/constants';
import {VeterinarySystem} from '../systems/veterinary/veterinarySystem';
import {WildlifeManager} from '../systems/wildlife/wildlifeManager';
import {BehaviorState} from '../data/animals';
import {getItemDef} from '../data/items';
import {CAMP_VET_STATIONS} from '../data/rescueMissions';
import {type InjuryType} from '../systems/wildlife/animalHealth';
import {CLINICAL_STATUS_LABELS, INJURY_LABELS} from '../systems/wildlife/animalHealth';
import {
  CAMP_STRUCTURES,
  FIRE_ZONE_AREA,
  LAGOON_ELLIPSE,
  PIER_RECT,
  WATERFALL_POOL,
  WOODEN_BRIDGES,
  generateWorldLayout,
  getRiverCenterX,
  getRiverHalfWidth,
  isInsideEllipse,
  isPointInDeepWater,
  isPointNearRiver,
} from '../world/mapData';
import {PRIMARY_BIOMES, resolveLocationAt} from '../world/zoneRegistry';

interface SwayCanopy {
  image: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  baseRotation: number;
  phase: number;
  radius: number;
  treeX: number;
  treeY: number;
}

interface LanternHalo {
  circle: Phaser.GameObjects.Arc;
  baseAlpha: number;
  phase: number;
}

interface FloatingPad {
  image: Phaser.GameObjects.Image;
  baseY: number;
  baseRot: number;
  phase: number;
}

export class MainWorldScene extends Phaser.Scene {
  private player!: PlayerEntity;
  private cameraCtrl!: CameraController;
  private atmosphere!: AtmosphereController;
  private survival!: SurvivalSystem;
  private inventory!: InventorySystem;
  private resourceNodes!: ResourceNodeManager;
  private vetSystem!: VeterinarySystem;
  private campaignSystem!: CampaignSystem;
  private hazardSystem!: HazardSystem;
  private wildlife!: WildlifeManager;
  private colliders!: Phaser.Physics.Arcade.StaticGroup;

  private canopies: SwayCanopy[] = [];
  private ferns: Array<{image: Phaser.GameObjects.Image; phase: number; baseRot: number}> = [];
  private lanterns: LanternHalo[] = [];
  private lilyPads: FloatingPad[] = [];
  private puddles: Phaser.GameObjects.Image[] = [];
  private resourceSprites = new Map<string, Phaser.GameObjects.Image>();
  private fireScorchSprites = new Map<string, Phaser.GameObjects.Image>();
  private fireSprites: Phaser.GameObjects.Image[] = [];
  private smokeSprites: Phaser.GameObjects.Image[] = [];
  private emberSprites: Phaser.GameObjects.Image[] = [];
  private poacherSprites = new Map<string, Phaser.GameObjects.Image>();
  private trapSprites = new Map<string, Phaser.GameObjects.Image>();
  private poacherConeGfx: Phaser.GameObjects.Graphics | null = null;
  private floodOverlays: Phaser.GameObjects.Ellipse[] = [];
  private hazardUnsubscribers: Array<() => void> = [];
  private lastHazardAlertId: string | null = null;
  private isHiddenInFoliage = false;
  private interactables: InteractableAnchor[] = [];
  private activeSave: SaveSlotData = saveDatabase.createDefaultSave();
  private settings: GameSettings = {...DEFAULT_SETTINGS};
  private discovered = new Set<LocationId>([LocationId.VET_CAMP]);
  private completedInteractions = new Set<string>();
  private lastLocationId: LocationId = LocationId.VET_CAMP;

  private isPaused = true;
  private hudEmitAccum = 0;
  private playTimeSeconds = 0;
  private lastRestTimeSeconds = 0;
  private activePromptId: string | null = null;
  private activeAnimalTarget: {animal: AnimalEntity; distance: number} | null = null;
  private activeResourceTarget: {node: ResourceNodeSpec; distance: number} | null = null;
  private survivalUnsubscribers: Array<() => void> = [];
  private vetUnsubscribers: Array<() => void> = [];
  private campaignUnsubscribers: Array<() => void> = [];
  private lastFocusedAnimalId: string | null = null;

  constructor() {
    super({key: 'MainWorldScene'});
  }

  create(): void {
    this.physics.world.setBounds(0, 0, WORLD_CONFIG.WIDTH, WORLD_CONFIG.HEIGHT);
    this.colliders = this.physics.add.staticGroup();

    this.buildGroundAndPier();
    this.buildWaterAndLagoonBoundaries();
    this.buildCampStructures();
    this.buildWorldFloraAndProps();

    // Initialize systems with selected veterinarian modifiers
    const profile = getVeterinarianProfile(this.activeSave.veterinarianId);
    this.survival = new SurvivalSystem(this.activeSave.vitals, profile.modifiers);
    this.inventory = new InventorySystem(
      this.activeSave.inventory ?? createStarterInventory(profile.id),
      this.activeSave.carryCapacitySlots,
      this.activeSave.carryCapacityKg,
      this.activeSave.waterCanteen ?? createDefaultCanteen(),
    );
    this.resourceNodes = new ResourceNodeManager(
      undefined,
      this.activeSave.collectedResourceIds ?? [],
    );
    this.buildResourceNodeSprites();

    this.atmosphere = new AtmosphereController(this);
    this.atmosphere.applyAppearance(
      this.settings.graphicsQuality,
      this.settings.weatherPreset,
      this.settings.timeOfDay,
      this.settings.autoDayNightCycle ?? true,
    );
    if (this.activeSave.worldTimeHour !== undefined) {
      this.atmosphere.setWorldHour(this.activeSave.worldTimeHour);
    }
    this.wildlife = new WildlifeManager(this, this.settings.faunaDensity ?? FaunaDensity.HIGH);
    this.vetSystem = new VeterinarySystem({
      missions: this.activeSave.vetMissions,
      clinicalRecords: this.activeSave.clinicalRecords,
      journal: this.activeSave.vetJournal,
      transportState: this.activeSave.transportState ?? null,
      unlockedVetGear: this.activeSave.unlockedVetGear,
      rescuedCount: this.activeSave.rescuedCount,
      releasedCount: this.activeSave.releasedCount,
    });
    this.campaignSystem = new CampaignSystem(this.activeSave.campaign);
    this.hazardSystem = new HazardSystem(this.activeSave.hazards);
    this.buildHazardVisuals();

    // Spawn protagonist at veterinary camp clearing
    this.player = new PlayerEntity(
      this,
      this.activeSave.position.x,
      this.activeSave.position.y,
      this.activeSave.position.direction,
      this.activeSave.veterinarianId,
    );
    this.physics.add.collider(this.player.sprite, this.colliders);
    if (this.vetSystem.getTransportState()) {
      this.player.setCarryingAnimal(true);
    }

    // Camera follow
    this.cameraCtrl = new CameraController(this.cameras.main);
    this.cameraCtrl.snapTo(this.player.sprite);

    // Responsive resize handling
    this.scale.on('resize', this.handleResize, this);

    this.registerSurvivalListeners();
    this.registerVetListeners();
    this.registerCampaignListeners();
    this.registerHazardListeners();

    this.isPaused = true;
    inputManager.attach();

    void this.notifyBootReady();
  }

  private buildHazardVisuals(): void {
    ensureHazardTextures(this);

    // Flood expansion water overlays (subtle translucent river overflow)
    this.floodOverlays = FLOODABLE_ZONES.map((z) =>
      this.add
        .ellipse(z.x, z.y, z.baseRx * 2, z.baseRy * 2, 0x1d5f63, 0.0)
        .setDepth(DEPTH_LAYERS.WATER + 2),
    );

    // Scorched ground decals under wildfire foci
    for (const f of this.hazardSystem.getFires()) {
      const decal = this.add
        .image(f.x, f.y, 'hazard_scorch')
        .setScale((f.radius * 2.1) / 160, (f.radius * 2.0) / 120)
        .setDepth(DEPTH_LAYERS.GROUND_DECALS + 3)
        .setAlpha(f.scorched ? 0.72 : 0);
      this.fireScorchSprites.set(f.id, decal);
    }

    // Pre-allocated pooled flame, smoke, and ember sprites (strict particle caps)
    this.fireSprites = [];
    for (let i = 0; i < HAZARDS_CONFIG.MAX_FIRE_PARTICLES; i++) {
      const sp = this.add
        .image(-1000, -1000, `hazard_fire_${i % 3}`)
        .setOrigin(0.5, 0.85)
        .setDepth(DEPTH_LAYERS.PARTICLES - 2)
        .setVisible(false);
      this.fireSprites.push(sp);
    }
    this.smokeSprites = [];
    for (let i = 0; i < HAZARDS_CONFIG.MAX_SMOKE_PARTICLES; i++) {
      const sp = this.add
        .image(-1000, -1000, 'hazard_smoke')
        .setDepth(DEPTH_LAYERS.CANOPY_OVERHANG + 12)
        .setVisible(false);
      this.smokeSprites.push(sp);
    }
    this.emberSprites = [];
    for (let i = 0; i < HAZARDS_CONFIG.MAX_EMBER_PARTICLES; i++) {
      const sp = this.add
        .image(-1000, -1000, 'hazard_ember')
        .setDepth(DEPTH_LAYERS.PARTICLES + 1)
        .setVisible(false);
      this.emberSprites.push(sp);
    }

    // Poacher vision cone graphics layer (drawn cleanly below characters)
    this.poacherConeGfx = this.add.graphics().setDepth(DEPTH_LAYERS.GROUND_DECALS + 6);

    // Painted top-down poacher human sprites
    for (const p of this.hazardSystem.getPoachers()) {
      const sp = this.add
        .image(p.x, p.y, 'hazard_poacher')
        .setOrigin(0.5, 0.82)
        .setDepth(DEPTH_LAYERS.Y_SORT_BASE + p.y)
        .setVisible(!p.retreated);
      this.poacherSprites.set(p.id, sp);
    }

    // Traps, abandoned nets, and clandestine evidence sprites
    for (const t of this.hazardSystem.getTraps()) {
      const texKey =
        t.type === 'rede_abandonada'
          ? 'hazard_trap_net'
          : t.type === 'laco_captura'
            ? 'hazard_trap_snare'
            : 'hazard_evidence';
      const sp = this.add
        .image(t.x, t.y, texKey)
        .setOrigin(0.5, 0.65)
        .setDepth(DEPTH_LAYERS.Y_SORT_BASE + t.y - 6)
        .setVisible(!(t.disarmed && t.evidenceRecorded));
      this.trapSprites.set(t.id, sp);
    }
  }

  private registerHazardListeners(): void {
    this.hazardUnsubscribers.forEach((off) => off());
    this.hazardUnsubscribers = [
      gameEventBus.on('hazard:toggle_stealth', () => {
        if (!this.player) return;
        this.player.toggleCrouching();
        this.emitHudSnapshot();
      }),
      gameEventBus.on('hazard:disarm_trap', ({trapId}) => {
        const res = this.hazardSystem.disarmTrap(trapId, this.inventory, this.playTimeSeconds);
        if (res.ok) {
          soundEngine.playInteract();
          this.awardXp(res.xpEarned);
          this.syncTrapSprites();
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `trap_${trapId}`,
          title: res.title,
          message: res.message,
          category: 'equipment',
        });
      }),
      gameEventBus.on('hazard:record_evidence', ({trapId}) => {
        const res = this.hazardSystem.recordEvidence(trapId, this.playTimeSeconds);
        if (res.ok) {
          soundEngine.playInteract();
          this.awardXp(res.xpEarned);
          this.syncTrapSprites();
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `evidence_${trapId}`,
          title: res.title,
          message: res.message,
          category: 'camp',
        });
      }),
      gameEventBus.on('hazard:claim_mission', ({missionId}) => {
        const res = this.hazardSystem.claimSideMission(missionId, this.inventory);
        if (res.ok) {
          soundEngine.playInteract();
          this.awardXp(res.xpEarned);
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `hm_${missionId}`,
          title: res.title,
          message: res.message,
          category: 'camp',
        });
      }),
    ];
  }

  private syncTrapSprites(): void {
    for (const t of this.hazardSystem.getTraps()) {
      const sp = this.trapSprites.get(t.id);
      if (sp) {
        sp.setVisible(!(t.disarmed && t.evidenceRecorded));
        sp.setAlpha(t.disarmed ? 0.58 : 1.0);
      }
    }
  }

  private updateHazardVisuals(timeSec: number, view: Phaser.Geom.Rectangle, reducedMotion: boolean): void {
    const pad = 260;

    // 1. Flood water overlays
    const flood = this.hazardSystem.getFloodState();
    const factor = Math.max(0, Math.min(1, (flood.level - 0.25) / 0.75));
    for (let i = 0; i < FLOODABLE_ZONES.length; i++) {
      const z = FLOODABLE_ZONES[i];
      const ov = this.floodOverlays[i];
      if (!ov) continue;
      const rx = z.baseRx + z.extraRx * factor;
      const ry = z.baseRy + z.extraRy * factor;
      ov.setDisplaySize(rx * 2, ry * 2);
      ov.setAlpha(flood.level >= HAZARDS_CONFIG.FLOOD_WARNING_LEVEL ? 0.16 + factor * 0.28 : 0);
    }

    // 2. Pooled fires, smoke & embers (strictly culled to camera viewport)
    let fireIdx = 0;
    let smokeIdx = 0;
    let emberIdx = 0;
    const motion = reducedMotion ? 0.2 : 1.0;

    for (const f of this.hazardSystem.getFires()) {
      const decal = this.fireScorchSprites.get(f.id);
      if (decal) decal.setAlpha(f.scorched ? 0.72 : 0);

      if (f.intensity < 10) continue;
      if (f.x < view.x - pad || f.x > view.right + pad || f.y < view.y - pad || f.y > view.bottom + pad) {
        continue;
      }

      const norm = f.intensity / 100;
      const flameCount = Math.max(2, Math.min(8, Math.round(norm * 8)));
      for (let i = 0; i < flameCount && fireIdx < this.fireSprites.length; i++) {
        const angle = (i / flameCount) * Math.PI * 2 + Math.sin(timeSec * 0.7 + i) * 0.08;
        const dist = (i === 0 ? 0 : f.radius * 0.42 * (0.65 + (i % 3) * 0.18));
        const sp = this.fireSprites[fireIdx++];
        const frame = Math.floor((timeSec * 7 * motion + i) % 3);
        sp.setTexture(`hazard_fire_${frame}`);
        sp.setPosition(f.x + Math.cos(angle) * dist, f.y + Math.sin(angle) * dist * 0.72);
        sp.setScale((0.75 + norm * 0.65) * (0.88 + Math.sin(timeSec * 9 + i * 1.7) * 0.12 * motion));
        sp.setAlpha(0.7 + norm * 0.25);
        sp.setVisible(true);
      }

      const smokeCount = Math.max(1, Math.min(6, Math.round(norm * 6)));
      for (let i = 0; i < smokeCount && smokeIdx < this.smokeSprites.length; i++) {
        const cycle = ((timeSec * 0.35 * motion + i / smokeCount) % 1);
        const sp = this.smokeSprites[smokeIdx++];
        sp.setPosition(
          f.x + Math.sin(timeSec * 0.5 + i * 2.1) * 42 + cycle * 55,
          f.y - 18 - cycle * 115,
        );
        sp.setScale(0.95 + cycle * 1.45);
        sp.setAlpha((1 - cycle) * 0.48 * norm);
        sp.setVisible(true);
      }

      const emberCount = Math.max(1, Math.min(5, Math.round(norm * 5)));
      for (let i = 0; i < emberCount && emberIdx < this.emberSprites.length; i++) {
        const cycle = ((timeSec * 0.85 * motion + i * 0.37) % 1);
        const sp = this.emberSprites[emberIdx++];
        sp.setPosition(
          f.x + Math.cos(i * 2.3 + timeSec * 1.2) * (f.radius * 0.6) + cycle * 26,
          f.y - cycle * 95,
        );
        sp.setScale(0.55 + (1 - cycle) * 0.5);
        sp.setAlpha((1 - cycle) * norm);
        sp.setVisible(true);
      }
    }

    for (let i = fireIdx; i < this.fireSprites.length; i++) this.fireSprites[i].setVisible(false);
    for (let i = smokeIdx; i < this.smokeSprites.length; i++) this.smokeSprites[i].setVisible(false);
    for (let i = emberIdx; i < this.emberSprites.length; i++) this.emberSprites[i].setVisible(false);

    // 3. Poachers + subtle vision cones (culled to camera viewport)
    if (this.poacherConeGfx) {
      this.poacherConeGfx.clear();
    }
    for (const p of this.hazardSystem.getPoachers()) {
      const sp = this.poacherSprites.get(p.id);
      if (!sp) continue;
      const inView =
        !p.retreated &&
        p.x >= view.x - pad &&
        p.x <= view.right + pad &&
        p.y >= view.y - pad &&
        p.y <= view.bottom + pad;
      sp.setVisible(inView);
      if (!inView) continue;

      sp.setPosition(p.x, p.y);
      sp.setDepth(DEPTH_LAYERS.Y_SORT_BASE + p.y);
      sp.setFlipX(Math.cos(p.headingRad) < 0);

      if (this.poacherConeGfx) {
        const color = p.state === 'perseguindo' ? 0xd9483a : p.suspicion > 25 ? 0xe6a13c : 0xd9b25f;
        const alpha = p.state === 'perseguindo' ? 0.2 : 0.1;
        this.poacherConeGfx.fillStyle(color, alpha);
        this.poacherConeGfx.beginPath();
        this.poacherConeGfx.moveTo(p.x, p.y - 8);
        this.poacherConeGfx.arc(p.x, p.y - 8, p.sightRange * 0.72, p.headingRad - 0.65, p.headingRad + 0.65);
        this.poacherConeGfx.closePath();
        this.poacherConeGfx.fillPath();
      }
    }
  }

  private buildResourceNodeSprites(): void {
    for (const node of this.resourceNodes.getNodes()) {
      const sprite = this.add
        .image(node.x, node.y, node.textureKey)
        .setOrigin(0.5, 0.72)
        .setDepth(DEPTH_LAYERS.Y_SORT_BASE + node.y - 4)
        .setVisible(!this.resourceNodes.isCollected(node.id));
      this.resourceSprites.set(node.id, sprite);
    }
  }

  private syncResourceNodeVisibility(): void {
    for (const node of this.resourceNodes.getNodes()) {
      const sprite = this.resourceSprites.get(node.id);
      if (sprite) {
        sprite.setVisible(!this.resourceNodes.isCollected(node.id));
      }
    }
  }

  private getEnvironmentContext(px: number, py: number) {
    const nearCampfire = Math.hypot(px - 1385, py - 1110) <= 135;
    const inCampCore =
      Math.hypot(px - 1295, py - 920) <= 190 ||
      Math.hypot(px - 1520, py - 940) <= 125 ||
      Math.hypot(px - 1515, py - 1125) <= 115;
    const inResearchShelter = Math.hypot(px - 3180, py - 1030) <= 135;
    const inShelter = inCampCore || inResearchShelter;
    const inFireZone = isInsideEllipse(px, py, FIRE_ZONE_AREA, 0);
    const inDeepWater = isPointInDeepWater(px, py);
    const nearRiver = isPointNearRiver(px, py);
    const nearWaterfall = isInsideEllipse(px, py, WATERFALL_POOL, 145);
    const nearStorageReserve = Math.hypot(px - 1090, py - 895) <= 140;
    const isRaining = this.settings.weatherPreset === WeatherPreset.RAIN;

    let waterSource: 'rio' | 'lagoa' | 'cachoeira' | 'chuva' | 'reservatorio' | null = null;
    if (nearStorageReserve) waterSource = 'reservatorio';
    else if (nearWaterfall) waterSource = 'cachoeira';
    else if (isInsideEllipse(px, py, LAGOON_ELLIPSE, 125)) waterSource = 'lagoa';
    else if (getRiverHalfWidth(py) > 0 && px - (getRiverCenterX(py) + getRiverHalfWidth(py)) < 165) {
      waterSource = 'rio';
    } else if (isRaining && !inShelter) {
      waterSource = 'chuva';
    }

    return {
      nearCampfire,
      inShelter,
      inCampOrShelter: inShelter,
      inFireZone,
      inDeepWater,
      nearRiver,
      waterSource,
      nearWaterSource: waterSource !== null,
      isRaining,
    };
  }

  private registerSurvivalListeners(): void {
    this.survivalUnsubscribers.forEach((off) => off());
    this.survivalUnsubscribers = [
      gameEventBus.on('survival:consume_item', ({itemId}) => {
        if (!this.player) return;
        const profile = getVeterinarianProfile(this.activeSave.veterinarianId);
        const res = this.inventory.consumeItem(itemId, profile.modifiers.medicalKitEfficiency);
        if (res.ok) {
          soundEngine.playInteract();
          this.player.triggerInteractAnimation();
          this.survival.applyConsumeEffect(res);
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `consume_${itemId}`,
          title: res.title,
          message: res.message,
          category: 'equipment',
        });
      }),
      gameEventBus.on('survival:discard_item', ({itemId, quantity = 1}) => {
        if (!this.player) return;
        if (itemId === 'estetoscopio') {
          gameEventBus.emit('interaction:feedback', {
            id: `discard_blocked_${itemId}`,
            title: 'Item essencial',
            message: 'O Estetoscópio de Campo permanece sempre com você para triagens.',
            category: 'equipment',
          });
          return;
        }
        const def = getItemDef(itemId);
        const removed = this.inventory.removeItem(itemId, quantity);
        if (removed) {
          soundEngine.playInteract();
          this.emitHudSnapshot();
          gameEventBus.emit('interaction:feedback', {
            id: `discard_${itemId}`,
            title: `Removido: ${def?.name ?? itemId}`,
            message: `-${quantity}× liberado da mochila (${this.inventory.getUsedSlots()}/${this.activeSave.carryCapacitySlots} slots · ${this.inventory.getUsedKg().toFixed(1)}/${this.activeSave.carryCapacityKg} kg).`,
            category: 'equipment',
          });
        }
      }),
      gameEventBus.on('survival:water_action', ({action}) => {
        if (!this.player) return;
        const pos = this.player.getPosition();
        const env = this.getEnvironmentContext(pos.x, pos.y);
        let res = {ok: false, title: 'Água', message: 'Ação indisponível.'};
        if (action === 'collect') {
          if (!env.waterSource) {
            res = {
              ok: false,
              title: 'Sem fonte próxima',
              message: 'Aproxime-se do rio, lagoa, cachoeira, reservatório ou colete durante a chuva.',
            };
          } else {
            res = this.inventory.collectWater(env.waterSource);
          }
        } else if (action === 'filter') {
          res = this.inventory.filterWater();
        } else if (action === 'boil') {
          res = this.inventory.boilWater(env.nearCampfire);
        } else if (action === 'drink') {
          const drinkRes = this.inventory.drinkFromCanteen();
          res = drinkRes;
          if (drinkRes.ok) {
            this.survival.applyConsumeEffect(drinkRes);
          }
        }
        if (res.ok) {
          soundEngine.playInteract();
          this.player.triggerInteractAnimation();
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `water_${action}`,
          title: res.title,
          message: res.message,
          category: 'water',
        });
      }),
      gameEventBus.on('survival:cook_meal', () => {
        if (!this.player) return;
        const pos = this.player.getPosition();
        const env = this.getEnvironmentContext(pos.x, pos.y);
        const res = this.inventory.cookCampMeal(env.nearCampfire);
        if (res.ok) {
          soundEngine.playInteract();
          this.player.triggerInteractAnimation();
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: 'cook_camp_meal',
          title: res.title,
          message: res.message,
          category: 'camp',
        });
      }),
      gameEventBus.on('survival:rest', ({hours}) => {
        if (!this.player) return;
        const pos = this.player.getPosition();
        const env = this.getEnvironmentContext(pos.x, pos.y);
        const safety = this.survival.evaluateRestSafety({
          inDeepWater: env.inDeepWater,
          inFireZone: env.inFireZone,
          nearDangerousPredator: this.wildlife?.hasDangerousPredatorNear(pos.x, pos.y, 260) ?? false,
          inCampOrShelter: env.inCampOrShelter,
          hasHammock: this.inventory.hasItem('rede_descanso'),
          isRaining: env.isRaining,
        });
        if (!safety.canRest) {
          gameEventBus.emit('interaction:feedback', {
            id: 'rest_blocked',
            title: 'Descanso indisponível',
            message: safety.reason ?? 'Este local não é seguro para descansar.',
            category: 'shelter',
          });
          return;
        }
        soundEngine.playInteract();
        this.survival.applyRest(hours, env.inShelter);
        this.atmosphere?.advanceWorldHours(hours);
        this.lastRestTimeSeconds = Math.floor(this.playTimeSeconds);
        this.emitHudSnapshot();
        gameEventBus.emit('interaction:feedback', {
          id: 'rest_done',
          title: `Descanso (${hours}h)`,
          message:
            'Você recuperou energia, sono, stamina e conforto térmico. Todos os registros da fauna foram preservados.',
          category: 'shelter',
        });
      }),
    ];
  }

  private awardXp(amount: number): void {
    if (amount <= 0) return;
    this.activeSave.experience = (this.activeSave.experience ?? 0) + amount;
    this.activeSave.level = 1 + Math.floor(this.activeSave.experience / 300);
  }

  private pickSafeHabitatCoords(speciesId: string, fallbackX: number, fallbackY: number): {x: number; y: number} {
    // Aquatic species always return to valid open river or lagoon channel
    if (speciesId === 'peixe_boi') return {x: 2420, y: 550};
    if (speciesId === 'boto_cor_de_rosa') return {x: Math.round(getRiverCenterX(1320)), y: 1320};
    if (speciesId === 'ariranha') return {x: Math.round(getRiverCenterX(1380) + 18), y: 1380};
    if (speciesId === 'jacare_acu') return {x: Math.round(getRiverCenterX(1580) + getRiverHalfWidth(1580) - 10), y: 1580};
    if (speciesId === 'capivara') return {x: Math.round(getRiverCenterX(1310) + getRiverHalfWidth(1310) + 110), y: 1310};
    if (speciesId === 'anta') return {x: 1620, y: 1500};
    if (speciesId === 'preguica') return {x: 2050, y: 1180};
    if (speciesId === 'macaco_prego') return {x: 1990, y: 1100};
    if (speciesId === 'arara_vermelha') return {x: 2480, y: 460};
    if (speciesId === 'tucano') return {x: 1720, y: 1540};
    if (speciesId === 'filhote_onca' || speciesId === 'onca_pintada') return {x: 3180, y: 2090};
    return {x: fallbackX, y: fallbackY};
  }

  private registerVetListeners(): void {
    this.vetUnsubscribers.forEach((off) => off());
    this.vetUnsubscribers = [
      gameEventBus.on('vet:examine_animal', ({animalId}) => {
        if (!this.player || !this.wildlife) return;
        const animal = this.wildlife.getAnimalById(animalId);
        if (!animal) return;
        this.lastFocusedAnimalId = animalId;
        const res = this.vetSystem.examineAnimal(
          animal.id,
          animal.species.id,
          animal.health,
          this.inventory,
          this.activeSave.veterinarianId,
        );
        if (res.ok) {
          soundEngine.playInteract();
          this.player.triggerTreatAnimation(0.8);
          this.awardXp(res.xpEarned);
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `vet_exam_${animal.id}`,
          title: res.title,
          message: res.message,
          category: 'clinic',
        });
      }),
      gameEventBus.on('vet:calm_animal', ({animalId}) => {
        if (!this.player || !this.wildlife) return;
        const animal = this.wildlife.getAnimalById(animalId);
        if (!animal) return;
        this.lastFocusedAnimalId = animalId;
        const profile = getVeterinarianProfile(this.activeSave.veterinarianId);
        soundEngine.playInteract();
        this.player.triggerInteractAnimation();
        const report = this.wildlife.interactWithAnimal(animal, profile.id, profile.name);
        this.vetSystem.observeAnimal(animal.id, animal.species.id, animal.health, profile.name);
        this.emitHudSnapshot();
        gameEventBus.emit('interaction:feedback', {
          id: `vet_calm_${animal.id}`,
          title: report.title,
          message: report.message,
          category: 'wildlife',
        });
      }),
      gameEventBus.on('vet:perform_procedure', ({animalId, procedureId}) => {
        if (!this.player || !this.wildlife) return;
        const animal = this.wildlife.getAnimalById(animalId);
        if (!animal) return;
        this.lastFocusedAnimalId = animalId;
        const res = this.vetSystem.performProcedure(
          animal.id,
          animal.species.id,
          procedureId as InjuryType,
          animal.health,
          this.inventory,
          this.activeSave.veterinarianId,
        );
        if (res.ok) {
          soundEngine.playInteract();
          this.player.triggerTreatAnimation(0.95);
          this.awardXp(res.xpEarned);
          animal.careDot.setVisible(animal.health.needsCare);
          if (!animal.health.needsCare) {
            animal.labelSuffix = '';
          }
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `vet_proc_${animal.id}_${procedureId}`,
          title: res.title,
          message: res.message,
          category: 'clinic',
        });
      }),
      gameEventBus.on('vet:start_transport', ({animalId, equipmentId}) => {
        if (!this.player || !this.wildlife) return;
        const animal = this.wildlife.getAnimalById(animalId);
        if (!animal) return;
        const profile = getVeterinarianProfile(this.activeSave.veterinarianId);
        const res = this.vetSystem.startTransport(
          animal.id,
          animal.species.id,
          equipmentId,
          this.inventory,
          animal.isCalmed,
          profile.name,
        );
        if (res.ok) {
          soundEngine.playInteract();
          this.lastFocusedAnimalId = animal.id;
          animal.brain.state = BehaviorState.RESCUED;
          this.player.setCarryingAnimal(true);
          this.awardXp(res.xpEarned);
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `vet_transport_${animal.id}`,
          title: res.title,
          message: res.message,
          category: 'clinic',
        });
      }),
      gameEventBus.on('vet:deliver_to_camp', () => {
        if (!this.player || !this.wildlife) return;
        const transport = this.vetSystem.getTransportState();
        if (!transport) return;
        const pos = this.player.getPosition();
        const activeStation = this.vetSystem.findCampStationAt(pos.x, pos.y);
        const nearCampCore = Math.hypot(pos.x - 1320, pos.y - 1000) <= 340;
        if (!activeStation && !nearCampCore) {
          gameEventBus.emit('interaction:feedback', {
            id: 'vet_deliver_blocked',
            title: 'Distante do Acampamento',
            message: 'Leve o animal até a Área de Triagem ou Recuperação no Acampamento Veterinário.',
            category: 'clinic',
          });
          return;
        }
        const profile = getVeterinarianProfile(this.activeSave.veterinarianId);
        const animal = this.wildlife.getAnimalById(transport.animalId);
        const res = this.vetSystem.deliverToCamp(profile.name);
        if (res.ok) {
          soundEngine.playInteract();
          this.player.setCarryingAnimal(false);
          if (animal) {
            const counts = this.vetSystem.getCounts();
            const slotIdx = Math.max(0, counts.rescuedCount - 1) % 6;
            const col = slotIdx % 3;
            const row = Math.floor(slotIdx / 3);
            const campX = 1505 + col * 34;
            const campY = 945 + row * 38;
            animal.sprite.setPosition(campX, campY);
            animal.homeX = campX;
            animal.homeY = campY;
            animal.brain.state = BehaviorState.RESTING;
            animal.isCalmed = true;
          }
          this.awardXp(res.xpEarned);
          this.syncCampaignProgress();
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: 'vet_deliver_done',
          title: res.title,
          message: res.message,
          category: 'clinic',
        });
      }),
      gameEventBus.on('vet:cancel_transport', () => {
        if (!this.player || !this.wildlife) return;
        const prev = this.vetSystem.cancelTransport();
        if (!prev) return;
        this.player.setCarryingAnimal(false);
        const animal = this.wildlife.getAnimalById(prev.animalId);
        if (animal) {
          const pos = this.player.getPosition();
          animal.sprite.setPosition(pos.x + 28, pos.y + 8);
          animal.homeX = animal.sprite.x;
          animal.homeY = animal.sprite.y;
          animal.brain.state = BehaviorState.IDLE;
        }
        this.emitHudSnapshot();
        gameEventBus.emit('interaction:feedback', {
          id: 'vet_transport_cancel',
          title: 'Transporte interrompido',
          message: `${prev.speciesName} foi colocado cuidadosamente no chão.`,
          category: 'clinic',
        });
      }),
      gameEventBus.on('vet:release_animal', ({animalId}) => {
        if (!this.player || !this.wildlife) return;
        const animal = this.wildlife.getAnimalById(animalId);
        if (!animal) return;
        const pos = this.player.getPosition();
        const loc = resolveLocationAt(pos.x, pos.y);
        const primaryLoc =
          loc.id === LocationId.RIVER_PIER
            ? LocationId.RIVER_BANK
            : loc.id === LocationId.NORTH_CLEARING
              ? LocationId.FOREST_TRAILS
              : loc.id;
        const inFireZone = isInsideEllipse(pos.x, pos.y, FIRE_ZONE_AREA, 0);
        const check = this.vetSystem.evaluateRelease(
          animal.id,
          animal.species.id,
          animal.health,
          primaryLoc,
          inFireZone,
        );
        if (!check.canRelease) {
          gameEventBus.emit('interaction:feedback', {
            id: `vet_release_blocked_${animal.id}`,
            title: 'Soltura bloqueada',
            message: check.reason ?? 'Condições insuficientes para devolver o animal à natureza.',
            category: 'clinic',
          });
          return;
        }
        const profile = getVeterinarianProfile(this.activeSave.veterinarianId);
        const res = this.vetSystem.completeRelease(
          animal.id,
          animal.species.id,
          animal.health,
          primaryLoc,
          profile.name,
        );
        if (res.ok) {
          soundEngine.playInteract();
          const transport = this.vetSystem.getTransportState();
          if (transport?.animalId === animal.id) {
            this.vetSystem.cancelTransport();
            this.player.setCarryingAnimal(false);
          }
          const dest =
            primaryLoc === LocationId.VET_CAMP
              ? this.pickSafeHabitatCoords(animal.species.id, animal.sprite.x, animal.sprite.y)
              : {x: Math.round(pos.x + 32), y: Math.round(pos.y)};
          animal.sprite.setPosition(dest.x, dest.y);
          animal.homeX = dest.x;
          animal.homeY = dest.y;
          animal.labelSuffix = '';
          animal.careDot.setVisible(false);
          animal.brain.state =
            animal.species.locomotion === 'aquatic'
              ? BehaviorState.SWIMMING
              : animal.species.locomotion === 'aerial'
                ? BehaviorState.FLYING
                : BehaviorState.IDLE;
          this.awardXp(res.xpEarned);
          this.syncCampaignProgress();
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `vet_release_done_${animal.id}`,
          title: res.title,
          message: res.message,
          category: 'wildlife',
        });
      }),
      gameEventBus.on('vet:requisition_item', ({itemId, quantity}) => {
        if (!this.player) return;
        const pos = this.player.getPosition();
        const station = this.vetSystem.findCampStationAt(pos.x, pos.y);
        const nearCampCore = Math.hypot(pos.x - 1300, pos.y - 1010) <= 380;
        if (!station && !nearCampCore) {
          gameEventBus.emit('interaction:feedback', {
            id: 'vet_req_far',
            title: 'Estoque distante',
            message: 'Aproxime-se do Acampamento Veterinário para retirar suprimentos.',
            category: 'storage',
          });
          return;
        }
        const def = getItemDef(itemId);
        const addRes = this.inventory.addItem(itemId, quantity);
        if (addRes.ok) {
          soundEngine.playInteract();
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `vet_req_${itemId}`,
          title: addRes.ok ? `Retirado: ${def?.name ?? itemId}` : 'Capacidade insuficiente',
          message: addRes.ok
            ? `Adicionado à mochila (${quantity}×). Peso atual: ${this.inventory.getUsedKg().toFixed(1)}/${this.activeSave.carryCapacityKg} kg.`
            : addRes.reason ?? 'Libere espaço ou peso na mochila antes de retirar.',
          category: 'storage',
        });
      }),
      gameEventBus.on('vet:return_item', ({itemId, quantity}) => {
        if (!this.player) return;
        const pos = this.player.getPosition();
        const station = this.vetSystem.findCampStationAt(pos.x, pos.y);
        const nearCampCore = Math.hypot(pos.x - 1300, pos.y - 1010) <= 380;
        if (!station && !nearCampCore) {
          gameEventBus.emit('interaction:feedback', {
            id: 'vet_ret_far',
            title: 'Estoque distante',
            message: 'Aproxime-se do Acampamento Veterinário para devolver suprimentos.',
            category: 'storage',
          });
          return;
        }
        if (itemId === 'estetoscopio') {
          gameEventBus.emit('interaction:feedback', {
            id: 'vet_ret_blocked',
            title: 'Item essencial',
            message: 'O Estetoscópio de Campo permanece sempre equipado na mochila.',
            category: 'storage',
          });
          return;
        }
        const def = getItemDef(itemId);
        const removed = this.inventory.removeItem(itemId, quantity);
        if (removed) {
          soundEngine.playInteract();
          this.emitHudSnapshot();
          gameEventBus.emit('interaction:feedback', {
            id: `vet_ret_${itemId}`,
            title: `Devolvido: ${def?.name ?? itemId}`,
            message: `Guardado no Estoque do Acampamento (${this.inventory.getUsedSlots()}/${this.activeSave.carryCapacitySlots} slots · ${this.inventory.getUsedKg().toFixed(1)}/${this.activeSave.carryCapacityKg} kg).`,
            category: 'storage',
          });
        }
      }),
    ];
  }

  private getCampaignContext() {
    const discoveredPrimary = PRIMARY_BIOMES.filter((id) => {
      if (this.discovered.has(id)) return true;
      if (id === LocationId.RIVER_BANK && this.discovered.has(LocationId.RIVER_PIER)) return true;
      if (id === LocationId.FOREST_TRAILS && this.discovered.has(LocationId.NORTH_CLEARING)) {
        return true;
      }
      return false;
    });
    const counts = this.vetSystem?.getCounts() ?? {rescuedCount: 0, releasedCount: 0};
    return {
      discoveredBiomes: new Set<LocationId>(discoveredPrimary),
      completedInteractions: this.completedInteractions,
      vetMissions: this.vetSystem?.getMissions() ?? [],
      rescuedCount: counts.rescuedCount,
      releasedCount: counts.releasedCount,
      observedSpeciesCount: this.wildlife?.getSummary().observedCount ?? 0,
      inventory: this.inventory,
    };
  }

  private syncCampaignProgress(): void {
    if (!this.campaignSystem) return;
    const sync = this.campaignSystem.syncProgress(this.getCampaignContext());
    if (sync.xpEarned > 0) {
      this.awardXp(sync.xpEarned);
    }
    this.activeSave.chapterId = this.campaignSystem.exportState().currentChapterId;
    if (sync.completedChapterIds.includes(15)) {
      this.emitHudSnapshot();
      gameEventBus.emit('campaign:open_finale', {mode: 'cinematic'});
    } else if (sync.notifications.length > 0) {
      const note = sync.notifications[0];
      soundEngine.playInteract();
      gameEventBus.emit('interaction:feedback', {
        id: `campaign_sync_${Date.now()}`,
        title: note.title,
        message: note.message,
        category: 'inspect',
      });
    }
  }

  private registerCampaignListeners(): void {
    this.campaignUnsubscribers.forEach((off) => off());
    this.campaignUnsubscribers = [
      gameEventBus.on('campaign:complete_dialogue', ({dialogueId}) => {
        if (!this.campaignSystem) return;
        this.campaignSystem.completeDialogue(dialogueId);
        this.syncCampaignProgress();
        this.emitHudSnapshot();
      }),
      gameEventBus.on('campaign:choose_option', (payload) => {
        if (!this.campaignSystem) return;
        const res = this.campaignSystem.applyDialogueChoice({
          ...payload,
          inventory: this.inventory,
        });
        if (res.xpEarned > 0) {
          this.awardXp(res.xpEarned);
        }
        this.syncCampaignProgress();
        this.emitHudSnapshot();
        gameEventBus.emit('interaction:feedback', {
          id: `campaign_choice_${payload.optionId}`,
          title: res.title,
          message: res.message,
          category: 'inspect',
        });
      }),
      gameEventBus.on('campaign:claim_side_quest', ({questId}) => {
        if (!this.campaignSystem) return;
        const res = this.campaignSystem.claimSideQuest(questId, this.getCampaignContext());
        if (res.ok) {
          soundEngine.playInteract();
          this.awardXp(res.xpEarned);
          this.emitHudSnapshot();
        }
        gameEventBus.emit('interaction:feedback', {
          id: `campaign_sq_${questId}`,
          title: res.title,
          message: res.message,
          category: 'inspect',
        });
      }),
      gameEventBus.on('campaign:sync_progress', () => {
        this.syncCampaignProgress();
        this.emitHudSnapshot();
      }),
    ];
  }

  private async notifyBootReady(): Promise<void> {
    const hasSave = await saveDatabase.hasSave().catch(() => false);
    this.settings = await saveDatabase.loadSettings();
    this.applySettings(this.settings);
    this.emitHudSnapshot();
    gameEventBus.emit('boot:complete', {hasSave});
  }

  private addStaticBoxCollider(cx: number, cy: number, width: number, height: number): void {
    const zone = this.add.rectangle(cx, cy, width, height, 0xff0000, 0);
    this.physics.add.existing(zone, true);
    this.colliders.add(zone);
  }

  private addStaticCircleCollider(cx: number, cy: number, radius: number): void {
    const circle = this.add.circle(cx, cy, radius, 0xff0000, 0);
    this.physics.add.existing(circle, true);
    const body = circle.body as Phaser.Physics.Arcade.StaticBody;
    body.setCircle(radius);
    this.colliders.add(circle);
  }

  private buildGroundAndPier(): void {
    this.add
      .image(0, 0, 'terrain_amazon_base')
      .setOrigin(0, 0)
      .setDisplaySize(WORLD_CONFIG.WIDTH, WORLD_CONFIG.HEIGHT)
      .setDepth(DEPTH_LAYERS.GROUND);

    // Wooden river pier spanning cleanly from east shoreline into the water (Etapa 1/2 preserved)
    this.add
      .image(PIER_RECT.x, PIER_RECT.y + 4, 'camp_pier')
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTH_LAYERS.PIER_BASE);

    // Safety bollards/rails around the pier ends
    this.addStaticBoxCollider(PIER_RECT.x - PIER_RECT.width / 2 - 10, PIER_RECT.y, 18, PIER_RECT.height + 16);
    this.addStaticBoxCollider(PIER_RECT.x, PIER_RECT.y - PIER_RECT.height / 2 - 10, PIER_RECT.width + 10, 18);
    this.addStaticBoxCollider(PIER_RECT.x, PIER_RECT.y + PIER_RECT.height / 2 + 12, PIER_RECT.width + 10, 18);

    // Etapa 3 wooden bridges & boardwalks spanning wet zones
    for (const b of WOODEN_BRIDGES) {
      const isVertical = b.height > b.width;
      const texKey = isVertical ? 'camp_wooden_bridge_v' : 'camp_wooden_bridge_h';
      this.add
        .image(b.x, b.y, texKey)
        .setOrigin(0.5, 0.5)
        .setDisplaySize(b.width, b.height)
        .setAngle(b.angleDeg ?? 0)
        .setDepth(DEPTH_LAYERS.PIER_BASE);

      // Gentle side safety rails for the Lagoon viewing deck extending over deep water
      if (b.id === 'bridge_lagoon_dock') {
        this.addStaticBoxCollider(b.x - b.width / 2 - 6, b.y - 18, 12, b.height - 26);
        this.addStaticBoxCollider(b.x + b.width / 2 + 6, b.y - 18, 12, b.height - 26);
        this.addStaticBoxCollider(b.x, b.y - b.height / 2 - 8, b.width + 12, 14);
      }
    }
  }

  private buildWaterAndLagoonBoundaries(): void {
    // Organic curved wall along the east riverbank, leaving an open walkway onto the pier
    const step = 48;
    for (let y = 0; y <= WORLD_CONFIG.HEIGHT; y += step) {
      const inPierOpening =
        y >= PIER_RECT.y - PIER_RECT.height * 0.45 && y <= PIER_RECT.y + PIER_RECT.height * 0.45;
      if (inPierOpening) continue;
      const bankX = getRiverCenterX(y) + getRiverHalfWidth(y) - 10;
      this.addStaticCircleCollider(bankX, y, 28);
    }

    // Amazon Lagoon deep perimeter, keeping the south viewing dock open & walkable
    const lagoonSteps = 32;
    for (let i = 0; i < lagoonSteps; i++) {
      const a = (i / lagoonSteps) * Math.PI * 2;
      const cx = LAGOON_ELLIPSE.x + Math.cos(a) * (LAGOON_ELLIPSE.rx - 26);
      const cy = LAGOON_ELLIPSE.y + Math.sin(a) * (LAGOON_ELLIPSE.ry - 26);
      if (Math.abs(cx - 2420) < 48 && cy > 650) continue;
      this.addStaticCircleCollider(cx, cy, 28);
    }

    // Waterfall plunge pool east rim so the player admires the cascade from the shore/overlook
    const wfSteps = 16;
    for (let i = 0; i < wfSteps; i++) {
      const a = (i / wfSteps) * Math.PI * 2;
      const cx = WATERFALL_POOL.x + Math.cos(a) * (WATERFALL_POOL.rx - 22);
      const cy = WATERFALL_POOL.y + Math.sin(a) * (WATERFALL_POOL.ry - 22);
      if (cx <= getRiverCenterX(cy) + getRiverHalfWidth(cy) - 20) continue;
      this.addStaticCircleCollider(cx, cy, 26);
    }
  }

  private buildCampStructures(): void {
    for (const st of CAMP_STRUCTURES) {
      const texKey = `camp_${st.kind}`;
      const depth =
        st.kind === 'canoe' ? DEPTH_LAYERS.WATER_DETAILS + 1 : DEPTH_LAYERS.Y_SORT_BASE + st.y;

      const img = this.add.image(st.x, st.y, texKey).setDepth(depth);

      // Gentle floating bob for moored river canoe
      if (st.kind === 'canoe') {
        img.setAngle(-12);
        this.tweens.add({
          targets: img,
          y: st.y + 4,
          angle: -9,
          duration: 2400,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }

      // Dynamic warm halo around hanging lanterns & campfire
      if (st.kind === 'lantern_post') {
        const halo = this.add
          .circle(st.x + 12, st.y - 12, 88, 0xffc668, 0.14)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(DEPTH_LAYERS.LIGHTING_TINT - 1);
        this.lanterns.push({circle: halo, baseAlpha: 0.14, phase: st.x * 0.02});
      } else if (st.kind === 'campfire_ring') {
        const halo = this.add
          .circle(st.x, st.y, 120, 0xff9b45, 0.16)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(DEPTH_LAYERS.LIGHTING_TINT - 1);
        this.lanterns.push({circle: halo, baseAlpha: 0.16, phase: 1.7});
      }

      // Readable painted wooden label on signposts
      if (st.kind === 'signpost' && st.signText) {
        this.add
          .text(st.x - 2, st.y - 8, st.signText, {
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontSize: '9px',
            fontStyle: 'bold',
            color: '#f7efd8',
            stroke: '#2e1c0f',
            strokeThickness: 2,
          })
          .setOrigin(0.5, 0.5)
          .setDepth(depth + 2);
      }

      if (st.collider) {
        this.addStaticBoxCollider(
          st.x + (st.collider.offsetX ?? 0),
          st.y + (st.collider.offsetY ?? 0),
          st.collider.width,
          st.collider.height,
        );
      }

      if (st.interaction) {
        this.interactables.push(
          new InteractableAnchor(this, {
            id: st.interaction.id,
            x: st.x,
            y: st.y + (st.collider?.offsetY ?? 0),
            label: st.interaction.label,
            actionHint: st.interaction.actionHint,
            category: st.interaction.category,
            feedbackTitle: st.interaction.feedbackTitle,
            feedbackMessage: st.interaction.feedbackMessage,
          }),
        );
      }
    }

    // River water hydration interactable right at the tip of the wooden pier
    this.interactables.push(
      new InteractableAnchor(this, {
        id: 'interact_river_water',
        x: PIER_RECT.x - PIER_RECT.width / 2 + 28,
        y: PIER_RECT.y,
        label: 'Água do Rio',
        actionHint: 'Beber e reidratar (cantil)',
        category: 'water',
        feedbackTitle: 'Rio Verdejante',
        feedbackMessage: 'Você encheu o cantil e recuperou a hidratação com água fresca filtrada.',
      }),
    );

    // Extra hydration/viewpoint interactable at the Amazon Lagoon deck tip
    this.interactables.push(
      new InteractableAnchor(this, {
        id: 'interact_lagoon_dock',
        x: 2420,
        y: 690,
        label: 'Lagoa Amazônica',
        actionHint: 'Observar águas e reidratar',
        category: 'water',
        feedbackTitle: 'Mirante da Lagoa',
        feedbackMessage:
          'Águas calmas cercadas por vitórias-régias e juncos. Você repôs parte da hidratação e registrou o bioma no mapa.',
      }),
    );
  }

  private buildWorldFloraAndProps(): void {
    const layout = generateWorldLayout();

    // Ground props: rocks, wet boulders, fallen logs, stumps, charred stumps, puddles, landmarks, lily pads
    for (const p of layout.props) {
      const key = `prop_${p.kind}`;
      const isLily = p.kind === 'lilypad_giant' || p.kind === 'lilypad_flower';
      const isPuddle = p.kind === 'puddle';
      const img = this.add
        .image(p.x, p.y, key)
        .setScale(p.scale)
        .setRotation(p.rotation)
        .setDepth(
          isLily
            ? DEPTH_LAYERS.WATER_DETAILS
            : isPuddle
              ? DEPTH_LAYERS.GROUND_DECALS
              : DEPTH_LAYERS.Y_SORT_BASE + p.y,
        );

      if (isLily) {
        this.lilyPads.push({image: img, baseY: p.y, baseRot: p.rotation, phase: p.x * 0.03});
      } else if (isPuddle) {
        img.setAlpha(0.14);
        this.puddles.push(img);
      }

      if (p.hasCollider && p.colliderWidth && p.colliderHeight) {
        this.addStaticBoxCollider(
          p.x,
          p.y + (p.colliderOffsetY ?? 0),
          p.colliderWidth * p.scale,
          p.colliderHeight * p.scale,
        );
      }

      if (p.interaction) {
        this.interactables.push(
          new InteractableAnchor(this, {
            id: p.interaction.id,
            x: p.x,
            y: p.y + (p.colliderOffsetY ?? 0),
            label: p.interaction.label,
            actionHint: p.interaction.actionHint,
            category: p.interaction.category,
            feedbackTitle: p.interaction.feedbackTitle,
            feedbackMessage: p.interaction.feedbackMessage,
          }),
        );
      }
    }

    // Trees (Sumaúma, Castanheira, Palm, Buriti, Charred) & understory (fern, bush, bromeliad, cipó, reed)
    for (const t of layout.trees) {
      if (
        t.kind === 'sumauma' ||
        t.kind === 'castanheira' ||
        t.kind === 'palm' ||
        t.kind === 'buriti'
      ) {
        const trunkKey = `${t.kind}_trunk`;
        const canopyKey = `${t.kind}_canopy`;

        this.add
          .image(t.x, t.y, trunkKey)
          .setOrigin(0.5, 0.72)
          .setScale(t.scale)
          .setFlipX(t.flipX)
          .setTint(t.tint)
          .setDepth(DEPTH_LAYERS.Y_SORT_BASE + t.y);

        const canopyOffsetY =
          t.kind === 'palm'
            ? -96 * t.scale
            : t.kind === 'buriti'
              ? -106 * t.scale
              : t.kind === 'sumauma'
                ? -92 * t.scale
                : -74 * t.scale;

        const canopy = this.add
          .image(t.x, t.y + canopyOffsetY, canopyKey)
          .setOrigin(0.5, 0.5)
          .setScale(t.scale)
          .setFlipX(t.flipX)
          .setTint(t.tint)
          .setDepth(DEPTH_LAYERS.CANOPY_OVERHANG + t.y * 0.01);

        this.canopies.push({
          image: canopy,
          baseX: t.x,
          baseY: t.y + canopyOffsetY,
          baseRotation: 0,
          phase: t.swayPhase,
          radius: t.kind === 'sumauma' ? 128 * t.scale : 94 * t.scale,
          treeX: t.x,
          treeY: t.y + canopyOffsetY,
        });

        if (t.hasCollider && t.colliderRadius) {
          this.addStaticCircleCollider(
            t.x,
            t.y + (t.colliderOffsetY ?? 26) * t.scale * 0.55,
            t.colliderRadius * t.scale,
          );
        }
      } else if (t.kind === 'tree_charred') {
        this.add
          .image(t.x, t.y, 'tree_charred')
          .setOrigin(0.5, 0.78)
          .setScale(t.scale)
          .setFlipX(t.flipX)
          .setDepth(DEPTH_LAYERS.Y_SORT_BASE + t.y);

        if (t.hasCollider && t.colliderRadius) {
          this.addStaticCircleCollider(
            t.x,
            t.y + (t.colliderOffsetY ?? 26) * t.scale * 0.55,
            t.colliderRadius * t.scale,
          );
        }
      } else {
        // Understory ferns, bushes, bromeliads, cipós, aquatic reeds
        const floraKey = `flora_${t.kind}`;
        const img = this.add
          .image(t.x, t.y, floraKey)
          .setOrigin(0.5, 0.75)
          .setScale(t.scale)
          .setFlipX(t.flipX)
          .setTint(t.tint)
          .setDepth(DEPTH_LAYERS.Y_SORT_BASE + t.y - 6);

        this.ferns.push({image: img, phase: t.swayPhase, baseRot: 0});
      }
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.cameraCtrl?.updateResponsiveZoom(gameSize.width, gameSize.height);
    this.atmosphere?.resize(gameSize.width, gameSize.height);
  }

  applySettings(settings: GameSettings): void {
    this.settings = {...settings};
    inputManager.setInvertJoystick(settings.invertJoystick);
    soundEngine.applySettings(settings);
    this.atmosphere?.applyAppearance(
      settings.graphicsQuality,
      settings.weatherPreset,
      settings.timeOfDay,
      settings.autoDayNightCycle ?? true,
    );
    this.wildlife?.setDensity(settings.faunaDensity ?? FaunaDensity.HIGH);
  }

  setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      inputManager.clearPendingActions();
      this.player?.sprite.setVelocity(0, 0);
    }
  }

  loadSaveData(data: SaveSlotData): void {
    this.activeSave = data;
    this.playTimeSeconds = data.playTimeSeconds;
    this.lastRestTimeSeconds = data.lastRestTimeSeconds ?? 0;
    this.discovered = new Set(data.discoveredLocations);
    this.completedInteractions = new Set(data.completedInteractions);
    const profile = getVeterinarianProfile(data.veterinarianId);
    this.survival.setVitals(data.vitals, profile.modifiers);
    this.inventory.setCapacity(data.carryCapacitySlots, data.carryCapacityKg);
    this.inventory.setState(
      data.inventory ?? createStarterInventory(profile.id),
      data.waterCanteen ?? createDefaultCanteen(),
    );
    this.resourceNodes.importCollectedIds(data.collectedResourceIds);
    this.syncResourceNodeVisibility();
    if (data.worldTimeHour !== undefined) {
      this.atmosphere?.setWorldHour(data.worldTimeHour);
    }
    this.player.setVeterinarian(data.veterinarianId);
    this.player.sprite.setPosition(data.position.x, data.position.y);
    this.wildlife?.setObservedSpeciesIds(data.observedSpeciesIds);
    this.wildlife?.importStates(data.wildlifeStates);
    this.vetSystem.importState({
      missions: data.vetMissions,
      clinicalRecords: data.clinicalRecords,
      journal: data.vetJournal,
      transportState: data.transportState ?? null,
      unlockedVetGear: data.unlockedVetGear,
      rescuedCount: data.rescuedCount,
      releasedCount: data.releasedCount,
    });
    this.campaignSystem.importState(data.campaign);
    this.hazardSystem.importState(data.hazards);
    this.syncTrapSprites();
    this.activeSave.chapterId = this.campaignSystem.exportState().currentChapterId;
    this.player.setCarryingAnimal(Boolean(this.vetSystem.getTransportState()));
    this.cameraCtrl.snapTo(this.player.sprite);
    this.emitHudSnapshot();
    // Surface opening radio call smoothly for brand-new campaigns
    const camp = this.campaignSystem.exportState();
    if (camp.currentChapterId === 1 && !camp.completedDialogueIds.includes('dlg_cap01_intro')) {
      window.setTimeout(() => {
        gameEventBus.emit('campaign:trigger_dialogue', {dialogueId: 'dlg_cap01_intro'});
      }, 450);
    }
  }

  getSaveSnapshot(): SaveSlotData {
    const pos = this.player.getPosition();
    const vetExport = this.vetSystem.exportState();
    return {
      ...this.activeSave,
      updatedAt: Date.now(),
      playTimeSeconds: Math.floor(this.playTimeSeconds),
      position: {x: Math.round(pos.x), y: Math.round(pos.y), direction: this.player.getDirection()},
      vitals: this.survival.getVitals(),
      discoveredLocations: Array.from(this.discovered),
      completedInteractions: Array.from(this.completedInteractions),
      observedSpeciesIds: this.wildlife?.getObservedSpeciesIds() ?? [],
      wildlifeStates: this.wildlife?.exportStates() ?? [],
      inventory: this.inventory.getStacks(),
      collectedResourceIds: this.resourceNodes.exportCollectedIds(),
      waterCanteen: this.inventory.getCanteen(),
      worldTimeHour: this.atmosphere?.getWorldHour() ?? 17.5,
      lastRestTimeSeconds: this.lastRestTimeSeconds,
      vetMissions: vetExport.missions,
      clinicalRecords: vetExport.clinicalRecords,
      vetJournal: vetExport.journal,
      transportState: vetExport.transportState,
      unlockedVetGear: vetExport.unlockedVetGear,
      rescuedCount: vetExport.rescuedCount,
      releasedCount: vetExport.releasedCount,
      campaign: this.campaignSystem.exportState(),
      hazards: this.hazardSystem.exportState(),
    };
  }

  triggerManualInteract(): void {
    inputManager.triggerInteract();
  }

  triggerManualPrimaryAction(): void {
    inputManager.triggerPrimaryAction();
  }

  update(timeMs: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    const timeSec = timeMs / 1000;
    const view = this.cameras.main.worldView;

    // Keep gentle rainforest living motion even behind the main menu (culled to camera viewport)
    this.updateAmbientFoliage(timeSec, view);
    this.atmosphere?.update(timeSec, dt, this.settings.reducedMotion, view);

    if (this.isPaused || !this.player) return;

    this.playTimeSeconds += dt;

    // Sample unified keyboard + touch input
    const input = inputManager.sample();
    this.player.update(dt, input, this.survival.canRun());

    const pos = this.player.getPosition();
    const vel = this.player.getVelocity();

    // Canopy shade & translucency check (viewport-culled)
    const cullPad = 240;
    let underCanopy = false;
    for (const c of this.canopies) {
      if (
        c.baseX < view.x - cullPad ||
        c.baseX > view.right + cullPad ||
        c.baseY < view.y - cullPad ||
        c.baseY > view.bottom + cullPad
      ) {
        continue;
      }
      const d = Math.hypot(pos.x - c.treeX, pos.y - c.treeY);
      const isUnder = d < c.radius * 0.92;
      if (isUnder) underCanopy = true;
      const targetAlpha = isUnder && pos.y < c.treeY + c.radius * 0.7 ? 0.56 : 1.0;
      c.image.alpha += (targetAlpha - c.image.alpha) * 0.14;
    }

    // Update perishable freshness & Etapa 8 environmental hazards
    const env = this.getEnvironmentContext(pos.x, pos.y);
    this.isHiddenInFoliage = underCanopy;
    this.player.setHiddenInFoliage(underCanopy);
    const velSpeed = Math.hypot(vel.vx, vel.vy);
    const vetCountsNow = this.vetSystem?.getCounts() ?? {rescuedCount: 0, releasedCount: 0};
    const completedVetIds = new Set(
      (this.vetSystem?.getMissions() ?? []).filter((m) => m.status === 'concluida').map((m) => m.id),
    );
    const hazardSample = this.hazardSystem.update({
      dt,
      timeSec,
      weather: this.settings.weatherPreset,
      playerX: pos.x,
      playerY: pos.y,
      playerSpeed: velSpeed,
      playerRunning: this.player.isRunning(),
      playerCrouching: this.player.isCrouching(),
      playerHiddenInFoliage: underCanopy,
      playerNoiseFactor: this.activeSave.veterinarianId === 'eloa' ? 0.78 : 1.0,
      discoveredBiomes: this.discovered,
      rescuedCount: vetCountsNow.rescuedCount,
      completedVetMissionIds: completedVetIds,
    });
    this.updateHazardVisuals(timeSec, view, this.settings.reducedMotion);

    // Subtle audio chime when a new hazard alert appears
    const latestAlert = this.hazardSystem.getActiveAlerts(1)[0];
    if (latestAlert && latestAlert.id !== this.lastHazardAlertId) {
      this.lastHazardAlertId = latestAlert.id;
      soundEngine.playHazardAlert(latestAlert.severity);
    }

    this.inventory.decayFreshness(dt);
    const canteen = this.inventory.getCanteen();
    this.survival.update({
      dt,
      isMoving: this.player.isMoving(),
      isRunning: this.player.isRunning(),
      nearRiver: env.nearRiver,
      underCanopyShade: underCanopy,
      weather: this.settings.weatherPreset,
      timeOfDay: this.settings.timeOfDay,
      worldTimeHour: this.atmosphere?.getWorldHour(),
      inFireZone: env.inFireZone || hazardSample.inActiveFire,
      fireDangerLevel: hazardSample.fireDangerLevel,
      smokeExposure: hazardSample.smokeExposure,
      nearCampfire: env.nearCampfire,
      inShelter: env.inShelter,
      inWater: env.inDeepWater || hazardSample.inFloodWater,
      hasRainPoncho: this.inventory.hasItem('capa_chuva'),
      canteenNeedsPurify:
        canteen.volumeMl > 0 &&
        (canteen.purity === 'contaminada' || canteen.purity === 'coletada'),
    });

    // Camera follow with subtle movement lookahead
    this.cameraCtrl.update(dt, vel.vx, vel.vy, this.settings.reducedMotion);

    // Update Amazonian wildlife AI, perception, health & LOD animations with live hazards
    const playerSpeed = velSpeed;
    this.wildlife?.update(
      dt,
      timeSec,
      pos.x,
      pos.y,
      playerSpeed,
      this.player.isRunning(),
      this.activeSave.veterinarianId,
      this.settings.weatherPreset,
      view,
      this.settings.reducedMotion,
      (ax, ay) => {
        const nf = this.hazardSystem.getNearestActiveFire(ax, ay, 340);
        const np = this.hazardSystem.getNearestActivePoacher(ax, ay, 260);
        return {
          fireX: nf?.fire.x,
          fireY: nf?.fire.y,
          poacherX: np?.poacher.x,
          poacherY: np?.poacher.y,
          inFloodWater: this.hazardSystem.isPointFlooded(ax, ay),
        };
      },
    );

    // Etapa 6: gradual camp/stabilized recovery progression + carried animal sync
    this.vetSystem?.updateRecovery(dt, this.inventory.hasItem('monitor_clinico'));
    const activeTransport = this.vetSystem?.getTransportState();
    if (activeTransport && this.wildlife) {
      const carried = this.wildlife.getAnimalById(activeTransport.animalId);
      if (carried) {
        carried.brain.state = BehaviorState.RESCUED;
        carried.sprite.setPosition(pos.x, pos.y - 12);
        carried.shadow.setPosition(pos.x, pos.y + 8).setVisible(false);
        carried.careDot.setPosition(pos.x, pos.y - 34).setVisible(carried.health.needsCare);
      }
    }

    // Closest static interactable vs closest resource node vs closest animal
    let nearest: InteractableAnchor | null = null;
    let nearestDist: number = WORLD_CONFIG.INTERACTION_RADIUS;
    for (const item of this.interactables) {
      const d = item.getDistance(pos.x, pos.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = item;
      }
    }
    const nearestResource = this.resourceNodes.findNearest(pos.x, pos.y, 92);
    const nearestAnimal = this.wildlife?.findNearestInteractable(
      pos.x,
      pos.y,
      this.activeSave.veterinarianId,
    ) ?? null;

    let bestKind: 'animal' | 'resource' | 'static' | 'none' = 'none';
    let bestDist = Infinity;
    if (nearest && nearestDist < bestDist) {
      bestKind = 'static';
      bestDist = nearestDist;
    }
    if (nearestResource && nearestResource.distance < bestDist) {
      bestKind = 'resource';
      bestDist = nearestResource.distance;
    }
    if (nearestAnimal && nearestAnimal.distance < bestDist) {
      bestKind = 'animal';
      bestDist = nearestAnimal.distance;
    }

    this.activeAnimalTarget = bestKind === 'animal' ? nearestAnimal : null;
    this.activeResourceTarget = bestKind === 'resource' ? nearestResource : null;

    for (const item of this.interactables) {
      item.setHighlighted(bestKind === 'static' && item === nearest, timeSec);
    }
    this.activePromptId = bestKind === 'static' ? (nearest?.config.id ?? null) : null;

    if (input.interactPressed && this.activeAnimalTarget) {
      soundEngine.playInteract();
      const target = this.activeAnimalTarget.animal;
      if (target.health.needsCare) {
        this.player.triggerTreatAnimation(0.75);
      } else {
        this.player.triggerInteractAnimation();
      }
      const profile = getVeterinarianProfile(this.activeSave.veterinarianId);
      const report = this.wildlife.interactWithAnimal(target, profile.id, profile.name);
      this.vetSystem.observeAnimal(target.id, target.species.id, target.health, profile.name);
      this.syncCampaignProgress();
      this.lastFocusedAnimalId = target.id;
      this.emitHudSnapshot();
      gameEventBus.emit('interaction:feedback', {
        id: `animal_${target.id}`,
        title: report.title,
        message: `${report.message} Pressione V para abrir a Ficha Clínica.`,
        category: 'wildlife',
      });
    } else if (input.interactPressed && this.hazardSystem.findNearestTrap(pos.x, pos.y, 112)) {
      const trap = this.hazardSystem.findNearestTrap(pos.x, pos.y, 112)!;
      const res = trap.disarmed
        ? this.hazardSystem.recordEvidence(trap.id, this.playTimeSeconds)
        : this.hazardSystem.disarmTrap(trap.id, this.inventory, this.playTimeSeconds);
      if (res.ok) {
        soundEngine.playInteract();
        this.player.triggerInteractAnimation();
        this.awardXp(res.xpEarned);
        this.syncTrapSprites();
        this.emitHudSnapshot();
      }
      gameEventBus.emit('interaction:feedback', {
        id: `trap_${trap.id}`,
        title: res.title,
        message: res.message,
        category: 'equipment',
      });
    } else if (input.interactPressed && this.activeResourceTarget) {
      soundEngine.playInteract();
      this.player.triggerInteractAnimation();
      const node = this.activeResourceTarget.node;
      const res = this.resourceNodes.collect(node, this.inventory);
      if (res.ok) {
        const sp = this.resourceSprites.get(node.id);
        if (sp) sp.setVisible(false);
        this.emitHudSnapshot();
      }
      gameEventBus.emit('interaction:feedback', {
        id: `resource_${node.id}`,
        title: res.title,
        message: res.message,
        category: 'resource',
      });
    } else if (input.interactPressed && nearest) {
      soundEngine.playInteract();
      this.completedInteractions.add(nearest.config.id);
      let customMessage = nearest.config.feedbackMessage;
      if (nearest.config.id === 'interact_vet_tent') {
        this.player.triggerTreatAnimation(0.75);
        const healed = this.survival.applyMedicalTreatment(16);
        const profile = getVeterinarianProfile(this.activeSave.veterinarianId);
        customMessage = `${nearest.config.feedbackMessage} (+${healed} vida). Abra Sobrevivência (I) para descansar com segurança.`;
        if (profile.modifiers.medicalKitEfficiency > 1) {
          customMessage = `${nearest.config.feedbackMessage} (${profile.name}: +${healed} vida com bônus de eficiência médica). Abra Sobrevivência (I) para descansar.`;
        }
      } else if (
        nearest.config.id === 'interact_river_water' ||
        nearest.config.id === 'interact_lagoon_dock'
      ) {
        this.player.triggerInteractAnimation();
        const src = nearest.config.id === 'interact_lagoon_dock' ? 'lagoa' : 'rio';
        const res = this.inventory.collectWater(src);
        customMessage = res.message;
        this.emitHudSnapshot();
      } else if (nearest.config.id === 'interact_storage') {
        this.player.triggerInteractAnimation();
        customMessage = `${nearest.config.feedbackMessage} (${this.inventory.getUsedSlots()}/${this.activeSave.carryCapacitySlots} slots ocupados).`;
        gameEventBus.emit('vet:open_journal', {tab: 'camp'});
      } else if (nearest.config.id === 'interact_campfire') {
        this.player.triggerInteractAnimation();
        customMessage = `${nearest.config.feedbackMessage} Abra a aba Água ou Mochila (I) para ferver água e preparar refeições.`;
      } else {
        this.player.triggerInteractAnimation();
      }
      const discoveredDocTitle = this.campaignSystem?.discoverDocumentFromInteractable(
        nearest.config.id,
      );
      if (discoveredDocTitle) {
        customMessage = `${customMessage} [Documento descoberto: ${discoveredDocTitle}]`;
      }
      this.syncCampaignProgress();
      this.emitHudSnapshot();
      gameEventBus.emit('interaction:feedback', {
        id: nearest.config.id,
        title: nearest.config.feedbackTitle,
        message: customMessage,
        category: nearest.config.category,
      });
    } else if (input.primaryActionPressed) {
      this.player.spawnActionPulse();
      this.cameraCtrl.pulseInspect();
    }

    // Location discovery tracking mapped cleanly to the 10 primary biomes
    const loc = resolveLocationAt(pos.x, pos.y);
    if (loc.id !== this.lastLocationId) {
      this.lastLocationId = loc.id;
      const primaryId =
        loc.id === LocationId.RIVER_PIER
          ? LocationId.RIVER_BANK
          : loc.id === LocationId.NORTH_CLEARING
            ? LocationId.FOREST_TRAILS
            : loc.id;
      if (!this.discovered.has(primaryId)) {
        this.discovered.add(primaryId);
        gameEventBus.emit('location:discovered', {id: primaryId, name: loc.name});
        this.syncCampaignProgress();
      } else if (!this.discovered.has(loc.id)) {
        this.discovered.add(loc.id);
      }
    }

    // Throttled HUD update emission (~15Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.066) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private updateAmbientFoliage(timeSec: number, view: Phaser.Geom.Rectangle): void {
    const swayAmt = this.settings.reducedMotion ? 0 : 1;
    const pad = 260;
    const minX = view.x - pad;
    const maxX = view.right + pad;
    const minY = view.y - pad;
    const maxY = view.bottom + pad;

    if (swayAmt !== 0) {
      for (const c of this.canopies) {
        if (c.baseX < minX || c.baseX > maxX || c.baseY < minY || c.baseY > maxY) continue;
        c.image.x = c.baseX + Math.sin(timeSec * 0.95 + c.phase) * 3.4;
        c.image.rotation = c.baseRotation + Math.sin(timeSec * 0.72 + c.phase) * 0.018;
      }

      for (const f of this.ferns) {
        if (f.image.x < minX || f.image.x > maxX || f.image.y < minY || f.image.y > maxY) continue;
        f.image.rotation = f.baseRot + Math.sin(timeSec * 1.45 + f.phase) * 0.04;
      }
    }

    const hour = this.atmosphere?.getWorldHour() ?? 17.5;
    const nightBoost = hour < 6 || hour > 19.2 ? 0.14 : 0;
    for (const l of this.lanterns) {
      if (l.circle.x < minX || l.circle.x > maxX || l.circle.y < minY || l.circle.y > maxY) continue;
      l.circle.alpha = l.baseAlpha + nightBoost + Math.sin(timeSec * 5.2 + l.phase) * 0.032;
    }

    for (const p of this.lilyPads) {
      if (p.image.x < minX || p.image.x > maxX || p.image.y < minY || p.image.y > maxY) continue;
      p.image.y = p.baseY + Math.sin(timeSec * 1.2 + p.phase) * 2.2;
      p.image.rotation = p.baseRot + Math.sin(timeSec * 0.7 + p.phase) * 0.035;
    }

    // Fade rain puddles smoothly with live weather wetness
    const puddleAlpha = Math.min(
      0.88,
      0.12 + (this.atmosphere?.getRainMix() ?? 0) * 0.74 + (this.atmosphere?.getMistMix() ?? 0) * 0.22,
    );
    for (const pd of this.puddles) {
      if (pd.x < minX || pd.x > maxX || pd.y < minY || pd.y > maxY) continue;
      pd.setAlpha(puddleAlpha);
    }
  }

  private emitHudSnapshot(): void {
    const pos = this.player.getPosition();
    const loc = resolveLocationAt(pos.x, pos.y);
    const chapter = getChapterById(this.activeSave.chapterId);
    const nearest = this.activePromptId
      ? this.interactables.find((i) => i.config.id === this.activePromptId) ?? null
      : null;

    // Ensure legacy sub-landmark saves map cleanly onto the 10 primary biomes
    const discoveredPrimary = PRIMARY_BIOMES.filter((id) => {
      if (this.discovered.has(id)) return true;
      if (id === LocationId.RIVER_BANK && this.discovered.has(LocationId.RIVER_PIER)) return true;
      if (id === LocationId.FOREST_TRAILS && this.discovered.has(LocationId.NORTH_CLEARING)) {
        return true;
      }
      return false;
    });

    const wildlifeSummary = this.wildlife?.getSummary() ?? {
      observedCount: 0,
      totalSpecies: 12,
      activeCount: 0,
      needsCareCount: 0,
    };

    const nearbyTrap = this.hazardSystem?.findNearestTrap(pos.x, pos.y, 112) ?? null;

    const activePrompt: InteractionPrompt | null = this.activeAnimalTarget
      ? {
          id: `animal_${this.activeAnimalTarget.animal.id}`,
          label: this.activeAnimalTarget.animal.getDisplayName(),
          actionHint: this.activeAnimalTarget.animal.health.needsCare
            ? 'Examinar sinais e acalmar animal'
            : this.activeAnimalTarget.animal.species.isDangerous
              ? 'Observar sinais à distância segura'
              : 'Observar e registrar espécie',
          category: 'wildlife',
          distance: this.activeAnimalTarget.distance,
        }
      : nearbyTrap
        ? {
            id: `trap_${nearbyTrap.id}`,
            label: nearbyTrap.label,
            actionHint: nearbyTrap.disarmed
              ? 'Registrar evidência ambiental'
              : 'Desarmar armadilha com segurança',
            category: 'equipment',
            distance: Math.round(Math.hypot(nearbyTrap.x - pos.x, nearbyTrap.y - pos.y)),
          }
        : this.activeResourceTarget
          ? {
              id: `resource_${this.activeResourceTarget.node.id}`,
              label: this.activeResourceTarget.node.label,
              actionHint: this.activeResourceTarget.node.actionHint,
              category: 'resource',
              distance: this.activeResourceTarget.distance,
            }
          : nearest
            ? nearest.toPrompt(nearest.getDistance(pos.x, pos.y))
            : null;

    const env = this.getEnvironmentContext(pos.x, pos.y);
    const canteen = this.inventory.getCanteen();
    const restSafety = this.survival.evaluateRestSafety({
      inDeepWater: env.inDeepWater,
      inFireZone: env.inFireZone,
      nearDangerousPredator: this.wildlife?.hasDangerousPredatorNear(pos.x, pos.y, 260) ?? false,
      inCampOrShelter: env.inCampOrShelter,
      hasHammock: this.inventory.hasItem('rede_descanso'),
      isRaining: env.isRaining,
    });
    const canteenNeedsPurify =
      canteen.volumeMl > 0 &&
      (canteen.purity === 'contaminada' || canteen.purity === 'coletada');

    const activeCampStation = this.vetSystem?.findCampStationAt(pos.x, pos.y) ?? null;
    const transportState = this.vetSystem?.getTransportState() ?? null;
    const vetCounts = this.vetSystem?.getCounts() ?? {rescuedCount: 0, releasedCount: 0};

   const focusedEntity =
  this.activeAnimalTarget?.animal ??
  (transportState?.animalId ? this.wildlife?.getAnimalById(transportState.animalId) : null) ??
  (this.lastFocusedAnimalId ? this.wildlife?.getAnimalById(this.lastFocusedAnimalId) : null) ??
  null;


    const selectedAnimal = focusedEntity
      ? {
          id: focusedEntity.id,
          speciesId: focusedEntity.species.id,
          name: focusedEntity.getDisplayName(),
          scientificName: focusedEntity.species.scientificName,
          health: Math.round(focusedEntity.health.health),
          thirst: Math.round(focusedEntity.health.thirst),
          energy: Math.round(focusedEntity.health.energy),
          stress: Math.round(focusedEntity.health.stress),
          bodyTempC: Number(focusedEntity.health.bodyTempC.toFixed(1)),
          isDangerous: focusedEntity.species.isDangerous,
          size: focusedEntity.species.size,
          locomotion: focusedEntity.species.locomotion,
          clinicalStatus: CLINICAL_STATUS_LABELS[focusedEntity.health.clinicalStatus],
          injuries: focusedEntity.health.injuries.map((i) => INJURY_LABELS[i]),
          distance: Math.round(Math.hypot(focusedEntity.sprite.x - pos.x, focusedEntity.sprite.y - pos.y)),
        }
      : null;

    // Show subtle camp station prompt if no closer animal/resource/static interactable
    const stationDef = activeCampStation
      ? CAMP_VET_STATIONS.find((s) => s.id === activeCampStation) ?? null
      : null;
    const finalPrompt: InteractionPrompt | null =
      activePrompt ??
      (stationDef && transportState
        ? {
            id: `station_${stationDef.id}`,
            label: stationDef.name,
            actionHint: 'Pressione V para entregar o animal resgatado',
            category: 'clinic',
            distance: Math.round(Math.hypot(stationDef.x - pos.x, stationDef.y - pos.y)),
          }
        : null);

    const snapshot: HudSnapshot = {
      vitals: this.survival.getVitals(),
      location: loc,
      position: {
        x: Math.round(pos.x),
        y: Math.round(pos.y),
        direction: this.player.getDirection(),
      },
      isRunning: this.player.isRunning(),
      isCrouching: this.player.isCrouching(),
      animState: this.player.getAnimState(),
      veterinarianId: this.activeSave.veterinarianId,
      playerName: this.activeSave.playerName,
      level: this.activeSave.level,
      experience: this.activeSave.experience,
      attributes: {...this.activeSave.attributes},
      skills: this.activeSave.skills.map((s) => ({...s})),
      carryCapacitySlots: this.activeSave.carryCapacitySlots,
      carryCapacityKg: this.activeSave.carryCapacityKg,
      isCarryingAnimal: this.player.isCarryingAnimal(),
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      playTimeSeconds: this.playTimeSeconds,
      activePrompt: finalPrompt,
      discoveredCount: discoveredPrimary.length,
      totalLocations: PRIMARY_BIOMES.length,
      discoveredLocationIds: discoveredPrimary,
      worldTimeHour: this.atmosphere?.getWorldHour() ?? 17.5,
      weatherLabel: this.atmosphere?.getWeatherLabel() ?? 'Limpo',
      observedSpeciesCount: wildlifeSummary.observedCount,
      totalSpeciesCount: wildlifeSummary.totalSpecies,
      wildlifeActiveCount: wildlifeSummary.activeCount,
      wildlifeNeedsCareCount: wildlifeSummary.needsCareCount,
      inventory: this.inventory.getStacks(),
      inventoryUsedSlots: this.inventory.getUsedSlots(),
      inventoryUsedKg: this.inventory.getUsedKg(),
      waterCanteen: canteen,
      survivalAlerts: this.survival.getAlerts(canteenNeedsPurify),
      nearCampfire: env.nearCampfire,
      nearWaterSource: env.nearWaterSource,
      canRestHere: restSafety.canRest,
      restBlockedReason: restSafety.reason,
      transportState,
      activeCampStation,
      vetMissions: this.vetSystem?.getMissions() ?? [],
      clinicalRecords: this.vetSystem?.getClinicalRecords() ?? [],
      vetJournal: this.vetSystem?.getJournal() ?? [],
      selectedAnimal,
      rescuedCount: vetCounts.rescuedCount,
      releasedCount: vetCounts.releasedCount,
      campaign: this.campaignSystem.getHudSummary(this.getCampaignContext()),
      hazards: this.hazardSystem.getHudSummary(
        pos.x,
        pos.y,
        this.player.isCrouching(),
        this.isHiddenInFoliage,
      ),
      completedInteractions: Array.from(this.completedInteractions),
      fps: Math.round(this.game.loop.actualFps),
    };
    gameEventBus.emit('hud:update', snapshot);
  }

  shutdown(): void {
    this.scale.off('resize', this.handleResize, this);
    this.survivalUnsubscribers.forEach((off) => off());
    this.survivalUnsubscribers = [];
    this.vetUnsubscribers.forEach((off) => off());
    this.vetUnsubscribers = [];
    this.campaignUnsubscribers.forEach((off) => off());
    this.campaignUnsubscribers = [];
    this.hazardUnsubscribers.forEach((off) => off());
    this.hazardUnsubscribers = [];
  }
}
