import { useState } from 'react';
import type { ChannelType, User } from '../../types/chat';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

export interface CreateChannelModalProps {
  open: boolean;
  users: User[];
  currentUserId: number;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    description: string;
    type: ChannelType;
    member_ids: number[];
  }) => Promise<boolean>;
}

export default function CreateChannelModal({
  open,
  users,
  currentUserId,
  onClose,
  onCreate,
}: CreateChannelModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<ChannelType>('public');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const teammates = users.filter((u) => u.id !== currentUserId);

  const toggleMember = (uid: number) => {
    if (type === 'dm') {
      setSelectedIds([uid]);
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (type === 'dm' && selectedIds.length !== 1) return;
    if (type !== 'dm' && !name.trim()) return;

    setSubmitting(true);
    const ok = await onCreate({
      name: name.trim(),
      description: description.trim(),
      type,
      member_ids: selectedIds,
    });
    setSubmitting(false);
    if (ok) {
      setName('');
      setDescription('');
      setSelectedIds([]);
      setType('public');
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Channel or DM"
      subtitle="Start a public room, private room, or direct message"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-subtle bg-app p-1">
          {(['public', 'private', 'dm'] as ChannelType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setType(t);
                setSelectedIds([]);
              }}
              className={`btn-tactile rounded-lg py-1.5 text-[12px] font-semibold capitalize ${
                type === t ? 'bg-surface text-primary shadow-soft' : 'text-secondary'
              }`}
            >
              {t === 'dm' ? 'DM' : t}
            </button>
          ))}
        </div>

        {type !== 'dm' && (
          <>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-secondary">
                Channel name
              </label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="sprint-retro"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-semibold text-secondary">
                Description
              </label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this room for?"
              />
            </div>
          </>
        )}

        {(type === 'private' || type === 'dm') && (
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-secondary">
              {type === 'dm' ? 'Select teammate' : 'Invite teammates'}
            </label>
            <div className="flex flex-col gap-1.5">
              {teammates.map((u) => {
                const picked = selectedIds.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggleMember(u.id)}
                    className={`btn-tactile flex items-center justify-between rounded-xl border px-3 py-2 text-left text-[12.5px] ${
                      picked
                        ? 'border-coral bg-coral/10 font-semibold text-primary'
                        : 'border-subtle bg-app text-secondary'
                    }`}
                  >
                    <span>{u.name}</span>
                    <span className="text-[11px] text-muted">{u.role}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-2 flex items-center justify-end gap-2 border-t border-subtle pt-3">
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
            disabled={submitting || (type === 'dm' && selectedIds.length !== 1)}
            className="rounded-xl px-4 py-1.5 text-[12.5px] font-semibold"
          >
            {submitting ? 'Creating...' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
