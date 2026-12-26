import type Phaser from 'phaser';
import {
  BehaviorState,
  TOTAL_SPECIES_COUNT,
  type SpeciesId,
} from '../../data/animals';
import {AnimalEntity, type AnimalSpawnSpec} from '../../entities/animal';
import {
  FaunaDensity,
  VeterinarianId,
  WeatherPreset,
  type SavedAnimalSnapshot,
} from '../../engine/types';
import {type InjuryType} from './animalHealth';
import {getRiverCenterX, getRiverHalfWidth} from '../../world/mapData';

/**
 * Deterministic ecosystem blueprint across all 10 Amazon biomes.
 * Majority of animals live naturally and healthy; a balanced subset
 * exhibits realistic clinical needs (dehydration, smoke exposure, injury,
 * exhaustion, separation) ready for Etapa 6 veterinary rescues.
 * No dangerous predators spawn inside the Veterinary Camp core.
 */
export const ECOSYSTEM_SPAWNS: AnimalSpawnSpec[] = [
  // --- Margem do Rio & Rio Verdejante ---
  {id: 'capy_river_1', speciesId: 'capivara', x: Math.round(getRiverCenterX(1290) + getRiverHalfWidth(1290) + 95), y: 1290, homeRadius: 150},
  {id: 'capy_river_2', speciesId: 'capivara', x: Math.round(getRiverCenterX(1365) + getRiverHalfWidth(1365) + 120), y: 1365, homeRadius: 140, injuries: ['ferimento_pata'], labelSuffix: 'ferida'},
  {id: 'caiman_river_1', speciesId: 'jacare_acu', x: Math.round(getRiverCenterX(1580) + getRiverHalfWidth(1580) - 8), y: 1580, homeRadius: 150},
  {id: 'boto_river_1', speciesId: 'boto_cor_de_rosa', x: Math.round(getRiverCenterX(980)), y: 980, homeRadius: 210},
  {id: 'boto_river_2', speciesId: 'boto_cor_de_rosa', x: Math.round(getRiverCenterX(1750)), y: 1750, homeRadius: 210},
  {id: 'otter_river_1', speciesId: 'ariranha', x: Math.round(getRiverCenterX(1340) + 25), y: 1340, homeRadius: 180},
  {id: 'macaw_river_1', speciesId: 'arara_vermelha', x: 895, y: 960, homeRadius: 260},
  {id: 'tapir_river_1', speciesId: 'anta', x: Math.round(getRiverCenterX(1490) + getRiverHalfWidth(1490) + 150), y: 1490, homeRadius: 180},

  // --- Floresta Densa ---
  {id: 'jaguar_deep_1', speciesId: 'onca_pintada', x: 2240, y: 1230, homeRadius: 230},
  {id: 'jaguar_cub_deep', speciesId: 'filhote_onca', x: 2310, y: 1290, homeRadius: 130, injuries: ['separado_grupo'], labelSuffix: 'separado'},
  {id: 'monkey_deep_1', speciesId: 'macaco_prego', x: 1980, y: 1090, homeRadius: 210},
  {id: 'monkey_deep_2', speciesId: 'macaco_prego', x: 2140, y: 1410, homeRadius: 200},
  {id: 'sloth_deep_1', speciesId: 'preguica', x: 2060, y: 1180, homeRadius: 95},
  {id: 'toucan_deep_1', speciesId: 'tucano', x: 2360, y: 1140, homeRadius: 250},
  {id: 'tapir_deep_1', speciesId: 'anta', x: 2450, y: 1360, homeRadius: 220},

  // --- Lagoa Amazônica ---
  {id: 'manatee_lagoon_1', speciesId: 'peixe_boi', x: 2380, y: 515, homeRadius: 165},
  {id: 'manatee_lagoon_2', speciesId: 'peixe_boi', x: 2515, y: 575, homeRadius: 140},
  {id: 'capy_lagoon_1', speciesId: 'capivara', x: 2190, y: 690, homeRadius: 150},
  {id: 'macaw_lagoon_1', speciesId: 'arara_vermelha', x: 2490, y: 420, homeRadius: 240},
  {id: 'caiman_lagoon_1', speciesId: 'jacare_acu', x: 2630, y: 620, homeRadius: 120},
  {id: 'otter_lagoon_1', speciesId: 'ariranha', x: 2310, y: 590, homeRadius: 130},

  // --- Região de Igapó ---
  {id: 'monkey_igapo_1', speciesId: 'macaco_prego', x: 1180, y: 2050, homeRadius: 185},
  {id: 'sloth_igapo_1', speciesId: 'preguica', x: 1090, y: 2300, homeRadius: 90, injuries: ['exaustao'], labelSuffix: 'exausta'},
  {id: 'caiman_igapo_1', speciesId: 'jacare_acu', x: 890, y: 2210, homeRadius: 135},
  {id: 'otter_igapo_1', speciesId: 'ariranha', x: 960, y: 2110, homeRadius: 130},
  {id: 'macaw_igapo_1', speciesId: 'arara_vermelha', x: 1260, y: 2220, homeRadius: 230},

  // --- Área de Cachoeira ---
  {id: 'toucan_wf_1', speciesId: 'tucano', x: 910, y: 420, homeRadius: 220},
  {id: 'macaw_wf_1', speciesId: 'arara_vermelha', x: 1020, y: 310, homeRadius: 230},
  {id: 'sloth_wf_1', speciesId: 'preguica', x: 1140, y: 470, homeRadius: 85},

  // --- Trilhas da Mata ---
  {id: 'tapir_trail_1', speciesId: 'anta', x: 1580, y: 1490, homeRadius: 190},
  {id: 'toucan_trail_1', speciesId: 'tucano', x: 1710, y: 1550, homeRadius: 240},

  // --- Clareira de Pesquisa ---
  {id: 'monkey_res_1', speciesId: 'macaco_prego', x: 3040, y: 1090, homeRadius: 170},
  {id: 'capy_res_1', speciesId: 'capivara', x: 3250, y: 1245, homeRadius: 150},
  {id: 'toucan_res_1', speciesId: 'tucano', x: 3340, y: 940, homeRadius: 230},

  // --- Área de Preservação (maior biodiversidade) ---
  {id: 'jaguar_pres_1', speciesId: 'onca_pintada', x: 3260, y: 2040, homeRadius: 210},
  {id: 'capy_pres_1', speciesId: 'capivara', x: 3040, y: 2190, homeRadius: 165},
  {id: 'tapir_pres_1', speciesId: 'anta', x: 3220, y: 2260, homeRadius: 195},
  {id: 'sloth_pres_1', speciesId: 'preguica', x: 3360, y: 2110, homeRadius: 95},
  {id: 'macaw_pres_1', speciesId: 'arara_vermelha', x: 3150, y: 2020, homeRadius: 260},

  // --- Zona de Incêndio (animais deslocados / precisando de resgate) ---
  {id: 'tapir_fire_1', speciesId: 'anta', x: 2050, y: 2190, homeRadius: 160, injuries: ['inalacao_fumaca', 'desidratacao'], labelSuffix: 'fumaça'},
  {id: 'cub_fire_1', speciesId: 'filhote_onca', x: 2230, y: 2280, homeRadius: 110, injuries: ['queimadura', 'separado_grupo'], labelSuffix: 'queimadura'},
  {id: 'macaw_fire_1', speciesId: 'arara_vermelha', x: 2150, y: 2140, homeRadius: 220, injuries: ['inalacao_fumaca'], labelSuffix: 'deslocada'},
  {id: 'monkey_fire_1', speciesId: 'macaco_prego', x: 1990, y: 2290, homeRadius: 90, injuries: ['aprisionamento'], initialState: BehaviorState.TRAPPED, labelSuffix: 'preso'},
];

