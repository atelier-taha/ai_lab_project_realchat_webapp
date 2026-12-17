import { memo } from 'react';
import type { User } from '../../types/chat';
import { Avatar } from '../ui/Avatar';

export interface TeammatesListProps {
  users: User[];
  currentUserId: number;
  onlineCount: number;
}

export const TeammatesList = memo(function TeammatesList({
  users,
  currentUserId,
  onlineCount,
}: TeammatesListProps) {
  return (
    <>
      <div className="mb-2 mt-6 flex items-center justify-between px-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Project Team
        </span>
        <span id="sidebar-online-count" className="text-[11px] font-medium text-sage">
          {onlineCount} online
        </span>
      </div>

      <div id="teammates-list" className="flex flex-col gap-1">
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between rounded-xl px-2.5 py-1.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar user={u} size="sm" showStatus ringClass="ring-sidebar" />
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[13px] font-medium text-primary">
                  {u.name}{' '}
                  {u.id === currentUserId && (
                    <span className="text-[11px] text-muted">(you)</span>
                  )}
                </div>
                <div className="truncate text-[11px] text-muted">{u.role}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
});
