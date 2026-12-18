import { memo, type RefObject } from 'react';
import type { ThemeMode, User } from '../../types/chat';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { MoonIcon, SlidersIcon, SunIcon } from '../ui/Icons';

export interface SidebarFooterProps {
  currentUser: User;
  theme: ThemeMode;
  demoButtonRef: RefObject<HTMLButtonElement | null>;
  onToggleDemoPopover: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleTheme: () => void;
  onOpenProfile: () => void;
}

export const SidebarFooter = memo(function SidebarFooter({
  currentUser,
  theme,
  demoButtonRef,
  onToggleDemoPopover,
  onToggleTheme,
  onOpenProfile,
}: SidebarFooterProps) {
  return (
    <div className="shrink-0 border-t border-subtle p-3">
      {/* Demo Controls Trigger Button */}
      <Button
        ref={demoButtonRef}
        id="demo-controls-btn"
        variant="surface"
        onClick={onToggleDemoPopover}
        className="mb-2.5 flex w-full items-center justify-between rounded-xl px-3 py-2 text-[12.5px] font-semibold"
      >
        <span className="flex items-center gap-2">
          <SlidersIcon className="h-4 w-4 text-coral" />
          Demo Controls
        </span>
        <span className="rounded-md bg-coral/12 px-1.5 py-0.5 text-[10.5px] font-semibold text-coral">
          Interactive
        </span>
      </Button>

      {/* Current User Strip + Light/Dark Toggle */}
      <div className="flex items-center justify-between rounded-xl px-2 py-1.5">
        <button
          type="button"
          onClick={onOpenProfile}
          className="btn-tactile flex min-w-0 flex-1 items-center gap-2.5 rounded-xl py-0.5 text-left hover-surface"
          title="Edit profile or switch account"
        >
          <div id="current-user-avatar" className="relative shrink-0">
            <Avatar user={currentUser} size="md" showStatus ringClass="ring-sidebar" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold text-primary">
              {currentUser.name}
            </div>
            <div className="text-[11px] font-medium text-sage">Online</div>
          </div>
        </button>

        {/* Light/Dark Theme Toggle */}
        <Button
          id="theme-toggle-btn"
          onClick={onToggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-subtle bg-surface text-secondary shadow-soft hover:text-primary"
          aria-label="Toggle light and dark theme"
          title="Switch theme"
        >
          <SunIcon className={`${theme === 'dark' ? '' : 'hidden'} h-4 w-4 text-amberwarm`} />
          <MoonIcon className={`${theme === 'dark' ? 'hidden' : ''} h-4 w-4`} />
        </Button>
      </div>
    </div>
  );
});
