import {HAZARDS_CONFIG} from '../../engine/constants';
import {
  LocationId,
  WeatherPreset,
  type FireFocusState,
  type FloodStage,
  type FloodState,
  type HazardAlert,
  type HazardAlertSeverity,
  type HazardHudSummary,
  type HazardSaveState,
  type PoacherAIState,
  type PoacherState,
  type TrapState,
} from '../../engine/types';
import {
  FLOODABLE_ZONES,
  HAZARD_SIDE_MISSIONS,
  createInitialFireFoci,
  createInitialPoachers,
  createInitialTraps,
} from '../../data/hazards';
import type {InventorySystem} from '../inventory/inventorySystem';

export interface HazardTickContext {
  dt: number;
  timeSec: number;
  weather: WeatherPreset;
  playerX: number;
  playerY: number;
  playerSpeed: number;
  playerRunning: boolean;
  playerCrouching: boolean;
  playerHiddenInFoliage: boolean;
  playerNoiseFactor: number;
  discoveredBiomes: Set<LocationId>;
  rescuedCount: number;
  completedVetMissionIds: Set<string>;
}

export interface HazardSampleAtPlayer {
  fireDangerLevel: number; // 0..1
  smokeExposure: number; // 0..1
  inActiveFire: boolean;
  poacherAlertLevel: number; // 0..1
  nearbyPoachersCount: number;
  poacherNearestState: PoacherAIState | null;
  nearestTrap: TrapState | null;
  inFloodWater: boolean;
}

export interface HazardActionResult {
  ok: boolean;
  title: string;
  message: string;
  xpEarned: number;
  newAlert?: HazardAlert;
}

const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function isInsideCampSafeZone(x: number, y: number, extraPad = 0): boolean {
  return (
    Math.hypot(x - HAZARDS_CONFIG.CAMP_SAFE_X, y - HAZARDS_CONFIG.CAMP_SAFE_Y) <=
    HAZARDS_CONFIG.CAMP_SAFE_RADIUS + extraPad
  );
}

/**
 * Pure, testable Etapa 8 environmental hazard controller integrating:
 * - Dynamic wildfires (spread, intensity, smoke, weather-driven extinguishment)
 * - Non-lethal illegal poacher AI (8 states, vision cone, hearing, group alerts, retreat)
 * - Illegal traps & environmental evidence (safe disarm & documentation)
 * - Dynamic Amazon flood level (rain accumulation, rising/receding banks, safe camp)
 * - Deduplicated alerts & 6 persistent optional hazard side missions
 */
export class HazardSystem {
  private fires: FireFocusState[] = [];
  private poachers: PoacherState[] = [];
  private traps: TrapState[] = [];
  private flood: FloodState = {
    level: 0.14,
    stage: 'normal',
    rainAccumulated: 14,
    rising: false,
    blockedRouteLabels: [],
  };
  private alerts: HazardAlert[] = [];
  private recordedEventIds = new Set<string>();
  private completedMissionIds = new Set<string>();
  private claimedMissionIds = new Set<string>();
  private firesExtinguishedCount = 0;
  private alertSeq = 1;
  private lastAlertTimeByKey = new Map<string, number>();

  constructor(saved?: Partial<HazardSaveState>) {
    this.importState(saved);
  }

  importState(saved?: Partial<HazardSaveState>): void {
    this.fires = createInitialFireFoci();
    if (saved?.fires) {
      const byId = new Map(saved.fires.map((f) => [f.id, f]));
      for (const f of this.fires) {
        const prev = byId.get(f.id);
        if (prev) {
          f.intensity = clamp(prev.intensity, 0, 100);
          f.scorched = Boolean(prev.scorched);
          f.discovered = Boolean(prev.discovered);
        }
      }
    }

    this.traps = createInitialTraps();
    if (saved?.traps) {
      const byId = new Map(saved.traps.map((t) => [t.id, t]));
      for (const t of this.traps) {
        const prev = byId.get(t.id);
        if (prev) {
          t.discovered = Boolean(prev.discovered);
          t.disarmed = Boolean(prev.disarmed);
          t.evidenceRecorded = Boolean(prev.evidenceRecorded);
        }
      }
    }

    this.poachers = createInitialPoachers();
    const retreatedSet = new Set(saved?.poachersRetreatedIds ?? []);
    for (const p of this.poachers) {
      if (retreatedSet.has(p.id)) {
        p.retreated = true;
        p.state = 'recuando';
      }
    }

    const level = clamp(saved?.floodLevel ?? 0.14, 0, 1);
    const rainAccumulated = clamp(saved?.rainAccumulated ?? level * 100, 0, 100);
    this.flood = {
      level,
      stage: this.computeFloodStage(level),
      rainAccumulated,
      rising: false,
      blockedRouteLabels: this.computeBlockedRoutes(level),
    };

    this.recordedEventIds = new Set(saved?.recordedEventIds ?? []);
    this.completedMissionIds = new Set(saved?.completedMissionIds ?? []);
    this.claimedMissionIds = new Set(saved?.claimedMissionIds ?? []);
    this.firesExtinguishedCount = saved?.firesExtinguishedCount ?? 0;
    this.alerts = [];
    this.lastAlertTimeByKey.clear();
  }

