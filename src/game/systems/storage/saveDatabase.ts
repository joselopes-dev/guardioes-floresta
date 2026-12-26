import {DEFAULT_VETERINARIAN_ID, getVeterinarianProfile} from '../../data/characters';
import {DEFAULT_SETTINGS, SAVE_CONFIG, SURVIVAL_CONSTANTS, WORLD_CONFIG} from '../../engine/constants';
import {
  Direction8,
  PlayerClassId,
  LocationId,
  VeterinarianId,
  type CharacterIndividualSettings,
  type GameSettings,
  type SaveSlotData,
  type SurvivalVitals,
} from '../../engine/types';
import {INITIAL_RESCUE_MISSIONS} from '../../data/rescueMissions';
import {createDefaultCampaignState} from '../campaign/campaignSystem';
import {createDefaultCanteen, createStarterInventory} from '../inventory/inventorySystem';

export const DEFAULT_CHARACTER_SETTINGS: CharacterIndividualSettings = {
  showNameplate: false,
  highlightInteractables: true,
};

/**
 * Non-destructive save migration from v1/v2 to v3.
 * Preserves position, playtime, discovered locations, completed interactions,
 * observed species, wildlife clinical states, and vitals while populating
 * attributes, skills, level, XP, inventory, canteen, collected resources,
 * world clock, and extended physiology fields.
 */
