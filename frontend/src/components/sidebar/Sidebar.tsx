import { memo, type RefObject } from 'react';
import type { Channel, ThemeMode, User } from '../../types/chat';
import { Button } from '../ui/Button';
import { CloseIcon, FlameIcon, SearchIcon } from '../ui/Icons';
import { ChannelList } from './ChannelList';
import { SidebarFooter } from './SidebarFooter';
import { TeammatesList } from './TeammatesList';

export interface SidebarProps {
  channels: Channel[];
  activeChannelId: number;
  users: User[];
  currentUser: User;
  onlineCount: number;
  theme: ThemeMode;
  isDesktop: boolean;
  sidebarOpenMobile: boolean;
  demoButtonRef: RefObject<HTMLButtonElement | null>;
  onSelectChannel: (channelId: number) => void;
  onOpenCreateChannel: () => void;
  onOpenProfile: () => void;
  onCloseMobileDrawers: () => void;
  onToggleDemoPopover: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleTheme: () => void;
}

export const Sidebar = memo(function Sidebar({
  channels,
  activeChannelId,
  users,
  currentUser,
  onlineCount,
  theme,
  isDesktop,
  sidebarOpenMobile,
  demoButtonRef,
  onSelectChannel,
  onOpenCreateChannel,
  onOpenProfile,
  onCloseMobileDrawers,
  onToggleDemoPopover,
  onToggleTheme,
}: SidebarProps) {
  const translateClass = isDesktop || sidebarOpenMobile ? 'translate-x-0' : '-translate-x-full';

  return (
    <aside
      id="sidebar"
      className={`fixed inset-y-0 left-0 z-40 flex w-[272px] shrink-0 ${translateClass} flex-col border-r border-subtle bg-sidebar transition-transform duration-250 ease-out lg:static lg:translate-x-0`}
    >
      {/* Workspace Header */}
      <div className="flex h-16 shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-coral text-white shadow-soft">
            <FlameIcon className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <h1 className="text-[15px] font-bold tracking-tight text-primary">Hearth</h1>
            <p className="text-[11.5px] font-medium text-secondary">CS-402 Capstone</p>
          </div>
        </div>

        {/* Close button (Mobile only) */}
        <Button
          variant="ghost"
          onClick={onCloseMobileDrawers}
          className="flex h-8 w-8 items-center justify-center rounded-xl lg:hidden"
          aria-label="Close sidebar"
        >
          <CloseIcon className="h-4.5 w-4.5" />
        </Button>
      </div>

      {/* Natural Space Left for Search (Planned for a future iteration) */}
      <div className="px-4 pb-3">
        <div
          className="flex h-9 items-center gap-2 rounded-xl border border-dashed border-subtle bg-app/50 px-3 text-[12.5px] text-muted"
          title="Search — planned for a future iteration"
        >
          <SearchIcon className="h-3.5 w-3.5 opacity-60" />
          <span className="opacity-75">Quick search...</span>
        </div>
      </div>

      {/* Channels & Teammates Scroll Area */}
      <div className="cozy-scroll flex-1 overflow-y-auto px-3 pb-4">
        <ChannelList
          channels={channels}
          activeChannelId={activeChannelId}
          sidebarOpenMobile={sidebarOpenMobile}
          onSelectChannel={onSelectChannel}
          onOpenCreateChannel={onOpenCreateChannel}
        />
        <TeammatesList
          users={users}
          currentUserId={currentUser.id}
          onlineCount={onlineCount}
        />
      </div>

      <SidebarFooter
        currentUser={currentUser}
        theme={theme}
        demoButtonRef={demoButtonRef}
        onToggleDemoPopover={onToggleDemoPopover}
        onToggleTheme={onToggleTheme}
        onOpenProfile={onOpenProfile}
      />
    </aside>
  );
});
