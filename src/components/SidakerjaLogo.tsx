import React from 'react';

export type SidakerjaLogoVariant = 'navbar' | 'sidebar' | 'footer' | 'auth' | 'mark';

interface SidakerjaLogoProps {
  variant?: SidakerjaLogoVariant;
  subtitle?: string;
  showWordmark?: boolean;
  className?: string;
}

const LOCKUP_HEIGHT_CLASSES: Record<'navbar' | 'sidebar', string> = {
  // Compact 24px -> 36px so Android navbars never overflow horizontally
  navbar: 'h-6 max-w-[116px] sm:h-9 sm:max-w-none w-auto object-contain shrink-0',
  // 32px mobile -> 36px desktop in sidebars
  sidebar: 'h-8 sm:h-9 w-auto object-contain shrink-0',
};

const ICON_HEIGHT_CLASSES: Record<'footer' | 'auth' | 'mark', string> = {
  // Compact 28px -> 32px in footer
  footer: 'h-7 sm:h-8 w-auto object-contain shrink-0',
  // 36px -> 40px in auth card headers
  auth: 'h-9 sm:h-10 w-auto object-contain shrink-0',
  // Standalone mark
  mark: 'h-8 sm:h-9 w-auto object-contain shrink-0',
};

const DARK_MODE_LOGO_ENHANCE =
  'dark:brightness-110 dark:drop-shadow-[0_1px_10px_rgba(255,255,255,0.16)]';

export const SidakerjaLogo: React.FC<SidakerjaLogoProps> = ({
  variant = 'navbar',
  subtitle,
  showWordmark = true,
  className = '',
}) => {
  if (variant === 'navbar' || variant === 'sidebar') {
    if (!showWordmark) {
      return (
        <img
          src="/images/logo-sidakerja-icon.png"
          alt="SIDAKERJA"
          className={`${LOCKUP_HEIGHT_CLASSES[variant]} ${DARK_MODE_LOGO_ENHANCE} ${className}`.trim()}
        />
      );
    }

    return (
      <span className={`inline-flex min-w-0 items-center gap-2.5 sm:gap-3 ${className}`.trim()}>
        <img
          src="/images/logo-sidakerja.png"
          alt="SIDAKERJA — Koneksi Karier & Peluang"
          className={`${LOCKUP_HEIGHT_CLASSES[variant]} ${DARK_MODE_LOGO_ENHANCE}`}
        />
        {subtitle && (
          <span className="hidden truncate border-l border-[var(--border-hairline)] pl-3 text-xs font-medium text-[var(--ink-secondary)] sm:inline-block">
            {subtitle}
          </span>
        )}
      </span>
    );
  }

  return (
    <img
      src="/images/logo-sidakerja-icon.png"
      alt="Logo SIDAKERJA"
      className={`${ICON_HEIGHT_CLASSES[variant]} ${DARK_MODE_LOGO_ENHANCE} ${className}`.trim()}
    />
  );
};
