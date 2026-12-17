import type { Channel } from '../../types/chat';
import { Button } from '../ui/Button';
import { EmptyChatIllustration } from '../ui/Icons';

export interface EmptyChannelStateProps {
  channel: Channel;
  onQuickStart: (text: string) => void;
}

export default function EmptyChannelState({ channel, onQuickStart }: EmptyChannelStateProps) {
  return (
    <div className="mx-auto my-auto flex max-w-md flex-col items-center px-4 py-14 text-center">
      {/* Warm Custom SVG Illustration */}
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-subtle bg-surface shadow-soft">
        <EmptyChatIllustration className="h-10 w-10 text-coral" />
      </div>
      <h3 className="text-[18px] font-bold tracking-tight text-primary">
        Welcome to #{channel.name}
      </h3>
      <p className="mt-2 text-[13.5px] leading-relaxed text-secondary">
        This is the very beginning of your new channel. Share the slide outline, drop a quick
        hello, or kick off the prep list.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button
          variant="surface"
          onClick={() =>
            onQuickStart(
              'Hey team! I drafted a 6-slide outline for our final defense. Ready to review?'
            )
          }
          className="rounded-xl px-3.5 py-2 text-[12.5px] font-semibold"
        >
          Share slide outline
        </Button>
        <Button
          variant="surface"
          onClick={() =>
            onQuickStart('Who wants to handle the live demo section vs. architecture slides?')
          }
          className="rounded-xl px-3.5 py-2 text-[12.5px] font-semibold"
        >
          Divide demo roles
        </Button>
      </div>
    </div>
  );
}
