import {useEffect, useState} from 'react';
import {
  AlertTriangle,
  Backpack,
  BedDouble,
  Droplets,
  Flame,
  Filter,
  HeartPulse,
  ShieldAlert,
  Utensils,
  X,
} from 'lucide-react';
import {getVeterinarianProfile} from '../game/data/characters';
import {
  FRESHNESS_DISPLAY,
  WATER_PURITY_LABELS,
  getFreshnessLabel,
  getItemDef,
} from '../game/data/items';
import type {HudSnapshot} from '../game/engine/types';

export type SurvivalDrawerTab = 'backpack' | 'survival' | 'water';

interface InventoryDrawerProps {
  open: boolean;
  defaultTab?: SurvivalDrawerTab;
  hud: HudSnapshot;
  onClose: () => void;
  onConsumeItem: (itemId: string) => void;
  onDiscardItem?: (itemId: string) => void;
  onWaterAction: (action: 'collect' | 'filter' | 'boil' | 'drink') => void;
  onCookMeal: () => void;
  onRest: (hours: number) => void;
}

const CONDITION_META = {
  otima: {label: 'Ótima', color: 'text-[#6ee7a8]', border: 'border-[#4ec481]/40'},
  estavel: {label: 'Estável', color: 'text-[#f0cf80]', border: 'border-[#d9b25f]/40'},
  atencao: {label: 'Atenção', color: 'text-[#f5b067]', border: 'border-[#e09646]/45'},
  critica: {label: 'Crítica', color: 'text-[#f28478]', border: 'border-[#dc5d4e]/55'},
} as const;

function StatMeter({label, value, unit = '%', color}: {label: string; value: number; unit?: string; color: string}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="rounded-xl border border-white/10 bg-black/28 px-3.5 py-2.5">
      <div className="flex items-baseline justify-between gap-2 text-[11px] leading-none mb-2">
        <span className="text-[#c5cec4] whitespace-nowrap">{label}</span>
        <span className="font-mono-tabular font-semibold text-[#f3f2ea] whitespace-nowrap">
          {Math.round(value)}
          {unit}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-black/50">
        <div
          className={`h-full rounded-full transition-transform duration-150 origin-left ${color}`}
          style={{transform: `scaleX(${clamped / 100})`}}
        />
      </div>
    </div>
  );
}

