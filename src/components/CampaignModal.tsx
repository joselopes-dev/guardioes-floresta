import {useEffect, useState} from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  FileText,
  Flame,
  Lock,
  MapPin,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Users,
  Waves,
  X,
} from 'lucide-react';
import {CAMPAIGN_DOCUMENTS, SIDE_QUESTS} from '../game/data/campaignDocs';
import {CHAPTER_REGISTRY, getChapterById} from '../game/data/chapters';
import {getVeterinarianProfile} from '../game/data/characters';
import {HAZARD_SIDE_MISSIONS} from '../game/data/hazards';
import {NPC_LIST, getNpcProfile} from '../game/data/npcs';
import type {CampaignObjective, HudSnapshot, LocationId} from '../game/engine/types';
import {LOCATION_CATALOG} from '../game/world/zoneRegistry';

export type CampaignModalTab = 'current' | 'chapters' | 'side' | 'hazards' | 'characters' | 'docs';

interface CampaignModalProps {
  open: boolean;
  defaultTab: CampaignModalTab;
  hud: HudSnapshot;
  onClose: () => void;
  onTriggerDialogue: (dialogueId: string) => void;
  onClaimSideQuest: (questId: string) => void;
  onClaimHazardMission?: (missionId: string) => void;
  onOpenVetJournal: () => void;
  onOpenGuide?: () => void;
  onOpenFinale?: (mode: 'cinematic' | 'epilogue' | 'credits') => void;
}

function isObjSatisfiedLocally(obj: CampaignObjective, hud: HudSnapshot): boolean {
  if (hud.campaign.completedObjectiveIds.includes(obj.id)) return true;
  switch (obj.type) {
    case 'visit_biome':
      return hud.discoveredLocationIds.includes(obj.target as LocationId);
    case 'interact':
      return hud.completedInteractions.includes(obj.target);
    case 'vet_mission_completed':
      return hud.vetMissions.find((m) => m.id === obj.target)?.status === 'concluida';
    case 'vet_rescued_count':
      return hud.rescuedCount >= (obj.requiredCount ?? 1);
    case 'vet_released_count':
      return hud.releasedCount >= (obj.requiredCount ?? 1);
    case 'observe_species_count':
      return hud.observedSpeciesCount >= (obj.requiredCount ?? 1);
    case 'discovered_biomes_count':
      return hud.discoveredCount >= (obj.requiredCount ?? 1);
    case 'has_item':
      return (
        hud.inventory
          .filter((s) => s.itemId === obj.target)
          .reduce((acc, s) => acc + s.quantity, 0) >= (obj.requiredCount ?? 1)
      );
    case 'dialogue_done':
      return hud.campaign.completedDialogueIds.includes(obj.target);
    case 'decision_made':
      return Boolean(hud.campaign.decisions[obj.target]);
    case 'discover_doc':
      return hud.campaign.discoveredDocumentIds.includes(obj.target);
  }
}

