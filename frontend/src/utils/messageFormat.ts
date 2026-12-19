import type { ChatMessage, Message } from '../types/chat';

export function formatCurrentTime(): string {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function getDateGroupLabel(date: Date): string {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((todayStart.getTime() - msgStart.getTime()) / 86_400_000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

/**
 * Convert a backend Message record into a UI-ready ChatMessage without mutating server schema.
 */
export function toChatMessage(msg: Message, isNew = false): ChatMessage {
  const parsed = new Date(msg.created_at);
  const isValidDate = !Number.isNaN(parsed.getTime());

  const displayTime = isValidDate
    ? parsed.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : msg.created_at;
  const dateGroup = isValidDate ? getDateGroupLabel(parsed) : 'Today';

  return {
    ...msg,
    created_at: displayTime,
    ui: {
      status: 'sent',
      dateGroup,
      isNew,
    },
  };
}

/**
 * Deduplicate messages by ID and keep strict ascending server ID order.
 */
export function mergeMessagesById(
  existing: ChatMessage[],
  incoming: ChatMessage[]
): ChatMessage[] {
  const byId = new Map<number, ChatMessage>();
  for (const msg of existing) {
    byId.set(msg.id, msg);
  }
  for (const msg of incoming) {
    byId.set(msg.id, msg);
  }
  return Array.from(byId.values()).sort((a, b) => a.id - b.id);
}
