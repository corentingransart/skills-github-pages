import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type AuthState = {
  session: Session | null;
  /** Vrai tant que la session stockée n'a pas encore été relue. */
  loading: boolean;
  /**
   * Mode aperçu : uniquement en développement et sans Supabase configuré,
   * pour parcourir les écrans avant d'avoir créé le projet Supabase.
   */
  preview: boolean;
  enterPreview: () => void;
  exitPreview: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export const canUsePreview = __DEV__ && !isSupabaseConfigured;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      preview,
      enterPreview: () => canUsePreview && setPreview(true),
      exitPreview: () => setPreview(false),
    }),
    [session, loading, preview],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
