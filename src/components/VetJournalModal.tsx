import {useEffect, useMemo, useState} from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  MapPin,
  Package,
  ShieldAlert,
  Stethoscope,
  Truck,
  X,
} from 'lucide-react';
import {ANIMAL_CATALOG, type SpeciesId} from '../game/data/animals';
import {getItemDef} from '../game/data/items';
import {
  CAMP_SUPPLY_STOCK,
  CAMP_VET_STATIONS,
  VETERINARY_PROCEDURES,
} from '../game/data/rescueMissions';
import {RESCUE_ANIMAL_COORDS} from '../game/data/worldMarkers';
import {type HudSnapshot} from '../game/engine/types';
import {
  CARE_STAGE_LABELS,
  MISSION_STATUS_LABELS,
} from '../game/systems/veterinary/veterinarySystem';
import {type InjuryType} from '../game/systems/wildlife/animalHealth';
import {LOCATION_CATALOG} from '../game/world/zoneRegistry';

export type VetModalTab = 'missions' | 'chart' | 'camp' | 'journal';

interface VetJournalModalProps {
  open: boolean;
  defaultTab: VetModalTab;
  initialAnimalId?: string | null;
  hud: HudSnapshot;
  onClose: () => void;
  onExamineAnimal: (animalId: string) => void;
  onCalmAnimal: (animalId: string) => void;
  onPerformProcedure: (animalId: string, procedureId: string) => void;
  onStartTransport: (animalId: string, equipmentId: string) => void;
  onDeliverToCamp: () => void;
  onCancelTransport: () => void;
  onReleaseAnimal: (animalId: string) => void;
  onRequisitionItem: (itemId: string, quantity: number) => void;
  onReturnItem?: (itemId: string, quantity: number) => void;
}

const TRANSPORT_EQUIPMENT_OPTIONS = [
  {id: 'caixa_transporte', label: 'Caixa de Transporte'},
  {id: 'maca_veterinaria', label: 'Maca Veterinária'},
  {id: 'recipiente_agua_vet', label: 'Recipiente de Hidratação Animal'},
] as const;

const SEVERITY_STYLES: Record<'moderada' | 'alta' | 'critica', string> = {
  moderada: 'border-[#d9b25f]/40 bg-[#d9b25f]/15 text-[#f0cf80]',
  alta: 'border-[#e09646]/45 bg-[#e09646]/15 text-[#f5be82]',
  critica: 'border-[#e06a5c]/50 bg-[#e06a5c]/15 text-[#f2a096]',
};

