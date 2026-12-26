import {
  CheckCircle2,
  Compass,
  Download,
  MonitorDown,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'menu' | 'settings' | 'compact';
  className?: string;
}

export function PWAInstallButton({variant = 'menu', className = ''}: PWAInstallButtonProps) {
  const {
    isInstallable,
    isInstalled,
    feedback,
    isIOS,
    isIOSSafari,
    isAndroid,
    install,
    clearFeedback,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Close instructions modal automatically if app finishes installing
  useEffect(() => {
    if (isInstalled && showGuide) {
      setShowGuide(false);
    }
  }, [isInstalled, showGuide]);

  // Installed state: discreet badge replacing the install action
  if (isInstalled) {
    return (
      <div
        role="status"
        aria-label="Jogo instalado neste dispositivo"
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#34b878]/35 bg-[#0e2e1e]/85 text-[#9de3be] whitespace-nowrap shrink-0 ${
          variant === 'menu'
            ? 'px-4 py-3 text-xs font-semibold tracking-wide min-h-[48px]'
            : variant === 'settings'
              ? 'px-3.5 py-2 text-xs font-semibold min-h-[40px]'
              : 'px-3 py-2 text-xs font-semibold min-h-[40px]'
        } ${className}`}
      >
        <CheckCircle2 className="w-4 h-4 text-[#34b878] shrink-0" aria-hidden="true" />
        <span>JOGO INSTALADO</span>
      </div>
    );
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      // If user dismissed, keep interface truthful; if unavailable, show manual guide
      if (outcome === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    clearFeedback();
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'menu'
      ? 'game-btn-secondary inline-flex items-center justify-center gap-2 rounded-lg border-[#d9b25f]/45 px-5 py-3.5 text-sm font-semibold tracking-wide min-h-[48px] whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'settings'
        ? 'game-btn-primary inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold tracking-wide min-h-[42px] whitespace-nowrap shrink-0 cursor-pointer'
        : 'game-btn-secondary inline-flex items-center justify-center gap-2 rounded-lg border-[#d9b25f]/40 px-3 py-2 text-xs font-semibold tracking-wide min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer';

  const statusNote =
    feedback === 'dismissed'
      ? 'Instalação cancelada. Você pode instalar quando desejar.'
      : feedback === 'accepted'
        ? 'Confirme no navegador para concluir a instalação.'
        : feedback === 'error'
          ? 'Não foi possível abrir o diálogo automático. Siga as instruções abaixo.'
          : null;

  return (
    <>
      <div
        className={
          variant === 'settings'
            ? 'flex flex-col items-end gap-1.5'
            : 'inline-flex flex-col items-stretch sm:items-start gap-1'
        }
      >
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={feedback === 'prompting'}
          className={`${buttonClasses} ${className}`}
          aria-haspopup={isInstallable ? undefined : 'dialog'}
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback === 'prompting' ? 'ABRINDO...' : 'INSTALAR JOGO'}</span>
        </button>

        {statusNote && (
          <p
            role="status"
            aria-live="polite"
            className={`text-[11px] leading-snug text-[#e4cf98] ${
              variant === 'settings' ? 'text-right max-w-[240px]' : 'text-center sm:text-left max-w-[260px]'
            }`}
          >
            {statusNote}
          </p>
        )}
      </div>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isIOS ? 'Como instalar no iPhone ou iPad' : 'Como instalar o jogo'}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 sm:p-4 safe-area-inset backdrop-blur-sm"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="hud-panel w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border border-[#d9b25f]/35 p-5 sm:p-6 text-[#f3f2ea] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d9b25f]/40 bg-[#0f2e1f]">
                  {isIOS ? (
                    <Smartphone className="w-5 h-5 text-[#d9b25f]" aria-hidden="true" />
                  ) : (
                    <MonitorDown className="w-5 h-5 text-[#d9b25f]" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#f0cf80] leading-tight">
                    {isIOS
                      ? 'Como instalar no iPhone:'
                      : isAndroid
                        ? 'Como instalar no Android'
                        : 'Como instalar no computador'}
                  </h3>
                  <p className="text-xs text-[#b8c2b6] mt-0.5">
                    Amazônia — Guardiões da Vida
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fechar instruções de instalação"
                className="rounded-lg p-1.5 text-[#b8c2b6] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="mt-4 space-y-3">
                {!isIOSSafari && (
                  <p className="rounded-lg border border-[#d9b25f]/35 bg-[#d9b25f]/10 px-3 py-2 text-xs text-[#f0cf80]">
                    No iPhone e iPad, a instalação na Tela de Início funciona apenas pelo navegador <strong>Safari</strong>.
                  </p>
                )}

                <ol className="space-y-2.5 text-sm text-[#dce2d9]">
                  <li className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 p-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#163d29] text-[#d9b25f]">
                      <Compass className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <span>
                      <strong className="text-[#f3f2ea]">1.</strong> Abra o jogo pelo Safari.
                    </span>
                  </li>
                  <li className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 p-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#163d29] text-[#d9b25f]">
                      <Share className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <span>
                      <strong className="text-[#f3f2ea]">2.</strong> Toque no botão{' '}
                      <strong className="text-[#f0cf80]">Compartilhar</strong> na barra do Safari.
                    </span>
                  </li>
                  <li className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 p-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#163d29] text-[#d9b25f]">
                      <PlusSquare className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <span>
                      <strong className="text-[#f3f2ea]">3.</strong> Escolha{' '}
                      <strong className="text-[#f0cf80]">&ldquo;Adicionar à Tela de Início&rdquo;</strong>.
                    </span>
                  </li>
                  <li className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 p-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#163d29] text-[#34b878]">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <span>
                      <strong className="text-[#f3f2ea]">4.</strong> Confirme em{' '}
                      <strong className="text-[#f0cf80]">Adicionar</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm text-[#dce2d9]">
                <p className="text-xs text-[#c5cec4]">
                  Seu navegador não exibiu o diálogo automático de instalação agora. Você pode instalar manualmente usando o menu do navegador:
                </p>
                <ol className="space-y-2 text-sm">
                  <li className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/25 p-3">
                    <span className="font-mono-tabular text-xs font-bold text-[#d9b25f] mt-0.5">1</span>
                    <span>
                      {isAndroid
                        ? 'Toque no menu (⋮) no canto superior do Chrome ou Edge.'
                        : 'Clique no ícone de instalação na barra de endereço ou abra o menu do navegador (⋮).'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/25 p-3">
                    <span className="font-mono-tabular text-xs font-bold text-[#d9b25f] mt-0.5">2</span>
                    <span>
                      {isAndroid
                        ? 'Selecione "Instalar aplicativo" ou "Adicionar à tela inicial".'
                        : 'Escolha "Instalar Amazônia — Guardiões da Vida" (Chrome/Edge) ou "Adicionar ao Dock" (Safari macOS).'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/25 p-3">
                    <span className="font-mono-tabular text-xs font-bold text-[#34b878] mt-0.5">3</span>
                    <span>Após instalado, abra pelo ícone do app para jogar mesmo sem internet.</span>
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="game-btn-primary mt-5 w-full rounded-lg py-2.5 text-sm font-bold tracking-wide cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
