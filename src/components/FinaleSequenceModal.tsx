import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Stethoscope,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {soundEngine} from '../game/audio/soundEngine';
import {getVeterinarianProfile} from '../game/data/characters';
import {
  APP_VERSION,
  GAME_CREDITS,
  OFFICIAL_TITLE,
  STORY_ARC_TITLE,
  buildFinaleScenes,
  type CampaignCompletionStats,
  type FinaleBackdropMood,
} from '../game/data/finaleData';

export type FinaleViewMode = 'cinematic' | 'epilogue' | 'credits';

interface FinaleSequenceModalProps {
  open: boolean;
  initialMode: FinaleViewMode;
  stats: CampaignCompletionStats | null;
  reducedMotion?: boolean;
  onClose: () => void;
  onOpenCampaignJournal?: () => void;
  onStartNewCampaign?: () => void;
}

const MOOD_OVERLAYS: Record<FinaleBackdropMood, string> = {
  dusk_smoke: 'from-[#1f130f]/82 via-[#091811]/72 to-[#040e0a]/90',
  embers_memory: 'from-[#351810]/82 via-[#19100b]/74 to-[#050e0a]/92',
  allies_gather: 'from-[#0b2317]/84 via-[#0a1d15]/78 to-[#050f0b]/92',
  wildlife_sanctuary: 'from-[#09281b]/82 via-[#0d2217]/70 to-[#040f0a]/90',
  rain_clearing: 'from-[#0c2126]/82 via-[#0a1f1b]/72 to-[#05100c]/90',
  emerald_rebirth: 'from-[#0b3320]/76 via-[#082216]/68 to-[#040f0a]/88',
  golden_river: 'from-[#28200d]/72 via-[#0d2318]/68 to-[#050f0b]/88',
  camp_reunion: 'from-[#1e1b10]/80 via-[#0b2116]/76 to-[#050f0a]/92',
  dawn_promise: 'from-[#34260e]/68 via-[#0e2a1c]/66 to-[#05100b]/88',
};

