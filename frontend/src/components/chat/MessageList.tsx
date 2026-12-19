import { lazy, memo, Suspense, useCallback, useState, type RefObject } from 'react';
import type { Channel, ChatMessage, User } from '../../types/chat';
import { Button } from '../ui/Button';
import { MessageItem } from './MessageItem';
import { NewMessagesPill } from './NewMessagesPill';

const MessageSkeleton = lazy(() => import('./MessageSkeleton'));
const EmptyChannelState = lazy(() => import('./EmptyChannelState'));

export interface MessageListProps {
  scrollRef: RefObject<HTMLDivElement | null>;
  channel: Channel;
  messages: ChatMessage[];
  users: Record<number, User>;
  currentUserId: number;
  editingMessageId: number | null;
  isLoadingSkeleton: boolean;
  hasMoreMessages?: boolean;
  loadingOlder?: boolean;
  unreadBelowCount: number;
  onScroll: () => void;
  onLoadOlder?: () => void;
  onScrollToBottomAndClear: () => void;
  onStartEdit: (msgId: number) => void;
  onCancelEdit: () => void;
  onSaveEdit: (msgId: number, text: string) => void;
  onDelete: (msgId: number) => void;
  onRetry: (msgId: number) => void;
  onQuickStart: (text: string) => void;
}

export const MessageList = memo(function MessageList({
  scrollRef,
  channel,
  messages,
  users,
  currentUserId,
  editingMessageId,
  isLoadingSkeleton,
  hasMoreMessages = false,
  loadingOlder = false,
  unreadBelowCount,
  onScroll,
  onLoadOlder,
  onScrollToBottomAndClear,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onRetry,
  onQuickStart,
}: MessageListProps) {
  const [touchActiveId, setTouchActiveId] = useState<number | null>(null);

  // Mobile tap to reveal message edit/delete actions below desktop breakpoint
  const handleToggleTouchActive = useCallback((msgId: number) => {
    if (window.innerWidth >= 1024) return;
    setTouchActiveId((prev) => (prev === msgId ? null : msgId));
  }, []);

  return (
    <div className="relative flex-1 overflow-hidden">
      {/* Scrollable Message List */}
      <div
        ref={scrollRef}
        id="messages-scroll"
        onScroll={onScroll}
        className="cozy-scroll h-full overflow-y-auto px-4 pb-6 pt-5 sm:px-7"
      >
        <div id="messages-container" className="mx-auto flex max-w-3xl flex-col">
          {isLoadingSkeleton ? (
            <Suspense fallback={null}>
              <MessageSkeleton />
            </Suspense>
          ) : messages.length === 0 ? (
            <Suspense fallback={null}>
              <EmptyChannelState channel={channel} onQuickStart={onQuickStart} />
            </Suspense>
          ) : (
            <>
              {hasMoreMessages && onLoadOlder && (
                <div className="mb-3 flex justify-center">
                  <Button
                    variant="surface"
                    disabled={loadingOlder}
                    onClick={onLoadOlder}
                    className="rounded-full px-3.5 py-1.5 text-[12px] font-semibold"
                  >
                    {loadingOlder ? 'Loading older messages...' : 'Load older messages'}
                  </Button>
                </div>
              )}
              {messages.map((msg, index) => {
                const prevMsg = messages[index - 1];
                const nextMsg = messages[index + 1];
                const showDateSeparator =
                  Boolean(msg.ui.dateGroup) &&
                  (!prevMsg || prevMsg.ui.dateGroup !== msg.ui.dateGroup);

                const isFirstInGroup =
                  !prevMsg ||
                  prevMsg.sender_id !== msg.sender_id ||
                  prevMsg.ui.dateGroup !== msg.ui.dateGroup;
                const isLastInGroup =
                  !nextMsg ||
                  nextMsg.sender_id !== msg.sender_id ||
                  nextMsg.ui.dateGroup !== msg.ui.dateGroup;

                const sender = users[msg.sender_id];
                if (!sender) return null;

                return (
                  <MessageItem
                    key={msg.id}
                    message={msg}
                    sender={sender}
                    isMe={msg.sender_id === currentUserId}
                    isFirstInGroup={isFirstInGroup}
                    isLastInGroup={isLastInGroup}
                    showDateSeparator={showDateSeparator}
                    isEditing={editingMessageId === msg.id}
                    isTouchActive={touchActiveId === msg.id}
                    onToggleTouchActive={handleToggleTouchActive}
                    onStartEdit={onStartEdit}
                    onCancelEdit={onCancelEdit}
                    onSaveEdit={onSaveEdit}
                    onDelete={onDelete}
                    onRetry={onRetry}
                  />
                );
              })}
            </>
          )}
        </div>
      </div>

      <NewMessagesPill unreadCount={unreadBelowCount} onClick={onScrollToBottomAndClear} />
    </div>
  );
});
