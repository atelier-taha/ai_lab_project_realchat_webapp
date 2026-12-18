import { useState } from 'react';
import type { User } from '../../types/chat';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

const COLOR_CHOICES = ['#FF7A59', '#E89B48', '#4CAF82', '#7A6F66', '#D97757', '#5B8E7D'];

export interface ProfileModalProps {
  open: boolean;
  user: User;
  isDemoMode: boolean;
  loading: boolean;
  onClose: () => void;
  onSave: (payload: { name: string; title: string; avatar_color: string }) => Promise<boolean>;
  onLogout: () => void;
}

export default function ProfileModal({
  open,
  user,
  isDemoMode,
  loading,
  onClose,
  onSave,
  onLogout,
}: ProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [title, setTitle] = useState(user.title ?? user.role);
  const [color, setColor] = useState(user.bg);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const ok = await onSave({
      name: name.trim() || user.name,
      title: title.trim() || user.role,
      avatar_color: color,
    });
    if (ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Your Profile"
      subtitle={isDemoMode ? 'Offline Demo Mode' : user.email ?? 'Signed in'}
    >
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-subtle bg-app p-3">
        <Avatar user={{ ...user, bg: color }} size="lg" showStatus ringClass="ring-app" />
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[13.5px] font-bold text-primary">{name || user.name}</div>
          <div className="truncate text-[12px] text-secondary">{title || user.role}</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <label className="mb-1 block text-[12px] font-semibold text-secondary">Display name</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-semibold text-secondary">Role / title</label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-secondary">
            Avatar accent
          </label>
          <div className="flex items-center gap-2">
            {COLOR_CHOICES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`btn-tactile h-7 w-7 rounded-full border-2 ${
                  color === c ? 'border-primary scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-subtle pt-3">
          <Button
            variant="ghost"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="rounded-xl px-3 py-1.5 text-[12.5px] font-semibold text-coral"
          >
            {isDemoMode ? 'Switch to Login' : 'Log out'}
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={onClose}
              className="rounded-xl px-3 py-1.5 text-[12.5px] font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              className="rounded-xl px-4 py-1.5 text-[12.5px] font-semibold"
            >
              {loading ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