function formatDuration(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = Math.floor(sec % 60);
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function FinaleSequenceModal({
  open,
  initialMode,
  stats,
  reducedMotion = false,
  onClose,
  onOpenCampaignJournal,
  onStartNewCampaign,
}: FinaleSequenceModalProps) {
  const [mode, setMode] = useState<FinaleViewMode>(initialMode);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [audioMuted, setAudioMuted] = useState(false);
  const [confirmNewCampaign, setConfirmNewCampaign] = useState(false);

  const scenes = useMemo(() => (stats ? buildFinaleScenes(stats) : []), [stats]);
  const currentScene = scenes[sceneIdx] ?? scenes[0] ?? null;

  useEffect(() => {
    if (!open) {
      soundEngine.stopFinaleTheme();
      return;
    }
    setMode(initialMode);
    setSceneIdx(0);
    setIsPlaying(initialMode === 'cinematic');
    if (!audioMuted) {
      soundEngine.playFinaleTheme();
    }
    return () => {
      soundEngine.stopFinaleTheme();
    };
  }, [open, initialMode, audioMuted]);

  useEffect(() => {
    if (!open || mode !== 'cinematic' || !isPlaying || !currentScene) return;
    const timer = window.setTimeout(() => {
      if (sceneIdx < scenes.length - 1) {
        setSceneIdx((prev) => prev + 1);
      } else {
        setMode('epilogue');
        setIsPlaying(false);
      }
    }, currentScene.durationSec * 1000);
    return () => window.clearTimeout(timer);
  }, [open, mode, isPlaying, sceneIdx, scenes.length, currentScene]);

  if (!open || !stats) return null;

  const profile = getVeterinarianProfile(stats.veterinarianId);
  const hasPendingOptional =
    stats.vetMissionsCompleted < stats.vetMissionsTotal ||
    stats.trapsDisarmedCount < stats.trapsTotalCount ||
    stats.evidencesCount < stats.evidencesTotalCount ||
    stats.documentsFoundCount < stats.documentsTotalCount ||
    stats.activeFiresRemaining > 0;

  const toggleMute = () => {
    setAudioMuted((prev) => {
      const next = !prev;
      if (next) soundEngine.stopFinaleTheme();
      else soundEngine.playFinaleTheme();
      return next;
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Encerramento de Amazônia — Guardiões da Vida"
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#040e09] text-[#f4f3eb]"
    >
      {/* Background artwork & atmospheric color grade */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src={currentScene?.imageSrc ?? profile.fullBodyArt}
          alt=""
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover transition-all duration-1000 ${
            currentScene?.id === 'scene_08_camp_reunion'
              ? 'object-top scale-105 opacity-38'
              : 'object-center opacity-55'
          } ${!reducedMotion && mode === 'cinematic' ? 'scale-[1.06]' : 'scale-100'}`}
        />
        <div
          className={`absolute inset-0 bg-gradient-to-b transition-colors duration-1000 ${
            mode === 'cinematic' && currentScene
              ? MOOD_OVERLAYS[currentScene.mood]
              : 'from-[#061810]/88 via-[#06150e]/88 to-[#040d09]/96'
          }`}
        />
        {/* Subtle floating firefly dots */}
        {!reducedMotion && (
          <div className="pointer-events-none absolute inset-0 opacity-45">
            {Array.from({length: 14}).map((_, idx) => (
              <span
                key={idx}
                className="absolute h-1.5 w-1.5 rounded-full bg-[#f0cf80]/80 animate-pulse"
                style={{
                  left: `${(idx * 7.3 + 4) % 96}%`,
                  top: `${(idx * 13.7 + 9) % 88}%`,
                  animationDelay: `${(idx * 0.45).toFixed(2)}s`,
                  animationDuration: `${(2.8 + (idx % 4) * 0.7).toFixed(2)}s`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Top minimal chrome */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 sm:px-7 safe-area-inset border-b border-white/10 bg-black/25 backdrop-blur-xs">
        <div className="min-w-0">
          <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#d9b25f] truncate">
            {STORY_ARC_TITLE} · v{APP_VERSION}
          </div>
          <div className="font-display text-sm sm:text-base font-semibold text-[#f5f3ea] truncate">
            {mode === 'cinematic'
              ? `Cena ${sceneIdx + 1} de ${scenes.length}`
              : mode === 'epilogue'
                ? 'Epílogo — Campanha Concluída'
                : 'Créditos'}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={audioMuted ? 'Ativar música final' : 'Silenciar música final'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-black/30 text-[#e8d5a2] hover:border-[#d9b25f]/60 cursor-pointer"
          >
            {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {mode === 'cinematic' && (
            <button
              type="button"
              onClick={() => {
                setMode('epilogue');
                setIsPlaying(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/30 px-3 py-1.5 text-xs font-medium text-[#e0e5dd] hover:border-[#d9b25f]/60 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5 text-[#d9b25f]" aria-hidden="true" />
              <span className="hidden sm:inline">Pular para epílogo</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar encerramento"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-black/30 text-[#cbd4ca] hover:border-[#d9b25f]/60 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8 flex flex-col">
        {/* MODE 1: CINEMATIC 9-SCENE SEQUENCE */}
        {mode === 'cinematic' && currentScene && (
          <div className="m-auto flex w-full max-w-3xl flex-col items-center text-center space-y-5">
            {currentScene.badgeText && (
              <span className="rounded-md border border-[#d9b25f]/45 bg-[#0b2317]/70 px-3 py-1 text-[11px] font-mono-tabular font-semibold text-[#f0cf80]">
                {currentScene.badgeText}
              </span>
            )}

            <div className="space-y-1.5">
              <p className="text-xs sm:text-sm uppercase tracking-[0.22em] text-[#d9b25f]">
                {currentScene.subtitle}
              </p>
              <h2
                className="font-display font-bold text-[#f7f5ed] leading-tight"
                style={{fontSize: 'clamp(1.75rem, 4.2vw, 3rem)', textWrap: 'balance'}}
              >
                {currentScene.title}
              </h2>
            </div>

            {currentScene.castPortraits && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 w-full max-w-2xl">
                {currentScene.castPortraits.map((member) => (
                  <div
                    key={member.name}
                    className="flex flex-col items-center gap-1.5 rounded-xl border border-white/15 bg-black/35 p-2.5 backdrop-blur-xs"
                  >
                    <img
                      src={member.portrait}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl object-cover object-top border border-[#d9b25f]/45"
                    />
                    <div className="text-xs font-semibold text-[#f3f2ea] leading-tight">
                      {member.name}
                    </div>
                    <div className="text-[10px] text-[#aeb9ad] leading-tight">{member.role}</div>
                  </div>
                ))}
              </div>
            )}

            <p className="max-w-2xl text-sm sm:text-lg leading-relaxed text-[#e6ece4]">
              {currentScene.narration}
            </p>

            {currentScene.quote && (
              <div className="flex flex-col sm:flex-row items-center gap-3.5 rounded-2xl border border-[#d9b25f]/35 bg-black/45 px-4 py-3.5 text-left max-w-xl backdrop-blur-xs">
                <img
                  src={currentScene.quote.portrait}
                  alt={currentScene.quote.speaker}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-xl object-cover object-top border border-[#d9b25f]/45 shrink-0"
                />
                <div className="space-y-1">
                  <p className="text-xs sm:text-sm italic text-[#f5eedc] leading-relaxed">
                    “{currentScene.quote.text}”
                  </p>
                  <p className="text-[11px] font-medium text-[#d9b25f]">
                    — {currentScene.quote.speaker} · {currentScene.quote.role}
                  </p>
                </div>
              </div>
            )}

            {/* Scene Progress Dots */}
            <div className="flex items-center justify-center gap-1.5 pt-2">
              {scenes.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setSceneIdx(idx);
                    setIsPlaying(false);
                  }}
                  aria-label={`Ir para cena ${idx + 1}: ${sc.title}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === sceneIdx
                      ? 'w-7 bg-[#d9b25f]'
                      : idx < sceneIdx
                        ? 'w-2 bg-[#7ed6a5]/75'
                        : 'w-2 bg-white/25 hover:bg-white/45'
                  }`}
                />
              ))}
            </div>

            {/* Scene Controls */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                disabled={sceneIdx === 0}
                onClick={() => {
                  setSceneIdx((prev) => Math.max(0, prev - 1));
                  setIsPlaying(false);
                }}
                className="game-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Anterior</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                className="game-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 text-[#d9b25f] fill-current" aria-hidden="true" />
                    <span>Continuar</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (sceneIdx < scenes.length - 1) {
                    setSceneIdx((prev) => prev + 1);
                  } else {
                    setMode('epilogue');
                    setIsPlaying(false);
                  }
                }}
                className="game-btn-primary inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-bold cursor-pointer"
              >
                <span>{sceneIdx === scenes.length - 1 ? 'Ver Epílogo' : 'Próxima'}</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* MODE 2: EPILOGUE & REAL CAMPAIGN SUMMARY */}
        {mode === 'epilogue' && (
          <div className="mx-auto w-full max-w-4xl space-y-6 my-auto">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-md border border-[#d9b25f]/45 bg-[#d9b25f]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#f0cf80]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Campanha Concluída</span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#f7f5ed]">
                {OFFICIAL_TITLE}
              </h2>
              <p className="text-xs sm:text-sm text-[#cbd4ca] max-w-2xl mx-auto leading-relaxed">
                O capítulo final de <strong>{STORY_ARC_TITLE}</strong> foi selado por{' '}
                <strong>{stats.playerName}</strong> ({stats.playerRoleLabel}).
              </p>
            </div>

            {/* Protagonist badge */}
            <div className="rounded-2xl border border-[#d9b25f]/35 bg-black/40 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={profile.portrait}
                  alt={stats.playerName}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-xl object-cover object-top border border-[#d9b25f]/50 shrink-0"
                />
                <div className="text-left">
                  <div className="text-[11px] uppercase tracking-wider text-[#d9b25f]">
                    Protagonista · Nível {stats.level}
                  </div>
                  <div className="font-display text-lg font-bold text-[#f3f2ea]">
                    {stats.playerName}
                  </div>
                  <div className="text-xs text-[#c5cec4]">
                    Legado:{' '}
                    <span className="text-[#f0cf80]">
                      {stats.legacyDecision === 'educacao_comunitaria'
                        ? 'Centro Comunitário de Educação Ambiental'
                        : stats.legacyDecision === 'santuario_permanente'
                          ? 'Santuário Permanente de Reabilitação'
                          : 'Santuário Guardiões da Vida'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-center sm:text-right">
                <div className="text-[11px] uppercase tracking-wider text-[#aeb9ad]">
                  Tempo de campanha
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-[#f0cf80]">
                  {formatDuration(stats.playTimeSeconds)}
                </div>
              </div>
            </div>

            {/* Honest real stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-white/12 bg-black/35 p-3.5">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#e6c87a]">
                  <Award className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Capítulos</span>
                </div>
                <div className="mt-1 font-mono-tabular text-xl font-bold text-[#f3f2ea]">
                  {stats.chaptersCompleted}/{stats.chaptersTotal}
                </div>
              </div>

              <div className="rounded-xl border border-white/12 bg-black/35 p-3.5">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#7ed6a5]">
                  <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Resgates Vet.</span>
                </div>
                <div className="mt-1 font-mono-tabular text-xl font-bold text-[#f3f2ea]">
                  {stats.vetMissionsCompleted}/{stats.vetMissionsTotal}
                </div>
                <div className="text-[10px] text-[#aeb9ad]">
                  {stats.rescuedCount} acolhidos · {stats.releasedCount} soltos
                </div>
              </div>

              <div className="rounded-xl border border-white/12 bg-black/35 p-3.5">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#72cbe3]">
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Exploração</span>
                </div>
                <div className="mt-1 font-mono-tabular text-xl font-bold text-[#f3f2ea]">
                  {stats.discoveredBiomesCount}/{stats.totalBiomesCount}
                </div>
                <div className="text-[10px] text-[#aeb9ad]">
                  Fauna {stats.observedSpeciesCount}/{stats.totalSpeciesCount}
                </div>
              </div>

              <div className="rounded-xl border border-white/12 bg-black/35 p-3.5">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#f0cf80]">
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Documentos</span>
                </div>
                <div className="mt-1 font-mono-tabular text-xl font-bold text-[#f3f2ea]">
                  {stats.documentsFoundCount}/{stats.documentsTotalCount}
                </div>
                <div className="text-[10px] text-[#aeb9ad]">
                  Sec. {stats.sideQuestsCompletedCount}/{stats.sideQuestsTotalCount}
                </div>
              </div>

              <div className="rounded-xl border border-white/12 bg-black/35 p-3.5 col-span-2">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#f2c98a]">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Proteção contra Caça Ilegal</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-[#f3f2ea]">
                  <span className="font-mono-tabular">{stats.trapsDisarmedCount}/{stats.trapsTotalCount}</span>{' '}
                  armadilhas desarmadas ·{' '}
                  <span className="font-mono-tabular">{stats.evidencesCount}/{stats.evidencesTotalCount}</span>{' '}
                  evidências registradas
                </div>
              </div>

              <div className="rounded-xl border border-white/12 bg-black/35 p-3.5 col-span-2">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#f0a88b]">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Situação Ambiental</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-[#f3f2ea]">
                  {stats.activeFiresRemaining > 0
                    ? `${stats.activeFiresRemaining} foco(s) ainda monitorados · ${stats.hazardMissionsCompletedCount}/${stats.hazardMissionsTotalCount} missões ambientais`
                    : `Sem focos ativos · ${stats.hazardMissionsCompletedCount}/${stats.hazardMissionsTotalCount} missões ambientais`}
                </div>
              </div>
            </div>

            {hasPendingOptional && (
              <div className="rounded-xl border border-[#d9b25f]/35 bg-[#d9b25f]/10 px-4 py-3 text-xs text-[#f0e2bc] leading-relaxed">
                Você concluiu a campanha principal, mas ainda há missões opcionais, registros ou
                resgates em aberto na floresta. Continue explorando quando quiser para completar
                cada detalhe.
              </div>
            )}

            {/* Epilogue Actions */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="game-btn-primary inline-flex items-center gap-2 rounded-lg px-5 py-3 text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>Continuar Explorando</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSceneIdx(0);
                  setMode('cinematic');
                  setIsPlaying(true);
                }}
                className="game-btn-secondary inline-flex items-center gap-2 rounded-lg px-4 py-3 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
                <span>Rever Final</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('credits')}
                className="game-btn-secondary inline-flex items-center gap-2 rounded-lg px-4 py-3 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
                <span>Créditos</span>
              </button>

              {onOpenCampaignJournal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCampaignJournal();
                  }}
                  className="game-btn-secondary inline-flex items-center gap-2 rounded-lg px-4 py-3 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#7ed6a5]" aria-hidden="true" />
                  <span>Diário</span>
                </button>
              )}

              {onStartNewCampaign && !confirmNewCampaign && (
                <button
                  type="button"
                  onClick={() => setConfirmNewCampaign(true)}
                  className="game-btn-secondary inline-flex items-center gap-2 rounded-lg px-4 py-3 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
                  <span>Nova Campanha</span>
                </button>
              )}
            </div>

            {onStartNewCampaign && confirmNewCampaign && (
              <div className="mx-auto max-w-md rounded-xl border border-[#d9b25f]/45 bg-black/55 p-3.5 text-center space-y-2.5">
                <p className="text-xs text-[#f0e5c8]">
                  Iniciar uma nova campanha substituirá o slot de save atual após você escolher o
                  novo protagonista. Seu resumo concluído continuará salvo em Ver Final.
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmNewCampaign(false)}
                    className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-[#e0e5dd] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmNewCampaign(false);
                      onStartNewCampaign();
                    }}
                    className="rounded-lg bg-[#d9b25f] px-3.5 py-1.5 text-xs font-bold text-[#102016] cursor-pointer"
                  >
                    Confirmar nova campanha
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE 3: CREDITS */}
        {mode === 'credits' && (
          <div className="mx-auto w-full max-w-2xl space-y-6 py-4 text-center">
            <div className="space-y-1.5">
              <p className="text-xs uppercase tracking-[0.24em] text-[#d9b25f]">Créditos</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f7f5ed]">
                {OFFICIAL_TITLE}
              </h2>
              <p className="text-xs text-[#aeb9ad]">
                {STORY_ARC_TITLE} · Versão {APP_VERSION}
              </p>
            </div>

            <div className="space-y-5 text-left">
              {GAME_CREDITS.map((section) => (
                <div
                  key={section.heading}
                  className="rounded-2xl border border-white/12 bg-black/40 p-4 sm:p-5 space-y-2.5"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#d9b25f]">
                    {section.heading}
                  </h3>
                  <div className="space-y-2">
                    {section.entries.map((entry) => (
                      <div
                        key={entry.label}
                        className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 text-xs sm:text-sm border-b border-white/5 pb-1.5 last:border-b-0 last:pb-0"
                      >
                        <span className="font-semibold text-[#f3f2ea]">{entry.label}</span>
                        <span className="text-[#c0cabf] sm:text-right">{entry.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#d9b25f]/35 bg-[#0d261a]/75 p-5 space-y-2">
              <p className="font-display text-base sm:text-lg text-[#f5eedc]">
                Obrigado por proteger a floresta.
              </p>
              <p className="text-xs sm:text-sm text-[#c8d4c8] leading-relaxed">
                Cada rio limpo, cada animal devolvido à mata e cada voz unida pela conservação
                mantêm viva a Amazônia — hoje e para as próximas gerações.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pb-4">
              <button
                type="button"
                onClick={() => setMode('epilogue')}
                className="game-btn-secondary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Voltar ao Resumo</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="game-btn-primary inline-flex items-center gap-2 rounded-lg px-6 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
              >
                <span>Fechar</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
