import type { Channel, Message, User } from '../types/chat';

/**
 * Empty API service layer reserved for the FastAPI + WebSocket backend.
 * Replace each method body with real fetch / WebSocket calls when the backend is ready.
 */
export interface ChatService {
  getChannels(): Promise<Channel[]>;
  getUsers(): Promise<User[]>;
  getMessages(channelId: number): Promise<Message[]>;
  sendMessage(channelId: number, text: string): Promise<Message>;
  editMessage(channelId: number, messageId: number, text: string): Promise<Message>;
  deleteMessage(channelId: number, messageId: number): Promise<void>;
  connectWebSocket(channelId: number, onMessage: (msg: Message) => void): () => void;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api';

export const chatApi: ChatService = {
  async getChannels() {
    void API_BASE_URL;
    return [];
  },
  async getUsers() {
    return [];
  },
  async getMessages() {
    return [];
  },
  async sendMessage(channelId, text) {
    return {
      id: Date.now(),
      channel_id: channelId,
      sender_id: 1,
      text,
      created_at: new Date().toISOString(),
      edited: false,
      deleted: false,
    };
  },
  async editMessage(channelId, messageId, text) {
    return {
      id: messageId,
      channel_id: channelId,
      sender_id: 1,
      text,
      created_at: new Date().toISOString(),
      edited: true,
      deleted: false,
    };
  },
  async deleteMessage() {
    return;
  },
  connectWebSocket() {
    return () => {};
  },
};
