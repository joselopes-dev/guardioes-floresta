import {
  AlertTriangle,
  Backpack,
  BookOpen,
  CloudFog,
  Compass,
  Droplets,
  EyeOff,
  Flame,
  Heart,
  Map as MapIcon,
  MapPin,
  Moon,
  Pause,
  ShieldAlert,
  Stethoscope,
  Thermometer,
  Truck,
  Utensils,
  Waves,
  Zap,
} from 'lucide-react';
import {getVeterinarianProfile} from '../game/data/characters';
import {
  VeterinarianId,
  type HudSnapshot,
  type InteractionFeedback,
} from '../game/engine/types';
import {useViewportOrientation} from '../hooks/useViewportOrientation';

interface GameHUDProps {
  hud: HudSnapshot;
  feedback: InteractionFeedback | null;
  mapOpen?: boolean;
  touchControlsVisible?: boolean;
  onPause: () => void;
  onToggleInventory: (tab?: 'backpack' | 'survival' | 'water') => void;
  onOpenVet: (tab?: 'missions' | 'chart' | 'camp' | 'journal', animalId?: string) => void;
  onOpenCampaign: (
    tab?: 'current' | 'chapters' | 'side' | 'characters' | 'docs' | 'hazards',
  ) => void;
  onToggleMap?: () => void;
  onInteractClick: () => void;
  onDismissFeedback: () => void;
}

interface VitalBarProps {
  icon: typeof Heart;
  label: string;
  valueText: string;
  percent: number;
  barColor: string;
  iconColor: string;
  compactLandscape?: boolean;
  narrowPortrait?: boolean;
}

