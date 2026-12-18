import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { FlameIcon } from '../components/ui/Icons';
import { Input } from '../components/ui/Input';

export interface AuthPageProps {
  loading: boolean;
  error: string | null;
  onLogin: (email: string, password: string) => Promise<boolean>;
  onRegister: (name: string, email: string, password: string, title: string) => Promise<boolean>;
  onEnterDemoMode: () => void;
  onClearError: () => void;
}

export function AuthPage({
  loading,
  error,
  onLogin,
  onRegister,
  onEnterDemoMode,
  onClearError,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (mode === 'login') {
      await onLogin(email, password);
    } else {
      await onRegister(name, email, password, title || 'Member');
    }
  };

  return (
    <div className="flex h-full w-full items-center justify-center bg-app px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 shadow-elevated sm:p-7">
        {/* Brand Header */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral text-white shadow-soft">
            <FlameIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-[18px] font-bold tracking-tight text-primary">Hearth</h1>
            <p className="text-[12.5px] text-secondary">CS-402 Capstone Team Chat</p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-subtle bg-app p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`btn-tactile rounded-lg py-1.5 text-[13px] font-semibold ${
              mode === 'login' ? 'bg-surface text-primary shadow-soft' : 'text-secondary'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`btn-tactile rounded-lg py-1.5 text-[13px] font-semibold ${
              mode === 'register' ? 'bg-surface text-primary shadow-soft' : 'text-secondary'
            }`}
          >
            Sign up
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-coral/35 bg-coral/12 px-3.5 py-2.5 text-[12.5px] font-medium text-coral">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-secondary">
                  Full name
                </label>
                <Input
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Zara Malik"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-secondary">
                  Team role / title
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Product & Frontend"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-secondary">
              Email address
            </label>
            <Input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="zara@hearth.edu"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-secondary">
              Password
            </label>
            <Input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            className="mt-1 h-10 rounded-xl text-[13.5px] font-semibold"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Log in to Hearth'
                : 'Create account'}
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
          <span className="text-[11px] font-medium text-muted">or</span>
          <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
        </div>

        <Button
          variant="surface"
          onClick={onEnterDemoMode}
          className="h-10 w-full rounded-xl text-[13px] font-semibold"
        >
          Continue in Offline Demo Mode
        </Button>
      </div>
    </div>
  );
}
