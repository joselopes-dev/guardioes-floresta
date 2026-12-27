import type {
  BootProgressEvent,
  GameScreenState,
  GameSettings,
  HudSnapshot,
  InteractionFeedback,
  SaveSlotData,
} from './types';

/**
 * Strongly-typed event bus connecting Phaser 3 scenes to React UI overlays
 * without coupling React state directly to game loop ticks.
 */
export interface GameEventMap {
  'boot:progress': BootProgressEvent;
  'boot:complete': {hasSave: boolean};
  'screen:changed': GameScreenState;
  'hud:update': HudSnapshot;
  'interaction:feedback': InteractionFeedback;
  'location:discovered': {id: string; name: string};
  'save:completed': SaveSlotData;
  'save:error': {message: string};
  'settings:updated': GameSettings;
  'character:selected': {id: string; name: string};
  'action:inventory_toggle': undefined;
  'action:pause_toggle': undefined;
  'survival:consume_item': {itemId: string};
  'survival:discard_item': {itemId: string; quantity?: number};
  'survival:water_action': {action: 'collect' | 'filter' | 'boil' | 'drink'};
  'survival:cook_meal': undefined;
  'survival:rest': {hours: number};
  'vet:examine_animal': {animalId: string};
  'vet:calm_animal': {animalId: string};
  'vet:perform_procedure': {animalId: string; procedureId: string};
  'vet:start_transport': {animalId: string; equipmentId: string};
  'vet:deliver_to_camp': undefined;
  'vet:cancel_transport': undefined;
  'vet:release_animal': {animalId: string};
  'vet:requisition_item': {itemId: string; quantity: number};
  'vet:return_item': {itemId: string; quantity: number};
  'vet:open_journal': {animalId?: string; tab?: 'missions' | 'chart' | 'camp' | 'journal'};
  'campaign:open_journal': {tab?: 'current' | 'chapters' | 'side' | 'hazards' | 'characters' | 'docs'};
  'campaign:open_finale': {mode?: 'cinematic' | 'epilogue' | 'credits'};
  'campaign:trigger_dialogue': {dialogueId: string};
  'campaign:complete_dialogue': {dialogueId: string};
  'campaign:choose_option': {
    dialogueId: string;
    optionId: string;
    decisionKey?: string;
    decisionValue?: string;
    npcId?: string;
    trustDelta?: number;
    xpBonus?: number;
    grantItemId?: string;
    grantItemQty?: number;
    grantDocId?: string;
    label?: string;
  };
  'campaign:claim_side_quest': {questId: string};
  'campaign:sync_progress': undefined;
  'hazard:disarm_trap': {trapId: string};
  'hazard:record_evidence': {trapId: string};
  'hazard:toggle_stealth': undefined;
  'hazard:claim_mission': {missionId: string};
}

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof GameEventMap, Set<Listener<never>>>();

  on<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener<never>);
    return () => this.off(event, listener);
  }

  off<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>): void {
    this.listeners.get(event)?.delete(listener as Listener<never>);
  }

  emit<K extends keyof GameEventMap>(
    event: K,
    ...args: GameEventMap[K] extends undefined ? [payload?: undefined] : [payload: GameEventMap[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;
    const payload = args[0] as never;
    set.forEach((fn) => fn(payload));
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const gameEventBus = new TypedEventBus();
