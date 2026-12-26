import {ANIMAL_CATALOG, type SpeciesId} from '../../data/animals';
import {getVeterinarianProfile} from '../../data/characters';
import {getItemDef} from '../../data/items';
import {
  CAMP_VET_STATIONS,
  INITIAL_RESCUE_MISSIONS,
  VETERINARY_PROCEDURES,
} from '../../data/rescueMissions';
import {
  LocationId,
  VeterinarianId,
  type AnimalCareStage,
  type CampStationId,
  type ClinicalRecord,
  type RescueMissionRecord,
  type TransportState,
  type VeterinaryLogEntry,
} from '../../engine/types';
import type {InventorySystem} from '../inventory/inventorySystem';
import {INJURY_LABELS, type AnimalHealthState, type InjuryType} from '../wildlife/animalHealth';

export interface VetActionResult {
  ok: boolean;
  title: string;
  message: string;
  xpEarned: number;
}

export interface ReleaseCheckResult {
  canRelease: boolean;
  reason: string | null;
}

export interface VeterinaryExportState {
  missions: RescueMissionRecord[];
  clinicalRecords: ClinicalRecord[];
  journal: VeterinaryLogEntry[];
  transportState: TransportState | null;
  unlockedVetGear: string[];
  rescuedCount: number;
  releasedCount: number;
}

/**
 * Pure, testable veterinary rescue & clinical care engine for Etapa 6.
 * Handles:
 * - Individual clinical charts for all 43 animals (observed signs != confirmed diagnosis)
 * - 7 persistent rescue missions tied to the genuine Etapa 4 clinical cases
 * - Safe approach & containment rules (jaguar & black caiman require safety gear)
 * - Material-consuming contextual first aid procedures
 * - Species/size/equipment transport validation
 * - Gradual camp recovery progression (persists cleanly across saves)
 * - Habitat-verified safe reintroduction without duplicating entities
 */
export class VeterinarySystem {
  private missions = new Map<string, RescueMissionRecord>();
  private records = new Map<string, ClinicalRecord>();
  private journal: VeterinaryLogEntry[] = [];
  private transport: TransportState | null = null;
  private unlockedVetGear = new Set<string>(['luvas_protecao', 'curativos']);
  private rescuedCount = 0;
  private releasedCount = 0;
  private logSeq = 1;

  constructor(initial?: Partial<VeterinaryExportState>) {
    this.importState(initial);
  }

  importState(saved?: Partial<VeterinaryExportState>): void {
    this.missions.clear();
    const seedMissions =
      saved?.missions && saved.missions.length > 0 ? saved.missions : INITIAL_RESCUE_MISSIONS;
    for (const m of seedMissions) {
      this.missions.set(m.id, {
        ...m,
        completedStepIds: [...(m.completedStepIds ?? [])],
      });
    }
    // Ensure all 7 core missions exist even on partial migrated saves
    for (const base of INITIAL_RESCUE_MISSIONS) {
      if (!this.missions.has(base.id)) {
        this.missions.set(base.id, {
          ...base,
          completedStepIds: [],
        });
      }
    }

    this.records.clear();
    for (const r of saved?.clinicalRecords ?? []) {
      this.records.set(r.animalId, {
        ...r,
        observedSigns: [...(r.observedSigns ?? [])],
        confirmedDiagnosis: [...(r.confirmedDiagnosis ?? [])],
        recommendedProcedureIds: [...(r.recommendedProcedureIds ?? [])],
        completedProcedureIds: [...(r.completedProcedureIds ?? [])],
        notes: [...(r.notes ?? [])],
      });
    }

    this.journal = saved?.journal ? saved.journal.map((j) => ({...j})) : [];
    this.logSeq = this.journal.length + 1;
    this.transport = saved?.transportState ? {...saved.transportState} : null;
    this.unlockedVetGear = new Set(saved?.unlockedVetGear ?? ['luvas_protecao', 'curativos']);
    this.rescuedCount = saved?.rescuedCount ?? 0;
    this.releasedCount = saved?.releasedCount ?? 0;
  }

