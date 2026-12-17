import { memo } from 'react';
import type { Channel, User } from '../../types/chat';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { BellIcon, HashIcon, MenuIcon, PanelRightIcon } from '../ui/Icons';

export interface ChatHeaderProps {
  channel: Channel;
  totalMembers: number;
  onlineUsers: User[];
  onOpenMobileSidebar: () => void;
  onToggleDetails: () => void;
}

export const ChatHeader = memo(function ChatHeader({
  channel,
  totalMembers,
  onlineUsers,
  onOpenMobileSidebar,
  onToggleDetails,
}: ChatHeaderProps) {
  return (
    <header className="z-20 flex h-16 shrink-0 items-center justify-between border-b border-subtle bg-surface/90 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {/* Mobile Sidebar Button */}
        <Button
          variant="app"
          onClick={onOpenMobileSidebar}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl lg:hidden"
          aria-label="Open channels"
        >
          <MenuIcon className="h-4.5 w-4.5" />
        </Button>

        {/* Channel Name & Meta */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <HashIcon className="h-4 w-4 shrink-0 text-coral" />
            <h2
              id="header-channel-name"
              className="truncate text-[16px] font-bold tracking-tight text-primary"
            >
              {channel.name}
            </h2>
          </div>
          <p id="header-channel-meta" className="truncate text-[12px] text-secondary">
            {totalMembers} members · {onlineUsers.length} online
          </p>
        </div>
      </div>

      {/* Right Header Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Overlapping Online Avatar Stack */}
        <div
          id="header-online-avatars"
          className="hidden items-center -space-x-2 sm:flex"
          title="Online in this channel"
        >
          {onlineUsers.map((u) => (
            <div
              key={u.id}
              className="rounded-full ring-2 ring-[var(--bg-surface)]"
              title={`${u.name} (Online)`}
            >
              <Avatar user={u} size="sm" showStatus={false} />
            </div>
          ))}
        </div>

        <div
          className="hidden h-5 w-px bg-subtle sm:block"
          style={{ backgroundColor: 'var(--border-subtle)' }}
        />

        {/* Quiet Space for Notifications (Planned for a future iteration) */}
        <div
          className="hidden h-9 w-9 items-center justify-center rounded-xl text-muted/60 sm:flex"
          title="Notifications — planned for a future iteration"
        >
          <BellIcon className="h-4.5 w-4.5" />
        </div>

        {/* Toggle Details Panel Button */}
        <Button
          id="details-toggle-btn"
          variant="app"
          onClick={onToggleDetails}
          className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[12.5px] font-semibold"
          aria-label="Toggle channel details"
          title="Channel details"
        >
          <PanelRightIcon className="h-4 w-4" />
          <span className="hidden md:inline">Details</span>
        </Button>
      </div>
    </header>
  );
});
