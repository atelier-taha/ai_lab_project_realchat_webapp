import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatHeader } from '../components/chat/ChatHeader';
import { ConnectionBanner } from '../components/chat/ConnectionBanner';
import { MessageComposer, type DraftSeed } from '../components/chat/MessageComposer';
import { MessageList } from '../components/chat/MessageList';
import { DetailsPanel } from '../components/details/DetailsPanel';
import { AppShell } from '../components/layout/AppShell';
import { ChatOverlays } from '../components/layout/ChatOverlays';
import { MobileBackdrop } from '../components/layout/MobileBackdrop';
import { Sidebar } from '../components/sidebar/Sidebar';
import { useChat } from '../hooks/useChat';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useTheme } from '../hooks/useTheme';
import type { User } from '../types/chat';

const SCROLL_BOTTOM_THRESHOLD = 90;

export interface ChatPageProps {
  token: string | null;
  authUser: User | null;
  isDemoMode: boolean;
  authLoading: boolean;
  onUpdateProfile: (payload: { name: string; title: string; avatar_color: string }) => Promise<boolean>;
  onLogout: () => void;
}

export function ChatPage({
  token,
  authUser,
  isDemoMode,
  authLoading,
  onUpdateProfile,
  onLogout,
}: ChatPageProps) {
  const { theme, toggleTheme } = useTheme();
  const layout = useResponsiveLayout();
  const [demoPopoverOpen, setDemoPopoverOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [draftSeed, setDraftSeed] = useState<DraftSeed | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const demoButtonRef = useRef<HTMLButtonElement | null>(null);
  const draftSeqRef = useRef(0);

  const isNearBottom = useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) return true;
    return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < SCROLL_BOTTOM_THRESHOLD;
  }, []);

  const scrollToBottom = useCallback((smooth = true) => {
    window.requestAnimationFrame(() => {
      const scroller = scrollRef.current;
      if (!scroller) return;
      scroller.scrollTo({
        top: scroller.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    });
  }, []);

  const chat = useChat({
    token,
    authUser,
    isNearBottom,
    onAutoScrollBottom: scrollToBottom,
  });

  // Scroll to bottom on initial load and whenever active channel changes
  useEffect(() => {
    scrollToBottom(false);
  }, [chat.activeChannelId, scrollToBottom]);

  const handleSelectChannel = useCallback(
    (channelId: number) => {
      chat.selectChannel(channelId);
      layout.closeMobileDrawers();
    },
    [chat.selectChannel, layout.closeMobileDrawers]
  );

  const handleSendMessage = useCallback(
    (text: string): boolean => {
      const sent = chat.sendMessage(text);
      if (sent) scrollToBottom(true);
      return sent;
    },
    [chat.sendMessage, scrollToBottom]
  );

  const handleScroll = useCallback(() => {
    if (chat.unreadBelowCount > 0 && isNearBottom()) chat.clearUnreadBelow();
  }, [chat.unreadBelowCount, chat.clearUnreadBelow, isNearBottom]);

  const handleScrollToBottomAndClear = useCallback(() => {
    chat.clearUnreadBelow();
    scrollToBottom(true);
  }, [chat.clearUnreadBelow, scrollToBottom]);

  const handleQuickStart = useCallback((text: string) => {
    draftSeqRef.current += 1;
    setDraftSeed({ text, seq: draftSeqRef.current });
  }, []);

  const handleToggleDemoPopover = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setDemoPopoverOpen((prev) => !prev);
  }, []);

  const handleCloseDemoPopover = useCallback(() => setDemoPopoverOpen(false), []);

  const handleDemoIncoming = useCallback(() => {
    const nearBottom = isNearBottom();
    chat.demoIncomingMessage(nearBottom);
    if (nearBottom) scrollToBottom(true);
  }, [chat.demoIncomingMessage, isNearBottom, scrollToBottom]);

  const handleDemoFailed = useCallback(() => {
    chat.demoFailedMessage();
    scrollToBottom(true);
  }, [chat.demoFailedMessage, scrollToBottom]);

  const handleDemoLoadingSkeleton = useCallback(() => {
    chat.demoLoadingSkeleton(() => scrollToBottom(false));
  }, [chat.demoLoadingSkeleton, scrollToBottom]);

  const handleSaveProfile = useCallback(
    async (payload: { name: string; title: string; avatar_color: string }) => {
      const ok = await onUpdateProfile(payload);
      if (ok && isDemoMode) {
        const shortName = payload.name.split(/\s+/)[0] || payload.name;
        chat.updateLocalCurrentUser({
          name: payload.name,
          shortName,
          role: payload.title,
          bg: payload.avatar_color,
        });
      }
      return ok;
    },
    [onUpdateProfile, isDemoMode, chat.updateLocalCurrentUser]
  );

  return (
    <AppShell>
      <MobileBackdrop
        visible={layout.mobileBackdropVisible}
        onClick={layout.closeMobileDrawers}
      />

      <Sidebar
        channels={chat.channels}
        activeChannelId={chat.activeChannelId}
        users={chat.allUsers}
        currentUser={chat.currentUser}
        onlineCount={chat.onlineUsers.length}
        theme={theme}
        isDesktop={layout.isDesktop}
        sidebarOpenMobile={layout.sidebarOpenMobile}
        demoButtonRef={demoButtonRef}
        onSelectChannel={handleSelectChannel}
        onOpenCreateChannel={() => setCreateChannelOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        onCloseMobileDrawers={layout.closeMobileDrawers}
        onToggleDemoPopover={handleToggleDemoPopover}
        onToggleTheme={toggleTheme}
      />

      {/* Column 2: Main Chat Area */}
      <main className="relative flex min-w-0 flex-1 flex-col bg-app">
        <ChatHeader
          channel={chat.activeChannel}
          totalMembers={chat.allUsers.length}
          onlineUsers={chat.onlineUsers}
          onOpenMobileSidebar={layout.openMobileSidebar}
          onToggleDetails={layout.toggleDetailsPanel}
        />

        <ConnectionBanner status={chat.connectionStatus} />

        <MessageList
          scrollRef={scrollRef}
          channel={chat.activeChannel}
          messages={chat.messages}
          users={chat.users}
          currentUserId={chat.currentUserId}
          editingMessageId={chat.editingMessageId}
          isLoadingSkeleton={chat.isLoadingSkeleton}
          hasMoreMessages={chat.hasMoreMessages}
          loadingOlder={chat.loadingOlder}
          unreadBelowCount={chat.unreadBelowCount}
          onScroll={handleScroll}
          onLoadOlder={chat.loadOlderMessages}
          onScrollToBottomAndClear={handleScrollToBottomAndClear}
          onStartEdit={chat.startEditMessage}
          onCancelEdit={chat.cancelEditMessage}
          onSaveEdit={chat.saveEditMessage}
          onDelete={chat.deleteMessage}
          onRetry={chat.retryMessage}
          onQuickStart={handleQuickStart}
        />

        <MessageComposer
          channelName={chat.activeChannel.name}
          showTypingIndicator={chat.showTypingIndicator}
          typingUser={chat.typingUser}
          draftSeed={draftSeed}
          onSendMessage={handleSendMessage}
          onTyping={chat.notifyTyping}
        />
      </main>

      <DetailsPanel
        channel={chat.activeChannel}
        users={chat.allUsers}
        onlineCount={chat.onlineUsers.length}
        isDesktop={layout.isDesktop}
        detailsOpenDesktop={layout.detailsOpenDesktop}
        detailsOpenMobile={layout.detailsOpenMobile}
        onToggleDetails={layout.toggleDetailsPanel}
      />

      <ChatOverlays
        demoPopoverOpen={demoPopoverOpen}
        profileOpen={profileOpen}
        createChannelOpen={createChannelOpen}
        typingVisible={chat.typingVisible}
        demoButtonRef={demoButtonRef}
        currentUser={chat.currentUser}
        allUsers={chat.allUsers}
        currentUserId={chat.currentUserId}
        isDemoMode={isDemoMode}
        authLoading={authLoading}
        onCloseDemoPopover={handleCloseDemoPopover}
        onToggleTyping={chat.demoToggleTyping}
        onIncomingMessage={handleDemoIncoming}
        onFailedMessage={handleDemoFailed}
        onDisconnectReconnect={chat.demoDisconnectReconnect}
        onLoadingSkeleton={handleDemoLoadingSkeleton}
        onCloseProfile={() => setProfileOpen(false)}
        onSaveProfile={handleSaveProfile}
        onLogout={onLogout}
        onCloseCreateChannel={() => setCreateChannelOpen(false)}
        onCreateChannel={chat.createChannel}
      />
    </AppShell>
  );
}