  exportState(): VeterinaryExportState {
    return {
      missions: this.getMissions(),
      clinicalRecords: this.getClinicalRecords(),
      journal: this.getJournal(),
      transportState: this.transport ? {...this.transport} : null,
      unlockedVetGear: Array.from(this.unlockedVetGear),
      rescuedCount: this.rescuedCount,
      releasedCount: this.releasedCount,
    };
  }

  getMissions(): RescueMissionRecord[] {
    return Array.from(this.missions.values()).map((m) => ({
      ...m,
      completedStepIds: [...m.completedStepIds],
    }));
  }

  getMissionByAnimal(animalId: string): RescueMissionRecord | undefined {
    for (const m of this.missions.values()) {
      if (m.animalId === animalId) return m;
    }
    return undefined;
  }

  getClinicalRecords(): ClinicalRecord[] {
    return Array.from(this.records.values()).map((r) => ({
      ...r,
      observedSigns: [...r.observedSigns],
      confirmedDiagnosis: [...r.confirmedDiagnosis],
      recommendedProcedureIds: [...r.recommendedProcedureIds],
      completedProcedureIds: [...r.completedProcedureIds],
      notes: [...r.notes],
    }));
  }

  getRecord(animalId: string): ClinicalRecord | undefined {
    return this.records.get(animalId);
  }

  getJournal(): VeterinaryLogEntry[] {
    return this.journal.map((j) => ({...j}));
  }

  getTransportState(): TransportState | null {
    return this.transport ? {...this.transport} : null;
  }

  getCounts(): {rescuedCount: number; releasedCount: number} {
    return {rescuedCount: this.rescuedCount, releasedCount: this.releasedCount};
  }

  findCampStationAt(x: number, y: number): CampStationId | null {
    let best: CampStationId | null = null;
    let bestDist = Infinity;
    for (const st of CAMP_VET_STATIONS) {
      const d = Math.hypot(x - st.x, y - st.y);
      if (d <= st.radius && d < bestDist) {
        bestDist = d;
        best = st.id;
      }
    }
    return best;
  }

  private ensureRecord(animalId: string, speciesId: string): ClinicalRecord {
    let rec = this.records.get(animalId);
    if (!rec) {
      rec = {
        animalId,
        speciesId,
        observedSigns: [],
        examined: false,
        respirationChecked: false,
        hydrationChecked: false,
        mobilityChecked: false,
        confirmedDiagnosis: [],
        recommendedProcedureIds: [],
        completedProcedureIds: [],
        careStage: 'aguardando_atendimento',
        recoveryProgress: 0,
        atCamp: false,
        lastUpdatedAt: Date.now(),
        notes: [],
      };
      this.records.set(animalId, rec);
    }
    return rec;
  }

  private appendLog(
    animalId: string,
    speciesId: string,
    action: string,
    details: string,
    vetName: string,
    xpEarned: number,
  ): void {
    const species = ANIMAL_CATALOG[speciesId as SpeciesId];
    this.journal.unshift({
      id: `log_${this.logSeq++}_${Date.now()}`,
      timestamp: Date.now(),
      animalId,
      speciesName: species?.name ?? speciesId,
      action,
      details,
      vetName,
      xpEarned,
    });
    if (this.journal.length > 60) {
      this.journal.length = 60;
    }
  }

