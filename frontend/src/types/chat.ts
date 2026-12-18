export type ThemeMode = 'light' | 'dark';

export type ConnectionStatus = 'online' | 'reconnecting' | 'restored';

export type MessageDeliveryStatus = 'sending' | 'sent' | 'failed';

/**
 * Core message schema matching the upcoming FastAPI backend contract.
 */
export interface Message {
  id: number;
  channel_id: number;
  sender_id: number;
  text: string;
  created_at: string;
  edited: boolean;
  deleted: boolean;
}

/**
 * Frontend-only presentation state kept separate from backend Message fields.
 */
export interface MessageUIState {
  status: MessageDeliveryStatus;
  dateGroup: string;
  isNew?: boolean;
}

/**
 * Message enriched with its separate `ui` state field for rendering.
 */
export interface ChatMessage extends Message {
  ui: MessageUIState;
}

export type ChannelType = 'public' | 'private' | 'dm';

export interface User {
  id: number;
  name: string;
  shortName: string;
  email?: string;
  title?: string;
  role: string;
  online: boolean;
  initials: string;
  bg: string;
  fg: string;
}

export interface Channel {
  id: number;
  slug: string;
  name: string;
  desc: string;
  created: string;
  pinned: string;
  unread: number;
  type?: ChannelType;
  is_member?: boolean;
  member_count?: number;
}

export interface AuthSession {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DemoIncomingSample {
  sender_id: number;
  text: string;
}
