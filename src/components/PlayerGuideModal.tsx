import {useEffect, useState} from 'react';
import {
  BookOpen,
  Compass,
  HeartPulse,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  Stethoscope,
  X,
} from 'lucide-react';
import {ANIMAL_CATALOG, type SpeciesId} from '../game/data/animals';
import {CHAPTER_REGISTRY} from '../game/data/chapters';
import {getItemDef} from '../game/data/items';
import {
  CAMP_SUPPLY_STOCK,
  INITIAL_RESCUE_MISSIONS,
  VETERINARY_PROCEDURES,
} from '../game/data/rescueMissions';
import {
  CAMP_SUPPLY_DEPOT_COORD,
  INTERACTABLE_COORDS,
  RESCUE_ANIMAL_COORDS,
} from '../game/data/worldMarkers';
import type {HudSnapshot} from '../game/engine/types';
import type {InjuryType} from '../game/systems/wildlife/animalHealth';
import {LOCATION_CATALOG} from '../game/world/zoneRegistry';

export type GuideTab = 'howto' | 'chapters' | 'items' | 'rescues';

interface PlayerGuideModalProps {
  open: boolean;
  defaultTab?: GuideTab;
  hud: HudSnapshot;
  onClose: () => void;
  onOpenVetSupply?: () => void;
}

const MISSION_INJURY_MAP: Record<string, InjuryType[]> = {
  mission_capy_river_2: ['ferimento_pata'],
  mission_jaguar_cub_deep: ['separado_grupo'],
  mission_sloth_igapo_1: ['exaustao'],
  mission_tapir_fire_1: ['inalacao_fumaca', 'desidratacao'],
  mission_cub_fire_1: ['queimadura', 'separado_grupo'],
  mission_macaw_fire_1: ['inalacao_fumaca'],
  mission_monkey_fire_1: ['aprisionamento'],
};

