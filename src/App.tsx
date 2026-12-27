/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useEffect, useMemo, useRef, useState} from 'react';
import {CharacterSelectModal} from './components/CharacterSelectModal';
import {GameHUD} from './components/GameHUD';
import {InventoryDrawer, type SurvivalDrawerTab} from './components/InventoryDrawer';
import {MainMenu} from './components/MainMenu';
import {Minimap} from './components/Minimap';
import {OfflineIndicator} from './components/OfflineIndicator';
import {OrientationPrompt} from './components/OrientationPrompt';
import {PauseModal} from './components/PauseModal';
import {PlayerGuideModal} from './components/PlayerGuideModal';
import {SettingsModal} from './components/SettingsModal';
import {CampaignModal, type CampaignModalTab} from './components/CampaignModal';
import {DialogueModal} from './components/DialogueModal';
import {FinaleSequenceModal, type FinaleViewMode} from './components/FinaleSequenceModal';
import {TouchControls} from './components/TouchControls';
import {VetJournalModal, type VetModalTab} from './components/VetJournalModal';
import {DEFAULT_VETERINARIAN_ID, getVeterinarianProfile} from './game/data/characters';
import {getDialogueById} from './game/data/dialogues';
import {
  buildCompletionStats,
  loadCompletionRecord,
  saveCompletionRecord,
  type CampaignCompletionStats,
} from './game/data/finaleData';
import {DEFAULT_SETTINGS} from './game/engine/constants';
import {gameEventBus} from './game/engine/eventBus';
import {gameManager} from './game/engine/gameManager';
import {
  GameScreenState,
  LocationId,
  type DialogueSequence,
  type GameSettings,
  type HudSnapshot,
  type InteractionFeedback,
  type VeterinarianId,
} from './game/engine/types';
import {createDefaultCampaignState} from './game/systems/campaign/campaignSystem';
import {
  createDefaultCanteen,
  createStarterInventory,
} from './game/systems/inventory/inventorySystem';
import {saveDatabase} from './game/systems/storage/saveDatabase';
import {LOCATION_CATALOG, PRIMARY_BIOMES} from './game/world/zoneRegistry';

const DEFAULT_PROFILE = getVeterinarianProfile(DEFAULT_VETERINARIAN_ID);

