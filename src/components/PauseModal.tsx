import {BookOpen, Home, Play, Save, Settings} from 'lucide-react';
import {useState} from 'react';

interface PauseModalProps {
  playerName: string;
  playTimeSeconds: number;
  locationName: string;
  discoveredCount: number;
  totalLocations: number;
  onResume: () => void;
  onSave: () => Promise<void>;
  onOpenSettings: () => void;
  onOpenGuide?: () => void;
  onReturnToMenu: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PauseModal({
  playerName,
  playTimeSeconds,
  locationName,
  discoveredCount,
  totalLocations,
  onResume,
  onSave,
  onOpenSettings,
  onOpenGuide,
  onReturnToMenu,
}: PauseModalProps) {
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  const handleSave = async () => {
    setSaveState('saving');
    await onSave();
    setSaveState('saved');
    window.setTimeout(() => setSaveState('idle'), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Jogo pausado"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040f0a]/72 p-4 backdrop-blur-sm"
    >
      <div className="hud-panel w-full max-w-sm rounded-2xl border-[#d9b25f]/25 p-6 shadow-2xl">
        <p className="text-xs tracking-[0.2em] text-[#d9b25f]">Pausa · {playerName}</p>
        <h2 className="font-display mt-1 text-2xl font-bold text-[#f3f2ea]">
          Amazônia
        </h2>

        <div className="mt-4 flex items-center justify-between border-y border-white/10 py-3 text-xs text-[#c5cec4]">
          <div>
            <div className="text-[#8e9b8f]">Localização</div>
            <div className="mt-0.5 font-medium text-[#f3f2ea]">{locationName}</div>
          </div>
          <div className="text-right">
            <div className="text-[#8e9b8f]">Tempo · Setores</div>
            <div className="mt-0.5 font-mono-tabular font-medium text-[#f3f2ea]">
              {formatDuration(playTimeSeconds)} · {discoveredCount}/{totalLocations}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="game-btn-primary inline-flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-bold min-h-[46px] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Continuar</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saveState === 'saving'}
            className="game-btn-secondary inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium min-h-[44px] cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
            <span>
              {saveState === 'saving'
                ? 'Salvando...'
                : saveState === 'saved'
                  ? 'Progresso salvo'
                  : 'Salvar progresso'}
            </span>
          </button>

          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              className="game-btn-secondary inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium min-h-[44px] cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
              <span>Guia de Campo</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="game-btn-secondary inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium min-h-[44px] cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
            <span>Configurações</span>
          </button>

          <button
            type="button"
            onClick={onReturnToMenu}
            className="game-btn-secondary inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium min-h-[44px] cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#b8c2b6]" aria-hidden="true" />
            <span>Menu inicial</span>
          </button>
        </div>
      </div>
    </div>
  );
}
