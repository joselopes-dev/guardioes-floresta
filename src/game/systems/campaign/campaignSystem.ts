import {
  CAMPAIGN_DOCUMENTS,
  SIDE_QUESTS,
  getDocumentById,
  getSideQuestById,
} from '../../data/campaignDocs';
import {CHAPTER_REGISTRY, getChapterById} from '../../data/chapters';
import {getItemDef} from '../../data/items';
import {NPC_LIST} from '../../data/npcs';
import type {
  CampaignHudSummary,
  CampaignObjective,
  CampaignSaveState,
  LocationId,
  NarrativeLogEntry,
  NpcId,
  RescueMissionRecord,
} from '../../engine/types';
import type {InventorySystem} from '../inventory/inventorySystem';

export interface CampaignWorldContext {
  discoveredBiomes: Set<LocationId>;
  completedInteractions: Set<string>;
  vetMissions: RescueMissionRecord[];
  rescuedCount: number;
  releasedCount: number;
  observedSpeciesCount: number;
  inventory: InventorySystem;
}

export interface CampaignSyncResult {
  xpEarned: number;
  unlockedChapterIds: number[];
  completedChapterIds: number[];
  discoveredDocIds: string[];
  notifications: Array<{title: string; message: string}>;
}

export interface CampaignRewardResult {
  ok: boolean;
  title: string;
  message: string;
  xpEarned: number;
}

export function createDefaultCampaignState(): CampaignSaveState {
  const trust = {} as Record<NpcId, number>;
  for (const npc of NPC_LIST) {
    trust[npc.id] = npc.initialTrust;
  }
  return {
    currentChapterId: 1,
    unlockedChapterIds: [1],
    completedChapterIds: [],
    completedObjectiveIds: [],
    completedSideQuestIds: [],
    claimedRewardIds: [],
    decisions: {},
    npcTrust: trust,
    completedDialogueIds: [],
    discoveredDocumentIds: [],
    triggeredEventIds: [],
    campUpgrades: [],
    narrativeJournal: [
      {
        id: 'log_init_cap1',
        timestamp: Date.now(),
        chapterId: 1,
        title: 'Capítulo 1 iniciado: O Primeiro Chamado',
        details:
          'A tempestade cortou a comunicação estadual da Base VET-01. Consulte a Mesa de Campo e ouça o chamado da Dra. Clara.',
        category: 'capitulo',
      },
    ],
  };
}

/**
 * Pure, testable narrative campaign & progression engine for Etapa 7.
 * Strictly separates narrative/chapter logs from Etapa 6 veterinary clinical logs.
 * Never allows skipping locked chapters and handles inventory overflow gracefully.
 */
export class CampaignSystem {
  private state: CampaignSaveState;
  private logSeq = 1;

  constructor(initial?: Partial<CampaignSaveState>) {
    this.state = createDefaultCampaignState();
    this.importState(initial);
  }

  importState(saved?: Partial<CampaignSaveState>): void {
    const base = createDefaultCampaignState();
    if (!saved) {
      this.state = base;
      this.logSeq = this.state.narrativeJournal.length + 1;
      return;
    }
    this.state = {
      currentChapterId: saved.currentChapterId ?? base.currentChapterId,
      unlockedChapterIds:
        saved.unlockedChapterIds && saved.unlockedChapterIds.length > 0
          ? Array.from(new Set([1, ...saved.unlockedChapterIds])).sort((a, b) => a - b)
          : base.unlockedChapterIds,
      completedChapterIds: saved.completedChapterIds
        ? Array.from(new Set(saved.completedChapterIds)).sort((a, b) => a - b)
        : [],
      completedObjectiveIds: saved.completedObjectiveIds
        ? Array.from(new Set(saved.completedObjectiveIds))
        : [],
      completedSideQuestIds: saved.completedSideQuestIds
        ? Array.from(new Set(saved.completedSideQuestIds))
        : [],
      claimedRewardIds: saved.claimedRewardIds ? Array.from(new Set(saved.claimedRewardIds)) : [],
      decisions: saved.decisions ? {...saved.decisions} : {},
      npcTrust: {...base.npcTrust, ...(saved.npcTrust ?? {})},
      completedDialogueIds: saved.completedDialogueIds
        ? Array.from(new Set(saved.completedDialogueIds))
        : [],
      discoveredDocumentIds: saved.discoveredDocumentIds
        ? Array.from(new Set(saved.discoveredDocumentIds))
        : [],
      triggeredEventIds: saved.triggeredEventIds ? Array.from(new Set(saved.triggeredEventIds)) : [],
      campUpgrades: saved.campUpgrades ? Array.from(new Set(saved.campUpgrades)) : [],
      narrativeJournal:
        saved.narrativeJournal && saved.narrativeJournal.length > 0
          ? saved.narrativeJournal.map((j) => ({...j}))
          : base.narrativeJournal,
    };
    this.logSeq = this.state.narrativeJournal.length + 1;
  }