export function CampaignModal({
  open,
  defaultTab,
  hud,
  onClose,
  onTriggerDialogue,
  onClaimSideQuest,
  onClaimHazardMission,
  onOpenVetJournal,
  onOpenGuide,
  onOpenFinale,
}: CampaignModalProps) {
  const [tab, setTab] = useState<CampaignModalTab>(defaultTab);
  const [openDocId, setOpenDocId] = useState<string | null>(null);

  useEffect(() => {
    if (open) setTab(defaultTab);
  }, [open, defaultTab]);

  if (!open) return null;

  const currentChapter = getChapterById(hud.campaign.currentChapterId);
  const vetProfile = getVeterinarianProfile(hud.veterinarianId);
  const openDoc = openDocId
    ? CAMPAIGN_DOCUMENTS.find((d) => d.id === openDocId) ?? null
    : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 safe-area-inset"
      role="dialog"
      aria-modal="true"
      aria-label="Diário de Campanha e Capítulos"
    >
      <div className="hud-panel flex flex-col w-full max-w-4xl max-h-[90dvh] rounded-2xl border-[#d9b25f]/35 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#0b2016]/85">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d9b25f]/40 bg-[#d9b25f]/15 text-[#f0cf80] shrink-0">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#f3f2ea] truncate">
                Crônica da Expedição — {hud.campaign.currentChapterCode}
              </h2>
              <p className="text-[11px] sm:text-xs text-[#aeb9ad] truncate">
                Progresso{' '}
                <span className="font-mono-tabular text-[#e6c87a] font-semibold">
                  {hud.campaign.completedChapterIds.length}/15
                </span>{' '}
                capítulos ({hud.campaign.progressPercent}%) · Biomas{' '}
                <span className="font-mono-tabular text-[#f3f2ea] font-semibold">
                  {hud.discoveredCount}/{hud.totalLocations}
                </span>{' '}
                · Docs{' '}
                <span className="font-mono-tabular text-[#7ed6a5] font-semibold">
                  {hud.campaign.discoveredDocumentIds.length}/{CAMPAIGN_DOCUMENTS.length}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                title="Abrir Guia de Campo"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9b25f]/35 bg-[#d9b25f]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#f0cf80] hover:border-[#d9b25f]/70 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Guia</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenVetJournal}
              title="Abrir Central Veterinária (V)"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-[#b7ebd0] hover:border-[#7ed6a5]/50 cursor-pointer"
            >
              <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Central Vet.</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar diário de campanha"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#c5cec4] hover:border-[#d9b25f]/50 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-3 sm:px-5 pt-2.5 border-b border-white/10 bg-[#081911]/65 overflow-x-auto">
          {(
            [
              {id: 'current', label: 'Capítulo Atual', icon: Compass},
              {id: 'chapters', label: '15 Capítulos', icon: BookOpen},
              {id: 'side', label: 'Missões Sec.', icon: Award},
              {id: 'hazards', label: 'Perigos', icon: ShieldAlert},
              {id: 'characters', label: 'Personagens', icon: Users},
              {id: 'docs', label: 'Documentos', icon: FileText},
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-t-lg border-b-2 transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#d9b25f] text-[#f0cf80] bg-white/5'
                    : 'border-transparent text-[#b0bbb0] hover:text-[#f3f2ea]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* TAB 1: CAPÍTULO ATUAL */}
          {tab === 'current' && (
            <div className="space-y-4">
              {hud.campaign.completedChapterIds.includes(15) && onOpenFinale && (
                <div className="rounded-xl border border-[#d9b25f]/55 bg-gradient-to-r from-[#183d29]/85 to-[#2b2410]/85 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#f0cf80]">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Campanha Concluída</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#eef2ea]">
                      Você concluiu os 15 capítulos. Reveja o encerramento cinematográfico, seu
                      resumo ou os créditos a qualquer momento.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenFinale('cinematic');
                      }}
                      className="rounded-lg bg-[#d9b25f] px-3.5 py-2 text-xs font-bold text-[#102016] hover:bg-[#e5c372] cursor-pointer"
                    >
                      Rever Final
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenFinale('credits');
                      }}
                      className="rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold text-[#f3f2ea] hover:border-[#d9b25f]/60 cursor-pointer"
                    >
                      Créditos
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#d9b25f]/35 bg-black/30 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#d9b25f]">
                      {currentChapter.code} · {currentChapter.biome}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#f3f2ea]">
                      {currentChapter.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onTriggerDialogue(currentChapter.dialogueId);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#d9b25f] px-3 py-1.5 text-xs font-semibold text-[#102016] hover:bg-[#e5c372] cursor-pointer shrink-0"
                  >
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ouvir cena / diálogo</span>
                  </button>
                </div>

                <p className="text-sm text-[#dce3da] leading-relaxed">{currentChapter.intro}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                  <div className="rounded-lg bg-white/5 border border-white/10 p-2.5">
                    <div className="text-[#aeb9ad] uppercase tracking-wide text-[10px]">
                      Desafio ambiental
                    </div>
                    <div className="mt-0.5 text-[#f0c58d]">{currentChapter.environmentalChallenge}</div>
                  </div>
                  <div className="rounded-lg bg-white/5 border border-white/10 p-2.5">
                    <div className="text-[#aeb9ad] uppercase tracking-wide text-[10px]">
                      Recompensa principal
                    </div>
                    <div className="mt-0.5 text-[#e6c87a]">
                      +{currentChapter.rewards.xp} XP
                      {currentChapter.rewards.campUpgradeLabel
                        ? ` · ${currentChapter.rewards.campUpgradeLabel}`
                        : ''}
                    </div>
                  </div>
                </div>
              </div>

              {/* Objectives */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#e6c87a]">
                  Objetivos do Capítulo
                </h4>
                {[currentChapter.mainObjective, ...currentChapter.secondaryObjectives].map(
                  (obj, idx) => {
                    const done = isObjSatisfiedLocally(obj, hud);
                    return (
                      <div
                        key={obj.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm ${
                          done
                            ? 'border-[#5fb882]/40 bg-[#123322]/55 text-[#ccecd9]'
                            : 'border-white/10 bg-black/25 text-[#eef1ec]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {done ? (
                            <CheckCircle2
                              className="w-4 h-4 text-[#7ed6a5] shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Compass
                              className="w-4 h-4 text-[#d9b25f] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">{obj.label}</span>
                        </div>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#aeb9ad] shrink-0">
                          {idx === 0 ? 'Principal' : 'Opcional'}
                        </span>
                      </div>
                    );
                  },
                )}
              </div>

              {/* Involved NPCs */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#aeb9ad] mb-2">
                  Personagens neste capítulo
                </h4>
                <div className="flex flex-wrap gap-2">
                  {currentChapter.characterIds.map((id) => {
                    const npc = getNpcProfile(id);
                    return (
                      <div
                        key={id}
                        className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-2.5 py-1.5"
                      >
                        <img
                          src={npc.portrait}
                          alt={npc.name}
                          referrerPolicy="no-referrer"
                          className="h-7 w-7 rounded-md object-cover object-top"
                        />
                        <div className="leading-tight">
                          <div className="text-xs font-semibold text-[#f3f2ea]">{npc.name}</div>
                          <div className="text-[10px] text-[#aeb9ad]">
                            Confiança:{' '}
                            <span className="font-mono-tabular text-[#e6c87a]">
                              {hud.campaign.npcTrust[id] ?? npc.initialTrust}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 15 CAPÍTULOS */}
          {tab === 'chapters' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CHAPTER_REGISTRY.map((ch) => {
                const unlocked = hud.campaign.unlockedChapterIds.includes(ch.id);
                const completed = hud.campaign.completedChapterIds.includes(ch.id);
                const isCurrent = hud.campaign.currentChapterId === ch.id;
                return (
                  <div
                    key={ch.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2 ${
                      completed
                        ? 'border-[#5fb882]/40 bg-[#123322]/45'
                        : isCurrent
                          ? 'border-[#d9b25f]/65 bg-[#d9b25f]/10'
                          : unlocked
                            ? 'border-white/15 bg-black/25'
                            : 'border-white/10 bg-black/20 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#d9b25f]">
                          {ch.code}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide">
                          {completed ? (
                            <span className="text-[#7ed6a5]">Concluído</span>
                          ) : isCurrent ? (
                            <span className="text-[#f0cf80]">Atual</span>
                          ) : unlocked ? (
                            <span className="text-[#d7dfd6]">Disponível</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#9aa59a]">
                              <Lock className="w-3 h-3" aria-hidden="true" />
                              Requer CAP-{String(ch.unlockRequiresChapterId ?? 1).padStart(2, '0')}
                            </span>
                          )}
                        </span>
                      </div>
                      <h3 className="mt-0.5 text-sm font-semibold text-[#f3f2ea]">{ch.title}</h3>
                      <p className="mt-1 text-xs text-[#bdc8bc] leading-relaxed">{ch.summary}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-[#aeb9ad]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#d9b25f] shrink-0" aria-hidden="true" />
                        {LOCATION_CATALOG[ch.locationId]?.name ?? ch.biome}
                      </span>
                      <span className="font-mono-tabular text-[#e6c87a] shrink-0">
                        +{ch.rewards.xp} XP
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: MISSÕES SECUNDÁRIAS */}
          {tab === 'side' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SIDE_QUESTS.map((sq) => {
                const completed = hud.campaign.completedSideQuestIds.includes(sq.id);
                const objDoneList = sq.objectives.map((o) => isObjSatisfiedLocally(o, hud));
                const ready = !completed && objDoneList.every(Boolean);
                const npc = getNpcProfile(sq.npcId);
                return (
                  <div
                    key={sq.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      completed
                        ? 'border-[#5fb882]/40 bg-[#123322]/45'
                        : ready
                          ? 'border-[#d9b25f]/65 bg-[#d9b25f]/10'
                          : 'border-white/10 bg-black/25'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#f3f2ea]">{sq.title}</h3>
                        <span className="font-mono-tabular text-[11px] text-[#e6c87a] shrink-0">
                          +{sq.reward.xp} XP
                        </span>
                      </div>
                      <p className="text-xs text-[#bdc8bc] leading-relaxed">{sq.description}</p>
                      <div className="space-y-1 pt-1">
                        {sq.objectives.map((obj, idx) => (
                          <div
                            key={obj.id}
                            className={`flex items-center gap-1.5 text-[11px] ${
                              objDoneList[idx] ? 'text-[#7ed6a5]' : 'text-[#cbd5ca]'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{obj.label}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] italic text-[#9fb2a3] pt-1">
                        “{sq.biodiversityFact}” — {npc.name}
                      </p>
                    </div>
                    <div className="flex items-center justify-end pt-2 border-t border-white/10">
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onClaimSideQuest(sq.id)}
                        className="rounded-lg bg-[#d9b25f] px-3 py-1 text-xs font-semibold text-[#102016] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {completed ? 'Concluída' : ready ? 'Resgatar recompensa' : 'Em andamento'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: PERIGOS AMBIENTAIS */}
          {tab === 'hazards' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-[#e06a46]/35 bg-[#2a150f]/55 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#f0a88b]">
                    <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Incêndios</span>
                  </div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-[#f7e7e1]">
                    {hud.hazards.activeFiresCount}
                  </div>
                  <div className="text-[11px] text-[#cba394]">focos ativos</div>
                </div>

                <div className="rounded-xl border border-[#4ab2cf]/35 bg-[#0e2228]/55 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#8ad8ec]">
                    <Waves className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Nível da Água</span>
                  </div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-[#e6f7fb]">
                    {Math.round(hud.hazards.flood.level * 100)}%
                  </div>
                  <div className="text-[11px] text-[#9ecad6] capitalize">
                    {hud.hazards.flood.stage.replace('_', ' ')}
                  </div>
                </div>

                <div className="rounded-xl border border-[#d99546]/35 bg-[#261b0e]/55 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#f2c98a]">
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Armadilhas</span>
                  </div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-[#f7eee0]">
                    {hud.hazards.trapsDisarmedCount}/{hud.hazards.trapsTotalCount}
                  </div>
                  <div className="text-[11px] text-[#cdb694]">desarmadas</div>
                </div>

                <div className="rounded-xl border border-[#7ed6a5]/35 bg-[#10261a]/55 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#9ce5bc]">
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Evidências</span>
                  </div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-[#e6f7ee]">
                    {hud.hazards.evidencesCount}/{hud.hazards.evidencesTotalCount}
                  </div>
                  <div className="text-[11px] text-[#a3cfb6]">registradas</div>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs text-[#cfd8ce] flex flex-wrap items-center justify-between gap-2">
                <span>
                  O <strong>Acampamento Veterinário</strong> permanece seco e protegido contra fogo,
                  caçadores e enchentes em qualquer nível climático.
                </span>
                <span className="text-[11px] text-[#e6c87a] font-medium">
                  Atalho furtivo: tecla C ou botão de olho no mobile
                </span>
              </div>

              {hud.hazards.activeAlerts.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[#f0cf80]">
                    Alertas Recentes
                  </h4>
                  {hud.hazards.activeAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs"
                    >
                      <AlertTriangle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          alert.severity === 'danger'
                            ? 'text-[#f07651]'
                            : alert.severity === 'warning'
                              ? 'text-[#f0ad56]'
                              : alert.severity === 'resolved'
                                ? 'text-[#7ed6a5]'
                                : 'text-[#e6c87a]'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-[#f3f2ea]">{alert.title}</div>
                        <p className="text-[11px] text-[#bdc8bc] leading-relaxed">
                          {alert.message}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#e6c87a] mb-2">
                  Missões Opcionais de Contenção Ambiental ({hud.hazards.claimedMissionIds.length}/
                  {HAZARD_SIDE_MISSIONS.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {HAZARD_SIDE_MISSIONS.map((hm) => {
                    const completed = hud.hazards.completedMissionIds.includes(hm.id);
                    const claimed = hud.hazards.claimedMissionIds.includes(hm.id);
                    const ready = completed && !claimed;
                    return (
                      <div
                        key={hm.id}
                        className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                          claimed
                            ? 'border-[#5fb882]/40 bg-[#123322]/45'
                            : ready
                              ? 'border-[#d9b25f]/65 bg-[#d9b25f]/10'
                              : 'border-white/10 bg-black/25'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <h5 className="text-sm font-semibold text-[#f3f2ea]">{hm.title}</h5>
                            <span className="font-mono-tabular text-[11px] text-[#e6c87a] shrink-0">
                              +{hm.rewardXp} XP
                            </span>
                          </div>
                          <p className="text-xs text-[#bdc8bc] leading-relaxed">{hm.description}</p>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#d5dfd4]">
                            <CheckCircle2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                completed ? 'text-[#7ed6a5]' : 'text-[#7e8a80]'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{hm.objectiveLabel}</span>
                          </div>
                          <p className="text-[11px] italic text-[#9fb2a3]">{hm.hint}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-white/10">
                          <span className="text-[10px] uppercase tracking-wide text-[#aeb9ad]">
                            {LOCATION_CATALOG[hm.locationId]?.name ?? hm.locationId}
                          </span>
                          <button
                            type="button"
                            disabled={!ready}
                            onClick={() => onClaimHazardMission?.(hm.id)}
                            className="rounded-lg bg-[#d9b25f] px-3 py-1 text-xs font-semibold text-[#102016] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                          >
                            {claimed
                              ? 'Resgatada'
                              : ready
                                ? 'Resgatar recompensa'
                                : 'Em andamento'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: PERSONAGENS */}
          {tab === 'characters' && (
            <div className="space-y-3">
              {/* Protagonist Highlight */}
              <div className="rounded-xl border border-[#d9b25f]/40 bg-[#d9b25f]/10 p-3.5 flex items-center gap-3.5">
                <img
                  src={vetProfile.portrait}
                  alt={vetProfile.name}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-xl object-cover object-top border border-[#d9b25f]/50 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#e6c87a]">
                    Protagonista da Campanha
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#f3f2ea]">
                    {vetProfile.name} — {vetProfile.roleLabel}
                  </h3>
                  <p className="text-xs text-[#d5ddd3]">{vetProfile.bio}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {NPC_LIST.map((npc) => {
                  const trust = hud.campaign.npcTrust[npc.id] ?? npc.initialTrust;
                  return (
                    <div
                      key={npc.id}
                      className="rounded-xl border border-white/10 bg-black/25 p-3.5 flex gap-3"
                    >
                      <img
                        src={npc.portrait}
                        alt={npc.name}
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 rounded-xl object-cover object-top border border-white/15 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div>
                          <h4 className="text-sm font-semibold text-[#f3f2ea]">{npc.name}</h4>
                          <p className="text-[11px] text-[#e6c87a]">
                            {npc.role} · {npc.origin}
                          </p>
                        </div>
                        <p className="text-xs text-[#bdc8bc] leading-relaxed">{npc.backstory}</p>
                        <div className="pt-1">
                          <div className="flex items-center justify-between text-[10px] mb-1">
                            <span className="text-[#aeb9ad]">Relação com a equipe</span>
                            <span className="font-mono-tabular text-[#f3f2ea]">{trust}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-black/45 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#5fb882]"
                              style={{width: `${trust}%`}}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: DOCUMENTOS & DIÁRIO NARRATIVO */}
          {tab === 'docs' && (
            <div className="space-y-4">
              {openDoc && (
                <div className="rounded-xl border border-[#d9b25f]/45 bg-[#0e261a] p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[#e6c87a]">
                        {openDoc.category} · {openDoc.author}
                      </div>
                      <h4 className="font-display text-base font-semibold text-[#f3f2ea]">
                        {openDoc.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenDocId(null)}
                      className="text-xs text-[#aeb9ad] hover:text-white cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                  <p className="text-sm text-[#e0e6de] leading-relaxed">{openDoc.content}</p>
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#e6c87a] mb-2">
                  Documentos da Expedição ({hud.campaign.discoveredDocumentIds.length}/
                  {CAMPAIGN_DOCUMENTS.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CAMPAIGN_DOCUMENTS.map((doc) => {
                    const found = hud.campaign.discoveredDocumentIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        disabled={!found}
                        onClick={() => setOpenDocId(doc.id)}
                        className={`text-left rounded-xl border p-3 transition ${
                          found
                            ? 'border-white/15 bg-black/25 hover:border-[#d9b25f]/50 cursor-pointer'
                            : 'border-white/10 bg-black/15 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#f3f2ea] truncate">
                            {found ? doc.title : 'Documento não descoberto'}
                          </span>
                          <span className="text-[10px] font-mono-tabular text-[#d9b25f] shrink-0">
                            CAP-{String(doc.chapterId).padStart(2, '0')}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#aeb9ad] line-clamp-2">
                          {found
                            ? doc.summary
                            : `Explore ${LOCATION_CATALOG[doc.locationId]?.name ?? doc.locationId}.`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#aeb9ad] mb-2">
                  Linha do Tempo Narrativa (separada do diário clínico veterinário)
                </h4>
                <div className="space-y-2">
                  {hud.campaign.narrativeJournal.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-lg border border-white/10 bg-black/25 px-3 py-2 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f3f2ea]">{entry.title}</div>
                        <p className="text-[11px] text-[#c0cabf] leading-relaxed">
                          {entry.details}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-[10px] text-[#d9b25f] shrink-0">
                        CAP-{String(entry.chapterId).padStart(2, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
