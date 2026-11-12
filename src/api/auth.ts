import { api } from './client';
import { USE_MOCKS } from './config';
import type { Member } from './types';

export type LoginResult = { token: string; member: Member };

/**
 * SIMULÉ quand USE_MOCKS : tout e-mail et mot de passe non vides sont acceptés.
 * Ce n'est PAS une vraie authentification. La vraie version appelle POST /auth/login.
 */
export async function login(email: string, password: string): Promise<LoginResult> {
  if (USE_MOCKS) {
    if (!email.trim() || !password) {
      throw new Error('E-mail et mot de passe requis.');
    }
    return {
      token: 'simulated-token',
      member: { id: 'member-sim', email: email.trim(), display_name: email.trim().split('@')[0], role: 'maker' },
    };
  }
  return api<LoginResult>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}