  /** Lightweight observation when spotting an animal (does NOT auto-diagnose!) */
  observeAnimal(
    animalId: string,
    speciesId: string,
    health: AnimalHealthState,
    vetName: string,
  ): void {
    const rec = this.ensureRecord(animalId, speciesId);
    const signs = new Set(rec.observedSigns);

    if (health.thirst < 50) signs.add('Possível sede ou ressecamento');
    if (health.energy < 40) signs.add('Movimentação lenta / fadiga aparente');
    if (health.stress > 55) signs.add('Sinais de alerta ou estresse');
    if (health.injuries.includes('ferimento_pata')) signs.add('Apoio reduzido em um membro');
    if (health.injuries.includes('aprisionamento')) signs.add('Restrito por cipós ou entulho');
    if (health.injuries.includes('queimadura')) signs.add('Sensibilidade cutânea visível');
    if (health.injuries.includes('inalacao_fumaca')) signs.add('Respiração acelerada em área com fumaça');
    if (health.injuries.includes('separado_grupo')) signs.add('Indivíduo isolado do grupo');
    if (signs.size === 0) signs.add('Sem sinais externos evidentes');

    rec.observedSigns = Array.from(signs);
    rec.lastUpdatedAt = Date.now();

    const mission = this.getMissionByAnimal(animalId);
    if (mission && (mission.status === 'disponivel' || mission.status === 'descoberta' || mission.status === 'em_andamento')) {
      mission.status = 'animal_localizado';
      if (!mission.completedStepIds.includes('localizado')) {
        mission.completedStepIds.push('localizado');
      }
      this.appendLog(
        animalId,
        speciesId,
        'Animal localizado',
        `Sinais observados à distância (${rec.observedSigns.join('; ')}). Realize exame clínico para confirmar.`,
        vetName,
        20,
      );
    }
  }

  /** Full clinical exam confirming diagnosis, procedures & Eloise's accuracy bonus */
  examineAnimal(
    animalId: string,
    speciesId: string,
    health: AnimalHealthState,
    inventory: InventorySystem,
    vetId: VeterinarianId,
  ): VetActionResult {
    const profile = getVeterinarianProfile(vetId);
    const species = ANIMAL_CATALOG[speciesId as SpeciesId];
    if (species.isDangerous && !inventory.hasItem('contencao_segura')) {
      return {
        ok: false,
        title: 'Contenção segura necessária',
        message: `${species.name} exige Kit de Contenção Segura (disponível no Estoque de Suprimentos do acampamento) antes de exame próximo.`,
        xpEarned: 0,
      };
    }

    const rec = this.ensureRecord(animalId, speciesId);
    rec.examined = true;
    rec.respirationChecked = true;
    rec.hydrationChecked = true;
    rec.mobilityChecked = true;
    rec.confirmedDiagnosis =
      health.injuries.length > 0
        ? health.injuries.map((inj) => INJURY_LABELS[inj])
        : ['Sem lesões clínicas confirmadas'];
    rec.recommendedProcedureIds = [...health.injuries];
    rec.lastUpdatedAt = Date.now();

    const hasTermometer = inventory.hasItem('termometro_vet');
    const hasLight = inventory.hasItem('lanterna_exame');
    if (hasTermometer) inventory.useDurability('termometro_vet');
    if (hasLight) inventory.useDurability('lanterna_exame');

    const bonusNote =
      vetId === VeterinarianId.ELOISE
        ? 'Diagnóstico preciso (+25% eficiência médica)'
        : hasTermometer
          ? 'Temperatura aferida com termômetro'
          : 'Exame clínico de campo concluído';

    if (!rec.notes.includes(bonusNote)) rec.notes.push(bonusNote);

    const mission = this.getMissionByAnimal(animalId);
    if (mission && mission.status !== 'concluida' && mission.status !== 'em_tratamento' && mission.status !== 'recuperacao') {
      mission.status = 'atendimento_iniciado';
      if (!mission.completedStepIds.includes('examinado')) {
        mission.completedStepIds.push('examinado');
      }
    }

    const xp = vetId === VeterinarianId.ELOISE ? 45 : 35;
    this.appendLog(
      animalId,
      speciesId,
      'Exame clínico realizado',
      `Diagnóstico: ${rec.confirmedDiagnosis.join(', ')}. ${bonusNote}.`,
      profile.name,
      xp,
    );

    return {
      ok: true,
      title: `Exame: ${species.name}`,
      message:
        health.injuries.length > 0
          ? `Diagnóstico confirmado: ${rec.confirmedDiagnosis.join(', ')}. Abra a Ficha Clínica para iniciar o protocolo.`
          : 'Indivíduo saudável. Mantenha observação respeitosa sem interferir.',
      xpEarned: xp,
    };
  }

