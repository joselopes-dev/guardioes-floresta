import {Maximize2, Sparkles, Trash2, Volume2, VolumeX, X} from 'lucide-react';
import {useState} from 'react';
import {APP_VERSION} from '../game/data/finaleData';
import {
  FaunaDensity,
  GraphicsQuality,
  TimeOfDayPreset,
  WeatherPreset,
  type GameSettings,
} from '../game/engine/types';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsModalProps {
  settings: GameSettings;
  hasSave: boolean;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  onToggleFullscreen: () => void;
  onDeleteSave: () => Promise<void>;
  onOpenCredits?: () => void;
}

export function SettingsModal({
  settings,
  hasSave,
  onChange,
  onClose,
  onToggleFullscreen,
  onDeleteSave,
  onOpenCredits,
}: SettingsModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const patch = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({...settings, [key]: value});
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configurações"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040f0a]/78 p-4 backdrop-blur-sm"
    >
      <div className="hud-panel flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border-[#d9b25f]/25 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-xl font-bold text-[#f3f2ea]">Configurações</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="p-2 text-[#b8c2b6] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-5 text-sm">
          {/* Audio section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wider text-[#d9b25f]">Áudio</h3>
              <button
                type="button"
                onClick={() => patch('muted', !settings.muted)}
                className="inline-flex items-center gap-1.5 text-xs text-[#d6ddd3] hover:text-white cursor-pointer"
              >
                {settings.muted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-[#e07a6a]" />
                    <span>Silenciado</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-[#34b878]" />
                    <span>Ativo</span>
                  </>
                )}
              </button>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-[#c5cec4]">
                <span>Volume geral</span>
                <span className="font-mono-tabular">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => patch('masterVolume', Number(e.target.value))}
                className="w-full accent-[#d9b25f]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-[#c5cec4]">
                <span>Ambiente da floresta</span>
                <span className="font-mono-tabular">{Math.round(settings.ambienceVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.ambienceVolume}
                onChange={(e) => patch('ambienceVolume', Number(e.target.value))}
                className="w-full accent-[#d9b25f]"
              />
            </label>
          </section>

          {/* Visuals & Atmosphere */}
          <section className="space-y-3 border-t border-white/10 pt-4">
            <h3 className="text-xs font-semibold tracking-wider text-[#d9b25f]">
              Gráficos e Ambiente
            </h3>

            <div className="space-y-1.5">
              <span className="text-xs text-[#c5cec4]">Qualidade gráfica</span>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-black/35 p-1">
                {([
                  [GraphicsQuality.LOW, 'Baixa'],
                  [GraphicsQuality.MEDIUM, 'Média'],
                  [GraphicsQuality.HIGH, 'Alta'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => patch('graphicsQuality', val)}
                    className={`rounded-md py-2 text-xs font-medium transition cursor-pointer ${
                      settings.graphicsQuality === val
                        ? 'bg-[#d9b25f] text-[#102016]'
                        : 'text-[#c5cec4] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs text-[#c5cec4]">Clima (teste de partículas)</span>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-black/35 p-1">
                {([
                  [WeatherPreset.CLEAR, 'Limpo'],
                  [WeatherPreset.MIST, 'Neblina'],
                  [WeatherPreset.RAIN, 'Chuva'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => patch('weatherPreset', val)}
                    className={`rounded-md py-2 text-xs font-medium transition cursor-pointer ${
                      settings.weatherPreset === val
                        ? 'bg-[#d9b25f] text-[#102016]'
                        : 'text-[#c5cec4] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs text-[#c5cec4]">Iluminação</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-lg bg-black/35 p-1">
                {([
                  [TimeOfDayPreset.MORNING, 'Amanhecer'],
                  [TimeOfDayPreset.MIDDAY, 'Meio-dia'],
                  [TimeOfDayPreset.GOLDEN_HOUR, 'Entardecer'],
                  [TimeOfDayPreset.NIGHT, 'Noite'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => patch('timeOfDay', val)}
                    className={`rounded-md py-2 text-xs font-medium transition cursor-pointer ${
                      settings.timeOfDay === val
                        ? 'bg-[#d9b25f] text-[#102016]'
                        : 'text-[#c5cec4] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs text-[#c5cec4]">Densidade da fauna</span>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-black/35 p-1">
                {([
                  [FaunaDensity.LOW, 'Baixa'],
                  [FaunaDensity.MEDIUM, 'Média'],
                  [FaunaDensity.HIGH, 'Alta'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => patch('faunaDensity', val)}
                    className={`rounded-md py-2 text-xs font-medium transition cursor-pointer ${
                      (settings.faunaDensity ?? FaunaDensity.HIGH) === val
                        ? 'bg-[#d9b25f] text-[#102016]'
                        : 'text-[#c5cec4] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between text-xs text-[#d6ddd3] cursor-pointer">
              <span>Ciclo automático dia e noite</span>
              <input
                type="checkbox"
                checked={settings.autoDayNightCycle ?? true}
                onChange={(e) => patch('autoDayNightCycle', e.target.checked)}
                className="h-4 w-4 accent-[#d9b25f]"
              />
            </label>
          </section>

          {/* Controls */}
          <section className="space-y-3 border-t border-white/10 pt-4">
            <h3 className="text-xs font-semibold tracking-wider text-[#d9b25f]">Controles</h3>
            <div className="space-y-1.5">
              <span className="text-xs text-[#c5cec4]">Controles virtuais (touch)</span>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-black/35 p-1">
                {([
                  ['auto', 'Automático'],
                  ['always', 'Sempre'],
                  ['never', 'Ocultar'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => patch('showTouchControls', val)}
                    className={`rounded-md py-2 text-xs font-medium transition cursor-pointer ${
                      settings.showTouchControls === val
                        ? 'bg-[#d9b25f] text-[#102016]'
                        : 'text-[#c5cec4] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between text-xs text-[#d6ddd3] cursor-pointer">
              <span>Movimento reduzido (acessibilidade)</span>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => patch('reducedMotion', e.target.checked)}
                className="h-4 w-4 accent-[#d9b25f]"
              />
            </label>
          </section>

          {/* App / PWA Install */}
          <section className="space-y-3 border-t border-white/10 pt-4">
            <h3 className="text-xs font-semibold tracking-wider text-[#d9b25f]">
              Aplicativo e Modo Offline
            </h3>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-3.5">
              <div className="min-w-[180px] flex-1">
                <p className="text-xs font-semibold text-[#f3f2ea]">
                  Jogue como aplicativo instalado
                </p>
                <p className="mt-0.5 text-[11px] text-[#b8c2b6] leading-relaxed">
                  Disponível para computador, Android e iPhone. Recursos salvos em cache permitem iniciar mesmo sem internet.
                </p>
              </div>
              <PWAInstallButton variant="settings" />
            </div>
          </section>

          {/* Display & Storage */}
          <section className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="game-btn-secondary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium cursor-pointer"
              >
                <Maximize2 className="w-4 h-4 text-[#d9b25f]" aria-hidden="true" />
                <span>Alternar tela cheia</span>
              </button>

              {onOpenCredits && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCredits();
                  }}
                  className="game-btn-secondary inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#d9b25f]" aria-hidden="true" />
                  <span>Créditos</span>
                </button>
              )}

              {hasSave && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d95a4b]/40 px-3 py-2 text-xs font-medium text-[#f09a8f] hover:bg-[#d95a4b]/15 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Apagar save</span>
                </button>
              )}
            </div>

            {hasSave && confirmDelete && (
              <div className="rounded-xl border border-[#d95a4b]/45 bg-[#2d1310]/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#f6cec9]">
                <span>Apagar definitivamente o progresso salvo?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-md border border-white/15 px-2.5 py-1 text-[#e0e5dd] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(false);
                      void onDeleteSave();
                    }}
                    className="rounded-md bg-[#c94a3b] px-2.5 py-1 font-semibold text-white cursor-pointer"
                  >
                    Confirmar
                  </button>
                </div>
              </div>
            )}

            <p className="text-[11px] text-[#8c9a8e] text-right">
              Amazônia — Guardiões da Vida · Versão {APP_VERSION}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