  exportState(): CampaignSaveState {
    return {
      currentChapterId: this.state.currentChapterId,
      unlockedChapterIds: [...this.state.unlockedChapterIds],
      completedChapterIds: [...this.state.completedChapterIds],
      completedObjectiveIds: [...this.state.completedObjectiveIds],
      completedSideQuestIds: [...this.state.completedSideQuestIds],
      claimedRewardIds: [...this.state.claimedRewardIds],
      decisions: {...this.state.decisions},
      npcTrust: {...this.state.npcTrust},
      completedDialogueIds: [...this.state.completedDialogueIds],
      discoveredDocumentIds: [...this.state.discoveredDocumentIds],
      triggeredEventIds: [...this.state.triggeredEventIds],
      campUpgrades: [...this.state.campUpgrades],
      narrativeJournal: this.state.narrativeJournal.map((j) => ({...j})),
    };
  }

  private addLog(
    title: string,
    details: string,
    category: NarrativeLogEntry['category'],
    chapterId = this.state.currentChapterId,
  ): void {
    this.state.narrativeJournal.unshift({
      id: `nlog_${this.logSeq++}_${Date.now()}`,
      timestamp: Date.now(),
      chapterId,
      title,
      details,
      category,
    });
    if (this.state.narrativeJournal.length > 80) {
      this.state.narrativeJournal.length = 80;
    }
  }

  isChapterUnlocked(chapterId: number): boolean {
    return this.state.unlockedChapterIds.includes(chapterId);
  }

  isChapterCompleted(chapterId: number): boolean {
    return this.state.completedChapterIds.includes(chapterId);
  }

  evaluateObjective(obj: CampaignObjective, ctx: CampaignWorldContext): boolean {
    if (this.state.completedObjectiveIds.includes(obj.id)) return true;

    switch (obj.type) {
      case 'visit_biome':
        return ctx.discoveredBiomes.has(obj.target as LocationId);
      case 'interact':
        return ctx.completedInteractions.has(obj.target);
      case 'vet_mission_completed': {
        const m = ctx.vetMissions.find((x) => x.id === obj.target);
        return m?.status === 'concluida';
      }
      case 'vet_rescued_count':
        return ctx.rescuedCount >= (obj.requiredCount ?? 1);
      case 'vet_released_count':
        return ctx.releasedCount >= (obj.requiredCount ?? 1);
      case 'observe_species_count':
        return ctx.observedSpeciesCount >= (obj.requiredCount ?? 1);
      case 'discovered_biomes_count':
        return ctx.discoveredBiomes.size >= (obj.requiredCount ?? 1);
      case 'has_item':
        return ctx.inventory.hasItem(obj.target, obj.requiredCount ?? 1);
      case 'dialogue_done':
        return this.state.completedDialogueIds.includes(obj.target);
      case 'decision_made':
        return Boolean(this.state.decisions[obj.target]);
      case 'discover_doc':
        return this.state.discoveredDocumentIds.includes(obj.target);
    }
  }

  discoverDocumentById(docId: string): boolean {
    if (this.state.discoveredDocumentIds.includes(docId)) return false;
    const doc = getDocumentById(docId);
    if (!doc) return false;
    this.state.discoveredDocumentIds.push(docId);
    this.addLog(`Documento encontrado: ${doc.title}`, doc.summary, 'documento', doc.chapterId);
    return true;
  }

  discoverDocumentFromInteractable(interactableId: string): string | null {
    const doc = CAMPAIGN_DOCUMENTS.find((d) => d.interactableTriggerId === interactableId);
    if (!doc) return null;
    return this.discoverDocumentById(doc.id) ? doc.title : null;
  }

  completeDialogue(dialogueId: string): void {
    if (!this.state.completedDialogueIds.includes(dialogueId)) {
      this.state.completedDialogueIds.push(dialogueId);
    }
  }

