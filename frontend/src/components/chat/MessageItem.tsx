import { memo } from 'react';
import type { ChatMessage, User } from '../../types/chat';
import { Avatar } from '../ui/Avatar';
import {
  AlertCircleIcon,
  CheckDoubleIcon,
  PencilIcon,
  SpinnerIcon,
  TrashIcon,
} from '../ui/Icons';
import { MessageBubble } from './MessageBubble';

export interface MessageItemProps {
  message: ChatMessage;
  sender: User;
  isMe: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  showDateSeparator: boolean;
  isEditing: boolean;
  isTouchActive: boolean;
  onToggleTouchActive: (msgId: number) => void;
  onStartEdit: (msgId: number) => void;
  onCancelEdit: () => void;
  onSaveEdit: (msgId: number, text: string) => void;
  onDelete: (msgId: number) => void;
  onRetry: (msgId: number) => void;
}

function getBubbleRadius(isMe: boolean, isFirst: boolean, isLast: boolean): string {
  if (isMe) {
    if (isFirst && !isLast) return 'rounded-2xl rounded-br-md';
    if (!isFirst && !isLast) return 'rounded-2xl rounded-r-md';
    if (!isFirst && isLast) return 'rounded-2xl rounded-tr-md';
    return 'rounded-2xl';
  }
  if (isFirst && !isLast) return 'rounded-2xl rounded-bl-md';
  if (!isFirst && !isLast) return 'rounded-2xl rounded-l-md';
  if (!isFirst && isLast) return 'rounded-2xl rounded-tl-md';
  return 'rounded-2xl';
}

export const MessageItem = memo(function MessageItem({
  message,
  sender,
  isMe,
  isFirstInGroup,
  isLastInGroup,
  showDateSeparator,
  isEditing,
  isTouchActive,
  onToggleTouchActive,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onRetry,
}: MessageItemProps) {
  const radiusClass = getBubbleRadius(isMe, isFirstInGroup, isLastInGroup);
  const topSpacing = isFirstInGroup ? 'mt-4' : 'mt-1';
  const springClass = message.ui.isNew ? 'msg-spring-in' : '';

  const renderStatus = () => {
    if (message.deleted) return null;

    if (isMe) {
      if (message.ui.status === 'sending') {
        return (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted">
            <SpinnerIcon className="h-3 w-3 animate-spin" />
            Sending...
          </span>
        );
      }

      if (message.ui.status === 'failed') {
        return (
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-coral">
            <AlertCircleIcon className="h-3.5 w-3.5" />
            Failed to send
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRetry(message.id);
              }}
              className="btn-tactile ml-0.5 rounded-lg bg-coral/12 px-2 py-0.5 text-[11px] font-semibold text-coral hover:bg-coral hover:text-white"
            >
              Retry
            </button>
          </span>
        );
      }

      return (
        <span className="inline-flex items-center gap-1 text-[11px] text-muted" title="Sent">
          {message.edited && <span className="italic">(edited)</span>}
          <span>{message.created_at}</span>
          <CheckDoubleIcon className="h-3.5 w-3.5 text-sage" />
        </span>
      );
    }

    return (
      <span className="text-[11px] text-muted">
        {message.created_at} {message.edited && <span className="italic">(edited)</span>}
      </span>
    );
  };

  const showHoverActions = isMe && !message.deleted && !isEditing && message.ui.status !== 'sending';
  const showMyMetaRow =
    isLastInGroup ||
    message.ui.status === 'failed' ||
    message.ui.status === 'sending' ||
    message.edited;

  return (
    <>
      {showDateSeparator && message.ui.dateGroup && (
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <span className="rounded-full border border-subtle bg-surface px-3 py-0.5 text-[11px] font-semibold text-secondary shadow-soft">
            {message.ui.dateGroup}
          </span>
          <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
        </div>
      )}

      {isMe ? (
        <div
          className={`msg-row group flex flex-col items-end ${topSpacing} ${springClass} ${
            isTouchActive ? 'touch-active' : ''
          }`}
          data-msg-id={message.id}
          onClick={() => onToggleTouchActive(message.id)}
        >
          <div className="flex max-w-[85%] items-center justify-end sm:max-w-[74%]">
            {showHoverActions && (
              <div className="msg-actions mr-1.5 flex shrink-0 items-center gap-0.5 self-center rounded-xl border border-subtle bg-surface p-1 shadow-soft">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartEdit(message.id);
                  }}
                  className="btn-tactile flex h-7 w-7 items-center justify-center rounded-lg text-secondary hover-surface hover:text-primary"
                  title="Edit message"
                  aria-label="Edit message"
                >
                  <PencilIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(message.id);
                  }}
                  className="btn-tactile flex h-7 w-7 items-center justify-center rounded-lg text-secondary hover:bg-coral/12 hover:text-coral"
                  title="Delete message"
                  aria-label="Delete message"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="min-w-0">
              <MessageBubble
                message={message}
                isMe
                isEditing={isEditing}
                radiusClass={radiusClass}
                onCancelEdit={onCancelEdit}
                onSaveEdit={onSaveEdit}
              />
            </div>
          </div>

          {showMyMetaRow && (
            <div className="mt-1 flex items-center justify-end px-1">{renderStatus()}</div>
          )}
        </div>
      ) : (
        <div
          className={`msg-row flex items-start gap-2.5 ${topSpacing} ${springClass}`}
          data-msg-id={message.id}
        >
          <div className="w-9 shrink-0 pt-0.5">
            {isFirstInGroup && <Avatar user={sender} size="md" showStatus ringClass="ring-app" />}
          </div>
          <div className="flex min-w-0 max-w-[82%] flex-col items-start sm:max-w-[72%]">
            {isFirstInGroup && (
              <div className="mb-1 flex items-baseline gap-2 px-1">
                <span className="text-[12.5px] font-bold text-primary">{sender.name}</span>
              </div>
            )}
            <MessageBubble
              message={message}
              isMe={false}
              isEditing={false}
              radiusClass={radiusClass}
              onCancelEdit={onCancelEdit}
              onSaveEdit={onSaveEdit}
            />
            {isLastInGroup && <div className="mt-1 px-1">{renderStatus()}</div>}
          </div>
        </div>
      )}
    </>
  );
});
