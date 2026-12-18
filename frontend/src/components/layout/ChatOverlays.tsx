import { lazy, Suspense, type RefObject } from 'react';
import type { ChannelType, User } from '../../types/chat';

const DemoControlsPopover = lazy(() => import('./DemoControlsPopover'));
const ProfileModal = lazy(() => import('./ProfileModal'));
const CreateChannelModal = lazy(() => import('../sidebar/CreateChannelModal'));

export interface ChatOverlaysProps {
  demoPopoverOpen: boolean;
  profileOpen: boolean;
  createChannelOpen: boolean;
  typingVisible: boolean;
  demoButtonRef: RefObject<HTMLButtonElement | null>;
  currentUser: User;
  allUsers: User[];
  currentUserId: number;
  isDemoMode: boolean;
  authLoading: boolean;
  onCloseDemoPopover: () => void;
  onToggleTyping: () => void;
  onIncomingMessage: () => void;
  onFailedMessage: () => void;
  onDisconnectReconnect: () => void;
  onLoadingSkeleton: () => void;
  onCloseProfile: () => void;
  onSaveProfile: (payload: {
    name: string;
    title: string;
    avatar_color: string;
  }) => Promise<boolean>;
  onLogout: () => void;
  onCloseCreateChannel: () => void;
  onCreateChannel: (payload: {
    name: string;
    description: string;
    type: ChannelType;
    member_ids: number[];
  }) => Promise<boolean>;
}

export function ChatOverlays({
  demoPopoverOpen,
  profileOpen,
  createChannelOpen,
  typingVisible,
  demoButtonRef,
  currentUser,
  allUsers,
  currentUserId,
  isDemoMode,
  authLoading,
  onCloseDemoPopover,
  onToggleTyping,
  onIncomingMessage,
  onFailedMessage,
  onDisconnectReconnect,
  onLoadingSkeleton,
  onCloseProfile,
  onSaveProfile,
  onLogout,
  onCloseCreateChannel,
  onCreateChannel,
}: ChatOverlaysProps) {
  return (
    <>
      {demoPopoverOpen && (
        <Suspense fallback={null}>
          <DemoControlsPopover
            typingVisible={typingVisible}
            triggerRef={demoButtonRef}
            onClose={onCloseDemoPopover}
            onToggleTyping={onToggleTyping}
            onIncomingMessage={onIncomingMessage}
            onFailedMessage={onFailedMessage}
            onDisconnectReconnect={onDisconnectReconnect}
            onLoadingSkeleton={onLoadingSkeleton}
          />
        </Suspense>
      )}

      {profileOpen && (
        <Suspense fallback={null}>
          <ProfileModal
            open={profileOpen}
            user={currentUser}
            isDemoMode={isDemoMode}
            loading={authLoading}
            onClose={onCloseProfile}
            onSave={onSaveProfile}
            onLogout={onLogout}
          />
        </Suspense>
      )}

      {createChannelOpen && (
        <Suspense fallback={null}>
          <CreateChannelModal
            open={createChannelOpen}
            users={allUsers}
            currentUserId={currentUserId}
            onClose={onCloseCreateChannel}
            onCreate={onCreateChannel}
          />
        </Suspense>
      )}
    </>
  );
}