  /** Executes a contextual first aid procedure consuming required items */
  performProcedure(
    animalId: string,
    speciesId: string,
    procedureId: InjuryType,
    health: AnimalHealthState,
    inventory: InventorySystem,
    vetId: VeterinarianId,
  ): VetActionResult {
    const profile = getVeterinarianProfile(vetId);
    const proc = VETERINARY_PROCEDURES[procedureId];
    const species = ANIMAL_CATALOG[speciesId as SpeciesId];
    if (!proc) {
      return {ok: false, title: 'Procedimento inválido', message: 'Protocolo não encontrado.', xpEarned: 0};
    }

    const rec = this.ensureRecord(animalId, speciesId);
    if (!rec.examined) {
      return {
        ok: false,
        title: 'Exame prévio necessário',
        message: 'Examine o animal primeiro para confirmar o diagnóstico antes de iniciar o procedimento.',
        xpEarned: 0,
      };
    }

    if (species.isDangerous && !inventory.hasItem('contencao_segura')) {
      return {
        ok: false,
        title: 'Segurança obrigatória',
        message: `Para cuidar de ${species.name}, leve o Kit de Contenção Segura.`,
        xpEarned: 0,
      };
    }

    // Check required materials before consuming anything!
    for (const req of proc.requiredItems) {
      if (!inventory.hasItem(req.itemId, req.quantity)) {
        const def = getItemDef(req.itemId);
        return {
          ok: false,
          title: 'Material insuficiente',
          message: `Falta ${req.quantity}× ${def?.name ?? req.itemId}. Retire no Estoque de Suprimentos do acampamento.`,
          xpEarned: 0,
        };
      }
    }

    // Consume materials atomically & wear down recommended tools if carried
    for (const req of proc.requiredItems) {
      if (req.consume) {
        inventory.removeItem(req.itemId, req.quantity);
      }
    }
    for (const toolId of proc.recommendedTools) {
      if (inventory.hasItem(toolId)) inventory.useDurability(toolId);
    }

    // Apply veterinarian trait modifiers (Eloise medical efficiency + stabilization bonus)
    const medMult = profile.modifiers.medicalKitEfficiency;
    const stabMult = profile.modifiers.stabilizationBonus;
    health.health = Math.min(100, health.health + Math.round(proc.healthGain * medMult));
    health.thirst = Math.min(100, health.thirst + Math.round(proc.thirstGain * medMult));
    health.energy = Math.min(100, health.energy + Math.round(proc.energyGain * medMult));
    health.stress = Math.max(0, health.stress - Math.round(proc.stressReduce * stabMult));

    // Remove the resolved condition from active injuries
    health.injuries = health.injuries.filter((i) => i !== procedureId);
    health.clinicalStatus = health.computeClinicalStatus();

    if (!rec.completedProcedureIds.includes(procedureId)) {
      rec.completedProcedureIds.push(procedureId);
    }
    rec.recoveryProgress = Math.min(
      100,
      rec.recoveryProgress + (proc.requiresCampForFullRecovery ? 32 : 58) * medMult,
    );
    rec.lastUpdatedAt = Date.now();

    const allProceduresDone = rec.recommendedProcedureIds.every((id) =>
      rec.completedProcedureIds.includes(id),
    );
    if (allProceduresDone) {
      rec.careStage =
        rec.atCamp || !proc.requiresCampForFullRecovery ? 'estabilizado' : 'primeiros_socorros';
      if (rec.recoveryProgress >= 85 && rec.atCamp) {
        rec.careStage = 'apto_soltura';
      }
    } else {
      rec.careStage = 'primeiros_socorros';
    }

    const mission = this.getMissionByAnimal(animalId);
    if (mission) {
      if (!mission.completedStepIds.includes(`proc_${procedureId}`)) {
        mission.completedStepIds.push(`proc_${procedureId}`);
      }
      if (allProceduresDone) {
        mission.status = rec.atCamp
          ? 'em_tratamento'
          : proc.requiresCampForFullRecovery
            ? 'transporte_necessario'
            : 'animal_estabilizado';
      } else {
        mission.status = 'atendimento_iniciado';
      }
    }

    const xp = Math.round(proc.xpReward * (vetId === VeterinarianId.ELOISE ? 1.15 : 1.0));
    this.appendLog(
      animalId,
      speciesId,
      proc.name,
      `Procedimento concluído com materiais adequados. Progresso de recuperação: ${Math.round(rec.recoveryProgress)}%.`,
      profile.name,
      xp,
    );

    return {
      ok: true,
      title: proc.name,
      message: allProceduresDone
        ? proc.requiresCampForFullRecovery && !rec.atCamp
          ? 'Primeiros socorros concluídos! Transporte o animal ao Acampamento Veterinário para recuperação completa.'
          : 'Animal estabilizado! Acompanhe a evolução até a liberação segura.'
        : 'Etapa realizada. Ainda restam condições clínicas a tratar nesta ficha.',
      xpEarned: xp,
    };
  }