export function migrateSaveRecord(
  raw: Partial<SaveSlotData> & {slotId?: string},
): SaveSlotData {
  const profile = getVeterinarianProfile(raw.veterinarianId ?? DEFAULT_VETERINARIAN_ID);
  const maxStamina = profile.modifiers.maxStamina;
  const fallbackVitals: SurvivalVitals = {
    health: 100,
    maxHealth: 100,
    stamina: maxStamina,
    maxStamina,
    hydration: 92,
    maxHydration: 100,
    temperature: 27.6,
    minSafeTemp: 20,
    maxSafeTemp: 34,
    isExhausted: false,
    hunger: 92,
    thirst: 92,
    energy: 94,
    sleep: 95,
    stress: 8,
    bodyTempC: SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C,
    conditionStatus: 'otima',
    activeConditions: [],
  };

  return {
    slotId: raw.slotId ?? SAVE_CONFIG.DEFAULT_SLOT_ID,
    schemaVersion: SAVE_CONFIG.SCHEMA_VERSION,
    updatedAt: raw.updatedAt ?? Date.now(),
    playTimeSeconds: raw.playTimeSeconds ?? 0,
    chapterId: raw.chapterId ?? 1,
    playerClass: raw.playerClass ?? PlayerClassId.VETERINARIAN,
    veterinarianId: profile.id,
    playerName: raw.veterinarianId && raw.playerName ? raw.playerName : profile.name,
    level: raw.level ?? 1,
    experience: raw.experience ?? 0,
    attributes: raw.attributes ? {...raw.attributes} : {...profile.attributes},
    skills:
      raw.skills && raw.skills.length > 0
        ? raw.skills.map((s) => ({...s}))
        : profile.skills.map((s) => ({...s})),
    characterSettings: {
      ...DEFAULT_CHARACTER_SETTINGS,
      ...raw.characterSettings,
    },
    carryCapacitySlots: raw.carryCapacitySlots ?? profile.modifiers.carryCapacitySlots,
    carryCapacityKg: raw.carryCapacityKg ?? profile.modifiers.carryCapacityKg,
    position: raw.position ?? {
      x: WORLD_CONFIG.PLAYER_SPAWN_X,
      y: WORLD_CONFIG.PLAYER_SPAWN_Y,
      direction: Direction8.S,
    },
    vitals: raw.vitals
      ? {
          ...fallbackVitals,
          ...raw.vitals,
          maxStamina,
          stamina: Math.min(maxStamina, raw.vitals.stamina ?? maxStamina),
          hunger: raw.vitals.hunger ?? fallbackVitals.hunger,
          thirst: raw.vitals.thirst ?? raw.vitals.hydration ?? fallbackVitals.thirst,
          energy: raw.vitals.energy ?? fallbackVitals.energy,
          sleep: raw.vitals.sleep ?? fallbackVitals.sleep,
          stress: raw.vitals.stress ?? fallbackVitals.stress,
          bodyTempC: raw.vitals.bodyTempC ?? fallbackVitals.bodyTempC,
          conditionStatus: raw.vitals.conditionStatus ?? fallbackVitals.conditionStatus,
          activeConditions: raw.vitals.activeConditions ? [...raw.vitals.activeConditions] : [],
        }
      : fallbackVitals,
    discoveredLocations:
      raw.discoveredLocations && raw.discoveredLocations.length > 0
        ? [...raw.discoveredLocations]
        : [LocationId.VET_CAMP],
    completedInteractions: raw.completedInteractions ? [...raw.completedInteractions] : [],
    observedSpeciesIds: raw.observedSpeciesIds ? [...raw.observedSpeciesIds] : [],
    wildlifeStates: raw.wildlifeStates
      ? raw.wildlifeStates.map((w) => ({...w, injuries: [...w.injuries]}))
      : [],
    inventory:
      raw.inventory && raw.inventory.length > 0
        ? raw.inventory.map((s) => ({...s}))
        : createStarterInventory(profile.id),
    collectedResourceIds: raw.collectedResourceIds ? [...raw.collectedResourceIds] : [],
    waterCanteen: raw.waterCanteen ? {...raw.waterCanteen} : createDefaultCanteen(),
    worldTimeHour: raw.worldTimeHour ?? 17.5,
    lastRestTimeSeconds: raw.lastRestTimeSeconds ?? 0,
    vetMissions:
      raw.vetMissions && raw.vetMissions.length > 0
        ? raw.vetMissions.map((m) => ({...m, completedStepIds: [...(m.completedStepIds ?? [])]}))
        : INITIAL_RESCUE_MISSIONS.map((m) => ({...m, completedStepIds: []})),
    clinicalRecords: raw.clinicalRecords
      ? raw.clinicalRecords.map((r) => ({
          ...r,
          observedSigns: [...(r.observedSigns ?? [])],
          confirmedDiagnosis: [...(r.confirmedDiagnosis ?? [])],
          recommendedProcedureIds: [...(r.recommendedProcedureIds ?? [])],
          completedProcedureIds: [...(r.completedProcedureIds ?? [])],
          notes: [...(r.notes ?? [])],
        }))
      : [],
    vetJournal: raw.vetJournal ? raw.vetJournal.map((j) => ({...j})) : [],
    transportState: raw.transportState ? {...raw.transportState} : null,
    unlockedVetGear: raw.unlockedVetGear ? [...raw.unlockedVetGear] : ['luvas_protecao', 'curativos'],
    rescuedCount: raw.rescuedCount ?? 0,
    releasedCount: raw.releasedCount ?? 0,
    campaign: raw.campaign
      ? {
          ...createDefaultCampaignState(),
          ...raw.campaign,
          unlockedChapterIds:
            raw.campaign.unlockedChapterIds && raw.campaign.unlockedChapterIds.length > 0
              ? Array.from(new Set([1, ...raw.campaign.unlockedChapterIds])).sort((a, b) => a - b)
              : [1],
          completedChapterIds: [...(raw.campaign.completedChapterIds ?? [])],
          completedObjectiveIds: [...(raw.campaign.completedObjectiveIds ?? [])],
          completedSideQuestIds: [...(raw.campaign.completedSideQuestIds ?? [])],
          claimedRewardIds: [...(raw.campaign.claimedRewardIds ?? [])],
          decisions: {...(raw.campaign.decisions ?? {})},
          npcTrust: {
            ...createDefaultCampaignState().npcTrust,
            ...(raw.campaign.npcTrust ?? {}),
          },
          completedDialogueIds: [...(raw.campaign.completedDialogueIds ?? [])],
          discoveredDocumentIds: [...(raw.campaign.discoveredDocumentIds ?? [])],
          triggeredEventIds: [...(raw.campaign.triggeredEventIds ?? [])],
          campUpgrades: [...(raw.campaign.campUpgrades ?? [])],
          narrativeJournal:
            raw.campaign.narrativeJournal && raw.campaign.narrativeJournal.length > 0
              ? raw.campaign.narrativeJournal.map((j) => ({...j}))
              : createDefaultCampaignState().narrativeJournal,
        }
      : createDefaultCampaignState(),
    hazards: raw.hazards
      ? {
          fires: raw.hazards.fires ? raw.hazards.fires.map((f) => ({...f})) : [],
          traps: raw.hazards.traps ? raw.hazards.traps.map((t) => ({...t})) : [],
          poachersRetreatedIds: [...(raw.hazards.poachersRetreatedIds ?? [])],
          floodLevel: raw.hazards.floodLevel ?? 0.14,
          rainAccumulated: raw.hazards.rainAccumulated ?? 14,
          completedMissionIds: [...(raw.hazards.completedMissionIds ?? [])],
          claimedMissionIds: [...(raw.hazards.claimedMissionIds ?? [])],
          recordedEventIds: [...(raw.hazards.recordedEventIds ?? [])],
          evidencesCount: raw.hazards.evidencesCount ?? 0,
          trapsDisarmedCount: raw.hazards.trapsDisarmedCount ?? 0,
          firesExtinguishedCount: raw.hazards.firesExtinguishedCount ?? 0,
        }
      : {
          fires: [],
          traps: [],
          poachersRetreatedIds: [],
          floodLevel: 0.14,
          rainAccumulated: 14,
          completedMissionIds: [],
          claimedMissionIds: [],
          recordedEventIds: [],
          evidencesCount: 0,
          trapsDisarmedCount: 0,
          firesExtinguishedCount: 0,
        },
  };
}