export function VetJournalModal({
  open,
  defaultTab,
  initialAnimalId,
  hud,
  onClose,
  onExamineAnimal,
  onCalmAnimal,
  onPerformProcedure,
  onStartTransport,
  onDeliverToCamp,
  onCancelTransport,
  onReleaseAnimal,
  onRequisitionItem,
  onReturnItem,
}: VetJournalModalProps) {
  const [tab, setTab] = useState<VetModalTab>(defaultTab);
  const [focusedAnimalId, setFocusedAnimalId] = useState<string | null>(
    initialAnimalId ?? hud.selectedAnimal?.id ?? null,
  );
  const [selectedTransportId, setSelectedTransportId] = useState<string>('caixa_transporte');

  useEffect(() => {
    if (open) {
      setTab(defaultTab);
      if (initialAnimalId) {
        setFocusedAnimalId(initialAnimalId);
      } else if (hud.selectedAnimal?.id) {
        setFocusedAnimalId(hud.selectedAnimal.id);
      } else if (hud.transportState?.animalId) {
        setFocusedAnimalId(hud.transportState.animalId);
      } else if (hud.clinicalRecords[0]?.animalId) {
        setFocusedAnimalId(hud.clinicalRecords[0].animalId);
      }
    }
  }, [open, defaultTab, initialAnimalId, hud.selectedAnimal?.id, hud.transportState?.animalId]);

  const inventoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of hud.inventory) {
      map.set(s.itemId, (map.get(s.itemId) ?? 0) + s.quantity);
    }
    return map;
  }, [hud.inventory]);

  const isInCampArea = useMemo(() => {
    const dist = Math.hypot(hud.position.x - 1300, hud.position.y - 1010);
    return Boolean(hud.activeCampStation) || dist <= 380;
  }, [hud.activeCampStation, hud.position.x, hud.position.y]);

  if (!open) return null;

  const activeRecord =
    (focusedAnimalId
      ? hud.clinicalRecords.find((r) => r.animalId === focusedAnimalId)
      : undefined) ?? null;

  const activeAnimalSummary =
    hud.selectedAnimal && (!focusedAnimalId || hud.selectedAnimal.id === focusedAnimalId)
      ? hud.selectedAnimal
      : null;

  const activeSpeciesId = (activeRecord?.speciesId ?? activeAnimalSummary?.speciesId ?? null) as
    | SpeciesId
    | null;
  const activeSpecies = activeSpeciesId ? ANIMAL_CATALOG[activeSpeciesId] : null;
  const activeDisplayName = activeAnimalSummary?.name ?? activeSpecies?.name ?? 'Animal';
  const activeAnimalKey = activeAnimalSummary?.id ?? activeRecord?.animalId ?? focusedAnimalId;

  const releaseBlockedReason = (() => {
    if (!activeRecord) return 'Realize a observação e o exame clínico antes de avaliar a soltura.';
    if (activeRecord.careStage === 'devolvido_natureza') return 'Este animal já foi devolvido à natureza.';
    if (
      activeRecord.recommendedProcedureIds.some(
        (id) => !activeRecord.completedProcedureIds.includes(id),
      )
    ) {
      return 'Conclua todos os procedimentos clínicos recomendados primeiro.';
    }
    if (activeRecord.careStage !== 'apto_soltura' && activeRecord.recoveryProgress < 95) {
      return `Recuperação em andamento (${Math.round(activeRecord.recoveryProgress)}%). Aguarde 100%.`;
    }
    if (hud.location.id === 'fire_zone') {
      return 'Local inseguro: afaste-se da Zona de Incêndio.';
    }
    return null;
  })();

  const completedMissions = hud.vetMissions.filter((m) => m.status === 'concluida').length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 safe-area-inset"
      role="dialog"
      aria-modal="true"
      aria-label="Centro Veterinário e Diário de Resgates"
    >
      <div className="hud-panel flex flex-col w-full max-w-4xl max-h-[90dvh] rounded-2xl border-[#d9b25f]/35 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#0b2016]/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d9b25f]/40 bg-[#d9b25f]/15 text-[#f0cf80] shrink-0">
              <Stethoscope className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#f3f2ea] truncate">
                Central Veterinária
              </h2>
              <p className="text-[11px] sm:text-xs text-[#aeb9ad] truncate">
                Resgatados{' '}
                <span className="font-mono-tabular text-[#e6c87a] font-semibold">
                  {hud.rescuedCount}
                </span>{' '}
                · Soltos{' '}
                <span className="font-mono-tabular text-[#7ed6a5] font-semibold">
                  {hud.releasedCount}
                </span>{' '}
                · Missões{' '}
                <span className="font-mono-tabular text-[#f3f2ea] font-semibold">
                  {completedMissions}/{hud.vetMissions.length}
                </span>{' '}
                · Nv.{hud.level} ({hud.experience} XP)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar central veterinária"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#c5cec4] hover:border-[#d9b25f]/50 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-3 sm:px-5 pt-2.5 border-b border-white/10 bg-[#081911]/60 overflow-x-auto">
          {(
            [
              {id: 'missions', label: 'Missões', icon: ClipboardList},
              {id: 'chart', label: 'Ficha Clínica', icon: HeartPulse},
              {id: 'camp', label: 'Centro Vet.', icon: Package},
              {id: 'journal', label: 'Diário', icon: BookOpen},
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

        {/* Active Transport Banner */}
        {hud.transportState && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2 bg-[#d9b25f]/15 border-b border-[#d9b25f]/35 text-xs text-[#f6e3b0]">
            <div className="flex items-center gap-2 min-w-0">
              <Truck className="w-4 h-4 text-[#f0cf80] shrink-0" aria-hidden="true" />
              <span className="truncate">
                Transportando <strong>{hud.transportState.speciesName}</strong> em{' '}
                {hud.transportState.equipmentName}.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onDeliverToCamp}
                disabled={!isInCampArea}
                className="rounded-md bg-[#d9b25f] px-2.5 py-1 font-semibold text-[#102016] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                Entregar no Acampamento
              </button>
              <button
                type="button"
                onClick={onCancelTransport}
                className="rounded-md border border-white/25 px-2.5 py-1 text-[#f3f2ea] hover:bg-white/10 cursor-pointer"
              >
                Descer
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* TAB 1: MISSÕES */}
          {tab === 'missions' && (
            <div className="space-y-3">
              <p className="text-xs text-[#b8c4b8] leading-relaxed">
                Cada missão corresponde a um caso clínico real do ecossistema amazônico. Aproxime-se
                do animal, observe os sinais, realize o exame clínico para confirmar o diagnóstico e
                conduza a recuperação até a devolução segura ao habitat.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d9b25f]/25 bg-[#d9b25f]/8 px-3.5 py-2.5 text-xs text-[#dfd8bc]">
                <span>
                  Precisa de gazes, ataduras, antisséptico, água potável, caixa de transporte ou maca?
                  Retire tudo gratuitamente no <strong>Estoque de Suprimentos</strong> do acampamento.
                </span>
                <button
                  type="button"
                  onClick={() => setTab('camp')}
                  className="rounded-md bg-[#d9b25f] px-2.5 py-1 text-[11px] font-semibold text-[#102016] hover:bg-[#e5c372] cursor-pointer shrink-0"
                >
                  Abrir Estoque
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {hud.vetMissions.map((m) => {
                  const locName = LOCATION_CATALOG[m.locationId]?.name ?? m.locationId;
                  const coords = RESCUE_ANIMAL_COORDS[m.id];
                  const done = m.status === 'concluida';
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition ${
                        done
                          ? 'border-[#5fb882]/40 bg-[#123322]/60'
                          : 'border-white/10 bg-black/25 hover:border-[#d9b25f]/35'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#f3f2ea]">{m.title}</h3>
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded border shrink-0 ${SEVERITY_STYLES[m.severity]}`}
                          >
                            {m.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#bdc8bc] leading-relaxed">
                          {m.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#cbd5ca] truncate">
                          <MapPin className="w-3 h-3 text-[#d9b25f] shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {locName}
                            {coords ? ` (${coords.x}, ${coords.y})` : ''}
                          </span>
                        </span>
                        <span className="font-mono-tabular text-[#e6c87a] shrink-0">+{m.xpReward} XP</span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#d7dfd6]">
                          Status:{' '}
                          <strong className={done ? 'text-[#7ed6a5]' : 'text-[#f0cf80]'}>
                            {MISSION_STATUS_LABELS[m.status]}
                          </strong>
                          {' · '}
                          <span className="font-mono-tabular text-[#aeb9ad]">
                            {m.completedStepIds.length} etapa(s)
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setFocusedAnimalId(m.animalId);
                            setTab('chart');
                          }}
                          className="text-[11px] font-semibold text-[#f0cf80] hover:underline cursor-pointer"
                        >
                          Ver ficha
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: FICHA CLÍNICA */}
          {tab === 'chart' && (
            <div className="space-y-4">
              {/* Quick animal selector across recorded cases + current target */}
              {(hud.clinicalRecords.length > 0 || hud.selectedAnimal) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {hud.selectedAnimal && (
                    <button
                      type="button"
                      onClick={() => setFocusedAnimalId(hud.selectedAnimal!.id)}
                      className={`px-2.5 py-1 rounded-md text-xs border cursor-pointer ${
                        activeAnimalKey === hud.selectedAnimal.id
                          ? 'border-[#d9b25f] bg-[#d9b25f]/20 text-[#f3f2ea]'
                          : 'border-white/15 bg-black/25 text-[#c0cabf] hover:border-white/30'
                      }`}
                    >
                      Próximo: {hud.selectedAnimal.name}
                    </button>
                  )}
                  {hud.clinicalRecords
                    .filter((r) => r.animalId !== hud.selectedAnimal?.id)
                    .map((r) => {
                      const sp = ANIMAL_CATALOG[r.speciesId as SpeciesId];
                      return (
                        <button
                          key={r.animalId}
                          type="button"
                          onClick={() => setFocusedAnimalId(r.animalId)}
                          className={`px-2.5 py-1 rounded-md text-xs border cursor-pointer ${
                            activeAnimalKey === r.animalId
                              ? 'border-[#d9b25f] bg-[#d9b25f]/20 text-[#f3f2ea]'
                              : 'border-white/15 bg-black/25 text-[#c0cabf] hover:border-white/30'
                          }`}
                        >
                          {sp?.name ?? r.speciesId}
                        </button>
                      );
                    })}
                </div>
              )}

              {!activeAnimalKey ? (
                <div className="rounded-xl border border-white/10 bg-black/25 p-6 text-center text-sm text-[#c0cabf]">
                  Aproxime-se de um animal e pressione <strong>E</strong> para observá-lo e abrir
                  sua ficha clínica aqui.
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Identity + Vitals */}
                  <div className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#f3f2ea]">
                          {activeDisplayName}
                        </h3>
                        <p className="text-xs italic text-[#aeb9ad]">
                          {activeSpecies?.scientificName ?? ''}
                          {activeSpecies
                            ? ` · Porte: ${
                                activeSpecies.size === 'small'
                                  ? 'Pequeno'
                                  : activeSpecies.size === 'medium'
                                    ? 'Médio'
                                    : 'Grande'
                              }`
                            : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] uppercase tracking-wide text-[#aeb9ad]">
                          Etapa de cuidado
                        </div>
                        <div className="text-xs font-semibold text-[#f0cf80]">
                          {activeRecord
                            ? CARE_STAGE_LABELS[activeRecord.careStage]
                            : 'Aguardando observação'}
                        </div>
                      </div>
                    </div>

                    {activeSpecies?.isDangerous && (
                      <div className="flex items-center gap-2 rounded-lg border border-[#e06a5c]/45 bg-[#e06a5c]/15 px-3 py-2 text-xs text-[#f5b4ac]">
                        <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          Espécie silvestre de risco. Exame, tratamento e transporte exigem{' '}
                          <strong>Kit de Contenção Segura</strong>.
                        </span>
                      </div>
                    )}

                    {/* Recovery Progress */}
                    {activeRecord && (
                      <div>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-[#c5cec4]">Progresso de recuperação</span>
                          <span className="font-mono-tabular font-semibold text-[#f3f2ea]">
                            {Math.round(activeRecord.recoveryProgress)}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-black/50 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#5fb882] transition-transform duration-200 origin-left"
                            style={{
                              transform: `scaleX(${Math.max(0, Math.min(100, activeRecord.recoveryProgress)) / 100})`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Live vitals if entity is currently nearby/focused */}
                    {activeAnimalSummary && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-center text-[11px]">
                        <div className="rounded-lg bg-white/5 px-2 py-1.5">
                          <div className="text-[#aeb9ad]">Vida</div>
                          <div className="font-mono-tabular font-semibold text-[#f3f2ea]">
                            {activeAnimalSummary.health}%
                          </div>
                        </div>
                        <div className="rounded-lg bg-white/5 px-2 py-1.5">
                          <div className="text-[#aeb9ad]">Hidratação</div>
                          <div className="font-mono-tabular font-semibold text-[#72cbe3]">
                            {activeAnimalSummary.thirst}%
                          </div>
                        </div>
                        <div className="rounded-lg bg-white/5 px-2 py-1.5">
                          <div className="text-[#aeb9ad]">Energia</div>
                          <div className="font-mono-tabular font-semibold text-[#f0cf80]">
                            {activeAnimalSummary.energy}%
                          </div>
                        </div>
                        <div className="rounded-lg bg-white/5 px-2 py-1.5">
                          <div className="text-[#aeb9ad]">Estresse</div>
                          <div className="font-mono-tabular font-semibold text-[#e88c7f]">
                            {activeAnimalSummary.stress}%
                          </div>
                        </div>
                        <div className="rounded-lg bg-white/5 px-2 py-1.5 col-span-2 sm:col-span-1">
                          <div className="text-[#aeb9ad]">Temp.</div>
                          <div className="font-mono-tabular font-semibold text-[#f3f2ea]">
                            {activeAnimalSummary.bodyTempC.toFixed(1)}°C
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Primary Clinical Actions */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onCalmAnimal(activeAnimalKey)}
                        className="rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#f3f2ea] hover:border-[#d9b25f]/50 cursor-pointer"
                      >
                        Acalmar / Observar
                      </button>
                      <button
                        type="button"
                        onClick={() => onExamineAnimal(activeAnimalKey)}
                        className="rounded-lg bg-[#d9b25f] px-3 py-1.5 text-xs font-semibold text-[#102016] hover:bg-[#e5c372] cursor-pointer"
                      >
                        {activeRecord?.examined ? 'Reexaminar animal' : 'Realizar exame clínico'}
                      </button>
                    </div>
                  </div>

                  {/* Observed Signs vs Confirmed Diagnosis (never auto-reveal diagnosis) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-white/10 bg-black/25 p-3.5">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[#aeb9ad] mb-2">
                        Sinais observados (sem diagnóstico)
                      </h4>
                      {activeRecord && activeRecord.observedSigns.length > 0 ? (
                        <ul className="space-y-1 text-xs text-[#dde3da] list-disc list-inside">
                          {activeRecord.observedSigns.map((sign) => (
                            <li key={sign}>{sign}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-[#95a295]">
                          Ainda não há sinais registrados. Observe o animal de perto primeiro.
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-[#d9b25f]/25 bg-black/25 p-3.5">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[#e6c87a] mb-2">
                        Diagnóstico clínico confirmado
                      </h4>
                      {activeRecord?.examined ? (
                        <ul className="space-y-1 text-xs text-[#f3f2ea] list-disc list-inside">
                          {activeRecord.confirmedDiagnosis.map((diag) => (
                            <li key={diag}>{diag}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-[#aeb9ad]">
                          Realize o exame clínico para confirmar as condições e liberar os
                          protocolos de atendimento.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* First Aid Procedures */}
                  {activeRecord?.examined && activeRecord.recommendedProcedureIds.length > 0 && (
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[#e6c87a]">
                        Protocolos recomendados
                      </h4>
                      {activeRecord.recommendedProcedureIds.map((procId) => {
                        const proc = VETERINARY_PROCEDURES[procId as InjuryType];
                        if (!proc) return null;
                        const completed = activeRecord.completedProcedureIds.includes(procId);
                        const hasAllMaterials = proc.requiredItems.every(
                          (req) => (inventoryCounts.get(req.itemId) ?? 0) >= req.quantity,
                        );
                        return (
                          <div
                            key={procId}
                            className={`rounded-xl border p-3.5 space-y-2 ${
                              completed
                                ? 'border-[#5fb882]/40 bg-[#123322]/45'
                                : 'border-white/10 bg-black/25'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2 text-sm font-semibold text-[#f3f2ea]">
                                  {completed ? (
                                    <CheckCircle2
                                      className="w-4 h-4 text-[#7ed6a5]"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Activity
                                      className="w-4 h-4 text-[#f0cf80]"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span>{proc.name}</span>
                                </div>
                                <p className="text-xs text-[#bdc8bc] mt-0.5">
                                  {proc.gameDescription}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={completed || !hasAllMaterials}
                                onClick={() => onPerformProcedure(activeAnimalKey, procId)}
                                className="rounded-lg bg-[#d9b25f] px-3 py-1.5 text-xs font-semibold text-[#102016] hover:bg-[#e5c372] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shrink-0"
                              >
                                {completed ? 'Concluído' : 'Aplicar protocolo'}
                              </button>
                            </div>

                            {proc.requiredItems.length > 0 && (
                              <div className="flex flex-wrap gap-2 text-[11px]">
                                {proc.requiredItems.map((req) => {
                                  const owned = inventoryCounts.get(req.itemId) ?? 0;
                                  const def = getItemDef(req.itemId);
                                  const enough = owned >= req.quantity;
                                  return (
                                    <span
                                      key={req.itemId}
                                      className={`rounded border px-2 py-0.5 font-mono-tabular ${
                                        enough
                                          ? 'border-[#5fb882]/40 text-[#b7ebd0] bg-[#5fb882]/10'
                                          : 'border-[#e06a5c]/45 text-[#f4b0a8] bg-[#e06a5c]/10'
                                      }`}
                                    >
                                      {def?.name ?? req.itemId}: {owned}/{req.quantity}
                                      {req.consume ? ' (consome)' : ' (reutilizável)'}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Transport & Safe Release */}
                  {activeRecord?.examined && activeRecord.careStage !== 'devolvido_natureza' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-2.5">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#c5cec4] flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-[#d9b25f]" aria-hidden="true" />
                          Transporte até o acampamento
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {TRANSPORT_EQUIPMENT_OPTIONS.map((opt) => {
                            const owned = (inventoryCounts.get(opt.id) ?? 0) > 0;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSelectedTransportId(opt.id)}
                                className={`px-2 py-1 rounded text-[11px] border cursor-pointer ${
                                  selectedTransportId === opt.id
                                    ? 'border-[#d9b25f] bg-[#d9b25f]/20 text-[#f3f2ea]'
                                    : 'border-white/15 text-[#b5c0b5]'
                                } ${owned ? '' : 'opacity-60'}`}
                              >
                                {opt.label}
                                {owned ? '' : ' (sem item)'}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(hud.transportState)}
                          onClick={() => onStartTransport(activeAnimalKey, selectedTransportId)}
                          className="w-full rounded-lg border border-[#d9b25f]/50 bg-[#d9b25f]/15 px-3 py-1.5 text-xs font-semibold text-[#f0cf80] hover:bg-[#d9b25f]/25 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                        >
                          {hud.transportState ? 'Já transportando animal' : 'Iniciar transporte'}
                        </button>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-2.5">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#c5cec4] flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#7ed6a5]" aria-hidden="true" />
                          Devolução segura à natureza
                        </h4>
                        {releaseBlockedReason ? (
                          <p className="flex items-start gap-1.5 text-xs text-[#f0c58d]">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{releaseBlockedReason}</span>
                          </p>
                        ) : (
                          <p className="text-xs text-[#b7ebd0]">
                            Animal pronto para retornar ao habitat natural em segurança.
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={Boolean(releaseBlockedReason)}
                          onClick={() => onReleaseAnimal(activeAnimalKey)}
                          className="w-full rounded-lg bg-[#479c6e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#53b07e] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          Soltar no habitat
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CENTRO VET. (Estações + Estoque de Suprimentos) */}
          {tab === 'camp' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {CAMP_VET_STATIONS.map((st) => {
                  const here = hud.activeCampStation === st.id;
                  return (
                    <div
                      key={st.id}
                      className={`rounded-xl border p-3 ${
                        here
                          ? 'border-[#d9b25f] bg-[#d9b25f]/15'
                          : 'border-white/10 bg-black/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold text-[#f3f2ea]">{st.name}</h4>
                        {here && (
                          <span className="text-[10px] font-semibold text-[#f0cf80]">Aqui</span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#aeb9ad] leading-relaxed">
                        {st.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#f0cf80]">
                      Estoque de Suprimentos Veterinários
                    </h3>
                    <p className="text-xs text-[#aeb9ad]">
                      Mochila: {hud.inventoryUsedSlots}/{hud.carryCapacitySlots} slots ·{' '}
                      {hud.inventoryUsedKg.toFixed(1)}/{hud.carryCapacityKg} kg
                    </p>
                  </div>
                  {!isInCampArea && (
                    <span className="text-[11px] text-[#f0c58d]">
                      Volte ao Acampamento Veterinário para retirar itens.
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-[#b4c2b5]">
                  Nota: para reidratação animal utilize <strong>Água Potável Lacrada</strong> (e o{' '}
                  <strong>Recipiente de Água Animal</strong> recomendado). Devolva itens (−1) sempre
                  que precisar liberar espaço ou trocar entre Caixa de Transporte e Maca.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {CAMP_SUPPLY_STOCK.map((entry) => {
                    const def = getItemDef(entry.itemId);
                    const owned = inventoryCounts.get(entry.itemId) ?? 0;
                    return (
                      <div
                        key={entry.itemId}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#f3f2ea] truncate">
                            {entry.label}
                          </div>
                          <div className="text-[10px] text-[#aeb9ad] font-mono-tabular">
                            {def ? `${(def.weightKg * entry.quantity).toFixed(1)} kg` : ''} · Na
                            mochila: {owned}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {onReturnItem && owned > 0 && (
                            <button
                              type="button"
                              disabled={!isInCampArea}
                              onClick={() => onReturnItem(entry.itemId, 1)}
                              aria-label={`Devolver 1 ${entry.label} ao estoque`}
                              className="rounded-md border border-white/20 bg-white/5 px-2 py-1 text-[11px] font-medium text-[#d7dfd6] hover:border-[#e09646]/60 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            >
                              −1
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!isInCampArea}
                            onClick={() => onRequisitionItem(entry.itemId, entry.quantity)}
                            className="rounded-md bg-[#d9b25f] px-2 py-1 text-[11px] font-semibold text-[#102016] hover:bg-[#e5c372] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                          >
                            +{entry.quantity}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DIÁRIO */}
          {tab === 'journal' && (
            <div className="space-y-3">
              {hud.vetJournal.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-black/25 p-6 text-center text-sm text-[#c0cabf]">
                  Nenhuma ocorrência registrada ainda. Localize e examine um animal para iniciar o
                  diário veterinário.
                </div>
              ) : (
                <div className="space-y-2">
                  {hud.vetJournal.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-white/10 bg-black/25 p-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <strong className="text-[#f3f2ea]">{entry.action}</strong>
                          <span className="text-[#d9b25f]">· {entry.speciesName}</span>
                          <span className="text-[#9eaba0]">({entry.vetName})</span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#c5cec4] leading-relaxed">
                          {entry.details}
                        </p>
                      </div>
                      {entry.xpEarned > 0 && (
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#e6c87a] shrink-0">
                          +{entry.xpEarned} XP
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}