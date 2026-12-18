import type { AuthSession, Channel, ChannelType, User } from '../types/chat';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api';

async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as { detail?: string };
      if (data.detail) message = data.detail;
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

function authHeader(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export const authApi = {
  register(payload: { name: string; email: string; password: string; title?: string }): Promise<AuthSession> {
    return requestJson<AuthSession>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthSession> {
    return requestJson<AuthSession>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(token: string): Promise<User> {
    return requestJson<User>('/auth/me', { headers: authHeader(token) });
  },

  updateProfile(
    token: string,
    payload: { name?: string; title?: string; avatar_color?: string }
  ): Promise<User> {
    return requestJson<User>('/auth/me', {
      method: 'PATCH',
      headers: authHeader(token),
      body: JSON.stringify(payload),
    });
  },

  listUsers(token: string): Promise<User[]> {
    return requestJson<User[]>('/users', { headers: authHeader(token) });
  },

  listChannels(token: string): Promise<Channel[]> {
    return requestJson<Channel[]>('/channels', { headers: authHeader(token) });
  },

  createChannel(
    token: string,
    payload: { name: string; description: string; type: ChannelType; member_ids?: number[] }
  ): Promise<Channel> {
    return requestJson<Channel>('/channels', {
      method: 'POST',
      headers: authHeader(token),
      body: JSON.stringify(payload),
    });
  },

  joinChannel(token: string, channelId: number): Promise<Channel> {
    return requestJson<Channel>(`/channels/${channelId}/join`, {
      method: 'POST',
      headers: authHeader(token),
    });
  },

  leaveChannel(token: string, channelId: number): Promise<Channel> {
    return requestJson<Channel>(`/channels/${channelId}/leave`, {
      method: 'POST',
      headers: authHeader(token),
    });
  },
};
