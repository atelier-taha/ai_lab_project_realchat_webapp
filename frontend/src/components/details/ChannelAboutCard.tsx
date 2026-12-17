import { memo } from 'react';
import type { Channel } from '../../types/chat';
import { PinIcon } from '../ui/Icons';

export interface ChannelAboutCardProps {
  channel: Channel;
  onlineCount: number;
}

export const ChannelAboutCard = memo(function ChannelAboutCard({
  channel,
  onlineCount,
}: ChannelAboutCardProps) {
  return (
    <>
      {/* About Channel Card */}
      <div className="mb-4 rounded-2xl border border-subtle bg-surface p-4 shadow-soft">
        <div className="mb-1.5 flex items-center gap-1.5 text-[13.5px] font-bold text-primary">
          <span className="text-coral">#</span>
          <span id="details-channel-name">{channel.name}</span>
        </div>
        <p id="details-channel-desc" className="text-[12.5px] leading-relaxed text-secondary">
          {channel.desc}
        </p>
        <div className="mt-3 flex items-center gap-3 border-t border-subtle pt-3 text-[11.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sage" />
            <span id="details-online-label">{onlineCount} online now</span>
          </span>
          <span>·</span>
          <span id="details-created-label">{channel.created}</span>
        </div>
      </div>

      {/* Pinned Note Card */}
      <div className="mb-4 rounded-2xl border border-subtle bg-surface p-4 shadow-soft">
        <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-muted">
          <PinIcon className="h-3.5 w-3.5 text-amberwarm" />
          Pinned Milestone
        </div>
        <p id="details-pinned-note" className="text-[12.5px] leading-relaxed text-primary">
          {channel.pinned}
        </p>
      </div>
    </>
  );
});
