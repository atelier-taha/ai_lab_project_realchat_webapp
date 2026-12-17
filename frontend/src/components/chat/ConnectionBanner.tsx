import { memo } from 'react';
import type { ConnectionStatus } from '../../types/chat';
import { SpinnerIcon } from '../ui/Icons';

export interface ConnectionBannerProps {
  status: ConnectionStatus;
}

export const ConnectionBanner = memo(function ConnectionBanner({
  status,
}: ConnectionBannerProps) {
  const isVisible = status !== 'online';

  return (
    <div
      id="connection-banner-wrapper"
      className="z-10 overflow-hidden transition-all duration-300 ease-out"
      style={{
        maxHeight: isVisible ? '48px' : '0px',
        opacity: isVisible ? 1 : 0,
      }}
    >
      {status === 'reconnecting' && (
        <div
          id="connection-banner"
          className="flex items-center justify-center gap-2.5 border-b border-amberwarm/30 bg-amberwarm/15 px-4 py-2 text-[12.5px] font-semibold text-[#9A5E08] dark:text-amberwarm"
        >
          <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
          <span>Connection lost — reconnecting to Hearth...</span>
        </div>
      )}

      {status === 'restored' && (
        <div
          id="connection-banner"
          className="banner-green-pulse flex items-center justify-center gap-2.5 border-b border-sage/30 bg-sage/15 px-4 py-2 text-[12.5px] font-semibold text-[#236E4B] dark:text-sage"
        >
          <span className="pulse-green-dot h-2.5 w-2.5 rounded-full bg-sage" />
          <span>Back online — all caught up</span>
        </div>
      )}

      {status === 'online' && (
        <div
          id="connection-banner"
          className="flex items-center justify-center gap-2.5 border-b border-subtle px-4 py-2 text-[12.5px] font-semibold"
        />
      )}
    </div>
  );
});
