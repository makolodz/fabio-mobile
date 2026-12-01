import { useSyncExternalStore } from 'react';

// État de la connexion temps réel : faux = les données affichées peuvent être périmées.
let live = true;
const listeners = new Set<() => void>();

export function setLive(value: boolean) {
  if (live === value) return;
  live = value;
  listeners.forEach((l) => l());
}

export function useLive() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => live,
    () => true,
  );
}

// Dernier ordre de prise refusé / non exécuté par le terminal (machineId + compteur pour réagir à chaque échec).
let failed: { machineId: string | null; n: number } = { machineId: null, n: 0 };
const failedListeners = new Set<() => void>();

export function setCommandFailed(machineId: string | null) {
  failed = { machineId, n: failed.n + 1 };
  failedListeners.forEach((l) => l());
}

export function useCommandFailed() {
  return useSyncExternalStore(
    (cb) => {
      failedListeners.add(cb);
      return () => failedListeners.delete(cb);
    },
    () => failed,
    () => failed,
  );
}