const DENSITY_LIMITS: Record<FaunaDensity, number> = {
  [FaunaDensity.LOW]: 18,
  [FaunaDensity.MEDIUM]: 28,
  [FaunaDensity.HIGH]: ECOSYSTEM_SPAWNS.length,
};

/**
 * Manages the pooled Amazonian wildlife ecosystem:
 * - Deterministic spawning across all 10 biomes respecting FaunaDensity
 * - Zero dangerous predators inside Veterinary Camp
 * - Entity pooling (reuses AnimalEntity instances on density changes)
 * - Observation & calming integration tailored to Eloise, Eloá & Noah
 * - Non-destructive save/load state serialization
 */
export class WildlifeManager {
  private scene: Phaser.Scene;
  private pool: AnimalEntity[] = [];
  private activeCount = 0;
  private density: FaunaDensity = FaunaDensity.HIGH;
  private observedSpecies = new Set<string>();

  constructor(scene: Phaser.Scene, initialDensity: FaunaDensity = FaunaDensity.HIGH) {
    this.scene = scene;
    this.density = initialDensity;
    this.spawnAll(initialDensity);
  }

  private buildSubsetForDensity(density: FaunaDensity): AnimalSpawnSpec[] {
    const cap = DENSITY_LIMITS[density];
    if (cap >= ECOSYSTEM_SPAWNS.length) return ECOSYSTEM_SPAWNS;
    // Always preserve at least one individual of each of the 12 species + key care cases
    const guaranteed: AnimalSpawnSpec[] = [];
    const seenSpecies = new Set<SpeciesId>();
    for (const s of ECOSYSTEM_SPAWNS) {
      if (!seenSpecies.has(s.speciesId) || (s.injuries && s.injuries.length > 0)) {
        guaranteed.push(s);
        seenSpecies.add(s.speciesId);
      }
      if (guaranteed.length >= cap) break;
    }
    if (guaranteed.length < cap) {
      for (const s of ECOSYSTEM_SPAWNS) {
        if (!guaranteed.includes(s)) {
          guaranteed.push(s);
          if (guaranteed.length >= cap) break;
        }
      }
    }
    return guaranteed;
  }

