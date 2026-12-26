import {Maximize2, RotateCw} from 'lucide-react';
import {useEffect, useState} from 'react';

/**
 * Visual fallback for browsers (such as iOS Safari) that do not support
 * locking screen orientation programmatically. Appears only on small portrait viewports.
 */
export function OrientationPrompt() {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = () => {
      const portrait = window.innerHeight > window.innerWidth;
      const small = window.innerWidth < 680;
      setIsPortraitMobile(portrait && small);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!isPortraitMobile || dismissed) return null;

  const requestLandscape = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
      }
    } catch {
      // Browser declined lock; user can rotate manually
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#071710]/96 p-6 text-center backdrop-blur-md">
      <div className="max-w-xs space-y-4">
        <RotateCw className="mx-auto h-12 w-12 text-[#d9b25f]" aria-hidden="true" />
        <h2 className="font-display text-xl font-semibold text-[#f3f2ea]">
          Gire o aparelho para jogar
        </h2>
        <p className="text-sm text-[#b8c2b6] leading-relaxed">
          Para a melhor experiência na floresta e acesso confortável aos controles virtuais, utilize o celular na horizontal.
        </p>
        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => void requestLandscape()}
            className="game-btn-primary inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold min-h-[44px] cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" aria-hidden="true" />
            <span>Tela cheia e horizontal</span>
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="game-btn-secondary rounded-lg px-4 py-2.5 text-xs font-medium min-h-[44px] cursor-pointer"
          >
            Continuar na vertical
          </button>
        </div>
      </div>
    </div>
  );
}
