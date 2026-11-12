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