  applyDialogueChoice(params: {
    dialogueId: string;
    decisionKey?: string;
    decisionValue?: string;
    npcId?: string;
    trustDelta?: number;
    xpBonus?: number;
    grantItemId?: string;
    grantItemQty?: number;
    grantDocId?: string;
    label?: string;
    inventory: InventorySystem;
  }): CampaignRewardResult {
    this.completeDialogue(params.dialogueId);

    const notes: string[] = [];
    if (params.decisionKey && params.decisionValue) {
      this.state.decisions[params.decisionKey] = params.decisionValue;
      this.addLog(
        'Decisão registrada',
        params.label ?? `${params.decisionKey}: ${params.decisionValue}`,
        'decisao',
      );
      notes.push('Decisão salva na campanha.');
    }

    if (params.npcId && params.trustDelta) {
      const id = params.npcId as NpcId;
      if (id in this.state.npcTrust) {
        this.state.npcTrust[id] = Math.max(0, Math.min(100, this.state.npcTrust[id] + params.trustDelta));
        notes.push(`Confiança +${params.trustDelta}.`);
      }
    }

    if (params.grantDocId) {
      if (this.discoverDocumentById(params.grantDocId)) {
        const doc = getDocumentById(params.grantDocId);
        notes.push(`Documento: ${doc?.title ?? params.grantDocId}.`);
      }
    }

    if (params.grantItemId && (params.grantItemQty ?? 1) > 0) {
      const qty = params.grantItemQty ?? 1;
      const def = getItemDef(params.grantItemId);
      const add = params.inventory.addItem(params.grantItemId, qty);
      if (add.ok) {
        notes.push(`Recebeu ${qty}× ${def?.name ?? params.grantItemId}.`);
      } else {
        notes.push(`Mochila cheia para ${def?.name ?? params.grantItemId} (disponível no Estoque Vet.).`);
      }
    }

    const xpEarned = params.xpBonus ?? 0;
    if (xpEarned > 0) notes.push(`+${xpEarned} XP.`);

    return {
      ok: true,
      title: 'Escolha registrada',
      message: notes.join(' ') || 'A conversa foi registrada no diário da campanha.',
      xpEarned,
    };
  }

  /** Evaluates active unlocked chapters, marks objectives, unlocks next chapter sequentially */
  syncProgress(ctx: CampaignWorldContext): CampaignSyncResult {
    const result: CampaignSyncResult = {
      xpEarned: 0,
      unlockedChapterIds: [],
      completedChapterIds: [],
      discoveredDocIds: [],
      notifications: [],
    };

    // Keep evaluating sequentially in case player already satisfied multiple chapters
    for (let pass = 0; pass < 3; pass++) {
      let progressed = false;
      for (const ch of CHAPTER_REGISTRY) {
        if (!this.isChapterUnlocked(ch.id)) continue;

        // Track secondary objectives cleanly
        for (const sec of ch.secondaryObjectives) {
          if (
            !this.state.completedObjectiveIds.includes(sec.id) &&
            this.evaluateObjective(sec, ctx)
          ) {
            this.state.completedObjectiveIds.push(sec.id);
          }
        }

        // Check main objective
        const mainDone = this.evaluateObjective(ch.mainObjective, ctx);
        if (mainDone && !this.state.completedObjectiveIds.includes(ch.mainObjective.id)) {
          this.state.completedObjectiveIds.push(ch.mainObjective.id);
        }

        if (mainDone && !this.isChapterCompleted(ch.id)) {
          this.state.completedChapterIds.push(ch.id);
          this.state.completedChapterIds.sort((a, b) => a - b);
          result.completedChapterIds.push(ch.id);

          if (!this.state.triggeredEventIds.includes(ch.eventId)) {
            this.state.triggeredEventIds.push(ch.eventId);
          }

          // Grant chapter rewards once
          const rewardKey = `chapter_reward_${ch.id}`;
          if (!this.state.claimedRewardIds.includes(rewardKey)) {
            this.state.claimedRewardIds.push(rewardKey);
            result.xpEarned += ch.rewards.xp;

            if (ch.rewards.documentId && this.discoverDocumentById(ch.rewards.documentId)) {
              result.discoveredDocIds.push(ch.rewards.documentId);
            }
            if (
              ch.rewards.campUpgradeId &&
              !this.state.campUpgrades.includes(ch.rewards.campUpgradeId)
            ) {
              this.state.campUpgrades.push(ch.rewards.campUpgradeId);
            }
            if (ch.rewards.items) {
              for (const item of ch.rewards.items) {
                const add = ctx.inventory.addItem(item.itemId, item.quantity);
                if (!add.ok) {
                  const def = getItemDef(item.itemId);
                  result.notifications.push({
                    title: 'Mochila cheia',
                    message: `${def?.name ?? item.itemId} ficou disponível no Estoque do Acampamento.`,
                  });
                }
              }
            }
          }

          this.addLog(
            `${ch.code} concluído: ${ch.title}`,
            `${ch.eventSummary} (+${ch.rewards.xp} XP).`,
            'capitulo',
            ch.id,
          );

          // Unlock next chapter strictly sequentially
          if (ch.nextChapterId && !this.state.unlockedChapterIds.includes(ch.nextChapterId)) {
            const nextCh = getChapterById(ch.nextChapterId);
            this.state.unlockedChapterIds.push(nextCh.id);
            this.state.unlockedChapterIds.sort((a, b) => a - b);
            this.state.currentChapterId = nextCh.id;
            result.unlockedChapterIds.push(nextCh.id);
            result.notifications.push({
              title: `${nextCh.code} desbloqueado`,
              message: `${nextCh.title} — ${nextCh.mainObjective.label}`,
            });
            this.addLog(
              `Novo capítulo: ${nextCh.code} — ${nextCh.title}`,
              nextCh.intro,
              'capitulo',
              nextCh.id,
            );
            progressed = true;
          } else if (ch.id === 15) {
            result.notifications.push({
              title: 'Campanha concluída!',
              message: 'Você finalizou os 15 capítulos de Amazônia — Guardiões da Vida!',
            });
          }
        }
      }
      if (!progressed) break;
    }

    return result;
  }

