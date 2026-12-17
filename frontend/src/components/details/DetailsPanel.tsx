import { memo } from 'react';
import type { Channel, User } from '../../types/chat';
import { Button } from '../ui/Button';
import { CloseIcon } from '../ui/Icons';
import { ChannelAboutCard } from './ChannelAboutCard';
import { ChannelMembersCard } from './ChannelMembersCard';

export interface DetailsPanelProps {
  channel: Channel;
  users: User[];
  onlineCount: number;
  isDesktop: boolean;
  detailsOpenDesktop: boolean;
  detailsOpenMobile: boolean;
  onToggleDetails: () => void;
}

export const DetailsPanel = memo(function DetailsPanel({
  channel,
  users,
  onlineCount,
  isDesktop,
  detailsOpenDesktop,
  detailsOpenMobile,
  onToggleDetails,
}: DetailsPanelProps) {
  const desktopCollapsed = isDesktop && !detailsOpenDesktop;
  const mobileHidden = !isDesktop && !detailsOpenMobile;

  return (
    <aside
      id="details-panel"
      className={`details-panel-transition fixed inset-y-0 right-0 z-40 flex w-[296px] shrink-0 flex-col border-l border-subtle bg-sidebar lg:static lg:translate-x-0 ${
        mobileHidden ? 'translate-x-full' : 'translate-x-0'
      } ${desktopCollapsed ? 'border-l-0 overflow-hidden' : ''}`}
      style={
        isDesktop
          ? {
              width: detailsOpenDesktop ? '296px' : '0px',
              opacity: detailsOpenDesktop ? 1 : 0,
            }
          : {
              width: '296px',
              opacity: 1,
            }
      }
    >
      {/* Details Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-subtle px-5">
        <h3 className="text-[14px] font-bold tracking-tight text-primary">Channel Details</h3>
        <Button
          variant="ghost"
          onClick={onToggleDetails}
          className="flex h-8 w-8 items-center justify-center rounded-xl"
          aria-label="Close details panel"
        >
          <CloseIcon className="h-4 w-4" />
        </Button>
      </div>

      {/* Details Scroll Body */}
      <div className="cozy-scroll flex-1 overflow-y-auto p-4">
        <ChannelAboutCard channel={channel} onlineCount={onlineCount} />
        <ChannelMembersCard users={users} />
      </div>
    </aside>
  );
});
