import { memo } from 'react';
import type { User } from '../../types/chat';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';

export interface ChannelMembersCardProps {
  users: User[];
}

export const ChannelMembersCard = memo(function ChannelMembersCard({
  users,
}: ChannelMembersCardProps) {
  return (
    <div className="rounded-2xl border border-subtle bg-surface p-4 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[11.5px] font-semibold uppercase tracking-wider text-muted">
          Members
        </span>
        <Badge variant="neutral">{users.length}</Badge>
      </div>
      <div id="details-members-list" className="flex flex-col gap-3">
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar user={u} size="md" showStatus ringClass="ring-surface" />
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[13px] font-semibold text-primary">{u.name}</div>
                <div className="truncate text-[11.5px] text-secondary">{u.role}</div>
              </div>
            </div>
            <span
              className={`shrink-0 text-[11px] font-medium ${
                u.online ? 'text-sage' : 'text-muted'
              }`}
            >
              {u.online ? 'Online' : 'Offline'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});
