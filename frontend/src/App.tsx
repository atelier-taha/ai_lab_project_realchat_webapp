import { useAuth } from './hooks/useAuth';
import { AuthPage } from './pages/AuthPage';
import { ChatPage } from './pages/ChatPage';

export function App() {
  const auth = useAuth();

  if (!auth.isDemoMode && !auth.isAuthenticated) {
    return (
      <AuthPage
        loading={auth.loading}
        error={auth.error}
        onLogin={auth.login}
        onRegister={auth.register}
        onEnterDemoMode={auth.enterDemoMode}
        onClearError={auth.clearError}
      />
    );
  }

  return (
    <ChatPage
      token={auth.token}
      authUser={auth.user}
      isDemoMode={auth.isDemoMode}
      authLoading={auth.loading}
      onUpdateProfile={auth.updateProfile}
      onLogout={auth.logout}
    />
  );
}

export default App;