export function InventoryDrawer({
  open,
  defaultTab = 'backpack',
  hud,
  onClose,
  onConsumeItem,
  onDiscardItem,
  onWaterAction,
  onCookMeal,
  onRest,
}: InventoryDrawerProps) {
  const [tab, setTab] = useState<SurvivalDrawerTab>(defaultTab);

  useEffect(() => {
    if (open) setTab(defaultTab);
  }, [open, defaultTab]);

  if (!open) return null;

  const profile = getVeterinarianProfile(hud.veterinarianId);
  const {vitals, waterCanteen: canteen} = hud;
  const condition = CONDITION_META[vitals.conditionStatus ?? 'estavel'];
  const slotPct = Math.min(100, (hud.inventoryUsedSlots / Math.max(1, hud.carryCapacitySlots)) * 100);
  const kgPct = Math.min(100, (hud.inventoryUsedKg / Math.max(1, hud.carryCapacityKg)) * 100);
  const canteenPct = Math.min(100, (canteen.volumeMl / Math.max(1, canteen.capacityMl)) * 100);
  const waterUnsafe = canteen.purity === 'contaminada' || canteen.purity === 'coletada';
  const hasFilter = hud.inventory.some((s) => s.itemId === 'filtro_portatil' || s.itemId === 'carvao_ativo');
  const hasFruit = hud.inventory.some((s) => s.itemId === 'fruta_amazonica' && s.quantity >= 1);
  const hasNuts = hud.inventory.some((s) => s.itemId === 'castanha_para' && s.quantity >= 1);
  const emptySlotCount = Math.max(0, hud.carryCapacitySlots - hud.inventoryUsedSlots);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mochila e sobrevivência"
      className="fixed inset-0 z-35 flex items-center justify-end bg-black/55 p-3 sm:p-5 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="hud-panel flex h-full max-h-[660px] w-full max-w-sm flex-col rounded-2xl border-[#d9b25f]/30 p-4 sm:p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-5 h-5 text-[#d9b25f]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#f3f2ea] leading-none">
                Expedição
              </h2>
              <p className="mt-1 text-[11px] font-mono-tabular text-[#b8c2b6]">
                {profile.name} · {hud.inventoryUsedSlots}/{hud.carryCapacitySlots} esp ·{' '}
                {hud.inventoryUsedKg.toFixed(1)}/{hud.carryCapacityKg} kg
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="p-1.5 text-[#b8c2b6] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3-Tab Switcher */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-black/35 p-1">
          {[
            {id: 'backpack' as const, label: 'Mochila', icon: Backpack},
            {id: 'survival' as const, label: 'Saúde', icon: HeartPulse},
            {id: 'water' as const, label: 'Água', icon: Droplets},
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#d9b25f] text-[#102016]'
                    : 'text-[#c5cec4] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="mt-3.5 flex-1 overflow-y-auto pr-0.5 space-y-2.5">
          {tab === 'backpack' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-white/10 bg-black/25 px-2.5 py-2">
                  <div className="flex justify-between text-[10px] text-[#b8c2b6] mb-1">
                    <span>Espaços</span>
                    <span className="font-mono-tabular text-[#f3f2ea]">
                      {hud.inventoryUsedSlots}/{hud.carryCapacitySlots}
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-black/45 overflow-hidden">
                    <div
                      className="h-full bg-[#d9b25f] origin-left"
                      style={{transform: `scaleX(${slotPct / 100})`}}
                    />
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/25 px-2.5 py-2">
                  <div className="flex justify-between text-[10px] text-[#b8c2b6] mb-1">
                    <span>Peso</span>
                    <span className="font-mono-tabular text-[#f3f2ea]">
                      {hud.inventoryUsedKg.toFixed(1)}/{hud.carryCapacityKg} kg
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-black/45 overflow-hidden">
                    <div
                      className="h-full bg-[#4ab2cf] origin-left"
                      style={{transform: `scaleX(${kgPct / 100})`}}
                    />
                  </div>
                </div>
              </div>

              {/* Quick campfire cooking action */}
              <div className="rounded-xl border border-[#d9b25f]/25 bg-[#122a1d]/70 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-[#d9b25f] shrink-0" aria-hidden="true" />
                    <div className="leading-tight">
                      <div className="text-xs font-semibold text-[#f3f2ea]">Preparar Refeição</div>
                      <div className="text-[10px] text-[#a9b5a7]">
                        {hud.nearCampfire
                          ? '1 Fruta + 1 Castanha na fogueira'
                          : 'Aproxime-se da fogueira do acampamento'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!hud.nearCampfire || !hasFruit || !hasNuts}
                    onClick={onCookMeal}
                    className="rounded-lg bg-[#d9b25f] px-2.5 py-1.5 text-[11px] font-bold text-[#102016] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shrink-0"
                  >
                    Cozinhar
                  </button>
                </div>
              </div>

              {/* Stacked items */}
              <div className="space-y-2">
                {hud.inventory.map((stack, idx) => {
                  const def = getItemDef(stack.itemId);
                  if (!def) return null;
                  const freshnessState = def.perishable ? getFreshnessLabel(stack.freshness) : null;
                  const safetyLabel =
                    def.safety === 'unsafe'
                      ? 'Imprópria'
                      : def.safety === 'unknown'
                        ? 'Desconhecida'
                        : null;
                  return (
                    <div
                      key={`${stack.itemId}_${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/25 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-[#f3f2ea]">
                            {def.name}
                          </span>
                          <span className="font-mono-tabular text-[11px] text-[#e8d5a2] shrink-0">
                            ×{stack.quantity}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[#9ea99d]">
                          <span>{(def.weightKg * stack.quantity).toFixed(2)} kg</span>
                          {freshnessState && (
                            <span
                              className={
                                freshnessState === 'estragado'
                                  ? 'text-[#f28478]'
                                  : freshnessState === 'deteriorando'
                                    ? 'text-[#f5b067]'
                                    : 'text-[#89d6a3]'
                              }
                            >
                              · {FRESHNESS_DISPLAY[freshnessState]}
                            </span>
                          )}
                          {safetyLabel && (
                            <span
                              className={
                                def.safety === 'unsafe' ? 'text-[#f28478] font-semibold' : 'text-[#e6c87a]'
                              }
                            >
                              · {safetyLabel}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {def.consumable && (
                          <button
                            type="button"
                            onClick={() => onConsumeItem(stack.itemId)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                              def.safety === 'unsafe'
                                ? 'border border-[#dc5d4e]/60 text-[#f28478] hover:bg-[#dc5d4e]/15'
                                : 'bg-[#2a5c3d] text-[#eef5ec] hover:bg-[#35724c]'
                            }`}
                          >
                            Usar
                          </button>
                        )}
                        {onDiscardItem && stack.itemId !== 'estetoscopio' && (
                          <button
                            type="button"
                            onClick={() => onDiscardItem(stack.itemId)}
                            title="Remover 1 unidade para liberar espaço (suprimentos vet. podem ser retirados novamente no acampamento)"
                            aria-label={`Remover 1 ${def.name} da mochila`}
                            className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-medium text-[#cbd5ca] hover:border-[#e09646]/60 hover:text-[#f5be82] cursor-pointer"
                          >
                            −1
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {emptySlotCount > 0 && (
                <div className="pt-1 grid grid-cols-5 gap-1.5" aria-label="Espaços livres">
                  {Array.from({length: Math.min(10, emptySlotCount)}).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-square rounded-md border border-dashed border-white/15 bg-black/20"
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'survival' && (
            <>
              <div className={`rounded-xl border ${condition.border} bg-black/30 px-3.5 py-3`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#b8c2b6]">Condição física geral</span>
                  <span className={`text-xs font-bold uppercase tracking-wide ${condition.color}`}>
                    {condition.label}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#a5b0a4]">
                  <span>Temp. corporal</span>
                  <span className="font-mono-tabular text-[#f3f2ea] font-semibold">
                    {(vitals.bodyTempC ?? 36.8).toFixed(1)}°C
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <StatMeter label="Saúde" value={(vitals.health / vitals.maxHealth) * 100} color="bg-[#dc5d4e]" />
                <StatMeter label="Fome" value={vitals.hunger ?? 92} color="bg-[#df9d46]" />
                <StatMeter label="Sede" value={vitals.thirst ?? vitals.hydration} color="bg-[#4ab2cf]" />
                <StatMeter label="Hidratação" value={(vitals.hydration / vitals.maxHydration) * 100} color="bg-[#56c3dc]" />
                <StatMeter label="Energia" value={vitals.energy ?? 94} color="bg-[#64c47d]" />
                <StatMeter label="Sono" value={vitals.sleep ?? 95} color="bg-[#8b98e8]" />
                <StatMeter label="Estresse" value={vitals.stress ?? 8} color="bg-[#d67a90]" />
                <StatMeter label="Stamina" value={(vitals.stamina / vitals.maxStamina) * 100} color="bg-[#d9b25f]" />
              </div>

              {hud.survivalAlerts.length > 0 && (
                <div className="rounded-xl border border-[#e09646]/45 bg-[#2a1d0f]/75 p-2.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f5b067]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Alertas ativos
                  </div>
                  {hud.survivalAlerts.map((msg, i) => (
                    <p key={i} className="text-[11px] text-[#e7dccb] leading-snug">
                      • {msg}
                    </p>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <div className="flex items-center gap-2 mb-2">
                  <BedDouble className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
                  <div className="text-xs font-semibold text-[#f3f2ea]">Descanso & Sono</div>
                </div>
                {hud.canRestHere ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onRest(4)}
                      className="rounded-lg bg-[#d9b25f] py-2 text-xs font-bold text-[#102016] hover:bg-[#e5c477] cursor-pointer"
                    >
                      Descansar 4h
                    </button>
                    <button
                      type="button"
                      onClick={() => onRest(6)}
                      className="rounded-lg border border-[#d9b25f]/50 py-2 text-xs font-semibold text-[#f0cf80] hover:bg-[#d9b25f]/15 cursor-pointer"
                    >
                      Dormir 6h
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#c5cec4] leading-relaxed">
                    {hud.restBlockedReason ?? 'Vá até a tenda ou abrigo seguro para descansar.'}
                  </p>
                )}
              </div>
            </>
          )}

          {tab === 'water' && (
            <>
              <div
                className={`rounded-xl border p-3 ${
                  waterUnsafe
                    ? 'border-[#e09646]/50 bg-[#2b1e10]/70'
                    : 'border-[#4ab2cf]/40 bg-[#0d242a]/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Droplets
                      className={`w-5 h-5 ${waterUnsafe ? 'text-[#f5b067]' : 'text-[#72cbe3]'}`}
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-xs font-bold text-[#f3f2ea]">Cantil de Campo</div>
                      <div
                        className={`text-[11px] font-semibold ${
                          waterUnsafe ? 'text-[#f5b067]' : 'text-[#72cbe3]'
                        }`}
                      >
                        {WATER_PURITY_LABELS[canteen.purity]}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-[#f3f2ea]">
                    {canteen.volumeMl}/{canteen.capacityMl} ml
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/45">
                  <div
                    className={`h-full rounded-full origin-left ${
                      waterUnsafe ? 'bg-[#e09646]' : 'bg-[#4ab2cf]'
                    }`}
                    style={{transform: `scaleX(${canteenPct / 100})`}}
                  />
                </div>
                {waterUnsafe && (
                  <div className="mt-2.5 flex items-start gap-1.5 text-[11px] text-[#f5cfa0] leading-snug">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#f5b067]" aria-hidden="true" />
                    <span>
                      Água não purificada! Filtre com o equipamento portátil ou ferva na fogueira antes de beber.
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!hud.nearWaterSource}
                  onClick={() => onWaterAction('collect')}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/15 bg-black/25 p-3 text-xs font-semibold text-[#f3f2ea] hover:border-[#4ab2cf]/60 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Droplets className="w-4 h-4 text-[#72cbe3]" aria-hidden="true" />
                  Coletar
                  <span className="text-[10px] font-normal text-[#9ea99d]">
                    {hud.nearWaterSource ? 'Fonte próxima' : 'Vá até água'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!hasFilter || !waterUnsafe || canteen.volumeMl <= 0}
                  onClick={() => onWaterAction('filter')}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/15 bg-black/25 p-3 text-xs font-semibold text-[#f3f2ea] hover:border-[#64c47d]/60 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Filter className="w-4 h-4 text-[#6ee7a8]" aria-hidden="true" />
                  Filtrar
                  <span className="text-[10px] font-normal text-[#9ea99d]">
                    {hasFilter ? 'Filtro portátil' : 'Sem filtro'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!hud.nearCampfire || canteen.volumeMl <= 0 || canteen.purity === 'fervida'}
                  onClick={() => onWaterAction('boil')}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/15 bg-black/25 p-3 text-xs font-semibold text-[#f3f2ea] hover:border-[#e09646]/60 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Flame className="w-4 h-4 text-[#f5b067]" aria-hidden="true" />
                  Ferver
                  <span className="text-[10px] font-normal text-[#9ea99d]">
                    {hud.nearCampfire ? 'Fogueira perto' : 'Requer fogueira'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={canteen.volumeMl < 100}
                  onClick={() => onWaterAction('drink')}
                  className={`flex flex-col items-center gap-1 rounded-xl p-3 text-xs font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
                    waterUnsafe
                      ? 'border border-[#dc5d4e]/60 bg-[#3a1a16]/70 text-[#f7b1a8]'
                      : 'bg-[#d9b25f] text-[#102016] hover:bg-[#e5c477]'
                  }`}
                >
                  <Droplets className="w-4 h-4" aria-hidden="true" />
                  Beber 250 ml
                  <span className="text-[10px] font-normal opacity-80">
                    {waterUnsafe ? 'Risco de contam.' : 'Água segura'}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}