  /** Checks equipment compatibility, safety, and capacity before transporting */
  canTransportAnimal(
    animalId: string,
    speciesId: string,
    equipmentId: string,
    inventory: InventorySystem,
    isCalmed: boolean,
  ): {ok: boolean; reason?: string; safetyLevel: 'adequado' | 'atencao'} {
    if (this.transport) {
      return {ok: false, reason: 'Já existe um animal sendo transportado.', safetyLevel: 'atencao'};
    }
    const rec = this.records.get(animalId);
    if (!rec?.examined) {
      return {
        ok: false,
        reason: 'Avalie e examine o animal antes de iniciar o transporte.',
        safetyLevel: 'atencao',
      };
    }
    if (!inventory.hasItem(equipmentId)) {
      const def = getItemDef(equipmentId);
      return {
        ok: false,
        reason: `Você não possui ${def?.name ?? equipmentId} na mochila.`,
        safetyLevel: 'atencao',
      };
    }

    const species = ANIMAL_CATALOG[speciesId as SpeciesId];
    const equip = getItemDef(equipmentId);
    if (!equip?.transportMaxSize) {
      return {ok: false, reason: 'Este item não é equipamento de transporte.', safetyLevel: 'atencao'};
    }

    if (species.isDangerous && !inventory.hasItem('contencao_segura')) {
      return {
        ok: false,
        reason: `${species.name} requer Kit de Contenção Segura antes do transporte.`,
        safetyLevel: 'atencao',
      };
    }

    if (species.locomotion === 'aquatic' && !equip.supportsAquatic) {
      return {
        ok: false,
        reason: `${species.name} precisa de Recipiente de Hidratação Animal para transporte seguro.`,
        safetyLevel: 'atencao',
      };
    }

    const sizeRank = {small: 1, medium: 2, large: 3};
    if (sizeRank[species.size] > sizeRank[equip.transportMaxSize]) {
      return {
        ok: false,
        reason: `${equip.name} é pequena para ${species.name}. Use Maca Veterinária Reforçada.`,
        safetyLevel: 'atencao',
      };
    }

    return {
      ok: true,
      safetyLevel: isCalmed || species.canBeCalmed ? 'adequado' : 'atencao',
    };
  }

