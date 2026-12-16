import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {Download, Smartphone, WifiOff, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
  mobileIconOnly?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  mobileIconOnly = false,
  className = '',
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [guideMode, setGuideMode] = useState<'ios' | 'android' | null>(null);

  useEffect(() => {
    if (!guideMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuideMode(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [guideMode]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'accepted' || result === 'dismissed') {
        return;
      }
    }
    if (isIOS) {
      setGuideMode('ios');
      return;
    }
    setGuideMode('android');
  };

  const buttonClasses =
    variant === 'full'
      ? `inline-flex w-full min-h-[40px] items-center justify-center gap-2 rounded-lg border-[1.5px] border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 text-sm font-semibold text-[var(--accent-ink)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white whitespace-nowrap cursor-pointer ${className}`
      : mobileIconOnly
        ? `inline-flex h-[38px] w-[38px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-[var(--accent)]/45 bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent-ink)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white whitespace-nowrap shrink-0 cursor-pointer sm:w-auto sm:px-3 ${className}`
        : `inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--accent)]/45 bg-[var(--accent-soft)] px-2.5 text-xs font-semibold text-[var(--accent-ink)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white whitespace-nowrap shrink-0 cursor-pointer sm:px-3 ${className}`;

  const modalNode =
    guideMode && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-[#0B0F17]/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="Panduan Install Aplikasi SIDAKERJA"
            onClick={() => setGuideMode(null)}
          >
            <div
              className="bi-card relative my-auto max-h-[90dvh] w-full max-w-md overflow-y-auto p-5 shadow-2xl sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold leading-snug text-[var(--ink-primary)] sm:text-lg">
                      {guideMode === 'ios'
                        ? 'Pasang SIDAKERJA di iPhone / iPad'
                        : 'Pasang SIDAKERJA di Android'}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Akses cepat seperti aplikasi dari layar utama HP
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideMode(null)}
                  aria-label="Tutup panduan"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {guideMode === 'ios' ? (
                <ol className="mt-4 space-y-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  <li>
                    <strong className="text-[var(--ink-primary)]">1.</strong> Ketuk tombol{' '}
                    <strong className="text-[var(--ink-primary)]">Bagikan (Share)</strong> di
                    bilah bawah Safari.
                  </li>
                  <li>
                    <strong className="text-[var(--ink-primary)]">2.</strong> Gulir ke bawah
                    lalu pilih{' '}
                    <strong className="text-[var(--ink-primary)]">
                      Tambahkan ke Layar Utama
                    </strong>
                    .
                  </li>
                  <li>
                    <strong className="text-[var(--ink-primary)]">3.</strong> Ketuk{' '}
                    <strong className="text-[var(--ink-primary)]">Tambah</strong> di pojok kanan
                    atas.
                  </li>
                </ol>
              ) : (
                <ol className="mt-4 space-y-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  <li>
                    <strong className="text-[var(--ink-primary)]">1.</strong> Buka SIDAKERJA di{' '}
                    <strong className="text-[var(--ink-primary)]">Google Chrome</strong> (atau
                    Samsung Internet / Edge) pada HP Android Anda.
                  </li>
                  <li>
                    <strong className="text-[var(--ink-primary)]">2.</strong> Ketuk ikon menu{' '}
                    <strong className="text-[var(--ink-primary)]">titik tiga (⋮)</strong> di
                    pojok kanan atas browser.
                  </li>
                  <li>
                    <strong className="text-[var(--ink-primary)]">3.</strong> Pilih{' '}
                    <strong className="text-[var(--ink-primary)]">
                      Tambahkan ke layar utama / Install aplikasi
                    </strong>
                    , lalu ketuk{' '}
                    <strong className="text-[var(--ink-primary)]">Install</strong>.
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setGuideMode(null)}
                className="bi-btn-primary mt-5 w-full min-h-[44px] py-2.5 text-sm"
              >
                Mengerti
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Install Aplikasi SIDAKERJA ke HP atau Perangkat"
        title={
          isInstallable
            ? 'Klik untuk langsung install SIDAKERJA di HP / perangkat Anda'
            : 'Pasang SIDAKERJA sebagai aplikasi di Android / HP'
        }
        className={buttonClasses}
      >
        {variant === 'full' ? (
          <>
            <Smartphone className="h-4 w-4 shrink-0" />
            <span>Install Aplikasi (PWA)</span>
          </>
        ) : (
          <>
            <Download className="h-4 w-4 shrink-0 sm:h-3.5 sm:w-3.5" />
            {!mobileIconOnly && <span className="sm:hidden">Install</span>}
            <span className="hidden sm:inline">Install App</span>
          </>
        )}
      </button>

      {modalNode}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-[500] mx-auto flex max-w-md items-center gap-2 rounded-lg bg-[#D97706] px-3.5 py-2.5 text-xs font-medium text-white shadow-lg md:bottom-4 md:left-auto md:right-4"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Mode Offline — Menampilkan data tersimpan di perangkat.</span>
    </div>
  );
};
