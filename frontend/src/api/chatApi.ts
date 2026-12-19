import type { Message } from '../types/chat';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api';

export interface MessagesPageResponse {
  messages: Message[];
  has_more: boolean;
}

async function requestJson<T>(
  path: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as { detail?: string };
      if (data.detail) detail = data.detail;
    } catch {
      // Ignore non-JSON bodies
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function buildWebSocketUrl(token: string): string {
  const httpRoot = API_BASE_URL.replace(/\/api\/?$/, '');
  const wsRoot = httpRoot.replace(/^http/i, 'ws');
  return `${wsRoot}/ws?token=${encodeURIComponent(token)}`;
}

export const chatApi = {
  getMessages(
    token: string,
    channelId: number,
    opts: { beforeId?: number; afterId?: number; limit?: number } = {}
  ): Promise<MessagesPageResponse> {
    const params = new URLSearchParams();
    if (opts.beforeId !== undefined) params.set('before_id', String(opts.beforeId));
    if (opts.afterId !== undefined) params.set('after_id', String(opts.afterId));
    if (opts.limit !== undefined) params.set('limit', String(opts.limit));
    const query = params.toString();
    return requestJson<MessagesPageResponse>(
      `/channels/${channelId}/messages${query ? `?${query}` : ''}`,
      token
    );
  },

  sendMessage(token: string, channelId: number, text: string): Promise<Message> {
    return requestJson<Message>(`/channels/${channelId}/messages`, token, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  editMessage(token: string, messageId: number, text: string): Promise<Message> {
    return requestJson<Message>(`/messages/${messageId}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ text }),
    });
  },

  deleteMessage(token: string, messageId: number): Promise<Message> {
    return requestJson<Message>(`/messages/${messageId}`, token, {
      method: 'DELETE',
    });
  },
};
