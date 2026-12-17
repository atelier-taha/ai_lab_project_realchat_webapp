import type { ReactNode } from 'react';

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div id="app" className="relative flex h-full w-full overflow-hidden bg-app">
      {children}
    </div>
  );
}
