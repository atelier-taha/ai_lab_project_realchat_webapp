import type { ReactNode } from 'react';

export type BadgeVariant = 'coral-solid' | 'coral-soft' | 'neutral' | 'muted';

export interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  'coral-solid':
    'flex h-5 min-w-[20px] items-center justify-center rounded-full bg-coral px-1.5 text-[11px] font-bold text-white',
  'coral-soft': 'rounded-full bg-coral/15 px-2 py-0.5 text-[10.5px] font-semibold text-coral',
  neutral: 'rounded-full bg-app px-2 py-0.5 text-[11px] font-semibold text-secondary',
  muted: 'rounded-full bg-subtle px-2 py-0.5 text-[10.5px] font-semibold text-muted',
};

/**
 * Compact pill badge for unread counts, status tags, and member counts.
 */
export function Badge({ variant = 'neutral', className = '', children }: BadgeProps) {
  return <span className={`${BADGE_CLASSES[variant]} ${className}`.trim()}>{children}</span>;
}
