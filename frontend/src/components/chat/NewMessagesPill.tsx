import { memo } from 'react';
import { Button } from '../ui/Button';
import { ArrowDownIcon } from '../ui/Icons';

export interface NewMessagesPillProps {
  unreadCount: number;
  onClick: () => void;
}

export const NewMessagesPill = memo(function NewMessagesPill({
  unreadCount,
  onClick,
}: NewMessagesPillProps) {
  if (unreadCount <= 0) return null;

  const label = unreadCount === 1 ? 'New message' : `${unreadCount} new messages`;

  return (
    <Button
      id="new-messages-pill"
      onClick={onClick}
      className="pill-pop-in absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-coral/30 bg-surface px-4 py-2 text-[12.5px] font-semibold text-primary shadow-elevated"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-coral text-white">
        <ArrowDownIcon className="h-3 w-3" />
      </span>
      <span id="new-messages-pill-text">{label}</span>
    </Button>
  );
});
