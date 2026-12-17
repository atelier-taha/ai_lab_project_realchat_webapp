import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../../types/chat';
import { Button } from '../ui/Button';
import { BanIcon } from '../ui/Icons';

export interface MessageBubbleProps {
  message: ChatMessage;
  isMe: boolean;
  isEditing: boolean;
  radiusClass: string;
  onCancelEdit: () => void;
  onSaveEdit: (msgId: number, text: string) => void;
}

export function MessageBubble({
  message,
  isMe,
  isEditing,
  radiusClass,
  onCancelEdit,
  onSaveEdit,
}: MessageBubbleProps) {
  const [draft, setDraft] = useState(message.text);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!isEditing) return;
    setDraft(message.text);
    const el = textareaRef.current;
    if (el) {
      el.focus();
      el.setSelectionRange(message.text.length, message.text.length);
    }
  }, [isEditing, message.text]);

  if (message.deleted) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-2xl border border-dashed border-strong bg-app/70 px-3.5 py-2 text-[13px] italic text-muted">
        <BanIcon className="h-3.5 w-3.5 shrink-0 opacity-75" />
        <span>This message was deleted</span>
      </div>
    );
  }

  if (isEditing) {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        onSaveEdit(message.id, draft);
      } else if (e.key === 'Escape') {
        onCancelEdit();
      }
    };

    return (
      <div
        className="w-full min-w-[240px] max-w-[440px] rounded-2xl border border-coral/60 bg-surface p-2.5 shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <textarea
          ref={textareaRef}
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-primary"
        />
        <div className="mt-2 flex items-center justify-end gap-1.5">
          <Button
            variant="ghost"
            onClick={onCancelEdit}
            className="rounded-lg px-2.5 py-1 text-[12px] font-semibold"
          >
            Cancel
          </Button>
          <Button
            onClick={() => onSaveEdit(message.id, draft)}
            className="rounded-lg bg-coral px-3 py-1 text-[12px] font-semibold text-white hover:bg-[#F26846]"
          >
            Save
          </Button>
        </div>
      </div>
    );
  }

  if (isMe) {
    const statusClass =
      message.ui.status === 'sending'
        ? 'opacity-75'
        : message.ui.status === 'failed'
          ? 'opacity-90 ring-2 ring-coral/40'
          : '';
    return (
      <div
        className={`${radiusClass} ${statusClass} bg-coral px-4 py-2.5 text-[14px] leading-relaxed text-white shadow-soft`}
      >
        {message.text}
      </div>
    );
  }

  return (
    <div
      className={`${radiusClass} border border-subtle bg-bubble-other px-4 py-2.5 text-[14px] leading-relaxed text-primary shadow-soft`}
    >
      {message.text}
    </div>
  );
}
