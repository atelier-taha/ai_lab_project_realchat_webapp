import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Channel } from '../../types/chat';
import { Badge } from '../ui/Badge';
import { HashIcon } from '../ui/Icons';

export interface ChannelListProps {
  channels: Channel[];
  activeChannelId: number;
  sidebarOpenMobile: boolean;
  onSelectChannel: (channelId: number) => void;
  onOpenCreateChannel: () => void;
}

export const ChannelList = memo(function ChannelList({
  channels,
  activeChannelId,
  sidebarOpenMobile,
  onSelectChannel,
  onOpenCreateChannel,
}: ChannelListProps) {
  const buttonRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const [highlightStyle, setHighlightStyle] = useState({ height: 40, top: 0 });

  const updateHighlight = useCallback(() => {
    const activeBtn = buttonRefs.current.get(activeChannelId);
    if (!activeBtn) return;
    setHighlightStyle({
      height: activeBtn.offsetHeight,
      top: activeBtn.offsetTop,
    });
  }, [activeChannelId]);

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(updateHighlight);
    return () => window.cancelAnimationFrame(frame);
  }, [updateHighlight, channels, sidebarOpenMobile]);

  useEffect(() => {
    window.addEventListener('resize', updateHighlight);
    return () => window.removeEventListener('resize', updateHighlight);
  }, [updateHighlight]);

  return (
    <div>
      {/* Channels Section Header */}
      <div className="mb-2 flex items-center justify-between px-2 pt-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Channels
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted">{channels.length}</span>
          <button
            type="button"
            onClick={onOpenCreateChannel}
            className="btn-tactile flex h-5 w-5 items-center justify-center rounded-md text-muted hover-surface hover:text-primary"
            title="Create channel or DM"
            aria-label="Create channel or DM"
          >
            +
          </button>
        </div>
      </div>

      {/* Channel List Container with Smooth Sliding Highlight */}
      <div id="channel-list-wrapper" className="relative">
        <div
          id="channel-highlight"
          className="pointer-events-none absolute left-0 right-0 top-0 rounded-xl"
          style={{
            height: `${highlightStyle.height}px`,
            transform: `translateY(${highlightStyle.top}px)`,
          }}
        />

        <nav id="channel-list" className="relative z-10 flex flex-col gap-1" aria-label="Channels">
          {channels.map((ch) => {
            const isActive = ch.id === activeChannelId;
            return (
              <button
                key={ch.id}
                ref={(el) => {
                  if (el) buttonRefs.current.set(ch.id, el);
                  else buttonRefs.current.delete(ch.id);
                }}
                type="button"
                data-channel-id={ch.slug}
                onClick={() => onSelectChannel(ch.id)}
                className={`btn-tactile group flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13.5px] transition-colors ${
                  isActive
                    ? 'font-semibold text-primary'
                    : 'font-medium text-secondary hover:text-primary'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <HashIcon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? 'text-coral' : 'text-muted group-hover:text-secondary'
                    }`}
                  />
                  <span className="truncate">{ch.name}</span>
                </span>
                {ch.unread > 0 && (
                  <Badge variant="coral-solid" className="ml-2">
                    {ch.unread}
                  </Badge>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
});
