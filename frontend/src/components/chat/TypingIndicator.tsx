import { memo } from 'react';
import type { User } from '../../types/chat';
import { Avatar } from '../ui/Avatar';

export interface TypingIndicatorProps {
  visible: boolean;
  user: User;
}

export const TypingIndicator = memo(function TypingIndicator({
  visible,
  user,
}: TypingIndicatorProps) {
  return (
    <div
      id="typing-indicator"
      className={`mb-2 flex h-5 items-center gap-2 px-1 transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      aria-live="polite"
    >
      <div id="typing-avatar" className="shrink-0">
        <Avatar user={user} size="xs" showStatus={false} />
      </div>
      <span id="typing-text" className="text-[12px] font-medium text-secondary">
        {user.shortName} is typing
      </span>
      <span className="flex items-center gap-1 pt-0.5">
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-coral" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-coral" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-coral" />
      </span>
    </div>
  );
});