  spawnAll(density: FaunaDensity): void {
    this.density = density;
    const specs = this.buildSubsetForDensity(density);
    this.activeCount = specs.length;

    for (let i = 0; i < specs.length; i++) {
      if (i < this.pool.length) {
        this.pool[i].reconfigure(specs[i], 4201 + i * 197);
      } else {
        this.pool.push(new AnimalEntity(this.scene, specs[i], 4201 + i * 197));
      }
    }
    for (let i = specs.length; i < this.pool.length; i++) {
      this.pool[i].setActive(false);
    }
  }

  setDensity(density: FaunaDensity): void {
    if (density === this.density) return;
    const prevSnapshots = new Map(this.exportStates().map((s) => [s.id, s]));
    this.spawnAll(density);
    for (const entity of this.pool) {
      if (!entity.active) continue;
      const saved = prevSnapshots.get(entity.id);
      if (saved) entity.applySnapshot(saved);
    }
  }

  update(
    dt: number,
    timeSec: number,
    playerX: number,
    playerY: number,
    playerSpeed: number,
    playerRunning: boolean,
    veterinarianId: VeterinarianId,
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
    // Eloá approaches more quietly in forest biomes
    const noiseFactor = veterinarianId === VeterinarianId.ELOA ? 0.78 : 1.0;

    for (let i = 0; i < this.activeCount; i++) {
      this.pool[i].update(
        dt,
        timeSec,
        playerX,
        playerY,
        playerSpeed,
        playerRunning,
        noiseFactor,
        weather,
        cameraView,
        reducedMotion,
        hazardQuery,
      );
    }
  }

  findNearestInteractable(
    playerX: number,
    playerY: number,
    veterinarianId: VeterinarianId,
  ): {animal: AnimalEntity; distance: number} | null {
    // Noah spots & inspects wildlife from slightly farther away
    const radius = veterinarianId === VeterinarianId.NOAH ? 128 : 108;
    let best: AnimalEntity | null = null;
    let bestDist = radius;
    for (let i = 0; i < this.activeCount; i++) {
      const a = this.pool[i];
      if (!a.active) continue;
      const d = Math.hypot(a.sprite.x - playerX, a.sprite.y - playerY);
      if (d < bestDist) {
        bestDist = d;
        best = a;
      }
    }
    return best ? {animal: best, distance: bestDist} : null;
  }