  exportState(): HazardSaveState {
    return {
      fires: this.fires.map((f) => ({
        id: f.id,
        intensity: Math.round(f.intensity),
        scorched: f.scorched,
        discovered: f.discovered,
      })),
      traps: this.traps.map((t) => ({
        id: t.id,
        discovered: t.discovered,
        disarmed: t.disarmed,
        evidenceRecorded: t.evidenceRecorded,
      })),
      poachersRetreatedIds: this.poachers.filter((p) => p.retreated).map((p) => p.id),
      floodLevel: Number(this.flood.level.toFixed(3)),
      rainAccumulated: Number(this.flood.rainAccumulated.toFixed(1)),
      completedMissionIds: Array.from(this.completedMissionIds),
      claimedMissionIds: Array.from(this.claimedMissionIds),
      recordedEventIds: Array.from(this.recordedEventIds),
      evidencesCount: this.getEvidencesCount(),
      trapsDisarmedCount: this.getDisarmedTrapsCount(),
      firesExtinguishedCount: this.firesExtinguishedCount,
    };
  }

  getFires(): FireFocusState[] {
    return this.fires;
  }

  getPoachers(): PoacherState[] {
    return this.poachers;
  }

  getTraps(): TrapState[] {
    return this.traps;
  }

  getFloodState(): FloodState {
    return {
      ...this.flood,
      blockedRouteLabels: [...this.flood.blockedRouteLabels],
    };
  }

  getDisarmedTrapsCount(): number {
    return this.traps.filter((t) => t.type !== 'trilha_cacadores' && t.disarmed).length;
  }

  getDisarmableTrapsTotal(): number {
    return this.traps.filter((t) => t.type !== 'trilha_cacadores').length;
  }

  getEvidencesCount(): number {
    return this.traps.filter((t) => t.evidenceRecorded).length;
  }

  getActiveFiresCount(): number {
    return this.fires.filter((f) => f.intensity >= 8).length;
  }

  getActiveAlerts(limit = 4): HazardAlert[] {
    return this.alerts.slice(0, limit);
  }

  private pushAlert(
    key: string,
    category: HazardAlert['category'],
    severity: HazardAlertSeverity,
    title: string,
    message: string,
    timeSec: number,
    locationId?: LocationId,
    cooldownSec = 18,
  ): HazardAlert | null {
    const last = this.lastAlertTimeByKey.get(key) ?? -9999;
    if (timeSec - last < cooldownSec) return null;
    this.lastAlertTimeByKey.set(key, timeSec);
    const alert: HazardAlert = {
      id: `hz_${this.alertSeq++}`,
      category,
      severity,
      title,
      message,
      timestamp: Date.now(),
      locationId,
    };
    this.alerts.unshift(alert);
    if (this.alerts.length > 8) this.alerts.length = 8;
    this.recordedEventIds.add(key);
    return alert;
  }

  private computeFloodStage(level: number): FloodStage {
    if (level >= HAZARDS_CONFIG.FLOOD_CRITICAL_LEVEL) return 'enchente';
    if (level >= HAZARDS_CONFIG.FLOOD_HIGH_LEVEL) return 'cheia_moderada';
    if (level >= HAZARDS_CONFIG.FLOOD_WARNING_LEVEL) return 'cheia_leve';
    return 'normal';
  }

