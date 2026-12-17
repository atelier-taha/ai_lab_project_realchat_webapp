import { memo } from 'react';
import type { User } from '../../types/chat';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';
export type AvatarRing = 'ring-surface' | 'ring-sidebar' | 'ring-app';

export interface AvatarProps {
  user: User;
  size?: AvatarSize;
  showStatus?: boolean;
  ringClass?: AvatarRing;
}

const SIZE_CONFIG: Record<AvatarSize, { box: string; dot: string }> = {
  xs: { box: 'h-5 w-5 text-[9px]', dot: 'h-2 w-2 -bottom-0.5 -right-0.5 border' },
  sm: { box: 'h-7 w-7 text-[10.5px]', dot: 'h-2.5 w-2.5 -bottom-0.5 -right-0.5 border-[1.5px]' },
  md: { box: 'h-9 w-9 text-[12px]', dot: 'h-2.5 w-2.5 bottom-0 right-0 border-2' },
  lg: { box: 'h-10 w-10 text-[13px]', dot: 'h-3 w-3 bottom-0 right-0 border-2' },
};

const RING_BORDER_MAP: Record<AvatarRing, string> = {
  'ring-sidebar': 'border-[var(--bg-sidebar)]',
  'ring-app': 'border-[var(--bg-app)]',
  'ring-surface': 'border-[var(--bg-surface)]',
};

/**
 * Circular initials avatar with optional online/offline status dot.
 */
export const Avatar = memo(function Avatar({
  user,
  size = 'md',
  showStatus = true,
  ringClass = 'ring-surface',
}: AvatarProps) {
  const cfg = SIZE_CONFIG[size];
  const dotColor = user.online ? 'bg-sage' : 'bg-[#B5ACA3] dark:bg-[#5E5650]';
  const ringBorder = RING_BORDER_MAP[ringClass];

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-tight ${cfg.box}`}
      style={{ backgroundColor: user.bg, color: user.fg }}
    >
      <span>{user.initials}</span>
      {showStatus && (
        <span
          className={`absolute rounded-full ${cfg.dot} ${dotColor} ${ringBorder}`}
          title={user.online ? 'Online' : 'Offline'}
        />
      )}
    </div>
  );
});
