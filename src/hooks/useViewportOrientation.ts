import {useEffect, useState} from 'react';

export interface ViewportOrientationState {
  width: number;
  height: number;
  isPortrait: boolean;
  isLandscape: boolean;
  isTouchDevice: boolean;
  isCompact: boolean;
  isNarrowPortrait: boolean;
  isCompactLandscape: boolean;
  isLargeDesktop: boolean;
}

function readViewportState(): ViewportOrientationState {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      isPortrait: false,
      isLandscape: true,
      isTouchDevice: false,
      isCompact: false,
      isNarrowPortrait: false,
      isCompactLandscape: false,
      isLargeDesktop: true,
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const mqPortrait =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(orientation: portrait)').matches
      : height > width;
  const isPortrait = width !== height ? height > width : mqPortrait;
  const isLandscape = !isPortrait;
  const isTouchDevice =
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);

  const isNarrowPortrait = isPortrait && width < 768;
  const isCompactLandscape = isLandscape && (height < 580 || width < 1024 || isTouchDevice);
  const isCompact = isNarrowPortrait || isCompactLandscape || isTouchDevice;
  const isLargeDesktop = isLandscape && width >= 1024 && height >= 580 && !isTouchDevice;

  return {
    width,
    height,
    isPortrait,
    isLandscape,
    isTouchDevice,
    isCompact,
    isNarrowPortrait,
    isCompactLandscape,
    isLargeDesktop,
  };
}

/**
 * Tracks viewport dimensions, orientation, and touch capability dynamically.
 * Updates immediately on resize, orientationchange, and media-query changes
 * so dialogues, HUD feedback, and map controls adapt cleanly on rotation.
 */
export function useViewportOrientation(): ViewportOrientationState {
  const [state, setState] = useState<ViewportOrientationState>(() => readViewportState());

  useEffect(() => {
    const sync = () => setState(readViewportState());
    sync();

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);

    const mqOrientation =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(orientation: portrait)')
        : null;
    const mqPointer =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;

    if (mqOrientation && typeof mqOrientation.addEventListener === 'function') {
      mqOrientation.addEventListener('change', sync);
    }
    if (mqPointer && typeof mqPointer.addEventListener === 'function') {
      mqPointer.addEventListener('change', sync);
    }

    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      if (mqOrientation && typeof mqOrientation.removeEventListener === 'function') {
        mqOrientation.removeEventListener('change', sync);
      }
      if (mqPointer && typeof mqPointer.removeEventListener === 'function') {
        mqPointer.removeEventListener('change', sync);
      }
    };
  }, []);

  return state;
}
