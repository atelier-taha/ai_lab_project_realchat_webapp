import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../api/authApi';
import { buildWebSocketUrl, chatApi } from '../api/chatApi';
import {
  CURRENT_USER_ID,
  DEMO_INCOMING_POOL,
  EMPTY_CHANNEL_ID,
  INITIAL_CHANNELS,
  INITIAL_MESSAGES_BY_CHANNEL,
  INITIAL_USERS,
  TYPING_USER_ID,
} from '../mocks/chatData';
import type { Channel, ChannelType, ChatMessage, ConnectionStatus, Message, User } from '../types/chat';
import { formatCurrentTime, mergeMessagesById, toChatMessage } from '../utils/messageFormat';

export interface UseChatOptions {
  token?: string | null;
  authUser?: User | null;
  isNearBottom?: () => boolean;
  onAutoScrollBottom?: (smooth?: boolean) => void;
}

export function useChat({
  token = null,
  authUser = null,
  isNearBottom,
  onAutoScrollBottom,
}: UseChatOptions = {}) {
  const [users, setUsers] = useState<Record<number, User>>(INITIAL_USERS);
  const [channels, setChannels] = useState<Channel[]>(INITIAL_CHANNELS);
  const [activeChannelId, setActiveChannelId] = useState<number>(INITIAL_CHANNELS[0].id);
  const [messagesByChannel, setMessagesByChannel] = useState<Record<number, ChatMessage[]>>(
    INITIAL_MESSAGES_BY_CHANNEL
  );
  const [hasMoreByChannel, setHasMoreByChannel] = useState<Record<number, boolean>>({});
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [isLoadingSkeleton, setIsLoadingSkeleton] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('online');
  const [typingVisible, setTypingVisible] = useState(true);
  const [typingUserByChannel, setTypingUserByChannel] = useState<Record<number, number | null>>({});
  const [unreadBelowCount, setUnreadBelowCount] = useState(0);

  const nextIdRef = useRef(100);
  const demoIncomingIdxRef = useRef(0);
  const activeChannelIdRef = useRef(activeChannelId);
  activeChannelIdRef.current = activeChannelId;
  const messagesByChannelRef = useRef(messagesByChannel);
  messagesByChannelRef.current = messagesByChannel;
  const isNearBottomRef = useRef(isNearBottom);
  isNearBottomRef.current = isNearBottom;
  const onAutoScrollRef = useRef(onAutoScrollBottom);
  onAutoScrollRef.current = onAutoScrollBottom;

  const wsRef = useRef<WebSocket | null>(null);
  const loadedChannelsRef = useRef<Set<number>>(new Set());
  const activeTimersRef = useRef<Set<number>>(new Set());
  const reconnectTimerRef = useRef<number | null>(null);
  const restoredTimerRef = useRef<number | null>(null);
  const skeletonTimerRef = useRef<number | null>(null);
  const typingStopTimerRef = useRef<number | null>(null);
  const lastTypingSentRef = useRef(0);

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

  useEffect(() => {
    const timers = activeTimersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  // Load initial users & accessible channels when authenticated, or restore demo state
  useEffect(() => {
    loadedChannelsRef.current.clear();
    if (!token) {
      setUsers(INITIAL_USERS);
      setChannels(INITIAL_CHANNELS);
      setMessagesByChannel(INITIAL_MESSAGES_BY_CHANNEL);
      setHasMoreByChannel({});
      setActiveChannelId(INITIAL_CHANNELS[0].id);
      setConnectionStatus('online');
      return;
    }

    setMessagesByChannel({});
    setHasMoreByChannel({});
    let cancelled = false;

    Promise.all([authApi.listUsers(token), authApi.listChannels(token)])
      .then(([apiUsers, apiChannels]) => {
        if (cancelled) return;
        const map: Record<number, User> = {};
        apiUsers.forEach((u) => {
          map[u.id] = { ...u, role: u.title || u.role, online: u.id === authUser?.id };
        });
        setUsers(map);
        setChannels(apiChannels);
        if (apiChannels.length > 0) {
          setActiveChannelId(apiChannels[0].id);
        }
      })
      .catch(() => {
        // Keep existing state if request fails temporarily
      });

    return () => {
      cancelled = true;
    };
  }, [token, authUser?.id]);

  // Fetch initial 50 messages for the active channel in live mode
  useEffect(() => {
    if (!token || !activeChannelId || loadedChannelsRef.current.has(activeChannelId)) return;
    const channelExists = channels.some((c) => c.id === activeChannelId);
    if (!channelExists) return;

    let cancelled = false;
    setIsLoadingSkeleton(true);

    chatApi
      .getMessages(token, activeChannelId, { limit: 50 })
      .then((res) => {
        if (cancelled) return;
        loadedChannelsRef.current.add(activeChannelId);
        const formatted = res.messages.map((m) => toChatMessage(m, false));
        setMessagesByChannel((prev) => ({
          ...prev,
          [activeChannelId]: mergeMessagesById(prev[activeChannelId] ?? [], formatted),
        }));
        setHasMoreByChannel((prev) => ({ ...prev, [activeChannelId]: res.has_more }));
        onAutoScrollRef.current?.(false);
      })
      .catch(() => {
        // Leave channel empty on error
      })
      .finally(() => {
        if (!cancelled) setIsLoadingSkeleton(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, activeChannelId, channels]);

  // Live WebSocket connection with exponential backoff & after_id catch-up
  useEffect(() => {
    if (!token) return;

    let disposed = false;
    let attempt = 0;
    let wasDisconnected = false;

    const catchUpActiveChannel = async () => {
      const cid = activeChannelIdRef.current;
      const currentMsgs = messagesByChannelRef.current[cid] ?? [];
      const lastServerId = currentMsgs.reduce((max, m) => (m.id > max ? m.id : max), 0);

      // Force other cached channels to refresh on next visit after reconnect
      loadedChannelsRef.current.clear();
      loadedChannelsRef.current.add(cid);

      try {
        const res = await chatApi.getMessages(
          token,
          cid,
          lastServerId > 0 ? { afterId: lastServerId, limit: 100 } : { limit: 50 }
        );
        if (disposed || res.messages.length === 0) return;
        const formatted = res.messages.map((m) => toChatMessage(m, true));
        setMessagesByChannel((prev) => ({
          ...prev,
          [cid]: mergeMessagesById(prev[cid] ?? [], formatted),
        }));
        onAutoScrollRef.current?.(true);
      } catch {
        // Ignore transient catch-up failures
      }
    };

    const connect = () => {
      if (disposed) return;
      const ws = new WebSocket(buildWebSocketUrl(token));
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) return;
        attempt = 0;
        if (wasDisconnected) {
          wasDisconnected = false;
          clearNamedTimer(restoredTimerRef);
          setConnectionStatus('restored');
          void catchUpActiveChannel();
          restoredTimerRef.current = scheduleTimer(() => {
            restoredTimerRef.current = null;
            setConnectionStatus('online');
          }, 2600);
        } else {
          setConnectionStatus('online');
        }
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        const eventType = data.type;

        if (eventType === 'presence.snapshot') {
          const onlineIds = new Set((data.online_user_ids as number[]) ?? []);
          setUsers((prev) => {
            const next: Record<number, User> = {};
            for (const [idStr, u] of Object.entries(prev)) {
              const uid = Number(idStr);
              next[uid] = { ...u, online: onlineIds.has(uid) };
            }
            return next;
          });
        } else if (eventType === 'presence.update') {
          const uid = Number(data.user_id);
          const online = Boolean(data.online);
          setUsers((prev) =>
            prev[uid] ? { ...prev, [uid]: { ...prev[uid], online } } : prev
          );
        } else if (eventType === 'typing.update') {
          const cid = Number(data.channel_id);
          const uid = Number(data.user_id);
          const isTyping = Boolean(data.is_typing);
          if (uid !== authUser?.id) {
            setTypingUserByChannel((prev) => ({ ...prev, [cid]: isTyping ? uid : null }));
          }
        } else if (eventType === 'message.new') {
          const raw = data.message as Message;
          const clientId = data.client_id ? Number(data.client_id) : null;
          const formatted = toChatMessage(raw, clientId === null);
          const isActive = raw.channel_id === activeChannelIdRef.current;
          const nearBottom = isActive ? (isNearBottomRef.current?.() ?? true) : false;

          setMessagesByChannel((prev) => {
            const existing = prev[raw.channel_id] ?? [];
            const withoutTemp =
              clientId !== null ? existing.filter((m) => m.id !== clientId) : existing;
            return {
              ...prev,
              [raw.channel_id]: mergeMessagesById(withoutTemp, [formatted]),
            };
          });

          if (isActive && raw.sender_id !== authUser?.id) {
            setTypingUserByChannel((prev) => ({ ...prev, [raw.channel_id]: null }));
            if (nearBottom) {
              onAutoScrollRef.current?.(true);
            } else {
              setUnreadBelowCount((prev) => prev + 1);
            }
          } else if (isActive && clientId !== null) {
            onAutoScrollRef.current?.(true);
          } else if (!isActive) {
            setChannels((prev) =>
              prev.map((c) => (c.id === raw.channel_id ? { ...c, unread: c.unread + 1 } : c))
            );
          }
        } else if (eventType === 'message.updated' || eventType === 'message.deleted') {
          const raw = data.message as Message;
          const formatted = toChatMessage(raw, false);
          setMessagesByChannel((prev) => {
            const existing = prev[raw.channel_id] ?? [];
            if (!existing.some((m) => m.id === raw.id)) return prev;
            return {
              ...prev,
              [raw.channel_id]: existing.map((m) => (m.id === raw.id ? formatted : m)),
            };
          });
        } else if (eventType === 'error' && data.client_id) {
          const tempId = Number(data.client_id);
          const cid = activeChannelIdRef.current;
          setMessagesByChannel((prev) => ({
            ...prev,
            [cid]: (prev[cid] ?? []).map((m) =>
              m.id === tempId ? { ...m, ui: { ...m.ui, status: 'failed' } } : m
            ),
          }));
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        wsRef.current = null;
        wasDisconnected = true;
        setConnectionStatus('reconnecting');
        const delay = Math.min(1000 * 2 ** attempt, 10_000);
        attempt += 1;
        clearNamedTimer(reconnectTimerRef);
        reconnectTimerRef.current = scheduleTimer(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;
      clearNamedTimer(reconnectTimerRef);
      clearNamedTimer(restoredTimerRef);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [token, authUser?.id, clearNamedTimer, scheduleTimer]);

  const allUsers = useMemo(() => Object.values(users), [users]);
  const onlineUsers = useMemo(() => allUsers.filter((u) => u.online), [allUsers]);
  const currentUserId = authUser?.id ?? CURRENT_USER_ID;
  const currentUser = authUser ?? users[CURRENT_USER_ID];

  const liveTypingUid = typingUserByChannel[activeChannelId] ?? null;
  const typingUser = token
    ? (liveTypingUid ? users[liveTypingUid] : null) ?? currentUser
    : users[TYPING_USER_ID] ?? currentUser;

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? channels[0],
    [channels, activeChannelId]
  );

  const messages = useMemo(
    () => messagesByChannel[activeChannelId] ?? [],
    [messagesByChannel, activeChannelId]
  );

  const hasMoreMessages = Boolean(token && hasMoreByChannel[activeChannelId]);
  const showTypingIndicator = token
    ? Boolean(liveTypingUid && users[liveTypingUid])
    : typingVisible && activeChannelId !== EMPTY_CHANNEL_ID;

  const selectChannel = useCallback((channelId: number) => {
    if (activeChannelIdRef.current === channelId) return;

    setActiveChannelId(channelId);
    setEditingMessageId(null);
    setUnreadBelowCount(0);
    setIsLoadingSkeleton(false);
    setChannels((prev) =>
      prev.map((ch) => (ch.id === channelId && ch.unread > 0 ? { ...ch, unread: 0 } : ch))
    );
  }, []);

  const loadOlderMessages = useCallback(async () => {
    if (!token || loadingOlder) return;
    const cid = activeChannelIdRef.current;
    const existing = messagesByChannelRef.current[cid] ?? [];
    const firstPositive = existing.find((m) => m.id > 0);
    if (!firstPositive) return;

    setLoadingOlder(true);
    try {
      const res = await chatApi.getMessages(token, cid, {
        beforeId: firstPositive.id,
        limit: 50,
      });
      const formatted = res.messages.map((m) => toChatMessage(m, false));
      setMessagesByChannel((prev) => ({
        ...prev,
        [cid]: mergeMessagesById(prev[cid] ?? [], formatted),
      }));
      setHasMoreByChannel((prev) => ({ ...prev, [cid]: res.has_more }));
    } finally {
      setLoadingOlder(false);
    }
  }, [token, loadingOlder]);

  const notifyTyping = useCallback(() => {
    if (!token || wsRef.current?.readyState !== WebSocket.OPEN) return;
    const cid = activeChannelIdRef.current;
    const now = Date.now();
    if (now - lastTypingSentRef.current > 1500) {
      lastTypingSentRef.current = now;
      wsRef.current.send(JSON.stringify({ type: 'typing.start', channel_id: cid }));
    }
    clearNamedTimer(typingStopTimerRef);
    typingStopTimerRef.current = scheduleTimer(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'typing.stop', channel_id: cid }));
      }
    }, 2000);
  }, [token, clearNamedTimer, scheduleTimer]);

  const sendMessage = useCallback(
    (rawText: string): boolean => {
      const text = rawText.trim();
      if (!text) return false;

      const channelId = activeChannelIdRef.current;

      if (token) {
        const tempId = -(nextIdRef.current++);
        const optimistic: ChatMessage = {
          id: tempId,
          channel_id: channelId,
          sender_id: currentUserId,
          text,
          created_at: formatCurrentTime(),
          edited: false,
          deleted: false,
          ui: { status: 'sending', dateGroup: 'Today', isNew: true },
        };

        setMessagesByChannel((prev) => ({
          ...prev,
          [channelId]: [...(prev[channelId] ?? []), optimistic],
        }));

        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'message.send',
              channel_id: channelId,
              text,
              client_id: String(tempId),
            })
          );
          clearNamedTimer(typingStopTimerRef);
          wsRef.current.send(JSON.stringify({ type: 'typing.stop', channel_id: channelId }));
        } else {
          chatApi
            .sendMessage(token, channelId, text)
            .then((saved) => {
              const formatted = toChatMessage(saved, false);
              setMessagesByChannel((prev) => ({
                ...prev,
                [channelId]: mergeMessagesById(
                  (prev[channelId] ?? []).filter((m) => m.id !== tempId),
                  [formatted]
                ),
              }));
            })
            .catch(() => {
              setMessagesByChannel((prev) => ({
                ...prev,
                [channelId]: (prev[channelId] ?? []).map((m) =>
                  m.id === tempId ? { ...m, ui: { ...m.ui, status: 'failed' } } : m
                ),
              }));
            });
        }
        return true;
      }

      const msgId = nextIdRef.current++;
      const newMsg: ChatMessage = {
        id: msgId,
        channel_id: channelId,
        sender_id: CURRENT_USER_ID,
        text,
        created_at: formatCurrentTime(),
        edited: false,
        deleted: false,
        ui: { status: 'sending', dateGroup: 'Today', isNew: true },
      };

      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: [...(prev[channelId] ?? []), newMsg],
      }));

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
    [token, currentUserId, clearNamedTimer, scheduleTimer]
  );

  const startEditMessage = useCallback((msgId: number) => {
    setEditingMessageId(msgId);
  }, []);

  const cancelEditMessage = useCallback(() => {
    setEditingMessageId(null);
  }, []);

  const saveEditMessage = useCallback(
    (msgId: number, rawText: string) => {
      const newText = rawText.trim();
      if (!newText) {
        setEditingMessageId(null);
        return;
      }

      const channelId = activeChannelIdRef.current;
      if (token && msgId > 0) {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({ type: 'message.edit', message_id: msgId, text: newText })
          );
        } else {
          void chatApi.editMessage(token, msgId, newText).then((updated) => {
            const formatted = toChatMessage(updated, false);
            setMessagesByChannel((prev) => ({
              ...prev,
              [channelId]: (prev[channelId] ?? []).map((m) => (m.id === msgId ? formatted : m)),
            }));
          });
        }
        setEditingMessageId(null);
        return;
      }

      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: (prev[channelId] ?? []).map((m) =>
          m.id === msgId && m.text !== newText ? { ...m, text: newText, edited: true } : m
        ),
      }));
      setEditingMessageId(null);
    },
    [token]
  );

  const deleteMessage = useCallback(
    (msgId: number) => {
      const channelId = activeChannelIdRef.current;
      if (token && msgId > 0) {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'message.delete', message_id: msgId }));
        } else {
          void chatApi.deleteMessage(token, msgId).then((deleted) => {
            const formatted = toChatMessage(deleted, false);
            setMessagesByChannel((prev) => ({
              ...prev,
              [channelId]: (prev[channelId] ?? []).map((m) => (m.id === msgId ? formatted : m)),
            }));
          });
        }
        setEditingMessageId((prev) => (prev === msgId ? null : prev));
        return;
      }

      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: (prev[channelId] ?? []).map((m) =>
          m.id === msgId ? { ...m, deleted: true } : m
        ),
      }));
      setEditingMessageId((prev) => (prev === msgId ? null : prev));
    },
    [token]
  );

  const retryMessage = useCallback(
    (msgId: number) => {
      const channelId = activeChannelIdRef.current;
      const target = (messagesByChannelRef.current[channelId] ?? []).find((m) => m.id === msgId);
      if (!target) return;

      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: (prev[channelId] ?? []).map((m) =>
          m.id === msgId ? { ...m, ui: { ...m.ui, status: 'sending' } } : m
        ),
      }));

      if (token) {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'message.send',
              channel_id: channelId,
              text: target.text,
              client_id: String(msgId),
            })
          );
        } else {
          chatApi
            .sendMessage(token, channelId, target.text)
            .then((saved) => {
              const formatted = toChatMessage(saved, false);
              setMessagesByChannel((prev) => ({
                ...prev,
                [channelId]: mergeMessagesById(
                  (prev[channelId] ?? []).filter((m) => m.id !== msgId),
                  [formatted]
                ),
              }));
            })
            .catch(() => {
              setMessagesByChannel((prev) => ({
                ...prev,
                [channelId]: (prev[channelId] ?? []).map((m) =>
                  m.id === msgId ? { ...m, ui: { ...m.ui, status: 'failed' } } : m
                ),
              }));
            });
        }
        return;
      }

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
    [token, scheduleTimer]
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
        ui: { status: 'sent', dateGroup: 'Today', isNew: true },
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
      sender_id: currentUserId,
      text: 'Uploading the final lab notes now — let me know if you see them!',
      created_at: formatCurrentTime(),
      edited: false,
      deleted: false,
      ui: { status: 'failed', dateGroup: 'Today', isNew: true },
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
  }, [currentUserId, scheduleTimer]);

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
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(
              JSON.stringify({ type: 'room.subscribe', channel_id: created.id })
            );
          }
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
    hasMoreMessages,
    loadingOlder,
    editingMessageId,
    isLoadingSkeleton,
    connectionStatus,
    typingVisible,
    showTypingIndicator,
    typingUser,
    unreadBelowCount,
    selectChannel,
    loadOlderMessages,
    notifyTyping,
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
