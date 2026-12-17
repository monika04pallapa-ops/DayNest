import React from 'react';

export function DayNestLogo({
  size = 'md',
  showTagline = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}) {
  const iconSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9';
  const titleClass =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-2xl flex items-center justify-center shrink-0 shadow-sm`}
        style={{
          background: 'var(--accent)',
          color: 'var(--accent-fg)',
        }}
      >
        <svg viewBox="0 0 36 36" fill="none" className="w-6 h-6" aria-hidden="true">
          {/* Cozy stylized nest arc + rising sun + sparkle */}
          <circle cx="18" cy="14" r="5.5" fill="currentColor" opacity="0.95" />
          <path
            d="M7 19.5C9.2 25.2 13.3 28 18 28C22.7 28 26.8 25.2 29 19.5"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M10.5 22.5C12.8 25.2 15.3 26.3 18 26.3C20.7 26.3 23.2 25.2 25.5 22.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M27.5 8.5L28.3 10.5L30.3 11.3L28.3 12.1L27.5 14.1L26.7 12.1L24.7 11.3L26.7 10.5L27.5 8.5Z"
            fill="currentColor"
          />
        </svg>
      </div>
      <div className="leading-tight">
        <div
          className={`font-display font-extrabold tracking-tight ${titleClass}`}
          style={{ color: 'var(--text-primary)' }}
        >
          DayNest
        </div>
        {showTagline && (
          <div
            className="text-[11px] font-medium tracking-wide"
            style={{ color: 'var(--text-muted)' }}
          >
            Your days. Your space. Your growth.
          </div>
        )}
      </div>
    </div>
  );
}
