import { Loader2 } from 'lucide-react';
import Workspace from '@/components/Workspace';
import AuthScreen from '@/components/AuthScreen';
import { useAuth } from '@/hooks/useAuth';

function App() {
  const auth = useAuth();

  if (auth.loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="animate-spin text-emerald-500" size={40} />
      </div>
    );
  }

  if (!auth.user) {
    return <AuthScreen onSignIn={auth.signIn} onSignUp={auth.signUp} />;
  }

  return (
    <Workspace
      key={auth.user.id}
      userId={auth.user.id}
      userEmail={auth.user.email ?? ''}
      onSignOut={auth.signOut}
    />
  );
}

export default App;