const INITIAL_HUD: HudSnapshot = {
  vitals: {
    health: 100,
    maxHealth: 100,
    stamina: DEFAULT_PROFILE.modifiers.maxStamina,
    maxStamina: DEFAULT_PROFILE.modifiers.maxStamina,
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
    bodyTempC: 36.8,
    conditionStatus: 'otima',
    activeConditions: [],
  },
  location: LOCATION_CATALOG[LocationId.VET_CAMP],
  position: {x: 1290, y: 1030, direction: 0},
  isRunning: false,
  isCrouching: false,
  animState: 'idle' as HudSnapshot['animState'],
  veterinarianId: DEFAULT_PROFILE.id,
  playerName: DEFAULT_PROFILE.name,
  level: 1,
  experience: 0,
  attributes: {...DEFAULT_PROFILE.attributes},
  skills: DEFAULT_PROFILE.skills.map((s) => ({...s})),
  carryCapacitySlots: DEFAULT_PROFILE.modifiers.carryCapacitySlots,
  carryCapacityKg: DEFAULT_PROFILE.modifiers.carryCapacityKg,
  isCarryingAnimal: false,
  chapterId: 1,
  chapterTitle: 'O Primeiro Chamado',
  playTimeSeconds: 0,
  activePrompt: null,
  discoveredCount: 1,
  totalLocations: PRIMARY_BIOMES.length,
  discoveredLocationIds: [LocationId.VET_CAMP],
  worldTimeHour: 17.5,
  weatherLabel: 'Limpo',
  observedSpeciesCount: 0,
  totalSpeciesCount: 12,
  wildlifeActiveCount: 0,
  wildlifeNeedsCareCount: 0,
  inventory: createStarterInventory(DEFAULT_PROFILE.id),
  inventoryUsedSlots: createStarterInventory(DEFAULT_PROFILE.id).length,
  inventoryUsedKg: 0,
  waterCanteen: createDefaultCanteen(),
  survivalAlerts: [],
  nearCampfire: false,
  nearWaterSource: false,
  canRestHere: true,
  restBlockedReason: null,
  transportState: null,
  activeCampStation: null,
  vetMissions: [],
  clinicalRecords: [],
  vetJournal: [],
  selectedAnimal: null,
  rescuedCount: 0,
  releasedCount: 0,
  campaign: {
    ...createDefaultCampaignState(),
    currentChapterTitle: 'O Primeiro Chamado',
    currentChapterCode: 'CAP-01',
    activeMainObjectiveLabel: 'Consultar mapas e rádio na Mesa de Campo',
    activeMainObjectiveDone: false,
    progressPercent: 0,
  },
  hazards: {
    fireDangerLevel: 0,
    smokeExposure: 0,
    activeFiresCount: 4,
    poacherAlertLevel: 0,
    nearbyPoachersCount: 0,
    poacherNearestState: null,
    nearbyTrapId: null,
    nearbyTrapLabel: null,
    trapsDisarmedCount: 0,
    trapsTotalCount: 5,
    evidencesCount: 0,
    evidencesTotalCount: 6,
    flood: {
      level: 0.14,
      stage: 'normal',
      rainAccumulated: 14,
      rising: false,
      blockedRouteLabels: [],
    },
    isHiddenInFoliage: false,
    isCrouching: false,
    activeAlerts: [],
    completedMissionIds: [],
    claimedMissionIds: [],
  },
  completedInteractions: [],
  fps: 60,
};

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [screen, setScreen] = useState<GameScreenState>(GameScreenState.LOADING);
  const [loadProgress, setLoadProgress] = useState(0.08);
  const [loadStageLabel, setLoadStageLabel] = useState('Carregando motor de jogo');
  const [hasSave, setHasSave] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [feedback, setFeedback] = useState<InteractionFeedback | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [characterSelectOpen, setCharacterSelectOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryTab, setInventoryTab] = useState<SurvivalDrawerTab>('backpack');
  const [vetOpen, setVetOpen] = useState(false);
  const [vetTab, setVetTab] = useState<VetModalTab>('missions');
  const [vetAnimalId, setVetAnimalId] = useState<string | null>(null);
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [campaignTab, setCampaignTab] = useState<CampaignModalTab>('current');
  const [guideOpen, setGuideOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [activeDialogue, setActiveDialogue] = useState<DialogueSequence | null>(null);
  const [finaleOpen, setFinaleOpen] = useState(false);
  const [finaleMode, setFinaleMode] = useState<FinaleViewMode>('cinematic');
  const [finaleStats, setFinaleStats] = useState<CampaignCompletionStats | null>(() =>
    loadCompletionRecord()?.stats ?? null,
  );
  const [completionExists, setCompletionExists] = useState<boolean>(() =>
    Boolean(loadCompletionRecord()),
  );
  const hudRef = useRef<HudSnapshot>(INITIAL_HUD);
  const [settings, setSettings] = useState<GameSettings>({...DEFAULT_SETTINGS});
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  useEffect(() => {
    const detectTouch = () => {
      const hasCoarse =
        window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0;
      setIsTouchDevice(hasCoarse);
    };
    detectTouch();

    // Preload saved settings cleanly
    void saveDatabase.loadSettings().then(setSettings);

    const offProgress = gameEventBus.on('boot:progress', (evt) => {
      setLoadProgress(evt.progress);
      setLoadStageLabel(evt.stageLabel);
    });

    const offComplete = gameEventBus.on('boot:complete', (evt) => {
      setHasSave(evt.hasSave);
      setScreen(GameScreenState.MAIN_MENU);
    });

    const offScreen = gameEventBus.on('screen:changed', (next) => {
      setScreen(next);
      if (next !== GameScreenState.PLAYING) {
        setInventoryOpen(false);
        setVetOpen(false);
        setCampaignOpen(false);
        setMapOpen(false);
        setActiveDialogue(null);
      } else {
        // Every gameplay session starts with the map hidden by default.
        setMapOpen(false);
        setGuideOpen(false);
      }
    });

    const offOpenVet = gameEventBus.on('vet:open_journal', ({animalId, tab}) => {
      setInventoryOpen(false);
      setCampaignOpen(false);
      setMapOpen(false);
      if (tab) setVetTab(tab);
      if (animalId) setVetAnimalId(animalId);
      setVetOpen(true);
    });

    const offOpenCampaign = gameEventBus.on('campaign:open_journal', ({tab}) => {
      setInventoryOpen(false);
      setVetOpen(false);
      setMapOpen(false);
      if (tab) setCampaignTab(tab);
      setCampaignOpen(true);
    });

    const offTriggerDialogue = gameEventBus.on('campaign:trigger_dialogue', ({dialogueId}) => {
      const seq = getDialogueById(dialogueId);
      if (seq) {
        setInventoryOpen(false);
        setVetOpen(false);
        setCampaignOpen(false);
        setMapOpen(false);
        setActiveDialogue(seq);
      }
    });

    const offHud = gameEventBus.on('hud:update', (snap) => {
      hudRef.current = snap;
      setHud(snap);
    });

    const offOpenFinale = gameEventBus.on('campaign:open_finale', ({mode}) => {
      const liveHud = hudRef.current;
      const stats = liveHud.campaign.completedChapterIds.includes(15)
        ? saveCompletionRecord(buildCompletionStats(liveHud)).stats
        : loadCompletionRecord()?.stats ?? buildCompletionStats(liveHud);
      setFinaleStats(stats);
      if (liveHud.campaign.completedChapterIds.includes(15)) {
        setCompletionExists(true);
      }
      setInventoryOpen(false);
      setVetOpen(false);
      setCampaignOpen(false);
      setMapOpen(false);
      setActiveDialogue(null);
      setFinaleMode(mode ?? 'cinematic');
      setFinaleOpen(true);
    });

    const offFeedback = gameEventBus.on('interaction:feedback', (fb) => {
      setFeedback(fb);
    });

    const offDiscovered = gameEventBus.on('location:discovered', (loc) => {
      setToastText(`Setor descoberto: ${loc.name}`);
      window.setTimeout(() => setToastText(null), 3200);
    });

    const offSaved = gameEventBus.on('save:completed', () => {
      setHasSave(true);
    });

    if (containerRef.current) {
      gameManager.mount(containerRef.current);
    }

    return () => {
      offProgress();
      offComplete();
      offScreen();
      offHud();
      offFeedback();
      offDiscovered();
      offSaved();
      offOpenVet();
      offOpenCampaign();
      offOpenFinale();
      offTriggerDialogue();
      gameManager.destroy();
    };
  }, []);

  // Global keyboard shortcuts for Pause (ESC), Inventory (I/Tab), Vet Central (V) and Campaign (J)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (finaleOpen) {
          setFinaleOpen(false);
        } else if (characterSelectOpen) {
          setCharacterSelectOpen(false);
        } else if (guideOpen) {
          setGuideOpen(false);
        } else if (settingsOpen) {
          setSettingsOpen(false);
        } else if (activeDialogue) {
          setActiveDialogue(null);
        } else if (mapOpen) {
          setMapOpen(false);
        } else if (feedback) {
          setFeedback(null);
        } else if (campaignOpen) {
          setCampaignOpen(false);
        } else if (vetOpen) {
          setVetOpen(false);
        } else if (inventoryOpen) {
          setInventoryOpen(false);
        } else if (screen === GameScreenState.PLAYING) {
          gameManager.pause();
        } else if (screen === GameScreenState.PAUSED) {
          gameManager.resume();
        }
      } else if (
        (e.code === 'KeyI' || e.code === 'Tab') &&
        screen === GameScreenState.PLAYING &&
        !settingsOpen &&
        !activeDialogue
      ) {
        e.preventDefault();
        setVetOpen(false);
        setCampaignOpen(false);
        setInventoryOpen((prev) => !prev);
      } else if (
        e.code === 'KeyV' &&
        screen === GameScreenState.PLAYING &&
        !settingsOpen &&
        !activeDialogue
      ) {
        e.preventDefault();
        setInventoryOpen(false);
        setCampaignOpen(false);
        setVetOpen((prev) => !prev);
      } else if (
        e.code === 'KeyJ' &&
        screen === GameScreenState.PLAYING &&
        !settingsOpen &&
        !activeDialogue
      ) {
        e.preventDefault();
        setInventoryOpen(false);
        setVetOpen(false);
        setCampaignOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, finaleOpen, characterSelectOpen, guideOpen, settingsOpen, inventoryOpen, vetOpen, campaignOpen, mapOpen, activeDialogue, feedback]);

  const showTouch = useMemo(() => {
    if (
      screen !== GameScreenState.PLAYING ||
      finaleOpen ||
      inventoryOpen ||
      vetOpen ||
      campaignOpen ||
      guideOpen ||
      settingsOpen
    ) {
      return false;
    }
    if (settings.showTouchControls === 'always') return true;
    if (settings.showTouchControls === 'never') return false;
    return isTouchDevice;
  }, [screen, finaleOpen, inventoryOpen, vetOpen, campaignOpen, guideOpen, settingsOpen, settings.showTouchControls, isTouchDevice]);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        const orientation = screenRef()?.orientation as
          | (ScreenOrientation & {lock?: (m: string) => Promise<void>})
          | undefined;
        if (orientation?.lock) {
          await orientation.lock('landscape').catch(() => undefined);
        }
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted by iframe/browser policy
    }
  };

  const handleSettingsChange = (next: GameSettings) => {
    setSettings(next);
    void gameManager.applySettings(next);
  };

  const handleDeleteSave = async () => {
    await gameManager.deleteSave();
    setHasSave(false);
    setToastText('Progresso salvo removido.');
    window.setTimeout(() => setToastText(null), 2600);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#071710]">
      {/* Dedicated Phaser 3 WebGL/Canvas mount container */}
      <div
        ref={containerRef}
        id="phaser-game-root"
        className="absolute inset-0 h-full w-full"
        aria-label="Área jogável — Amazônia Guardiões da Vida"
      />

      {/* Loading & Main Menu */}
      {(screen === GameScreenState.LOADING || screen === GameScreenState.MAIN_MENU) && (
        <MainMenu
          hasSave={hasSave}
          hasCompletedCampaign={completionExists}
          isLoading={screen === GameScreenState.LOADING}
          loadProgress={loadProgress}
          loadStageLabel={loadStageLabel}
          onNewGame={() => setCharacterSelectOpen(true)}
          onContinue={() => void gameManager.continueGame()}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenFinale={(mode) => {
            const saved = loadCompletionRecord()?.stats ?? buildCompletionStats(hudRef.current);
            setFinaleStats(saved);
            setFinaleMode(mode);
            setFinaleOpen(true);
          }}
          onToggleFullscreen={() => void handleToggleFullscreen()}
        />
      )}

      {/* Active Gameplay HUD */}
      {screen === GameScreenState.PLAYING && (
        <>
          <GameHUD
            hud={hud}
            feedback={feedback}
            mapOpen={mapOpen}
            touchControlsVisible={showTouch}
            onPause={() => gameManager.pause()}
            onToggleInventory={(tab) => {
              setVetOpen(false);
              setCampaignOpen(false);
              setMapOpen(false);
              if (tab) {
                setInventoryTab(tab);
                setInventoryOpen((prev) => (prev && inventoryTab === tab ? false : true));
              } else {
                setInventoryOpen((prev) => !prev);
              }
            }}
            onOpenVet={(tab, animalId) => {
              setInventoryOpen(false);
              setCampaignOpen(false);
              setMapOpen(false);
              if (tab) setVetTab(tab);
              setVetAnimalId(animalId ?? null);
              setVetOpen(true);
            }}
            onOpenCampaign={(tab) => {
              setInventoryOpen(false);
              setVetOpen(false);
              setMapOpen(false);
              if (tab) setCampaignTab(tab);
              setCampaignOpen(true);
            }}
            onToggleMap={() => setMapOpen((prev) => !prev)}
            onInteractClick={() => gameManager.triggerInteract()}
            onDismissFeedback={() => setFeedback(null)}
          />
          <Minimap
            hud={hud}
            isOpen={mapOpen}
            onToggleOpen={() => setMapOpen((prev) => !prev)}
            onClose={() => setMapOpen(false)}
            touchControlsVisible={showTouch}
          />
          <TouchControls
            visible={showTouch}
            canInteract={Boolean(hud.activePrompt)}
            isCrouching={hud.isCrouching}
            onInteract={() => gameManager.triggerInteract()}
            onPrimaryAction={() => gameManager.triggerPrimaryAction()}
            onToggleStealth={() => gameEventBus.emit('hazard:toggle_stealth')}
            onToggleInventory={() => setInventoryOpen((prev) => !prev)}
          />
        </>
      )}

      {/* Discovery / status toast */}
      {toastText && (
        <div
          role="status"
          className="pointer-events-none fixed left-1/2 top-4 z-50 -translate-x-1/2 hud-panel rounded-lg border-[#d9b25f]/40 px-4 py-2 text-xs font-medium text-[#f0cf80] shadow-xl whitespace-nowrap"
        >
          {toastText}
        </div>
      )}

      {/* Pause Modal */}
      {screen === GameScreenState.PAUSED && !settingsOpen && !guideOpen && (
        <PauseModal
          playerName={hud.playerName}
          playTimeSeconds={hud.playTimeSeconds}
          locationName={hud.location.name}
          discoveredCount={hud.discoveredCount}
          totalLocations={hud.totalLocations}
          onResume={() => gameManager.resume()}
          onSave={async () => {
            await gameManager.saveCurrentGame();
          }}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onReturnToMenu={() => gameManager.returnToMenu()}
        />
      )}

      {/* Character Selection Modal (Eloise, Eloá, Noah) */}
      {characterSelectOpen && (
        <CharacterSelectModal
          initialId={hud.veterinarianId}
          onConfirm={(id: VeterinarianId) => {
            setCharacterSelectOpen(false);
            void gameManager.startNewGame(id);
          }}
          onCancel={() => setCharacterSelectOpen(false)}
        />
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          hasSave={hasSave}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
          onToggleFullscreen={() => void handleToggleFullscreen()}
          onDeleteSave={handleDeleteSave}
          onOpenCredits={() => {
            const saved = loadCompletionRecord()?.stats ?? buildCompletionStats(hudRef.current);
            setFinaleStats(saved);
            setFinaleMode('credits');
            setFinaleOpen(true);
          }}
        />
      )}

      {/* Backpack, Survival & Water Purification Drawer */}
      <InventoryDrawer
        open={inventoryOpen}
        defaultTab={inventoryTab}
        hud={hud}
        onClose={() => setInventoryOpen(false)}
        onConsumeItem={(itemId) => gameEventBus.emit('survival:consume_item', {itemId})}
        onDiscardItem={(itemId) => gameEventBus.emit('survival:discard_item', {itemId, quantity: 1})}
        onWaterAction={(action) => gameEventBus.emit('survival:water_action', {action})}
        onCookMeal={() => gameEventBus.emit('survival:cook_meal')}
        onRest={(hours) => gameEventBus.emit('survival:rest', {hours})}
      />

      {/* Veterinary Rescue Center, Clinical Charts & Journal */}
      <VetJournalModal
        open={vetOpen}
        defaultTab={vetTab}
        initialAnimalId={vetAnimalId}
        hud={hud}
        onClose={() => setVetOpen(false)}
        onExamineAnimal={(animalId) => gameEventBus.emit('vet:examine_animal', {animalId})}
        onCalmAnimal={(animalId) => gameEventBus.emit('vet:calm_animal', {animalId})}
        onPerformProcedure={(animalId, procedureId) =>
          gameEventBus.emit('vet:perform_procedure', {animalId, procedureId})
        }
        onStartTransport={(animalId, equipmentId) =>
          gameEventBus.emit('vet:start_transport', {animalId, equipmentId})
        }
        onDeliverToCamp={() => gameEventBus.emit('vet:deliver_to_camp')}
        onCancelTransport={() => gameEventBus.emit('vet:cancel_transport')}
        onReleaseAnimal={(animalId) => gameEventBus.emit('vet:release_animal', {animalId})}
        onRequisitionItem={(itemId, quantity) =>
          gameEventBus.emit('vet:requisition_item', {itemId, quantity})
        }
        onReturnItem={(itemId, quantity) =>
          gameEventBus.emit('vet:return_item', {itemId, quantity})
        }
      />

      {/* Campaign Chronicle, 15 Chapters, Side Quests, NPCs & Documents */}
      <CampaignModal
        open={campaignOpen}
        defaultTab={campaignTab}
        hud={hud}
        onClose={() => setCampaignOpen(false)}
        onTriggerDialogue={(dialogueId) =>
          gameEventBus.emit('campaign:trigger_dialogue', {dialogueId})
        }
        onClaimSideQuest={(questId) =>
          gameEventBus.emit('campaign:claim_side_quest', {questId})
        }
        onClaimHazardMission={(missionId) =>
          gameEventBus.emit('hazard:claim_mission', {missionId})
        }
        onOpenGuide={() => {
          setCampaignOpen(false);
          setGuideOpen(true);
        }}
        onOpenVetJournal={() => {
          setCampaignOpen(false);
          setVetOpen(true);
        }}
        onOpenFinale={(mode) => {
          const stats = hudRef.current.campaign.completedChapterIds.includes(15)
            ? saveCompletionRecord(buildCompletionStats(hudRef.current)).stats
            : loadCompletionRecord()?.stats ?? buildCompletionStats(hudRef.current);
          setFinaleStats(stats);
          setFinaleMode(mode);
          setFinaleOpen(true);
        }}
      />

      {/* Spoiler-Free In-Game Player Guide */}
      <PlayerGuideModal
        open={guideOpen}
        hud={hud}
        onClose={() => setGuideOpen(false)}
        onOpenVetSupply={
          screen === GameScreenState.PLAYING
            ? () => {
                setVetTab('camp');
                setVetOpen(true);
              }
            : undefined
        }
      />

      {/* Cinematic Finale, Epilogue & Credits (v1.0.0) */}
      <FinaleSequenceModal
        open={finaleOpen}
        initialMode={finaleMode}
        stats={finaleStats}
        reducedMotion={settings.reducedMotion}
        onClose={() => setFinaleOpen(false)}
        onOpenCampaignJournal={() => {
          setCampaignTab('current');
          setCampaignOpen(true);
        }}
        onStartNewCampaign={() => {
          setFinaleOpen(false);
          setCharacterSelectOpen(true);
        }}
      />

      {/* Interactive RPG Dialogue Box with Ethical Decisions */}
      <DialogueModal
        dialogue={activeDialogue}
        veterinarianId={hud.veterinarianId}
        onClose={() => setActiveDialogue(null)}
        onComplete={(dialogueId) =>
          gameEventBus.emit('campaign:complete_dialogue', {dialogueId})
        }
        onChooseOption={({dialogueId, option, speakerNpcId}) =>
          gameEventBus.emit('campaign:choose_option', {
            dialogueId,
            optionId: option.id,
            decisionKey: option.decisionKey,
            decisionValue: option.decisionValue,
            npcId: speakerNpcId,
            trustDelta: option.trustDelta,
            xpBonus: option.xpBonus,
            grantItemId: option.grantItemId,
            grantItemQty: option.grantItemQty,
            grantDocId: option.grantDocId,
            label: option.label,
          })
        }
      />

      {/* Mobile Portrait Orientation Fallback */}
      <OrientationPrompt />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}

function screenRef(): Screen | null {
  return typeof window !== 'undefined' ? window.screen : null;
}
