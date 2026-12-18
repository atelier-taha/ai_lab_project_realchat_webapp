import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../api/authApi';
import {
  CURRENT_USER_ID,
  DEMO_INCOMING_POOL,
  EMPTY_CHANNEL_ID,
  INITIAL_CHANNELS,
  INITIAL_MESSAGES_BY_CHANNEL,
  INITIAL_USERS,
  TYPING_USER_ID,
} from '../mocks/chatData';
import type { Channel, ChannelType, ChatMessage, ConnectionStatus, User } from '../types/chat';

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export interface UseChatOptions {
  token?: string | null;
  authUser?: User | null;
}

export function useChat({ token = null, authUser = null }: UseChatOptions = {}) {
  const [users, setUsers] = useState<Record<number, User>>(INITIAL_USERS);
  const [channels, setChannels] = useState<Channel[]>(INITIAL_CHANNELS);
  const [activeChannelId, setActiveChannelId] = useState<number>(INITIAL_CHANNELS[0].id);
  const [messagesByChannel, setMessagesByChannel] = useState<Record<number, ChatMessage[]>>(
    INITIAL_MESSAGES_BY_CHANNEL
  );
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [isLoadingSkeleton, setIsLoadingSkeleton] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('online');
  const [typingVisible, setTypingVisible] = useState(true);
  const [unreadBelowCount, setUnreadBelowCount] = useState(0);

  // Sync live users and accessible channels when signed into the FastAPI backend
  useEffect(() => {
    if (!token) {
      setUsers(INITIAL_USERS);
      setChannels(INITIAL_CHANNELS);
      setActiveChannelId(INITIAL_CHANNELS[0].id);
      return;
    }

    let cancelled = false;
    Promise.all([authApi.listUsers(token), authApi.listChannels(token)])
      .then(([apiUsers, apiChannels]) => {
        if (cancelled) return;
        if (apiUsers.length > 0) {
          const map: Record<number, User> = {};
          apiUsers.forEach((u) => {
            map[u.id] = { ...u, role: u.title || u.role, online: u.id === authUser?.id };
          });
          setUsers(map);
        }
        if (apiChannels.length > 0) {
          setChannels(apiChannels);
          setActiveChannelId(apiChannels[0].id);
        }
      })
      .catch(() => {
        // Keep local channels if backend is temporarily unreachable
      });

    return () => {
      cancelled = true;
    };
  }, [token, authUser?.id]);

  // Refs for timers and monotonic message IDs so callbacks stay stable
  const nextIdRef = useRef(100);
  const demoIncomingIdxRef = useRef(0);
  const activeChannelIdRef = useRef(activeChannelId);
  activeChannelIdRef.current = activeChannelId;

  const activeTimersRef = useRef<Set<number>>(new Set());
  const reconnectTimerRef = useRef<number | null>(null);
  const restoredTimerRef = useRef<number | null>(null);
  const skeletonTimerRef = useRef<number | null>(null);

  const scheduleTimer = useCallback((fn: () => void, delayMs: number): number => {
    const id = window.setTimeout(() => {
      activeTimersRef.current.delete(id);
      fn();
    }, delayMs);
    activeTimersRef.current.add(id);
    return id;
  }, []);

  const clearNamedTimer = useCallback((ref: React.MutableRefObject<number | null>) => {
    if (ref.current !== null) {
      window.clearTimeout(ref.current);
      activeTimersRef.current.delete(ref.current);
      ref.current = null;
    }
  }, []);

  // Clean up every pending timer when unmounting
  useEffect(() => {
    const timers = activeTimersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  const allUsers = useMemo(() => Object.values(users), [users]);
  const onlineUsers = useMemo(() => allUsers.filter((u) => u.online), [allUsers]);
  const currentUserId = authUser?.id ?? CURRENT_USER_ID;
  const currentUser = authUser ?? users[CURRENT_USER_ID];
  const typingUser = users[TYPING_USER_ID] ?? currentUser;

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? channels[0],
    [channels, activeChannelId]
  );

  const messages = useMemo(
    () => messagesByChannel[activeChannelId] ?? [],
    [messagesByChannel, activeChannelId]
  );

  const showTypingIndicator = typingVisible && activeChannelId !== EMPTY_CHANNEL_ID;

  const selectChannel = useCallback((channelId: number) => {
    if (activeChannelIdRef.current === channelId) return;

    setActiveChannelId(channelId);
    setEditingMessageId(null);
    setUnreadBelowCount(0);
    setIsLoadingSkeleton(false);

    // Clear unread count badge for the selected channel
    setChannels((prev) =>
      prev.map((ch) => (ch.id === channelId && ch.unread > 0 ? { ...ch, unread: 0 } : ch))
    );
  }, []);

  const sendMessage = useCallback(
    (rawText: string): boolean => {
      const text = rawText.trim();
      if (!text) return false;

      const channelId = activeChannelIdRef.current;
      const msgId = nextIdRef.current++;
      const newMsg: ChatMessage = {
        id: msgId,
        channel_id: channelId,
        sender_id: CURRENT_USER_ID,
        text,
        created_at: formatCurrentTime(),
        edited: false,
        deleted: false,
        ui: {
          status: 'sending',
          dateGroup: 'Today',
          isNew: true,
        },
      };

      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: [...(prev[channelId] ?? []), newMsg],
      }));

      // Transition sending -> sent smoothly after 650ms
      scheduleTimer(() => {
        setMessagesByChannel((prev) => ({
          ...prev,
          [channelId]: (prev[channelId] ?? []).map((m) =>
            m.id === msgId ? { ...m, ui: { ...m.ui, status: 'sent', isNew: false } } : m
          ),
        }));
      }, 650);

      return true;
    },
    [scheduleTimer]
  );

  const startEditMessage = useCallback((msgId: number) => {
    setEditingMessageId(msgId);
  }, []);

  const cancelEditMessage = useCallback(() => {
    setEditingMessageId(null);
  }, []);

  const saveEditMessage = useCallback((msgId: number, rawText: string) => {
    const newText = rawText.trim();
    if (!newText) {
      setEditingMessageId(null);
      return;
    }

    const channelId = activeChannelIdRef.current;
    setMessagesByChannel((prev) => ({
      ...prev,
      [channelId]: (prev[channelId] ?? []).map((m) =>
        m.id === msgId && m.text !== newText ? { ...m, text: newText, edited: true } : m
      ),
    }));
    setEditingMessageId(null);
  }, []);

  const deleteMessage = useCallback((msgId: number) => {
    const channelId = activeChannelIdRef.current;
    setMessagesByChannel((prev) => ({
      ...prev,
      [channelId]: (prev[channelId] ?? []).map((m) =>
        m.id === msgId ? { ...m, deleted: true } : m
      ),
    }));
    setEditingMessageId((prev) => (prev === msgId ? null : prev));
  }, []);

  const retryMessage = useCallback(
    (msgId: number) => {
      const channelId = activeChannelIdRef.current;
      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: (prev[channelId] ?? []).map((m) =>
          m.id === msgId ? { ...m, ui: { ...m.ui, status: 'sending' } } : m
        ),
      }));

      scheduleTimer(() => {
        setMessagesByChannel((prev) => ({
          ...prev,
          [channelId]: (prev[channelId] ?? []).map((m) =>
            m.id === msgId
              ? { ...m, created_at: formatCurrentTime(), ui: { ...m.ui, status: 'sent' } }
              : m
          ),
        }));
      }, 750);
    },
    [scheduleTimer]
  );

  const clearUnreadBelow = useCallback(() => {
    setUnreadBelowCount(0);
  }, []);

  const demoToggleTyping = useCallback(() => {
    setTypingVisible((prev) => !prev);
  }, []);

  const demoIncomingMessage = useCallback(
    (wasNearBottom: boolean) => {
      const sample = DEMO_INCOMING_POOL[demoIncomingIdxRef.current % DEMO_INCOMING_POOL.length];
      demoIncomingIdxRef.current += 1;

      const channelId = activeChannelIdRef.current;
      const msgId = nextIdRef.current++;
      const incoming: ChatMessage = {
        id: msgId,
        channel_id: channelId,
        sender_id: sample.sender_id,
        text: sample.text,
        created_at: formatCurrentTime(),
        edited: false,
        deleted: false,
        ui: {
          status: 'sent',
          dateGroup: 'Today',
          isNew: true,
        },
      };

      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: [...(prev[channelId] ?? []), incoming],
      }));

      scheduleTimer(() => {
        setMessagesByChannel((prev) => ({
          ...prev,
          [channelId]: (prev[channelId] ?? []).map((m) =>
            m.id === msgId ? { ...m, ui: { ...m.ui, isNew: false } } : m
          ),
        }));
      }, 450);

      if (!wasNearBottom) {
        setUnreadBelowCount((prev) => prev + 1);
      }
    },
    [scheduleTimer]
  );

  const demoFailedMessage = useCallback(() => {
    const channelId = activeChannelIdRef.current;
    const msgId = nextIdRef.current++;
    const failedMsg: ChatMessage = {
      id: msgId,
      channel_id: channelId,
      sender_id: CURRENT_USER_ID,
      text: 'Uploading the final lab notes now — let me know if you see them!',
      created_at: formatCurrentTime(),
      edited: false,
      deleted: false,
      ui: {
        status: 'failed',
        dateGroup: 'Today',
        isNew: true,
      },
    };

    setMessagesByChannel((prev) => ({
      ...prev,
      [channelId]: [...(prev[channelId] ?? []), failedMsg],
    }));

    scheduleTimer(() => {
      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: (prev[channelId] ?? []).map((m) =>
          m.id === msgId ? { ...m, ui: { ...m.ui, isNew: false } } : m
        ),
      }));
    }, 450);
  }, [scheduleTimer]);

  const demoDisconnectReconnect = useCallback(() => {
    clearNamedTimer(reconnectTimerRef);
    clearNamedTimer(restoredTimerRef);

    setConnectionStatus('reconnecting');

    reconnectTimerRef.current = scheduleTimer(() => {
      reconnectTimerRef.current = null;
      setConnectionStatus('restored');

      restoredTimerRef.current = scheduleTimer(() => {
        restoredTimerRef.current = null;
        setConnectionStatus('online');
      }, 2600);
    }, 2100);
  }, [clearNamedTimer, scheduleTimer]);

  const demoLoadingSkeleton = useCallback(
    (onDone?: () => void) => {
      clearNamedTimer(skeletonTimerRef);
      setIsLoadingSkeleton(true);

      skeletonTimerRef.current = scheduleTimer(() => {
        skeletonTimerRef.current = null;
        setIsLoadingSkeleton(false);
        onDone?.();
      }, 1700);
    },
    [clearNamedTimer, scheduleTimer]
  );

  const createChannel = useCallback(
    async (payload: {
      name: string;
      description: string;
      type: ChannelType;
      member_ids: number[];
    }): Promise<boolean> => {
      if (token) {
        try {
          const created = await authApi.createChannel(token, payload);
          setChannels((prev) =>
            prev.some((c) => c.id === created.id) ? prev : [...prev, created]
          );
          setActiveChannelId(created.id);
          return true;
        } catch {
          return false;
        }
      }

      const id = nextIdRef.current++;
      const cleanName =
        payload.type === 'dm'
          ? users[payload.member_ids[0]]?.name ?? 'Direct Message'
          : payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      const created: Channel = {
        id,
        slug: cleanName || `channel-${id}`,
        name: cleanName || `channel-${id}`,
        desc: payload.description || 'Team collaboration channel.',
        created: 'Created Today',
        pinned: 'No pinned notes yet.',
        unread: 0,
        type: payload.type,
        is_member: true,
      };
      setChannels((prev) => [...prev, created]);
      setMessagesByChannel((prev) => ({ ...prev, [id]: [] }));
      setActiveChannelId(id);
      return true;
    },
    [token, users]
  );

  const updateLocalCurrentUser = useCallback(
    (patch: Partial<User>) => {
      setUsers((prev) => {
        const existing = prev[currentUserId];
        if (!existing) return prev;
        return { ...prev, [currentUserId]: { ...existing, ...patch } };
      });
    },
    [currentUserId]
  );

  return {
    currentUser,
    currentUserId,
    users,
    allUsers,
    onlineUsers,
    channels,
    activeChannelId,
    activeChannel,
    messages,
    editingMessageId,
    isLoadingSkeleton,
    connectionStatus,
    typingVisible,
    showTypingIndicator,
    typingUser,
    unreadBelowCount,
    selectChannel,
    createChannel,
    updateLocalCurrentUser,
    sendMessage,
    startEditMessage,
    cancelEditMessage,
    saveEditMessage,
    deleteMessage,
    retryMessage,
    clearUnreadBelow,
    demoToggleTyping,
    demoIncomingMessage,
    demoFailedMessage,
    demoDisconnectReconnect,
    demoLoadingSkeleton,
  };
}