export function PlayerGuideModal({
  open,
  defaultTab = 'howto',
  hud,
  onClose,
  onOpenVetSupply,
}: PlayerGuideModalProps) {
  const [tab, setTab] = useState<GuideTab>(defaultTab);

  useEffect(() => {
    if (open) setTab(defaultTab);
  }, [open, defaultTab]);

  if (!open) return null;

  const unlockedSet = new Set(hud.campaign.unlockedChapterIds);
  const completedSet = new Set(hud.campaign.completedChapterIds);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guia de Campo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-2.5 sm:p-5 backdrop-blur-sm safe-area-inset"
      onClick={onClose}
    >
      <div
        className="hud-panel flex flex-col w-full max-w-4xl max-h-[90dvh] rounded-2xl border-[#d9b25f]/40 bg-[#081b12]/96 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 sm:px-5 py-3 bg-[#0c2419]/92 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d9b25f]/40 bg-[#d9b25f]/15 text-[#f0cf80]">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#f3f2ea] truncate">
                Guia de Campo
              </h2>
              <p className="text-[11px] text-[#aeb9ad] truncate">
                Orientações sem spoilers · Progresso: {hud.campaign.completedChapterIds.length}/15
                capítulos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia de campo"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#e2e8e0] hover:border-[#d9b25f]/60 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-white/10 bg-[#07160f]/80 px-3 sm:px-5 pt-2 overflow-x-auto shrink-0">
          {(
            [
              {id: 'howto', label: 'Como Jogar', icon: Compass},
              {id: 'chapters', label: 'Capítulos (15)', icon: BookOpen},
              {id: 'items', label: 'Medicamentos', icon: Package},
              {id: 'rescues', label: 'Resgates (7)', icon: Stethoscope},
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-t-lg border-b-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'border-[#d9b25f] bg-white/5 text-[#f0cf80]'
                    : 'border-transparent text-[#b0bbb0] hover:text-[#f3f2ea]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* TAB 1: COMO JOGAR */}
          {tab === 'howto' && (
            <div className="space-y-3 text-xs sm:text-sm text-[#d4ddd3]">
              <div className="rounded-xl border border-[#d9b25f]/35 bg-[#d9b25f]/10 p-3.5 space-y-1.5">
                <h3 className="font-semibold text-[#ffe588] flex items-center gap-1.5">
                  <Package className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Onde pegar gazes, ataduras, antisséptico e equipamentos?
                </h3>
                <p className="leading-relaxed">
                  Vá até a <strong>Área de Armazenamento</strong> no Acampamento Veterinário{' '}
                  <span className="font-mono-tabular text-[#f3e6be]">
                    ({CAMP_SUPPLY_DEPOT_COORD.x}, {CAMP_SUPPLY_DEPOT_COORD.y})
                  </span>{' '}
                  e aperte <strong>E</strong> (ou botão de ação). Isso abre diretamente o{' '}
                  <strong>Estoque de Suprimentos</strong>. Você também pode abrir em qualquer ponto
                  da base pela tecla <strong>V → Centro Vet.</strong>
                </p>
                {onOpenVetSupply && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVetSupply();
                    }}
                    className="mt-1.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#d9b25f] px-3 py-1.5 text-xs font-bold text-[#102016] hover:bg-[#e5c372] cursor-pointer"
                  >
                    <Package className="h-3.5 w-3.5" aria-hidden="true" />
                    Abrir Estoque de Suprimentos
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1.5">
                  <h4 className="font-semibold text-[#f3f2ea] flex items-center gap-1.5">
                    <Compass className="h-4 w-4 text-[#d9b25f]" aria-hidden="true" />
                    Controles e Navegação
                  </h4>
                  <ul className="space-y-1 text-xs text-[#c5cec4] leading-relaxed list-disc list-inside">
                    <li>
                      <strong>PC:</strong> WASD / Setas movem · Shift corre · <strong>E</strong>{' '}
                      interage · <strong>C</strong> agachar/furtivo · <strong>I</strong> Mochila ·{' '}
                      <strong>V</strong> Central Vet. · <strong>J</strong> Campanha ·{' '}
                      <strong>ESC</strong> Pausa.
                    </li>
                    <li>
                      <strong>Celular:</strong> Joystick à esquerda, botões de Ação/Furtivo/Mochila
                      à direita. Toque em <strong>MAPA</strong> para ver ou ocultar o mapa (fica
                      oculto por padrão no modo horizontal).
                    </li>
                    <li>
                      <strong>Marcadores no Mapa:</strong> Anel dourado = Objetivo atual · Ponto
                      vermelho/âmbar = Animal pendente de resgate · Cruz verde = Estoque Vet.
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1.5">
                  <h4 className="font-semibold text-[#f3f2ea] flex items-center gap-1.5">
                    <HeartPulse className="h-4 w-4 text-[#7ed6a5]" aria-hidden="true" />
                    Sobrevivência e Mochila
                  </h4>
                  <ul className="space-y-1 text-xs text-[#c5cec4] leading-relaxed list-disc list-inside">
                    <li>
                      Colete água no Rio, Lagoa ou Cachoeira (ou no reservatório do acampamento).
                      Água de rio/lagoa precisa ser <strong>filtrada</strong> ou{' '}
                      <strong>fervida na fogueira</strong> antes de beber.
                    </li>
                    <li>
                      Frutas amazônicas e castanhas-do-Pará podem ser comidas ou preparadas na
                      fogueira protegida (<strong>1385, 1110</strong>) para refeição quente.
                    </li>
                    <li>
                      Se a mochila encher, use o botão <strong>−1</strong> na Mochila ou devolva
                      equipamentos pesados no <strong>Estoque de Suprimentos</strong>.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1.5">
                <h4 className="font-semibold text-[#f3f2ea] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#7ed6a5]" aria-hidden="true" />
                  Cuidados, Transporte e Soltura (Passo a Passo)
                </h4>
                <p className="text-xs text-[#c5cec4] leading-relaxed">
                  1) Localize o animal (ponto vermelho/âmbar no mapa) e aperte <strong>E</strong>{' '}
                  para observar. 2) Abra a <strong>Central Vet. (V) → Ficha Clínica</strong> e
                  clique em <strong>Examinar</strong>. 3) Execute os procedimentos indicados usando
                  os itens da mochila. 4) Se exigir recuperação no acampamento, selecione{' '}
                  <strong>Caixa de Transporte</strong> (pequenos/médios) ou{' '}
                  <strong>Maca Veterinária</strong> (grandes, como anta) e leve à base. 5) Clique em{' '}
                  <strong>Entregar no Acampamento</strong> e aguarde a recuperação chegar a 100%. 6)
                  Clique em <strong>Soltar no habitat</strong> em local seguro (fora da Zona de
                  Incêndio).
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: CAPÍTULOS (15) — SPOILER-FREE */}
          {tab === 'chapters' && (
            <div className="space-y-3">
              <p className="text-xs text-[#aeb9ad]">
                Capítulos desbloqueados mostram exatamente o local e o objetivo para avançar.
                Capítulos bloqueados ocultam detalhes da história para evitar spoilers.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CHAPTER_REGISTRY.map((ch) => {
                  const unlocked = unlockedSet.has(ch.id);
                  const completed = completedSet.has(ch.id);
                  const isCurrent = hud.campaign.currentChapterId === ch.id;
                  const targetPt =
                    ch.mainObjective.type === 'interact'
                      ? INTERACTABLE_COORDS[ch.mainObjective.target]
                      : ch.mainObjective.type === 'vet_mission_completed'
                        ? RESCUE_ANIMAL_COORDS[ch.mainObjective.target]
                        : null;
                  const locName = LOCATION_CATALOG[ch.locationId]?.name ?? ch.biome;
                  return (
                    <div
                      key={ch.id}
                      className={`rounded-xl border p-3.5 space-y-2 ${
                        completed
                          ? 'border-[#5fb882]/40 bg-[#123322]/45'
                          : isCurrent
                            ? 'border-[#d9b25f]/65 bg-[#d9b25f]/10'
                            : unlocked
                              ? 'border-white/15 bg-black/25'
                              : 'border-white/10 bg-black/20 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#d9b25f]">
                          {ch.code}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide">
                          {completed ? (
                            <span className="text-[#7ed6a5]">Concluído</span>
                          ) : isCurrent ? (
                            <span className="text-[#ffe588]">Atual</span>
                          ) : unlocked ? (
                            <span className="text-[#dce3da]">Liberado</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#9aa59a]">
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              Bloqueado
                            </span>
                          )}
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-[#f3f2ea]">
                        {unlocked ? ch.title : `Capítulo ${ch.id}`}
                      </h3>

                      {unlocked ? (
                        <>
                          <p className="text-xs text-[#d6dfd5] leading-relaxed">
                            <strong>Objetivo principal:</strong> {ch.mainObjective.label}.
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#aeb9ad]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[#d9b25f]" aria-hidden="true" />
                              {locName}
                              {targetPt ? ` (${targetPt.x}, ${targetPt.y})` : ''}
                            </span>
                          </div>
                          {ch.requiredItems.length > 0 && (
                            <p className="text-[11px] text-[#b9c9bc]">
                              <strong>Sugestão de itens:</strong>{' '}
                              {ch.requiredItems
                                .map((id) => getItemDef(id)?.name ?? id)
                                .join(', ')}
                              .
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-xs text-[#9aa59a] leading-relaxed">
                          Região: {locName}. Conclua o capítulo{' '}
                          {String(ch.unlockRequiresChapterId ?? ch.id - 1).padStart(2, '0')} para
                          liberar este objetivo e suas orientações detalhadas.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: MEDICAMENTOS & SUPRIMENTOS */}
          {tab === 'items' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#4ab2cf]/35 bg-[#0e2228]/55 p-3.5 text-xs text-[#d7eef5] leading-relaxed">
                <strong>Aviso importante:</strong> todos os suprimentos veterinários abaixo são
                retirados gratuitamente no <strong>Estoque de Suprimentos</strong> do acampamento{' '}
                <span className="font-mono-tabular">
                  ({CAMP_SUPPLY_DEPOT_COORD.x}, {CAMP_SUPPLY_DEPOT_COORD.y})
                </span>{' '}
                ao interagir com a lona de caixas (<strong>E</strong>) ou abrir{' '}
                <strong>V → Centro Vet.</strong> Itens como <em>soro fisiológico</em>,{' '}
                <em>analgésico</em> e <em>antibiótico</em> <strong>não existem</strong> como itens
                separados no inventário — a reidratação animal usa{' '}
                <strong>Água Potável Lacrada</strong>.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {CAMP_SUPPLY_STOCK.map((entry) => {
                  const def = getItemDef(entry.itemId);
                  return (
                    <div
                      key={entry.itemId}
                      className="rounded-xl border border-white/10 bg-black/25 p-3 space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-semibold text-[#f3f2ea]">{entry.label}</h4>
                        <span className="font-mono-tabular text-[10px] text-[#e6c87a] shrink-0">
                          {def ? `${def.weightKg.toFixed(2)} kg` : ''}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#bdc8bc] leading-relaxed">
                        {def?.description ?? 'Item de apoio veterinário.'}
                      </p>
                      <div className="text-[10px] text-[#7ed6a5]">
                        Retirada: +{entry.quantity}× no Estoque Vet.
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: RESGATES (7 MISSÕES) */}
          {tab === 'rescues' && (
            <div className="space-y-3">
              <p className="text-xs text-[#aeb9ad]">
                Guia prático para os 7 casos clínicos ativos no mapa. Use o mapa (<strong>MAPA</strong>
                ) para visualizar os pontos vermelhos e âmbar.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {INITIAL_RESCUE_MISSIONS.map((m) => {
                  const coords = RESCUE_ANIMAL_COORDS[m.id];
                  const locName = LOCATION_CATALOG[m.locationId]?.name ?? m.locationId;
                  const species = ANIMAL_CATALOG[m.speciesId as SpeciesId];
                  const injuries = MISSION_INJURY_MAP[m.id] ?? [];
                  const reqNames = Array.from(
                    new Set(
                      injuries.flatMap((inj) =>
                        (VETERINARY_PROCEDURES[inj]?.requiredItems ?? []).map(
                          (ri) => `${ri.quantity}× ${getItemDef(ri.itemId)?.name ?? ri.itemId}`,
                        ),
                      ),
                    ),
                  );
                  const needsCamp = injuries.some(
                    (inj) => VETERINARY_PROCEDURES[inj]?.requiresCampForFullRecovery,
                  );
                  const transportHint =
                    species?.size === 'large'
                      ? 'Maca Veterinária Reforçada'
                      : 'Caixa de Transporte Ventilada';
                  const liveStatus = hud.vetMissions.find((vm) => vm.id === m.id)?.status;
                  const done = liveStatus === 'concluida';

                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3.5 space-y-1.5 ${
                        done
                          ? 'border-[#5fb882]/40 bg-[#123322]/45'
                          : 'border-white/10 bg-black/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#f3f2ea]">{m.title}</h4>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#e6c87a] shrink-0">
                          {done ? 'Concluída' : m.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#d5dfd4] inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#d9b25f] shrink-0" aria-hidden="true" />
                        {locName}
                        {coords ? ` (${coords.x}, ${coords.y})` : ''}
                      </p>
                      <p className="text-[11px] text-[#bdc8bc]">
                        <strong>Materiais:</strong>{' '}
                        {reqNames.length > 0 ? reqNames.join(', ') : 'Nenhum item consumido'}
                      </p>
                      <p className="text-[11px] text-[#bdc8bc]">
                        <strong>Transporte:</strong> {transportHint}
                        {needsCamp ? ' · Recuperação no acampamento' : ' · Estabiliza em campo'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
