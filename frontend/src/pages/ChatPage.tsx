import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ChatHeader } from '../components/chat/ChatHeader';
import { ConnectionBanner } from '../components/chat/ConnectionBanner';
import { MessageComposer, type DraftSeed } from '../components/chat/MessageComposer';
import { MessageList } from '../components/chat/MessageList';
import { DetailsPanel } from '../components/details/DetailsPanel';
import { AppShell } from '../components/layout/AppShell';
import { MobileBackdrop } from '../components/layout/MobileBackdrop';
import { Sidebar } from '../components/sidebar/Sidebar';
import { useChat } from '../hooks/useChat';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useTheme } from '../hooks/useTheme';

const DemoControlsPopover = lazy(() => import('../components/layout/DemoControlsPopover'));

const SCROLL_BOTTOM_THRESHOLD = 90;

export function ChatPage() {
  const { theme, toggleTheme } = useTheme();
  const layout = useResponsiveLayout();
  const chat = useChat();

  const [demoPopoverOpen, setDemoPopoverOpen] = useState(false);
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
      if (sent) {
        scrollToBottom(true);
      }
      return sent;
    },
    [chat.sendMessage, scrollToBottom]
  );

  const handleScroll = useCallback(() => {
    if (chat.unreadBelowCount > 0 && isNearBottom()) {
      chat.clearUnreadBelow();
    }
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

  const handleCloseDemoPopover = useCallback(() => {
    setDemoPopoverOpen(false);
  }, []);

  const handleDemoIncoming = useCallback(() => {
    const nearBottom = isNearBottom();
    chat.demoIncomingMessage(nearBottom);
    if (nearBottom) {
      scrollToBottom(true);
    }
  }, [chat.demoIncomingMessage, isNearBottom, scrollToBottom]);

  const handleDemoFailed = useCallback(() => {
    chat.demoFailedMessage();
    scrollToBottom(true);
  }, [chat.demoFailedMessage, scrollToBottom]);

  const handleDemoLoadingSkeleton = useCallback(() => {
    chat.demoLoadingSkeleton(() => scrollToBottom(false));
  }, [chat.demoLoadingSkeleton, scrollToBottom]);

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
          unreadBelowCount={chat.unreadBelowCount}
          onScroll={handleScroll}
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

      {demoPopoverOpen && (
        <Suspense fallback={null}>
          <DemoControlsPopover
            typingVisible={chat.typingVisible}
            triggerRef={demoButtonRef}
            onClose={handleCloseDemoPopover}
            onToggleTyping={chat.demoToggleTyping}
            onIncomingMessage={handleDemoIncoming}
            onFailedMessage={handleDemoFailed}
            onDisconnectReconnect={chat.demoDisconnectReconnect}
            onLoadingSkeleton={handleDemoLoadingSkeleton}
          />
        </Suspense>
      )}
    </AppShell>
  );
}
