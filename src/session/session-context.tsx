import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { login as apiLogin, logout as apiLogout } from '@/api/auth';
import { onUnauthorized, setAuthToken } from '@/api/client';
import type { Member } from '@/api/types';

import { clearSession, loadSession, saveSession } from './token-storage';

type SessionValue = {
  member: Member | null;
  /** Vrai tant que la session stockée n'a pas été relue. */
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [member, setMember] = useState<Member | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSession().then((s) => {
      if (s) {
        setAuthToken(s.token);
        setMember(s.member);
      }
      setIsLoading(false);
    });
  }, []);

  const localSignOut = useCallback(async () => {
    setAuthToken(null);
    await clearSession();
    setMember(null);
  }, []);

  // Jeton expiré ou révoqué : le serveur répond 401, on revient à l'écran de connexion.
  useEffect(() => onUnauthorized(() => void localSignOut()), [localSignOut]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { token, member: m } = await apiLogin(email, password);
    setAuthToken(token);
    await saveSession({ token, member: m });
    setMember(m);
  }, []);

  const signOut = useCallback(async () => {
    // On tente de révoquer le jeton côté serveur ; la déconnexion locale a lieu dans tous les cas.
    await apiLogout().catch(() => {});
    await localSignOut();
  }, [localSignOut]);

  const value = useMemo(() => ({ member, isLoading, signIn, signOut }), [member, isLoading, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession doit être utilisé dans <SessionProvider>.');
  return ctx;
}
