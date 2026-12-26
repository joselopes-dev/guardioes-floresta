import {
  ANIMAL_CATALOG,
  type AnimalSpeciesDefinition,
  type SpeciesId,
} from '../../data/animals';
import {WeatherPreset} from '../../engine/types';

export type ClinicalStatus = 'saudavel' | 'atencao' | 'ferido' | 'critico';

export type InjuryType =
  | 'ferimento_pata'
  | 'desidratacao'
  | 'exaustao'
  | 'aprisionamento'
  | 'queimadura'
  | 'inalacao_fumaca'
  | 'separado_grupo';

export const INJURY_LABELS: Record<InjuryType, string> = {
  ferimento_pata: 'Ferimento em membro',
  desidratacao: 'Desidratação moderada',
  exaustao: 'Exaustão física',
  aprisionamento: 'Preso em cipós/entulho',
  queimadura: 'Queimadura superficial',
  inalacao_fumaca: 'Exposição à fumaça',
  separado_grupo: 'Separado da mãe/grupo',
};

export const CLINICAL_STATUS_LABELS: Record<ClinicalStatus, string> = {
  saudavel: 'Saudável',
  atencao: 'Em observação',
  ferido: 'Ferido — requer cuidados',
  critico: 'Crítico — resgate urgente',
};

export interface AnimalHealthSnapshot {
  health: number;
  hunger: number;
  thirst: number;
  energy: number;
  bodyTempC: number;
  stress: number;
  injuries: InjuryType[];
  clinicalStatus: ClinicalStatus;
  needsCare: boolean;
}

export interface AnimalHealthTickContext {
  dt: number;
  inWater: boolean;
  inFireZone: boolean;
  inShade: boolean;
  weather: WeatherPreset;
  isMovingFast: boolean;
  playerThreatFactor: number;
}

export class AnimalHealthState {
  health: number;
  hunger: number;
  thirst: number;
  energy: number;
  bodyTempC: number;
  stress: number;
  injuries: InjuryType[];
  clinicalStatus: ClinicalStatus;
  private species: AnimalSpeciesDefinition;

  constructor(
    speciesId: SpeciesId,
    initialInjuries: InjuryType[] = [],
    overrides?: Partial<AnimalHealthSnapshot>,
  ) {
    this.species = ANIMAL_CATALOG[speciesId];
    this.injuries = [...initialInjuries];
    this.health = overrides?.health ?? (initialInjuries.length > 0 ? 58 : 100);
    this.hunger = overrides?.hunger ?? (initialInjuries.includes('exaustao') ? 45 : 84);
    this.thirst = overrides?.thirst ?? (initialInjuries.includes('desidratacao') ? 32 : 86);
    this.energy = overrides?.energy ?? (initialInjuries.includes('exaustao') ? 28 : 88);
    this.bodyTempC =
      overrides?.bodyTempC ??
      this.species.normalTempC + (initialInjuries.includes('queimadura') ? 1.4 : 0);
    this.stress = overrides?.stress ?? (initialInjuries.length > 0 ? 64 : 12);
    this.clinicalStatus = this.computeClinicalStatus();
  }

  get needsCare(): boolean {
    return this.clinicalStatus !== 'saudavel';
  }

  computeClinicalStatus(): ClinicalStatus {
    if (
      this.health < 38 ||
      this.injuries.includes('queimadura') ||
      this.injuries.includes('aprisionamento')
    ) {
      return 'critico';
    }
    if (
      this.health < 75 ||
      this.injuries.includes('ferimento_pata') ||
      this.injuries.includes('inalacao_fumaca') ||
      this.injuries.includes('separado_grupo')
    ) {
      return 'ferido';
    }
    if (
      this.thirst < 45 ||
      this.energy < 35 ||
      this.stress > 58 ||
      this.injuries.includes('desidratacao') ||
      this.injuries.includes('exaustao')
    ) {
      return 'atencao';
    }
    return 'saudavel';
  }

  update(ctx: AnimalHealthTickContext): void {
    const dt = Math.min(ctx.dt, 0.25);

    // Gentle metabolic shifts (kept realistic & non-lethal during observation stage)
    this.hunger = Math.max(20, this.hunger - dt * 0.03);
    const thirstRate = ctx.inFireZone ? 0.26 : ctx.weather === WeatherPreset.RAIN ? 0.0 : 0.045;
    this.thirst = Math.max(18, this.thirst - dt * thirstRate);
    if (ctx.inWater) {
      this.thirst = Math.min(100, this.thirst + dt * 1.4);
    }

    if (ctx.isMovingFast) {
      this.energy = Math.max(12, this.energy - dt * 2.2);
    } else {
      this.energy = Math.min(100, this.energy + dt * 0.8);
    }

    // Body temperature drift toward environmental equilibrium
    let targetTemp = this.species.normalTempC;
    if (ctx.inFireZone) targetTemp += 2.2;
    else if (ctx.inWater) targetTemp -= 1.0;
    else if (ctx.inShade) targetTemp -= 0.4;
    if (ctx.weather === WeatherPreset.RAIN) targetTemp -= 0.8;
    this.bodyTempC += (targetTemp - this.bodyTempC) * Math.min(1, dt * 0.08);

    // Stress rises with smoke/player proximity, gently eases when calm
    const targetStress = ctx.inFireZone
      ? Math.max(62, ctx.playerThreatFactor * 95)
      : this.injuries.length > 0
        ? Math.max(48, ctx.playerThreatFactor * 85)
        : ctx.playerThreatFactor * 75;
    this.stress += (targetStress - this.stress) * Math.min(1, dt * 0.45);
    this.stress = Math.max(0, Math.min(100, this.stress));

    this.clinicalStatus = this.computeClinicalStatus();
  }

  feed(amount = 22): void {
    this.hunger = Math.min(100, this.hunger + amount);
  }

  drink(amount = 28): void {
    this.thirst = Math.min(100, this.thirst + amount);
  }

  rest(amount = 14): void {
    this.energy = Math.min(100, this.energy + amount);
  }

  calm(amount: number): void {
    this.stress = Math.max(0, this.stress - amount);
    this.clinicalStatus = this.computeClinicalStatus();
  }

  snapshot(): AnimalHealthSnapshot {
    return {
      health: Math.round(this.health),
      hunger: Math.round(this.hunger),
      thirst: Math.round(this.thirst),
      energy: Math.round(this.energy),
      bodyTempC: Number(this.bodyTempC.toFixed(1)),
      stress: Math.round(this.stress),
      injuries: [...this.injuries],
      clinicalStatus: this.clinicalStatus,
      needsCare: this.needsCare,
    };
  }
}
