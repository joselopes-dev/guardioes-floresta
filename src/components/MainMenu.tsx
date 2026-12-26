import {Maximize2, Play, RotateCcw, Settings, Sparkles} from 'lucide-react';
import {useState} from 'react';
import {UI_ARTWORK} from '../game/data/assetManifest';
import {APP_VERSION} from '../game/data/finaleData';
import {PWAInstallButton} from './PWAInstallButton';

interface MainMenuProps {
  hasSave: boolean;
  hasCompletedCampaign?: boolean;
  isLoading: boolean;
  loadProgress: number;
  loadStageLabel: string;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onOpenFinale?: (mode: 'cinematic' | 'epilogue' | 'credits') => void;
  onToggleFullscreen: () => void;
}

export function MainMenu({
  hasSave,
  hasCompletedCampaign = false,
  isLoading,
  loadProgress,
  loadStageLabel,
  onNewGame,
  onContinue,
  onOpenSettings,
  onOpenFinale,
  onToggleFullscreen,
}: MainMenuProps) {
  const [confirmNewGame, setConfirmNewGame] = useState(false);

  const handleNewGameClick = () => {
    if (hasSave) {
      setConfirmNewGame(true);
    } else {
      onNewGame();
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-stretch overflow-hidden bg-[#071710]">
      {/* Full-bleed key art illustration */}
      <img
        src={UI_ARTWORK.heroMenuBackdrop}
        alt="Acampamento veterinário amazônico ao entardecer junto ao rio"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      {/* Directional readability scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#06150e]/94 via-[#06150e]/74 to-[#06150e]/24"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#06150e]/85 via-transparent to-[#06150e]/40"
      />

      {/* Main menu content column */}
      <div className="relative z-10 flex w-full flex-col justify-between safe-area-inset md:p-10 lg:p-14">
        <div className="flex items-center justify-end gap-2">
          {onOpenFinale && !isLoading && (
            <button
              type="button"
              onClick={() => onOpenFinale('credits')}
              className="game-btn-secondary inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium min-h-[40px] cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
              <span>Créditos</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleFullscreen}
            title="Tela cheia"
            aria-label="Alternar tela cheia"
            className="game-btn-secondary inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium min-h-[40px] cursor-pointer"
          >
            <Maximize2 className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
            <span className="hidden sm:inline">Tela Cheia</span>
          </button>
        </div>

        <div className="max-w-xl my-auto py-4">
          <p className="text-xs font-medium tracking-[0.22em] text-[#d9b25f]">
            Sobrevivência · Exploração · Resgate
          </p>
          <h1
            className="font-display mt-3 font-bold text-[#f5f3ea] leading-[1.06]"
            style={{fontSize: 'clamp(2.25rem, 5.2vw, 4.25rem)', textWrap: 'balance'}}
          >
            Amazônia
          </h1>
          <p className="font-display mt-1 text-lg sm:text-2xl tracking-[0.14em] text-[#e4cf98]">
            Guardiões da Vida
          </p>
          <p className="mt-4 max-w-md text-sm sm:text-base text-[#cbd4ca] leading-relaxed">
            Explore dez biomas conectados, resgate a fauna amazônica com Eloise, Eloá ou Noah e
            viva a campanha completa de 15 capítulos: <em>O Silêncio do Rio Verdejante</em>.
          </p>

          {isLoading ? (
            <div className="mt-8 max-w-sm space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#d6ddd3]">
                <span>{loadStageLabel}</span>
                <span className="font-mono-tabular text-[#f0cf80]">
                  {Math.round(loadProgress * 100)}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2ea86b] to-[#dfbc6d] transition-transform duration-200 origin-left"
                  style={{transform: `scaleX(${Math.max(0.05, loadProgress)})`}}
                />
              </div>
            </div>
          ) : (
            <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 max-w-lg">
              <button
                type="button"
                onClick={hasSave ? onContinue : handleNewGameClick}
                className="game-btn-primary inline-flex items-center justify-center gap-2.5 rounded-lg px-7 py-3.5 text-sm font-bold tracking-wide min-h-[48px] whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{hasSave ? 'CONTINUAR' : 'NOVO JOGO'}</span>
              </button>

              {hasSave && (
                <button
                  type="button"
                  onClick={handleNewGameClick}
                  className="game-btn-secondary inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-sm font-semibold min-h-[48px] whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
                  <span>NOVO JOGO</span>
                </button>
              )}

              {hasCompletedCampaign && onOpenFinale && (
                <button
                  type="button"
                  onClick={() => onOpenFinale('cinematic')}
                  className="game-btn-secondary inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-sm font-semibold min-h-[48px] whitespace-nowrap cursor-pointer border-[#d9b25f]/50 text-[#f5e3b0]"
                >
                  <Sparkles className="w-4 h-4 text-[#f0cf80]" aria-hidden="true" />
                  <span>VER FINAL</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSettings}
                className="game-btn-secondary inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-sm font-semibold min-h-[48px] whitespace-nowrap cursor-pointer"
              >
                <Settings className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
                <span>CONFIGURAÇÕES</span>
              </button>

              <PWAInstallButton variant="menu" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9eaca0]">
          <span>Versão {APP_VERSION} · 15 Capítulos · 10 Biomas</span>
          <span className="hidden sm:inline">
            WASD mover · Shift correr · C furtivo · E interagir · V vet. · J campanha
          </span>
        </div>
      </div>

      {/* Confirmation modal when starting a new game over an existing save */}
      {confirmNewGame && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar nova campanha"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="hud-panel w-full max-w-sm rounded-2xl border-[#d9b25f]/35 p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#f3f2ea]">
              Iniciar nova campanha?
            </h3>
            <p className="text-xs sm:text-sm text-[#c8d2c7] leading-relaxed">
              Você possui um progresso salvo. Ao confirmar uma nova jornada e escolher o
              protagonista, o slot principal será substituído.{' '}
              {hasCompletedCampaign &&
                'Seu registro de campanha concluída continuará disponível em Ver Final.'}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmNewGame(false)}
                className="game-btn-secondary rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmNewGame(false);
                  onNewGame();
                }}
                className="game-btn-primary rounded-lg px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Escolher protagonista
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