  private computeBlockedRoutes(level: number): string[] {
    const blocked: string[] = [];
    if (level >= HAZARDS_CONFIG.FLOOD_HIGH_LEVEL) {
      blocked.push('Baixada do Igapó');
    }
    if (level >= HAZARDS_CONFIG.FLOOD_CRITICAL_LEVEL) {
      blocked.push('Várzea Sul do Rio');
    }
    return blocked;
  }

  /** Returns true when a point falls inside a currently flooded low-elevation extension */
  isPointFlooded(x: number, y: number): boolean {
    if (isInsideCampSafeZone(x, y)) return false;
    if (this.flood.level < HAZARDS_CONFIG.FLOOD_WARNING_LEVEL) return false;

    const factor = clamp((this.flood.level - 0.25) / 0.75, 0, 1);
    for (const z of FLOODABLE_ZONES) {
      const rx = z.baseRx + z.extraRx * factor;
      const ry = z.baseRy + z.extraRy * factor;
      const nx = (x - z.x) / rx;
      const ny = (y - z.y) / ry;
      const baseNx = (x - z.x) / z.baseRx;
      const baseNy = (y - z.y) / z.baseRy;
      if (nx * nx + ny * ny <= 1 && baseNx * baseNx + baseNy * baseNy > 1) {
        return true;
      }
    }
    return false;
  }

  /** Returns nearest active fire threat for wildlife AI or rendering */
  getNearestActiveFire(x: number, y: number, maxRange = 360): {fire: FireFocusState; dist: number} | null {
    let best: FireFocusState | null = null;
    let bestDist = maxRange;
    for (const f of this.fires) {
      if (f.intensity < 10) continue;
      const d = Math.hypot(x - f.x, y - f.y);
      if (d < bestDist) {
        bestDist = d;
        best = f;
      }
    }
    return best ? {fire: best, dist: bestDist} : null;
  }