  claimSideQuest(questId: string, ctx: CampaignWorldContext): CampaignRewardResult {
    const quest = getSideQuestById(questId);
    if (!quest) {
      return {ok: false, title: 'Missão inválida', message: 'Missão secundária não encontrada.', xpEarned: 0};
    }
    if (this.state.completedSideQuestIds.includes(quest.id)) {
      return {ok: false, title: 'Já concluída', message: 'Recompensa já recebida.', xpEarned: 0};
    }
    const allDone = quest.objectives.every((obj) => this.evaluateObjective(obj, ctx));
    if (!allDone) {
      return {
        ok: false,
        title: 'Objetivos pendentes',
        message: 'Conclua todos os objetivos desta missão antes de resgatar a recompensa.',
        xpEarned: 0,
      };
    }

    this.state.completedSideQuestIds.push(quest.id);
    this.state.claimedRewardIds.push(`side_${quest.id}`);
    this.state.npcTrust[quest.npcId] = Math.min(100, (this.state.npcTrust[quest.npcId] ?? 50) + 8);

    const overflowNotes: string[] = [];
    if (quest.reward.items) {
      for (const item of quest.reward.items) {
        const add = ctx.inventory.addItem(item.itemId, item.quantity);
        if (!add.ok) {
          const def = getItemDef(item.itemId);
          overflowNotes.push(`${def?.name ?? item.itemId} (retire no Estoque Vet.)`);
        }
      }
    }
    if (
      quest.reward.campUpgradeId &&
      !this.state.campUpgrades.includes(quest.reward.campUpgradeId)
    ) {
      this.state.campUpgrades.push(quest.reward.campUpgradeId);
    }

    this.addLog(
      `Missão secundária: ${quest.title}`,
      `${quest.biodiversityFact} (+${quest.reward.xp} XP).`,
      'missao',
    );

    const extra =
      overflowNotes.length > 0 ? ` Atenção (mochila cheia): ${overflowNotes.join(', ')}.` : '';
    return {
      ok: true,
      title: `Concluída: ${quest.title}`,
      message: `Recompensa recebida (+${quest.reward.xp} XP). ${quest.biodiversityFact}${extra}`,
      xpEarned: quest.reward.xp,
    };
  }

  getHudSummary(ctx: CampaignWorldContext): CampaignHudSummary {
    const current = getChapterById(this.state.currentChapterId);
    const activeMainDone = this.evaluateObjective(current.mainObjective, ctx);
    const pct = Math.round((this.state.completedChapterIds.length / CHAPTER_REGISTRY.length) * 100);
    return {
      ...this.exportState(),
      currentChapterTitle: current.title,
      currentChapterCode: current.code,
      activeMainObjectiveLabel: current.mainObjective.label,
      activeMainObjectiveDone: activeMainDone,
      progressPercent: pct,
    };
  }

  getSideQuestStatus(questId: string, ctx: CampaignWorldContext): {
    completed: boolean;
    readyToClaim: boolean;
    objectivesDone: boolean[];
  } {
    const quest = getSideQuestById(questId);
    if (!quest) return {completed: false, readyToClaim: false, objectivesDone: []};
    const objectivesDone = quest.objectives.map((o) => this.evaluateObjective(o, ctx));
    const completed = this.state.completedSideQuestIds.includes(quest.id);
    const readyToClaim = !completed && objectivesDone.every(Boolean);
    return {completed, readyToClaim, objectivesDone};
  }
}

export {SIDE_QUESTS};
