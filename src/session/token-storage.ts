import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'fabio_session';

// SecureStore n'existe pas sur le web : sans stockage persistant, la session reste en mémoire.
export type StoredSession = { token: string; member: import('@/api/types').Member };

export async function loadSession(): Promise<StoredSession | null> {
  if (Platform.OS === 'web') return null;
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export async function saveSession(s: StoredSession) {
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(KEY, JSON.stringify(s));
}

export async function clearSession() {
  if (Platform.OS === 'web') return;
  await SecureStore.deleteItemAsync(KEY);
}