  /** Returns nearest active non-retreated poacher for wildlife AI */
  getNearestActivePoacher(x: number, y: number, maxRange = 280): {poacher: PoacherState; dist: number} | null {
    let best: PoacherState | null = null;
    let bestDist = maxRange;
    for (const p of this.poachers) {
      if (p.retreated) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best ? {poacher: best, dist: bestDist} : null;
  }

  /** Returns nearest interactable trap / evidence point within radius */
  findNearestTrap(x: number, y: number, maxRange = 112): TrapState | null {
    let best: TrapState | null = null;
    let bestDist = maxRange;
    for (const t of this.traps) {
      if (t.disarmed && t.evidenceRecorded) continue;
      const d = Math.hypot(x - t.x, y - t.y);
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return best;
  }

  /** Forces flood level for deterministic testing or weather events */
  setFloodLevelForTest(level: number): void {
    const prevStage = this.flood.stage;
    this.flood.level = clamp(level, 0, 1);
    this.flood.rainAccumulated = this.flood.level * 100;
    this.flood.rising = this.flood.level > (prevStage === 'normal' ? 0.14 : 0.4);
    this.flood.stage = this.computeFloodStage(this.flood.level);
    this.flood.blockedRouteLabels = this.computeBlockedRoutes(this.flood.level);
  }

  update(ctx: HazardTickContext): HazardSampleAtPlayer {
    const dt = Math.min(Math.max(0, ctx.dt), 0.25);

    this.updateFlood(dt, ctx.weather, ctx.timeSec);
    this.updateFires(dt, ctx.weather, ctx.playerX, ctx.playerY, ctx.timeSec);
    this.updatePoachers(dt, ctx);
    this.discoverNearbyTraps(ctx.playerX, ctx.playerY, ctx.timeSec);
    this.evaluateSideMissions(ctx);

    return this.sampleAt(ctx.playerX, ctx.playerY);
  }

  private updateFlood(dt: number, weather: WeatherPreset, timeSec: number): void {
    const prevStage = this.flood.stage;
    let rainRate = -1.6;
    if (weather === WeatherPreset.RAIN) rainRate = 5.4;
    else if (weather === WeatherPreset.MIST) rainRate = 0.8;

    this.flood.rainAccumulated = clamp(this.flood.rainAccumulated + rainRate * dt, 8, 100);
    const targetLevel = clamp(this.flood.rainAccumulated / 100, 0.1, 0.96);
    const delta = (targetLevel - this.flood.level) * Math.min(1, dt * 0.28);
    this.flood.rising = delta > 0.0001;
    this.flood.level = clamp(this.flood.level + delta, 0.1, 0.96);
    this.flood.stage = this.computeFloodStage(this.flood.level);
    this.flood.blockedRouteLabels = this.computeBlockedRoutes(this.flood.level);

    if (this.flood.stage !== prevStage) {
      if (this.flood.stage === 'cheia_leve') {
        this.pushAlert(
          'flood_leve',
          'enchente',
          'info',
          'Aumento do nível do rio',
          'A chuva está elevando lentamente as margens do Rio Verdejante e do Igapó.',
          timeSec,
          LocationId.IGAPO_SWAMP,
          25,
        );
      } else if (this.flood.stage === 'cheia_moderada') {
        this.pushAlert(
          'flood_moderada',
          'rota',
          'warning',
          'Rota temporariamente alagada',
          'A Baixada do Igapó está subindo. Prefira trilhas elevadas; o acampamento segue seco.',
          timeSec,
          LocationId.IGAPO_SWAMP,
          25,
        );
      } else if (this.flood.stage === 'enchente') {
        this.pushAlert(
          'flood_critica',
          'enchente',
          'danger',
          'Enchente amazônica ativa',
          'Áreas baixas foram alagadas. Fique atento a animais ilhados e use terrenos elevados.',
          timeSec,
          LocationId.RIVER_BANK,
          25,
        );
      } else if (prevStage !== 'normal') {
        this.pushAlert(
          'flood_normal',
          'rota',
          'resolved',
          'Região liberada após a cheia',
          'As águas recuaram e as margens baixas voltaram ao nível normal.',
          timeSec,
          LocationId.IGAPO_SWAMP,
          25,
        );
      }
    }
  }

  private updateFires(
    dt: number,
    weather: WeatherPreset,
    playerX: number,
    playerY: number,
    timeSec: number,
  ): void {
    const isRaining = weather === WeatherPreset.RAIN;
    const isMist = weather === WeatherPreset.MIST;
    const windSpeed = isRaining ? -5.8 : isMist ? -1.4 : 1.05;

    for (const fire of this.fires) {
      // Never allow fire inside the safe camp perimeter
      if (isInsideCampSafeZone(fire.x, fire.y)) {
        fire.intensity = 0;
        continue;
      }

      const prevIntensity = fire.intensity;
      if (fire.intensity > 0) {
        if (isRaining) {
          fire.intensity = Math.max(0, fire.intensity + windSpeed * dt);
        } else if (isMist) {
          fire.intensity = Math.max(0, fire.intensity + windSpeed * dt);
        } else {
          // Mild natural fluctuation when dry (never explodes uncontrollably)
          const drift = fire.id === 'fire_dormant_trail' ? 0.35 : Math.sin(timeSec * 0.25 + fire.x * 0.01) * 0.55;
          fire.intensity = clamp(fire.intensity + drift * dt, 0, 96);
        }
        if (fire.intensity >= 30) fire.scorched = true;
      }

      if (prevIntensity >= 10 && fire.intensity < 1) {
        this.firesExtinguishedCount++;
        this.pushAlert(
          `fire_out_${fire.id}`,
          'incendio',
          'resolved',
          'Foco de incêndio extinto',
          `${fire.label} foi controlado pelas condições climáticas.`,
          timeSec,
          fire.locationId,
          30,
        );
      }

      // Gradual controlled spread between compatible dry foci
      fire.spreadCooldown -= dt;
      if (!isRaining && !isMist && fire.intensity >= 65 && fire.spreadCooldown <= 0) {
        fire.spreadCooldown = HAZARDS_CONFIG.FIRE_SPREAD_INTERVAL_SEC;
        for (const neighbor of this.fires) {
          if (neighbor.id === fire.id || neighbor.intensity >= 72) continue;
          const d = Math.hypot(neighbor.x - fire.x, neighbor.y - fire.y);
          // Never spread onto the player directly
          const playerOnNeighbor = Math.hypot(playerX - neighbor.x, playerY - neighbor.y) < neighbor.radius + 45;
          if (d <= 290 && !playerOnNeighbor && !isInsideCampSafeZone(neighbor.x, neighbor.y)) {
            neighbor.intensity = Math.min(82, neighbor.intensity + 6.5);
            neighbor.scorched = neighbor.intensity >= 30 || neighbor.scorched;
          }
        }
      }

      // Discovery & player proximity alerts
      const distPlayer = Math.hypot(playerX - fire.x, playerY - fire.y);
      if (fire.intensity >= 12 && distPlayer <= fire.smokeRadius + 95) {
        if (!fire.discovered) {
          fire.discovered = true;
          this.pushAlert(
            `fire_disc_${fire.id}`,
            'incendio',
            'warning',
            'Incêndio identificado na região',
            `${fire.label} está ativo. Mantenha distância das brasas e proteja-se da fumaça.`,
            timeSec,
            fire.locationId,
            10,
          );
        } else if (distPlayer <= fire.radius + 18) {
          this.pushAlert(
            'fire_danger_close',
            'incendio',
            'danger',
            'Calor extremo detectado',
            'Afaste-se da área em chamas para evitar queimaduras e superaquecimento.',
            timeSec,
            fire.locationId,
            14,
          );
        } else {
          this.pushAlert(
            'smoke_warning',
            'fumaca',
            'warning',
            'Fumaça densa detectada',
            'A visibilidade está reduzida. Evite respirar fumaça por muito tempo.',
            timeSec,
            fire.locationId,
            20,
          );
        }
      }
    }
  }

  private updatePoachers(dt: number, ctx: HazardTickContext): void {
    const noiseMult = ctx.playerCrouching
      ? 0.42
      : ctx.playerRunning
        ? 1.55
        : ctx.playerSpeed > 18
          ? 1.0
          : 0.55;
    const sightMult = ctx.playerHiddenInFoliage ? 0.38 : ctx.playerCrouching ? 0.62 : 1.0;

    // Count disarmed traps per region so poachers retreat once exposed/outmatched
    const disarmedCount = this.getDisarmedTrapsCount();

    for (const p of this.poachers) {
      const distCam = Math.hypot(p.x - ctx.playerX, p.y - ctx.playerY);
      if (distCam > HAZARDS_CONFIG.POACHER_LOD_DIST && !p.alertedByGroup) continue;

      if (disarmedCount >= 4 && this.getEvidencesCount() >= 3 && !p.retreated) {
        p.retreated = true;
        p.state = 'recuando';
        p.targetX = p.homeX + 380;
        p.targetY = p.homeY + 120;
        this.pushAlert(
          `poacher_retreat_${p.groupId}`,
          'cacadores',
          'resolved',
          'Caçadores em retirada',
          'Com as armadilhas desarmadas e evidências registradas, o grupo recuou da reserva.',
          ctx.timeSec,
          undefined,
          30,
        );
      }

      if (p.retreated) {
        p.state = 'recuando';
        p.suspicion = Math.max(0, p.suspicion - 15 * dt);
        continue;
      }

      const dx = ctx.playerX - p.x;
      const dy = ctx.playerY - p.y;
      const distPlayer = Math.hypot(dx, dy);

      // Vision cone check
      const angleToPlayer = Math.atan2(dy, dx);
      const angleDiff = Math.abs(normalizeAngle(angleToPlayer - p.headingRad));
      const inSightCone = distPlayer <= p.sightRange * sightMult && angleDiff <= 0.92;
      const heardNoise = distPlayer <= p.hearingRange * noiseMult * ctx.playerNoiseFactor;

      if (inSightCone || heardNoise) {
        const gain = inSightCone ? 42 : 24;
        p.suspicion = clamp(p.suspicion + gain * dt, 0, 100);
        p.targetX = ctx.playerX;
        p.targetY = ctx.playerY;

        if (p.suspicion >= 75) {
          p.state = 'perseguindo';
          this.alertGroup(p.groupId, ctx.playerX, ctx.playerY);
          this.pushAlert(
            `poacher_chase_${p.groupId}`,
            'cacadores',
            'danger',
            'Presença de caçadores',
            'Você foi avistado! Recue para a vegetação ou use modo furtivo (C) para desviar.',
            ctx.timeSec,
            undefined,
            16,
          );
        } else if (heardNoise && !inSightCone) {
          p.state = 'investigando_ruido';
          this.pushAlert(
            `poacher_hear_${p.groupId}`,
            'cacadores',
            'warning',
            'Movimento suspeito próximo',
            'Um caçador ouviu ruídos na mata. Agache-se (C) e evite correr.',
            ctx.timeSec,
            undefined,
            22,
          );
        }
      } else {
        p.suspicion = Math.max(0, p.suspicion - 12 * dt);
        p.alertedByGroup = false;
        if (p.suspicion < 20 && (p.state === 'perseguindo' || p.state === 'investigando_ruido')) {
          p.state = 'retornando';
        }
      }

      // Advance FSM timer & movement
      p.stateTimer -= dt;
      let moveSpeed = 0;

      switch (p.state) {
        case 'patrulhando':
        case 'procurando_animais': {
          const wp = p.patrolRoute[p.routeIndex % p.patrolRoute.length];
          p.targetX = wp.x;
          p.targetY = wp.y;
          moveSpeed = p.state === 'procurando_animais' ? 58 : 48;
          if (Math.hypot(wp.x - p.x, wp.y - p.y) < 18) {
            p.routeIndex = (p.routeIndex + 1) % p.patrolRoute.length;
            p.state = p.routeIndex % 2 === 0 ? 'observando' : 'procurando_animais';
            p.stateTimer = 2.6 + (p.routeIndex % 3) * 0.9;
          }
          break;
        }
        case 'observando':
          moveSpeed = 0;
          p.headingRad += Math.sin(ctx.timeSec * 0.9 + p.routeIndex) * dt * 0.55;
          if (p.stateTimer <= 0) {
            p.state = p.routeIndex === 1 ? 'preparando_armadilha' : 'patrulhando';
            p.stateTimer = 3.2;
          }
          break;
        case 'preparando_armadilha':
          moveSpeed = 0;
          if (p.stateTimer <= 0) {
            p.state = 'patrulhando';
            p.stateTimer = 4.0;
          }
          break;
        case 'investigando_ruido':
          moveSpeed = 62;
          if (Math.hypot(p.targetX - p.x, p.targetY - p.y) < 24) {
            p.state = 'observando';
            p.stateTimer = 2.8;
          }
          break;
        case 'perseguindo':
          // Never chase inside the protected Veterinary Camp
          if (isInsideCampSafeZone(ctx.playerX, ctx.playerY, -20)) {
            p.state = 'retornando';
            p.suspicion = 0;
            moveSpeed = 0;
          } else {
            moveSpeed = 104;
          }
          break;
        case 'retornando': {
          const wp = p.patrolRoute[p.routeIndex % p.patrolRoute.length];
          p.targetX = wp.x;
          p.targetY = wp.y;
          moveSpeed = 54;
          if (Math.hypot(wp.x - p.x, wp.y - p.y) < 24) {
            p.state = 'patrulhando';
            p.stateTimer = 3.0;
          }
          break;
        }
        case 'recuando':
          moveSpeed = 0;
          break;
      }

      if (moveSpeed > 0) {
        const mdx = p.targetX - p.x;
        const mdy = p.targetY - p.y;
        const mlen = Math.hypot(mdx, mdy);
        if (mlen > 2) {
          const nx = p.x + (mdx / mlen) * moveSpeed * dt;
          const ny = p.y + (mdy / mlen) * moveSpeed * dt;
          if (!isInsideCampSafeZone(nx, ny) && !this.isPointFlooded(nx, ny)) {
            p.x = nx;
            p.y = ny;
          }
          p.headingRad = Math.atan2(mdy, mdx);
        }
      }
    }
  }

  private alertGroup(groupId: string, x: number, y: number): void {
    for (const mate of this.poachers) {
      if (mate.groupId === groupId && !mate.retreated) {
        mate.alertedByGroup = true;
        mate.suspicion = Math.max(mate.suspicion, 55);
        mate.targetX = x;
        mate.targetY = y;
        if (mate.state === 'patrulhando' || mate.state === 'observando') {
          mate.state = 'investigando_ruido';
        }
      }
    }
  }

  private discoverNearbyTraps(playerX: number, playerY: number, timeSec: number): void {
    for (const t of this.traps) {
      if (t.discovered) continue;
      if (Math.hypot(playerX - t.x, playerY - t.y) <= 175) {
        t.discovered = true;
        this.pushAlert(
          `trap_found_${t.id}`,
          'armadilha',
          'warning',
          'Armadilha localizada',
          `${t.label}. Aproxime-se e pressione E para desarmar e registrar evidência.`,
          timeSec,
          t.locationId,
          12,
        );
      }
    }
  }

  disarmTrap(trapId: string, inventory: InventorySystem, timeSec = 0): HazardActionResult {
    const trap = this.traps.find((t) => t.id === trapId);
    if (!trap) {
      return {ok: false, title: 'Não encontrado', message: 'Ocorrência não encontrada.', xpEarned: 0};
    }
    trap.discovered = true;
    if (trap.disarmed) {
      if (!trap.evidenceRecorded) {
        return this.recordEvidence(trapId, timeSec);
      }
      return {ok: false, title: 'Já neutralizada', message: 'Esta área já está segura e documentada.', xpEarned: 0};
    }

    const hasTool = trap.requiredToolId ? inventory.hasItem(trap.requiredToolId) : true;
    trap.disarmed = true;
    const bonusNote = hasTool
      ? 'Desarmada com segurança usando equipamento adequado.'
      : 'Desarmada com cuidado redobrado (luvas de proteção recomendadas).';
    const alert = this.pushAlert(
      `trap_disarm_${trap.id}`,
      'armadilha',
      'resolved',
      'Armadilha desativada',
      `${trap.label} foi removida da rota da fauna.`,
      timeSec,
      trap.locationId,
      5,
    );
    return {
      ok: true,
      title: 'Armadilha desarmada',
      message: `${bonusNote} +45 XP.`,
      xpEarned: hasTool ? 45 : 30,
      newAlert: alert ?? undefined,
    };
  }

  recordEvidence(trapId: string, timeSec = 0): HazardActionResult {
    const trap = this.traps.find((t) => t.id === trapId);
    if (!trap) {
      return {ok: false, title: 'Não encontrado', message: 'Evidência não encontrada.', xpEarned: 0};
    }
    trap.discovered = true;
    if (trap.evidenceRecorded) {
      return {ok: false, title: 'Já registrada', message: 'Esta evidência já está no dossiê.', xpEarned: 0};
    }
    trap.evidenceRecorded = true;
    const alert = this.pushAlert(
      `evidence_${trap.id}`,
      'cacadores',
      'info',
      'Evidência registrada',
      `${trap.label} adicionada ao relatório ambiental.`,
      timeSec,
      trap.locationId,
      5,
    );
    return {
      ok: true,
      title: 'Evidência documentada',
      message: `${trap.description} +35 XP.`,
      xpEarned: 35,
      newAlert: alert ?? undefined,
    };
  }

  private evaluateSideMissions(ctx: HazardTickContext): void {
    const discoveredFires = this.fires.filter((f) => f.discovered).length;
    if (discoveredFires >= 2) this.completedMissionIds.add('hm_investigate_fire');
    if (ctx.completedVetMissionIds.has('mission_tapir_fire_1') || ctx.completedVetMissionIds.has('mission_macaw_fire_1') || ctx.completedVetMissionIds.has('mission_cub_fire_1')) {
      this.completedMissionIds.add('hm_smoke_rescue');
    }
    if (this.getDisarmedTrapsCount() >= 3) this.completedMissionIds.add('hm_disarm_traps');
    if (this.getEvidencesCount() >= 3) this.completedMissionIds.add('hm_record_evidence');
    if (
      this.flood.stage !== 'normal' &&
      (ctx.discoveredBiomes.has(LocationId.IGAPO_SWAMP) || ctx.discoveredBiomes.has(LocationId.RIVER_BANK))
    ) {
      this.completedMissionIds.add('hm_flood_monitor');
    }
    if (ctx.rescuedCount >= 2) this.completedMissionIds.add('hm_flood_wildlife');
  }

  claimSideMission(missionId: string, inventory: InventorySystem): HazardActionResult {
    const def = HAZARD_SIDE_MISSIONS.find((m) => m.id === missionId);
    if (!def) {
      return {ok: false, title: 'Missão inválida', message: 'Missão ambiental não encontrada.', xpEarned: 0};
    }
    if (this.claimedMissionIds.has(missionId)) {
      return {ok: false, title: 'Já resgatada', message: 'Esta recompensa já foi resgatada.', xpEarned: 0};
    }
    if (!this.completedMissionIds.has(missionId)) {
      return {ok: false, title: 'Em andamento', message: def.objectiveLabel, xpEarned: 0};
    }
    this.claimedMissionIds.add(missionId);
    let itemMsg = '';
    if (def.rewardItemId) {
      const added = inventory.addItem(def.rewardItemId, def.rewardItemQty ?? 1);
      itemMsg = added.ok
        ? ` Suprimento recebido (+${def.rewardItemQty ?? 1}).`
        : ' Mochila cheia (suprimento reservado na base).';
    }
    return {
      ok: true,
      title: `Concluída: ${def.title}`,
      message: `+${def.rewardXp} XP.${itemMsg}`,
      xpEarned: def.rewardXp,
    };
  }

  sampleAt(x: number, y: number): HazardSampleAtPlayer {
    let fireDangerLevel = 0;
    let smokeExposure = 0;
    let inActiveFire = false;

    for (const f of this.fires) {
      if (f.intensity <= 1) continue;
      const d = Math.hypot(x - f.x, y - f.y);
      if (d <= f.radius) {
        const strength = (f.intensity / 100) * (1 - (d / f.radius) * 0.35);
        fireDangerLevel = Math.max(fireDangerLevel, strength);
        if (f.intensity >= 25) inActiveFire = true;
      }
      if (d <= f.smokeRadius) {
        const s = (f.intensity / 100) * (1 - d / f.smokeRadius);
        smokeExposure = Math.max(smokeExposure, s);
      }
    }

    let poacherAlertLevel = 0;
    let nearbyPoachersCount = 0;
    let poacherNearestState: PoacherAIState | null = null;
    let nearestPoacherDist = Infinity;

    for (const p of this.poachers) {
      if (p.retreated) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d <= 360) {
        nearbyPoachersCount++;
        const level = clamp(p.suspicion / 100, 0.15 * (1 - d / 360), 1);
        poacherAlertLevel = Math.max(poacherAlertLevel, level);
        if (d < nearestPoacherDist) {
          nearestPoacherDist = d;
          poacherNearestState = p.state;
        }
      }
    }

    const nearestTrap = this.findNearestTrap(x, y, 112);

    return {
      fireDangerLevel: clamp(fireDangerLevel, 0, 1),
      smokeExposure: clamp(smokeExposure, 0, 1),
      inActiveFire,
      poacherAlertLevel: clamp(poacherAlertLevel, 0, 1),
      nearbyPoachersCount,
      poacherNearestState,
      nearestTrap,
      inFloodWater: this.isPointFlooded(x, y),
    };
  }

  getHudSummary(
    playerX: number,
    playerY: number,
    isCrouching: boolean,
    isHiddenInFoliage: boolean,
  ): HazardHudSummary {
    const sample = this.sampleAt(playerX, playerY);
    return {
      fireDangerLevel: Number(sample.fireDangerLevel.toFixed(2)),
      smokeExposure: Number(sample.smokeExposure.toFixed(2)),
      activeFiresCount: this.getActiveFiresCount(),
      poacherAlertLevel: Number(sample.poacherAlertLevel.toFixed(2)),
      nearbyPoachersCount: sample.nearbyPoachersCount,
      poacherNearestState: sample.poacherNearestState,
      nearbyTrapId: sample.nearestTrap?.id ?? null,
      nearbyTrapLabel: sample.nearestTrap?.label ?? null,
      trapsDisarmedCount: this.getDisarmedTrapsCount(),
      trapsTotalCount: this.getDisarmableTrapsTotal(),
      evidencesCount: this.getEvidencesCount(),
      evidencesTotalCount: this.traps.length,
      flood: this.getFloodState(),
      isHiddenInFoliage,
      isCrouching,
      activeAlerts: this.getActiveAlerts(4),
      completedMissionIds: Array.from(this.completedMissionIds),
      claimedMissionIds: Array.from(this.claimedMissionIds),
    };
  }
}

export {HAZARD_SIDE_MISSIONS, FLOODABLE_ZONES};