  startTransport(
    animalId: string,
    speciesId: string,
    equipmentId: string,
    inventory: InventorySystem,
    isCalmed: boolean,
    vetName: string,
  ): VetActionResult {
    const check = this.canTransportAnimal(animalId, speciesId, equipmentId, inventory, isCalmed);
    if (!check.ok) {
      return {
        ok: false,
        title: 'Transporte indisponível',
        message: check.reason ?? 'Verifique equipamento e avaliação.',
        xpEarned: 0,
      };
    }

    const species = ANIMAL_CATALOG[speciesId as SpeciesId];
    const equip = getItemDef(equipmentId)!;
    inventory.useDurability(equipmentId);

    this.transport = {
      animalId,
      speciesId,
      speciesName: species.name,
      equipmentId,
      equipmentName: equip.name,
      startedAt: Date.now(),
      safetyLevel: check.safetyLevel,
    };

    const mission = this.getMissionByAnimal(animalId);
    if (mission && mission.status !== 'concluida') {
      mission.status = 'em_tratamento';
    }

    this.appendLog(
      animalId,
      speciesId,
      'Transporte iniciado',
      `Animal acomodado em ${equip.name}. Leve ao Acampamento Veterinário.`,
      vetName,
      25,
    );

    return {
      ok: true,
      title: `Transportando ${species.name}`,
      message: `Acomodado em ${equip.name}. Conduza até a Área de Triagem ou Recuperação no Acampamento.`,
      xpEarned: 25,
    };
  }

  deliverToCamp(vetName: string): VetActionResult {
    if (!this.transport) {
      return {ok: false, title: 'Sem animal em transporte', message: 'Nenhum resgate em trânsito.', xpEarned: 0};
    }
    const {animalId, speciesId, speciesName} = this.transport;
    this.transport = null;

    const rec = this.ensureRecord(animalId, speciesId);
    rec.atCamp = true;
    rec.careStage = 'em_recuperacao';
    rec.recoveryProgress = Math.max(rec.recoveryProgress, 45);
    rec.lastUpdatedAt = Date.now();
    this.rescuedCount++;

    const mission = this.getMissionByAnimal(animalId);
    if (mission) {
      mission.status = 'recuperacao';
      if (!mission.completedStepIds.includes('no_acampamento')) {
        mission.completedStepIds.push('no_acampamento');
      }
    }

    this.appendLog(
      animalId,
      speciesId,
      'Admitido no Centro Veterinário',
      `${speciesName} instalado na Área de Recuperação do acampamento.`,
      vetName,
      60,
    );

    return {
      ok: true,
      title: 'Animal no Centro Veterinário!',
      message: `${speciesName} foi encaminhado para recuperação monitorada no acampamento.`,
      xpEarned: 60,
    };
  }

  cancelTransport(): TransportState | null {
    const prev = this.transport;
    this.transport = null;
    return prev;
  }

  /** Gradual recovery progression over real/game time (continues across saves) */
  updateRecovery(dtSeconds: number, hasClinicalMonitor: boolean): void {
    const dt = Math.min(Math.max(0, dtSeconds), 2.0);
    const rateBoost = hasClinicalMonitor ? 1.55 : 1.0;

    for (const rec of this.records.values()) {
      if (rec.careStage === 'devolvido_natureza' || rec.careStage === 'apto_soltura') continue;
      if (rec.careStage === 'em_recuperacao' || (rec.atCamp && rec.careStage === 'em_tratamento')) {
        rec.recoveryProgress = Math.min(100, rec.recoveryProgress + dt * 2.8 * rateBoost);
        if (rec.recoveryProgress >= 100) {
          rec.careStage = 'apto_soltura';
          rec.lastUpdatedAt = Date.now();
        }
      } else if (rec.careStage === 'estabilizado' && rec.recommendedProcedureIds.every((id) => rec.completedProcedureIds.includes(id))) {
        rec.recoveryProgress = Math.min(100, rec.recoveryProgress + dt * 1.9 * rateBoost);
        if (rec.recoveryProgress >= 100) {
          rec.careStage = 'apto_soltura';
          rec.lastUpdatedAt = Date.now();
        }
      }
    }
  }