function VitalBar({
  icon: Icon,
  label,
  valueText,
  percent,
  barColor,
  iconColor,
  compactLandscape = false,
  narrowPortrait = false,
}: VitalBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={`flex items-center rounded-lg border border-white/[0.08] bg-black/28 ${
        compactLandscape
          ? 'gap-2 px-2 py-1.5 min-w-[114px] min-[900px]:min-w-[122px]'
          : narrowPortrait
            ? 'gap-2 px-2 py-1.5 w-full min-w-[136px]'
            : 'gap-2 sm:gap-2.5 px-2 py-1.5 sm:px-2.5 sm:py-2 min-w-[96px] sm:min-w-[124px]'
      }`}
    >
      <Icon
        className={`shrink-0 ${compactLandscape || narrowPortrait ? 'w-3.5 h-3.5' : 'w-3.5 h-3.5 sm:w-4 sm:h-4'} ${iconColor}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div
          className={`flex items-baseline justify-between leading-none ${
            compactLandscape
              ? 'gap-2 text-[10px] mb-1.5'
              : narrowPortrait
                ? 'gap-2 text-[10px] mb-1'
                : 'gap-1.5 sm:gap-3 text-[10px] sm:text-[11px] mb-1.5'
          }`}
        >
          <span className="text-[#cfd7ce] font-medium whitespace-nowrap">{label}</span>
          <span className="font-mono-tabular text-[#f6f5ee] font-semibold whitespace-nowrap">
            {valueText}
          </span>
        </div>
        <div className={`${narrowPortrait ? 'h-1.5' : 'h-2'} w-full overflow-hidden rounded-full bg-black/50`}>
          <div
            className={`h-full rounded-full transition-transform duration-150 origin-left ${barColor}`}
            style={{transform: `scaleX(${clamped / 100})`}}
          />
        </div>
      </div>
    </div>
  );
}

export function GameHUD({
  hud,
  feedback,
  mapOpen = false,
  touchControlsVisible = false,
  onPause,
  onToggleInventory,
  onOpenVet,
  onOpenCampaign,
  onToggleMap,
  onInteractClick,
  onDismissFeedback,
}: GameHUDProps) {
  const viewport = useViewportOrientation();
  const {vitals, location, activePrompt, hazards} = hud;
  const profile = getVeterinarianProfile(hud.veterinarianId);
  const tempNorm = ((vitals.temperature - 18) / (38 - 18)) * 100;
  const useUpperSafeFeedback = viewport.isPortrait || !viewport.isLargeDesktop || touchControlsVisible;
  const primaryAlert = hud.survivalAlerts[0] ?? null;
  const latestHazardAlert = hazards.activeAlerts[0] ?? null;
  const hasFireDanger = hazards.fireDangerLevel >= 0.15;
  const hasSmokeDanger = hazards.smokeExposure >= 0.15;
  const hasPoacherDanger = hazards.poacherAlertLevel >= 0.15 || hazards.nearbyPoachersCount > 0;
  const hasFloodDanger = hazards.flood.stage !== 'normal';
  const showStealth = hazards.isCrouching || hazards.isHiddenInFoliage;
  const showHazardStrip =
    hasFireDanger || hasSmokeDanger || hasPoacherDanger || hasFloodDanger || showStealth;

  const floodLabelMap = {
    normal: 'Rio normal',
    cheia_leve: 'Cheia leve',
    cheia_moderada: 'Cheia mod.',
    enchente: 'Enchente',
  } as const;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between safe-area-inset">
      {/* Top Row: Vitals (Left) + Location & Quick Controls (Right) */}
      <div className="flex items-start justify-between gap-3">
        {/* Vitals cluster (click opens Saúde / Sobrevivência tab) */}
        <div className="flex flex-col items-start gap-1.5">
          <button
            type="button"
            onClick={() => onToggleInventory('survival')}
            title="Abrir painel de sobrevivência"
            className={`pointer-events-auto hud-panel flex rounded-xl shadow-lg hover:border-[#d9b25f]/45 transition cursor-pointer text-left ${
              viewport.isCompactLandscape
                ? 'flex-col gap-2 px-2.5 py-2'
                : 'items-center gap-3 sm:gap-4 p-2 sm:p-3'
            }`}
          >
            {viewport.isCompactLandscape ? (
              <div className="flex items-center gap-2 border-b border-white/10 pb-1.5">
                <div className="h-6 w-6 shrink-0 overflow-hidden rounded-md border border-[#d9b25f]/45 bg-[#0b2217]">
                  <img
                    src={profile.portrait}
                    alt={`${profile.name}, ${profile.roleLabel}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <span className="text-[11px] font-semibold tracking-wide text-[#e8d5a2] leading-none">
                  {profile.name} · Nv.{hud.level}
                </span>
              </div>
            ) : (
              <div className="hidden sm:flex flex-col items-center gap-1.5 shrink-0">
                <div className="h-14 w-14 overflow-hidden rounded-lg border border-[#d9b25f]/40 bg-[#0b2217]">
                  <img
                    src={profile.portrait}
                    alt={`${profile.name}, ${profile.roleLabel}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <span className="text-[10px] font-semibold tracking-wide text-[#e8d5a2] leading-none whitespace-nowrap">
                  {profile.name} · Nv.{hud.level}
                </span>
              </div>
            )}

            <div
              className={`grid ${
                viewport.isCompactLandscape
                  ? 'grid-cols-3 gap-x-2.5 gap-y-2'
                  : viewport.isNarrowPortrait
                    ? 'grid-cols-1 gap-y-1.5'
                    : 'grid-cols-2 sm:grid-cols-3 gap-x-2 gap-y-2 sm:gap-x-3 sm:gap-y-2.5'
              }`}
            >
              <VitalBar
                icon={Heart}
                label="Vida"
                valueText={`${Math.round(vitals.health)}`}
                percent={(vitals.health / vitals.maxHealth) * 100}
                barColor="bg-[#dc5d4e]"
                iconColor="text-[#e8796b]"
                compactLandscape={viewport.isCompactLandscape}
                narrowPortrait={viewport.isNarrowPortrait}
              />
              <VitalBar
                icon={Zap}
                label={
                  vitals.isExhausted
                    ? profile.id === VeterinarianId.NOAH
                      ? 'Exausto'
                      : 'Exausta'
                    : 'Stamina'
                }
                valueText={`${Math.round(vitals.stamina)}`}
                percent={(vitals.stamina / vitals.maxStamina) * 100}
                barColor={vitals.isExhausted ? 'bg-[#d97706]' : 'bg-[#d9b25f]'}
                iconColor="text-[#f0cf80]"
                compactLandscape={viewport.isCompactLandscape}
                narrowPortrait={viewport.isNarrowPortrait}
              />
              <VitalBar
                icon={Utensils}
                label="Fome"
                valueText={`${Math.round(vitals.hunger ?? 92)}%`}
                percent={vitals.hunger ?? 92}
                barColor="bg-[#df9d46]"
                iconColor="text-[#f5c070]"
                compactLandscape={viewport.isCompactLandscape}
                narrowPortrait={viewport.isNarrowPortrait}
              />
              <VitalBar
                icon={Droplets}
                label="Hidratação"
                valueText={`${Math.round(vitals.hydration)}%`}
                percent={(vitals.hydration / vitals.maxHydration) * 100}
                barColor="bg-[#4ab2cf]"
                iconColor="text-[#72cbe3]"
                compactLandscape={viewport.isCompactLandscape}
                narrowPortrait={viewport.isNarrowPortrait}
              />
              <VitalBar
                icon={Moon}
                label="Sono"
                valueText={`${Math.round(vitals.sleep ?? 95)}%`}
                percent={vitals.sleep ?? 95}
                barColor="bg-[#8b98e8]"
                iconColor="text-[#aeb8f2]"
                compactLandscape={viewport.isCompactLandscape}
                narrowPortrait={viewport.isNarrowPortrait}
              />
              <VitalBar
                icon={Thermometer}
                label="Temp."
                valueText={`${vitals.temperature.toFixed(1)}°C`}
                percent={tempNorm}
                barColor="bg-[#e09646]"
                iconColor="text-[#f0b169]"
                compactLandscape={viewport.isCompactLandscape}
                narrowPortrait={viewport.isNarrowPortrait}
              />
            </div>
          </button>

          {primaryAlert && (
            <button
              type="button"
              onClick={() =>
                onToggleInventory(primaryAlert.toLowerCase().includes('água') ? 'water' : 'survival')
              }
              className="pointer-events-auto hud-panel inline-flex items-center gap-1.5 rounded-lg border-[#e09646]/50 px-2.5 py-1 text-[11px] font-medium text-[#f5cfa0] shadow-md hover:border-[#f0cf80]/70 cursor-pointer max-w-[300px]"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#f5b067] shrink-0" aria-hidden="true" />
              <span className="truncate">{primaryAlert}</span>
            </button>
          )}

          {showHazardStrip && (
            <button
              type="button"
              onClick={() => onOpenCampaign('hazards')}
              title="Abrir painel de perigos ambientais"
              className="pointer-events-auto flex flex-wrap items-center gap-1.5 max-w-[310px] sm:max-w-[380px] cursor-pointer text-left"
            >
              {hasFireDanger && (
                <span className="hud-panel inline-flex items-center gap-1 rounded-md border-[#e06a46]/60 px-2 py-0.5 text-[10px] font-semibold text-[#ffb399]">
                  <Flame className="w-3 h-3 text-[#f07651] shrink-0" aria-hidden="true" />
                  <span className="font-mono-tabular">
                    Fogo {Math.round(hazards.fireDangerLevel * 100)}%
                  </span>
                </span>
              )}
              {hasSmokeDanger && (
                <span className="hud-panel inline-flex items-center gap-1 rounded-md border-[#c9b497]/45 px-2 py-0.5 text-[10px] font-semibold text-[#e6d6c0]">
                  <CloudFog className="w-3 h-3 text-[#d9c3a3] shrink-0" aria-hidden="true" />
                  <span className="font-mono-tabular">
                    Fumaça {Math.round(hazards.smokeExposure * 100)}%
                  </span>
                </span>
              )}
              {hasPoacherDanger && (
                <span className="hud-panel inline-flex items-center gap-1 rounded-md border-[#d99546]/60 px-2 py-0.5 text-[10px] font-semibold text-[#f8d094]">
                  <ShieldAlert className="w-3 h-3 text-[#f0ad56] shrink-0" aria-hidden="true" />
                  <span className="font-mono-tabular">
                    Alerta {Math.round(hazards.poacherAlertLevel * 100)}%
                  </span>
                </span>
              )}
              {hasFloodDanger && (
                <span className="hud-panel inline-flex items-center gap-1 rounded-md border-[#4ab2cf]/55 px-2 py-0.5 text-[10px] font-semibold text-[#9be1f2]">
                  <Waves className="w-3 h-3 text-[#65c8e3] shrink-0" aria-hidden="true" />
                  <span>{floodLabelMap[hazards.flood.stage]}</span>
                </span>
              )}
              {showStealth && (
                <span className="hud-panel inline-flex items-center gap-1 rounded-md border-[#68c793]/55 px-2 py-0.5 text-[10px] font-semibold text-[#a9ecc7]">
                  <EyeOff className="w-3 h-3 text-[#7ed6a5] shrink-0" aria-hidden="true" />
                  <span>{hazards.isHiddenInFoliage ? 'Escondido' : 'Furtivo'}</span>
                </span>
              )}
            </button>
          )}

          {latestHazardAlert && (
            <button
              type="button"
              onClick={() => onOpenCampaign('hazards')}
              className={`pointer-events-auto hidden sm:inline-flex items-center gap-1.5 hud-panel rounded-lg px-2.5 py-1 text-[10px] font-medium max-w-[300px] cursor-pointer ${
                latestHazardAlert.severity === 'danger'
                  ? 'border-[#e06a46]/65 text-[#ffcab8]'
                  : latestHazardAlert.severity === 'warning'
                    ? 'border-[#d99546]/55 text-[#f7dca8]'
                    : latestHazardAlert.severity === 'resolved'
                      ? 'border-[#5fb882]/45 text-[#b9f0cf]'
                      : 'border-[#d9b25f]/35 text-[#dde3da]'
              }`}
            >
              <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{latestHazardAlert.title}</span>
            </button>
          )}
        </div>

        {/* Location & action controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-2">
            <div className="hud-panel hidden md:flex items-center gap-2.5 rounded-xl px-3.5 py-2 shadow-lg">
              <MapPin className="w-4 h-4 text-[#d9b25f] shrink-0" aria-hidden="true" />
              <div className="leading-tight">
                <div className="text-xs font-semibold text-[#f3f2ea] whitespace-nowrap">
                  {location.name}
                </div>
                <div className="text-[11px] text-[#aeb9ad] whitespace-nowrap">
                  {location.regionLabel} · Fauna{' '}
                  <span className="font-mono-tabular text-[#e6c87a]">
                    {hud.observedSpeciesCount}/{hud.totalSpeciesCount}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenCampaign('current')}
              aria-label="Abrir crônica da campanha"
              title="Campanha, capítulos e diário (J)"
              className="hud-panel inline-flex items-center justify-center rounded-xl h-10 w-10 sm:h-11 sm:w-11 text-[#e8ece5] hover:border-[#d9b25f]/50 cursor-pointer shrink-0"
            >
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#f0cf80]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onOpenVet(hud.selectedAnimal ? 'chart' : 'missions', hud.selectedAnimal?.id)}
              aria-label="Abrir central veterinária"
              title="Central veterinária e resgates (V)"
              className="hud-panel inline-flex items-center justify-center rounded-xl h-10 w-10 sm:h-11 sm:w-11 text-[#e8ece5] hover:border-[#d9b25f]/50 cursor-pointer shrink-0 relative"
            >
              <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5 text-[#7ed6a5]" aria-hidden="true" />
              {hud.transportState && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#d9b25f] ring-2 ring-[#071710]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleInventory('backpack')}
              aria-label="Abrir mochila"
              title="Mochila e sobrevivência (I)"
              className="hud-panel inline-flex items-center justify-center rounded-xl h-10 w-10 sm:h-11 sm:w-11 text-[#e8ece5] hover:border-[#d9b25f]/50 cursor-pointer shrink-0"
            >
              <Backpack className="w-4 h-4 sm:w-5 sm:h-5 text-[#d9b25f]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label="Pausar jogo"
              title="Pausar (ESC)"
              className="hud-panel inline-flex items-center justify-center rounded-xl h-10 w-10 sm:h-11 sm:w-11 text-[#e8ece5] hover:border-[#d9b25f]/50 cursor-pointer shrink-0"
            >
              <Pause className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Subtle active chapter objective tracker on desktop */}
          <button
            type="button"
            onClick={() => onOpenCampaign('current')}
            className="pointer-events-auto hidden md:flex items-center gap-2 rounded-lg hud-panel border-[#d9b25f]/30 px-3 py-1.5 text-left hover:border-[#d9b25f]/60 cursor-pointer max-w-[290px]"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#d9b25f] shrink-0" aria-hidden="true" />
            <div className="min-w-0 leading-tight">
              <div className="text-[10px] font-mono-tabular font-semibold text-[#e6c87a] truncate">
                {hud.campaign.currentChapterCode} · {hud.campaign.currentChapterTitle}
              </div>
              <div className="text-[11px] text-[#cfd7ce] truncate">
                {hud.campaign.activeMainObjectiveLabel}
              </div>
            </div>
          </button>

          {/* Compact mobile location + MAPA toggle button cleanly inside HUD flex flow */}
          <div className="flex items-center justify-end gap-1.5">
            <div className="md:hidden hud-panel inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] text-[#e6e9e2]">
              <Compass className="w-3 h-3 text-[#d9b25f] shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[130px]">{location.name}</span>
            </div>

            {onToggleMap && (!viewport.isLargeDesktop || touchControlsVisible) && (
              <button
                type="button"
                onClick={onToggleMap}
                aria-expanded={mapOpen}
                aria-label={mapOpen ? 'Fechar mapa' : 'Abrir mapa'}
                className={`pointer-events-auto hud-panel inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold tracking-wide shadow-lg transition cursor-pointer shrink-0 ${
                  mapOpen
                    ? 'border-[#f0cf80] bg-[#1a3f2b]/95 text-[#fff0c2]'
                    : 'border-[#d9b25f]/40 text-[#f0cf80] hover:border-[#f0cf80]/75'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>MAPA</span>
                <span className="font-mono-tabular text-[10px] text-[#d6dfd4]">
                  {hud.discoveredCount}/{hud.totalLocations}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Upper-safe Feedback Card on Portrait / Compact Landscape / Touch */}
      {feedback && useUpperSafeFeedback && (
        <div
          role="dialog"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-0 z-35 flex justify-center px-3 pt-20 sm:pt-24 safe-area-inset"
        >
          <div
            className={`pointer-events-auto hud-panel w-full max-w-md overflow-y-auto overscroll-contain rounded-xl border-[#d9b25f]/45 bg-[#071911]/95 px-4 py-3 text-left shadow-2xl ${
              viewport.isPortrait ? 'max-h-[calc(100dvh-260px)]' : 'max-h-[calc(100dvh-200px)]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h4 className="font-display text-sm font-semibold text-[#f0cf80] leading-snug">
                  {feedback.title}
                </h4>
                <p className="mt-1 text-xs sm:text-sm text-[#e3e9e1] leading-relaxed">
                  {feedback.message}
                </p>
              </div>
              <button
                type="button"
                onClick={onDismissFeedback}
                aria-label="Fechar mensagem"
                className="min-h-[40px] min-w-[44px] rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-semibold text-[#f0cf80] hover:border-[#d9b25f]/50 hover:text-white shrink-0 cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Center: Carried Animal Banner, Contextual Prompt OR Desktop Feedback Toast */}
      <div
        className={`flex flex-col items-center gap-2 ${
          touchControlsVisible && viewport.isPortrait ? 'pb-36' : 'pb-1 sm:pb-2'
        }`}
      >
        {hud.transportState && !feedback && (
          <button
            type="button"
            onClick={() => onOpenVet('chart', hud.transportState!.animalId)}
            className="pointer-events-auto hud-panel inline-flex items-center gap-2 rounded-lg border-[#d9b25f]/50 px-3 py-1.5 text-[11px] font-medium text-[#f5e3b0] shadow-lg hover:border-[#f0cf80]/75 cursor-pointer"
          >
            <Truck className="w-3.5 h-3.5 text-[#f0cf80] shrink-0" aria-hidden="true" />
            <span>
              Transportando <strong>{hud.transportState.speciesName}</strong> · abrir entrega (V)
            </span>
          </button>
        )}
        {feedback && !useUpperSafeFeedback && (
          <div
            role="dialog"
            aria-live="polite"
            className="pointer-events-auto hud-panel max-w-md rounded-xl border-[#d9b25f]/35 px-4 py-3 text-left shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4 className="font-display text-sm font-semibold text-[#f0cf80]">
                  {feedback.title}
                </h4>
                <p className="mt-1 text-xs sm:text-sm text-[#dde3da] leading-relaxed">
                  {feedback.message}
                </p>
              </div>
              <button
                type="button"
                onClick={onDismissFeedback}
                className="min-h-[36px] min-w-[40px] text-xs font-medium text-[#b8c2b6] hover:text-white shrink-0 cursor-pointer px-1"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {activePrompt && !feedback && (
          <button
            type="button"
            onClick={onInteractClick}
            className="pointer-events-auto hud-panel inline-flex min-h-[44px] items-center gap-3 rounded-xl border-[#d9b25f]/40 px-4 py-2 text-left shadow-xl hover:border-[#f0cf80]/70 transition cursor-pointer max-w-[92vw]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#d9b25f] text-xs font-bold text-[#102016] shrink-0">
              E
            </span>
            <div className="leading-tight min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-[#f3f2ea] truncate">
                {activePrompt.label}
              </div>
              <div className="text-[11px] text-[#c0cabf] truncate">{activePrompt.actionHint}</div>
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
