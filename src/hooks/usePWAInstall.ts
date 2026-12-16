import {useEffect, useState} from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

declare global {
  interface Window {
    __sidakerjaDeferredPrompt?: BeforeInstallPromptEvent | null;
    __sidakerjaInstalled?: boolean;
  }
}

export type InstallTriggerResult = 'accepted' | 'dismissed' | 'unavailable';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() =>
      typeof window !== 'undefined' ? window.__sidakerjaDeferredPrompt || null : null,
    );
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.__sidakerjaInstalled) : false,
  );
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true ||
      Boolean(window.__sidakerjaInstalled);
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const syncFromWindow = () => {
      setDeferredPrompt(window.__sidakerjaDeferredPrompt || null);
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      window.__sidakerjaDeferredPrompt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      window.__sidakerjaDeferredPrompt = null;
      window.__sidakerjaInstalled = true;
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    syncFromWindow();

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('sidakerja:pwa-prompt-ready', syncFromWindow);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('sidakerja:pwa-installed', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('sidakerja:pwa-prompt-ready', syncFromWindow);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('sidakerja:pwa-installed', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<InstallTriggerResult> => {
    const activePrompt = deferredPrompt || window.__sidakerjaDeferredPrompt;
    if (!activePrompt) return 'unavailable';
    try {
      await activePrompt.prompt();
      const {outcome} = await activePrompt.userChoice;
      window.__sidakerjaDeferredPrompt = null;
      setDeferredPrompt(null);
      if (outcome === 'accepted') {
        window.__sidakerjaInstalled = true;
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}
