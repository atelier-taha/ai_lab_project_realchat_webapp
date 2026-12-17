import { useEffect, useRef, type RefObject } from 'react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import {
  AlertCircleIcon,
  ChatBubbleIcon,
  CloseIcon,
  SpinnerIcon,
  WifiIcon,
} from '../ui/Icons';

export interface DemoControlsPopoverProps {
  typingVisible: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onToggleTyping: () => void;
  onIncomingMessage: () => void;
  onFailedMessage: () => void;
  onDisconnectReconnect: () => void;
  onLoadingSkeleton: () => void;
}

export default function DemoControlsPopover({
  typingVisible,
  triggerRef,
  onClose,
  onToggleTyping,
  onIncomingMessage,
  onFailedMessage,
  onDisconnectReconnect,
  onLoadingSkeleton,
}: DemoControlsPopoverProps) {
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        (!triggerRef.current || !triggerRef.current.contains(target))
      ) {
        onClose();
      }
    };

    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [onClose, triggerRef]);

  return (
    <div
      ref={popoverRef}
      id="demo-popover"
      className="fixed bottom-20 left-4 z-50 w-[264px] rounded-2xl border border-subtle bg-surface p-3.5 shadow-elevated sm:bottom-20 sm:left-4"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <div>
          <h4 className="text-[13px] font-bold text-primary">Demo Controls</h4>
          <p className="text-[11px] text-secondary">Trigger live states & animations</p>
        </div>
        <Button
          variant="ghost"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-lg"
          aria-label="Close demo controls"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex flex-col gap-1.5">
        <Button
          onClick={onToggleTyping}
          className="flex items-center justify-between rounded-xl border border-subtle bg-app px-3 py-2 text-left text-[12.5px] font-medium text-primary hover:border-coral/40"
        >
          <span>Toggle &quot;Ali is typing...&quot;</span>
          <Badge variant={typingVisible ? 'coral-soft' : 'muted'}>
            {typingVisible ? 'On' : 'Off'}
          </Badge>
        </Button>

        <Button
          onClick={onIncomingMessage}
          className="flex items-center justify-between rounded-xl border border-subtle bg-app px-3 py-2 text-left text-[12.5px] font-medium text-primary hover:border-coral/40"
        >
          <span>Receive New Message</span>
          <ChatBubbleIcon className="h-3.5 w-3.5 text-secondary" />
        </Button>

        <Button
          onClick={onFailedMessage}
          className="flex items-center justify-between rounded-xl border border-subtle bg-app px-3 py-2 text-left text-[12.5px] font-medium text-primary hover:border-coral/40"
        >
          <span>Trigger Failed Message</span>
          <AlertCircleIcon className="h-3.5 w-3.5 text-amberwarm" />
        </Button>

        <Button
          onClick={onDisconnectReconnect}
          className="flex items-center justify-between rounded-xl border border-subtle bg-app px-3 py-2 text-left text-[12.5px] font-medium text-primary hover:border-coral/40"
        >
          <span>Simulate Disconnect</span>
          <WifiIcon className="h-3.5 w-3.5 text-sage" />
        </Button>

        <Button
          onClick={onLoadingSkeleton}
          className="flex items-center justify-between rounded-xl border border-subtle bg-app px-3 py-2 text-left text-[12.5px] font-medium text-primary hover:border-coral/40"
        >
          <span>Preview Loading State</span>
          <SpinnerIcon className="h-3.5 w-3.5 text-secondary" />
        </Button>
      </div>
    </div>
  );
}