  interactWithAnimal(
    animal: AnimalEntity,
    veterinarianId: VeterinarianId,
    vetName: string,
  ): {title: string; message: string; isNewObservation: boolean} {
    const isNew = !this.observedSpecies.has(animal.species.id);
    this.observedSpecies.add(animal.species.id);

    let bonusText = 'triagem registrada para o próximo atendimento';
    let calmPower = 26;
    if (veterinarianId === VeterinarianId.ELOISE) {
      calmPower = 44;
      bonusText = 'aproximação empática (+bônus de calma e diagnóstico clínico)';
    } else if (veterinarianId === VeterinarianId.ELOA) {
      calmPower = 30;
      bonusText = 'postura silenciosa adaptada à mata';
    } else if (veterinarianId === VeterinarianId.NOAH) {
      calmPower = 28;
      bonusText = 'rastreamento e rota de resgate mapeados';
    }

    if (animal.species.canBeCalmed) {
      animal.health.calm(calmPower);
      animal.isCalmed = true;
      if (animal.health.injuries.includes('separado_grupo') && !animal.health.injuries.includes('queimadura')) {
        animal.brain.state = BehaviorState.FOLLOWING;
      }
      bonusText = `animal acalmado · ${bonusText}`;
    } else if (animal.species.isDangerous) {
      bonusText = `mantenha distância segura · ${bonusText}`;
    }

    const report = animal.buildClinicalReport(vetName, bonusText);
    return {...report, isNewObservation: isNew};
  }

  getObservedSpeciesIds(): string[] {
    return Array.from(this.observedSpecies);
  }

  setObservedSpeciesIds(ids?: string[]): void {
    this.observedSpecies = new Set(ids ?? []);
  }

  getSummary(): {
    observedCount: number;
    totalSpecies: number;
    activeCount: number;
    needsCareCount: number;
  } {
    let needsCare = 0;
    for (let i = 0; i < this.activeCount; i++) {
      if (this.pool[i].active && this.pool[i].health.needsCare) {
        needsCare++;
      }
    }
    return {
      observedCount: this.observedSpecies.size,
      totalSpecies: TOTAL_SPECIES_COUNT,
      activeCount: this.activeCount,
      needsCareCount: needsCare,
    };
  }

  hasDangerousPredatorNear(playerX: number, playerY: number, radius = 260): boolean {
    for (let i = 0; i < this.activeCount; i++) {
      const a = this.pool[i];
      if (!a.active || !a.species.isDangerous) continue;
      if (Math.hypot(a.sprite.x - playerX, a.sprite.y - playerY) <= radius) {
        return true;
      }
    }
    return false;
  }

  getAnimalById(animalId: string): AnimalEntity | null {
    for (let i = 0; i < this.activeCount; i++) {
      const a = this.pool[i];
      if (a.active && a.id === animalId) return a;
    }
    return null;
  }

  getActiveAnimals(): AnimalEntity[] {
    const out: AnimalEntity[] = [];
    for (let i = 0; i < this.activeCount; i++) {
      if (this.pool[i].active) out.push(this.pool[i]);
    }
    return out;
  }

  exportStates(): SavedAnimalSnapshot[] {
    const out: SavedAnimalSnapshot[] = [];
    for (let i = 0; i < this.activeCount; i++) {
      out.push(this.pool[i].toSnapshot());
    }
    return out;
  }

  importStates(states?: SavedAnimalSnapshot[]): void {
    if (!states || states.length === 0) return;
    const byId = new Map(states.map((s) => [s.id, s]));
    for (let i = 0; i < this.activeCount; i++) {
      const entity = this.pool[i];
      const saved = byId.get(entity.id);
      if (saved) entity.applySnapshot(saved);
    }
  }
}