  evaluateRelease(
    animalId: string,
    speciesId: string,
    health: AnimalHealthState,
    currentLocation: LocationId,
    inFireZone: boolean,
  ): ReleaseCheckResult {
    const rec = this.records.get(animalId);
    const species = ANIMAL_CATALOG[speciesId as SpeciesId];
    if (!rec) {
      return {canRelease: false, reason: 'Nenhuma ficha clínica registrada para este animal.'};
    }
    if (rec.careStage === 'devolvido_natureza') {
      return {canRelease: false, reason: 'Este animal já foi devolvido à natureza.'};
    }
    if (health.injuries.length > 0) {
      return {canRelease: false, reason: 'Ainda há condições clínicas não tratadas.'};
    }
    if (rec.careStage !== 'apto_soltura' && rec.recoveryProgress < 95) {
      return {
        canRelease: false,
        reason: `Recuperação incompleta (${Math.round(rec.recoveryProgress)}%). Aguarde atingir 100%.`,
      };
    }
    if (inFireZone) {
      return {canRelease: false, reason: 'Local inseguro: afaste-se da Zona de Incêndio.'};
    }
    if (
      currentLocation !== LocationId.VET_CAMP &&
      !species.habitats.includes(currentLocation)
    ) {
      return {
        canRelease: false,
        reason: `Habitat incompatível para ${species.name}. Realize a soltura no acampamento (área de preparação) ou em seu bioma natural.`,
      };
    }
    return {canRelease: true, reason: null};
  }

  completeRelease(
    animalId: string,
    speciesId: string,
    health: AnimalHealthState,
    releaseLocation: LocationId,
    vetName: string,
  ): VetActionResult {
    const rec = this.ensureRecord(animalId, speciesId);
    const check = this.evaluateRelease(animalId, speciesId, health, releaseLocation, false);
    if (!check.canRelease) {
      return {
        ok: false,
        title: 'Soltura bloqueada',
        message: check.reason ?? 'Condições insuficientes para soltura segura.',
        xpEarned: 0,
      };
    }

    health.health = 100;
    health.thirst = 92;
    health.energy = 90;
    health.stress = 12;
    health.injuries = [];
    health.clinicalStatus = 'saudavel';

    rec.careStage = 'devolvido_natureza';
    rec.atCamp = false;
    rec.recoveryProgress = 100;
    rec.releasedLocationId = releaseLocation;
    rec.lastUpdatedAt = Date.now();
    this.releasedCount++;

    const mission = this.getMissionByAnimal(animalId);
    let xp = 120;
    if (mission && !mission.rewardClaimed) {
      mission.status = 'concluida';
      mission.rewardClaimed = true;
      mission.completedAt = Date.now();
      if (!mission.completedStepIds.includes('soltura')) {
        mission.completedStepIds.push('soltura');
      }
      xp += mission.xpReward;
    }

    const species = ANIMAL_CATALOG[speciesId as SpeciesId];
    this.appendLog(
      animalId,
      speciesId,
      'Devolvido à natureza',
      `${species.name} reintegrado com sucesso ao habitat natural com acompanhamento completo.`,
      vetName,
      xp,
    );

    return {
      ok: true,
      title: `Reintrodução concluída: ${species.name}`,
      message: `${species.name} retornou ao seu habitat natural com comportamento livre e saudável! (+${xp} XP)`,
      xpEarned: xp,
    };
  }
}

export const CARE_STAGE_LABELS: Record<AnimalCareStage, string> = {
  aguardando_atendimento: 'Aguardando atendimento',
  primeiros_socorros: 'Em primeiros socorros',
  estabilizado: 'Estabilizado',
  em_tratamento: 'Em tratamento',
  em_recuperacao: 'Em recuperação',
  apto_soltura: 'Apto para soltura',
  devolvido_natureza: 'Devolvido à natureza',
};

export const MISSION_STATUS_LABELS: Record<RescueMissionRecord['status'], string> = {
  disponivel: 'Disponível',
  descoberta: 'Descoberta',
  em_andamento: 'Em andamento',
  animal_localizado: 'Animal localizado',
  atendimento_iniciado: 'Atendimento iniciado',
  animal_estabilizado: 'Estabilizado',
  transporte_necessario: 'Transporte necessário',
  em_tratamento: 'Em tratamento',
  recuperacao: 'Em recuperação',
  concluida: 'Concluída',
  falha: 'Falha',
};
