import { api } from './client';
import type { Member } from './types';

export type LoginResult = { token: string; expiresAt: string; member: Member };

export async function login(email: string, password: string): Promise<LoginResult> {
  return api<LoginResult>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), password }),
  });
}

/** Révoque le jeton côté serveur (la déconnexion locale a lieu même si cet appel échoue). */
export async function logout(): Promise<void> {
  await api<void>('/auth/logout', { method: 'POST' });
}
