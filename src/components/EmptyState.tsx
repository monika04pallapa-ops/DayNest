import React from 'react';
import EmptyMascot, { type EmptyKind } from './EmptyMascot';

export function EmptyState({
  icon,
  mascot,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  mascot?: EmptyKind;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="dn-card p-8 text-center flex flex-col items-center justify-center">
      {mascot && <EmptyMascot kind={mascot} />}
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
      >
        {icon}
      </div>
      <h3 className="text-base font-bold">{title}</h3>
      <p className="text-sm mt-1 max-w-sm" style={{ color: 'var(--text-secondary)' }}>
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
