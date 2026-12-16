import React, {useEffect, useState} from 'react';

interface SplashLoadingScreenProps {
  /** Total display duration in milliseconds before fading out */
  durationMs?: number;
}

export const SplashLoadingScreen: React.FC<SplashLoadingScreenProps> = ({
  durationMs = 1350,
}) => {
  const [fadingOut, setFadingOut] = useState(false);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const fadeStartMs = prefersReducedMotion ? 200 : durationMs;
    const unmountDelayMs = prefersReducedMotion ? 150 : 350;

    let unmountTimer = 0;
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
      unmountTimer = window.setTimeout(() => {
        setMounted(false);
      }, unmountDelayMs);
    }, fadeStartMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [durationMs]);

  if (!mounted) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat SIDAKERJA"
      className={`fixed inset-0 z-[999] flex flex-col items-center justify-center bg-[var(--surface-canvas)] px-6 text-[var(--ink-primary)] transition-all duration-350 ease-out ${
        fadingOut ? 'pointer-events-none scale-[1.02] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Subtle brand ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="sk-splash-glow absolute left-1/2 top-1/2 h-72 w-72 rounded-full bg-gradient-to-tr from-[#0066FF] via-[#2E82FF] to-[#F97316] blur-3xl" />
      </div>

      {/* Animated logo lockup */}
      <div className="relative flex flex-col items-center">
        <div className="sk-splash-logo relative flex items-center justify-center">
          <img
            src="/images/logo-sidakerja.png"
            alt="SIDAKERJA — Koneksi Karier & Peluang"
            className="h-14 w-auto object-contain sm:h-16 dark:brightness-110 dark:drop-shadow-[0_2px_14px_rgba(255,255,255,0.16)]"
          />
        </div>

        {/* Sleek gradient loading bar */}
        <div className="mt-7 w-48 overflow-hidden rounded-full bg-[var(--border-hairline)] sm:w-56">
          <div className="sk-splash-bar h-1.5 w-full rounded-full bg-gradient-to-r from-[#0066FF] via-[#2E82FF] to-[#F97316]" />
        </div>

        <p className="bi-enter mt-3 text-center text-xs font-medium tracking-wide text-[var(--ink-secondary)]">
          Menyiapkan Portal Ketenagakerjaan Desa...
        </p>
      </div>
    </div>
  );
};
