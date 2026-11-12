import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { login as apiLogin } from '@/api/auth';
import { setAuthToken } from '@/api/client';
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

  const signIn = useCallback(async (email: string, password: string) => {
    const { token, member: m } = await apiLogin(email, password);
    setAuthToken(token);
    await saveSession({ token, member: m });
    setMember(m);
  }, []);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    await clearSession();
    setMember(null);
  }, []);

  const value = useMemo(
    () => ({ member, isLoading, signIn, signOut }),
    [member, isLoading, signIn, signOut],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession doit être utilisé dans <SessionProvider>.');
  return ctx;
}