/**
 * Persistent client-side storage using IndexedDB.
 * Stores game saves, player preferences, and schema metadata for offline play.
 */
class SaveDatabase {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB indisponível neste navegador.'));
        return;
      }

      const request = indexedDB.open(SAVE_CONFIG.DB_NAME, SAVE_CONFIG.DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('saves')) {
          db.createObjectStore('saves', {keyPath: 'slotId'});
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', {keyPath: 'key'});
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', {keyPath: 'key'});
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Erro ao abrir IndexedDB.'));
    });

    return this.dbPromise;
  }

  createDefaultSave(veterinarianId: VeterinarianId = DEFAULT_VETERINARIAN_ID): SaveSlotData {
    const profile = getVeterinarianProfile(veterinarianId);
    return migrateSaveRecord({
      slotId: SAVE_CONFIG.DEFAULT_SLOT_ID,
      veterinarianId: profile.id,
      playerName: profile.name,
      level: 1,
      experience: 0,
      attributes: {...profile.attributes},
      skills: profile.skills.map((s) => ({...s})),
      characterSettings: {...DEFAULT_CHARACTER_SETTINGS},
      carryCapacitySlots: profile.modifiers.carryCapacitySlots,
      carryCapacityKg: profile.modifiers.carryCapacityKg,
      inventory: createStarterInventory(profile.id),
      waterCanteen: createDefaultCanteen(),
      collectedResourceIds: [],
      worldTimeHour: 17.5,
      lastRestTimeSeconds: 0,
      vitals: {
        health: 100,
        maxHealth: 100,
        stamina: profile.modifiers.maxStamina,
        maxStamina: profile.modifiers.maxStamina,
        hydration: 92,
        maxHydration: 100,
        temperature: 27.6,
        minSafeTemp: 20,
        maxSafeTemp: 34,
        isExhausted: false,
        hunger: 92,
        thirst: 92,
        energy: 94,
        sleep: 95,
        stress: 8,
        bodyTempC: SURVIVAL_CONSTANTS.NORMAL_BODY_TEMP_C,
        conditionStatus: 'otima',
        activeConditions: [],
      },
    });
  }

  async saveGame(data: SaveSlotData): Promise<SaveSlotData> {
    const db = await this.open();
    const record: SaveSlotData = {
      ...data,
      schemaVersion: SAVE_CONFIG.SCHEMA_VERSION,
      updatedAt: Date.now(),
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error ?? new Error('Falha ao salvar progresso.'));
    });
  }

  async loadGame(slotId = SAVE_CONFIG.DEFAULT_SLOT_ID): Promise<SaveSlotData | null> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('saves', 'readonly');
      const req = tx.objectStore('saves').get(slotId);
      req.onsuccess = () => {
        const raw = req.result as Partial<SaveSlotData> | undefined;
        if (!raw) {
          resolve(null);
          return;
        }
        resolve(migrateSaveRecord(raw));
      };
      req.onerror = () => reject(req.error ?? new Error('Falha ao carregar progresso.'));
    });
  }

  async hasSave(slotId = SAVE_CONFIG.DEFAULT_SLOT_ID): Promise<boolean> {
    const save = await this.loadGame(slotId);
    return save !== null;
  }

  async deleteSave(slotId = SAVE_CONFIG.DEFAULT_SLOT_ID): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Falha ao apagar progresso.'));
    });
  }

  async saveSettings(settings: GameSettings): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('settings', 'readwrite');
      tx.objectStore('settings').put({key: SAVE_CONFIG.SETTINGS_KEY, value: settings});
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Falha ao salvar configurações.'));
    });
  }

  async loadSettings(): Promise<GameSettings> {
    try {
      const db = await this.open();
      return await new Promise((resolve) => {
        const tx = db.transaction('settings', 'readonly');
        const req = tx.objectStore('settings').get(SAVE_CONFIG.SETTINGS_KEY);
        req.onsuccess = () => {
          const stored = req.result?.value as Partial<GameSettings> | undefined;
          resolve({...DEFAULT_SETTINGS, ...stored});
        };
        req.onerror = () => resolve({...DEFAULT_SETTINGS});
      });
    } catch {
      return {...DEFAULT_SETTINGS};
    }
  }
}

export const saveDatabase = new SaveDatabase();
