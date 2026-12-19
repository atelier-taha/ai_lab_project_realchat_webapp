import { memo, useEffect, useRef, useState } from 'react';
import type { User } from '../../types/chat';
import { Button } from '../ui/Button';
import { PaperclipIcon, SendIcon } from '../ui/Icons';
import { TypingIndicator } from './TypingIndicator';

export interface DraftSeed {
  text: string;
  seq: number;
}

export interface MessageComposerProps {
  channelName: string;
  showTypingIndicator: boolean;
  typingUser: User;
  draftSeed: DraftSeed | null;
  onSendMessage: (text: string) => boolean;
  onTyping?: () => void;
}

/**
 * Owns its own input state so typing never re-renders the MessageList.
 */
export const MessageComposer = memo(function MessageComposer({
  channelName,
  showTypingIndicator,
  typingUser,
  draftSeed,
  onSendMessage,
  onTyping,
}: MessageComposerProps) {
  const [text, setText] = useState('');
  const [sendAnimKey, setSendAnimKey] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  // Populate input when user clicks a quick-start chip in an empty channel
  useEffect(() => {
    if (!draftSeed) return;
    setText(draftSeed.text);
    const frame = window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      resizeTextarea(el);
      el.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [draftSeed]);

  const submitCurrentText = () => {
    const sent = onSendMessage(text);
    if (!sent) return;

    setSendAnimKey((k) => k + 1);
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitCurrentText();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitCurrentText();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    resizeTextarea(e.target);
    onTyping?.();
  };

  return (
    <div className="shrink-0 px-4 pb-4 pt-1 sm:px-7 sm:pb-5">
      <div className="mx-auto max-w-3xl">
        <TypingIndicator visible={showTypingIndicator} user={typingUser} />

        {/* Comfortable Message Input Card */}
        <form
          id="composer-form"
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-2xl border border-subtle bg-surface p-2 shadow-soft transition-all duration-200 focus-within:border-coral/60 focus-within:shadow-elevated"
        >
          {/* Quiet Space Left for File Uploads (Planned for a future iteration) */}
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted/55"
            title="File uploads — planned for a future iteration"
          >
            <PaperclipIcon className="h-4.5 w-4.5" />
          </div>

          {/* Auto-expanding Textarea */}
          <textarea
            ref={textareaRef}
            id="message-input"
            rows={1}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={`Message #${channelName}...`}
            className="cozy-scroll max-h-32 min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-[14px] leading-relaxed text-primary placeholder:text-muted"
          />

          {/* Send Button with Pop & Flying Icon */}
          <Button
            key={sendAnimKey}
            id="send-btn"
            type="submit"
            variant="primary"
            className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl ${
              sendAnimKey > 0 ? 'send-btn-pop' : ''
            }`}
            aria-label="Send message"
          >
            <SendIcon
              id="send-btn-icon"
              className={`h-4.5 w-4.5 ${sendAnimKey > 0 ? 'icon-fly-out' : ''}`}
            />
          </Button>
        </form>
      </div>
    </div>
  );
});
