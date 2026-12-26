import {useCallback, useEffect, useState} from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export type PWAPlatform = 'ios' | 'android' | 'desktop';
export type PWAInstallFeedback = 'none' | 'prompting' | 'accepted' | 'dismissed' | 'error';

export function detectPWAPlatform(userAgent = '', maxTouchPoints = 0): {
  platform: PWAPlatform;
  isIOS: boolean;
  isIOSSafari: boolean;
  isAndroid: boolean;
} {
  const ua = userAgent.toLowerCase();
  const isIPhoneOrIPad = /iphone|ipad|ipod/.test(ua);
  const isIPadOSDesktopUA = ua.includes('macintosh') && maxTouchPoints > 1;
  const isIOS = isIPhoneOrIPad || isIPadOSDesktopUA;
  const isIOSOtherBrowser = /crios|fxios|edgios|opios|chrome|firefox|edg/.test(ua);
  const isIOSSafari = isIOS && /safari/.test(ua) && !isIOSOtherBrowser;
  const isAndroid = !isIOS && /android/.test(ua);
  const platform: PWAPlatform = isIOS ? 'ios' : isAndroid ? 'android' : 'desktop';
  return {platform, isIOS, isIOSSafari, isAndroid};
}

export function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & {standalone?: boolean};
  if (nav.standalone === true) return true;
  if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) {
    return true;
  }
  if (typeof window.matchMedia === 'function') {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
    // Only treat fullscreen display-mode as installed when it is NOT triggered
    // by the in-game "Tela Cheia" button (document.fullscreenElement).
    const inDomFullscreen =
      typeof document !== 'undefined' && Boolean(document.fullscreenElement);
    if (!inDomFullscreen && window.matchMedia('(display-mode: fullscreen)').matches) {
      return true;
    }
  }
  return false;
}

// Module-level shared store so MainMenu and SettingsModal share the captured
// beforeinstallprompt event even when SettingsModal mounts after the event fired.
interface SharedPWAState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  feedback: PWAInstallFeedback;
}

const listeners = new Set<() => void>();
let initialized = false;
let promptingInFlight = false;
let sharedState: SharedPWAState = {
  deferredPrompt: null,
  isInstalled: false,
  feedback: 'none',
};

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function updateSharedState(partial: Partial<SharedPWAState>) {
  sharedState = {...sharedState, ...partial};
  notifyListeners();
}

function syncStandaloneStatus() {
  const standalone = detectStandaloneMode();
  if (standalone && !sharedState.isInstalled) {
    updateSharedState({
      isInstalled: true,
      deferredPrompt: null,
      feedback: 'accepted',
    });
  }
}

function initGlobalListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  sharedState = {
    ...sharedState,
    isInstalled: detectStandaloneMode(),
  };

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    const standalone = detectStandaloneMode();
    updateSharedState({
      deferredPrompt: standalone ? null : (e as BeforeInstallPromptEvent),
      isInstalled: standalone || sharedState.isInstalled,
      feedback: standalone || sharedState.isInstalled ? 'accepted' : 'none',
    });
  });

  window.addEventListener('appinstalled', () => {
    updateSharedState({
      isInstalled: true,
      deferredPrompt: null,
      feedback: 'accepted',
    });
  });

  window.addEventListener('focus', syncStandaloneStatus);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        syncStandaloneStatus();
      }
    });
  }

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        updateSharedState({
          isInstalled: true,
          deferredPrompt: null,
          feedback: 'accepted',
        });
      }
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onDisplayModeChange);
    }
  }
}

export function usePWAInstall() {
  initGlobalListeners();

  const [state, setState] = useState<SharedPWAState>(() => ({
    ...sharedState,
    isInstalled: sharedState.isInstalled || detectStandaloneMode(),
  }));

  const [deviceInfo] = useState(() => {
    if (typeof window === 'undefined') {
      return detectPWAPlatform('', 0);
    }
    return detectPWAPlatform(window.navigator.userAgent, window.navigator.maxTouchPoints ?? 0);
  });

  useEffect(() => {
    const sync = () => setState({...sharedState});
    listeners.add(sync);
    syncStandaloneStatus();
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (promptingInFlight) return 'unavailable';
    const promptEvent = sharedState.deferredPrompt;
    if (!promptEvent || sharedState.isInstalled) return 'unavailable';

    promptingInFlight = true;
    updateSharedState({feedback: 'prompting'});
    try {
      await promptEvent.prompt();
      const {outcome} = await promptEvent.userChoice;
      // Chromium invalidates a BeforeInstallPromptEvent after one prompt() call.
      if (outcome === 'accepted') {
        updateSharedState({
          deferredPrompt: null,
          feedback: 'accepted',
          // Wait for appinstalled or standalone mode; do not fake install prematurely
          // if browser still finalizes, though accepting on Chromium triggers appinstalled.
        });
        return 'accepted';
      }
      updateSharedState({
        deferredPrompt: null,
        feedback: 'dismissed',
      });
      return 'dismissed';
    } catch {
      updateSharedState({
        deferredPrompt: null,
        feedback: 'error',
      });
      return 'unavailable';
    } finally {
      promptingInFlight = false;
    }
  }, []);

  const clearFeedback = useCallback(() => {
    if (sharedState.feedback !== 'none') {
      updateSharedState({feedback: 'none'});
    }
  }, []);

  return {
    isInstallable: Boolean(state.deferredPrompt) && !state.isInstalled,
    isInstalled: state.isInstalled,
    feedback: state.feedback,
    platform: deviceInfo.platform,
    isIOS: deviceInfo.isIOS,
    isIOSSafari: deviceInfo.isIOSSafari,
    isAndroid: deviceInfo.isAndroid,
    install,
    clearFeedback,
  };
}