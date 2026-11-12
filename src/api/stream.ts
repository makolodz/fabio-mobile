import { mockMachines } from '@/mocks/data';

import type { MachineState } from './types';

export type MachineStateEvent = {
  machine_id: string;
  state: MachineState;
  power_w: number | null;
  state_at: string;
};

type Listener = (e: MachineStateEvent) => void;

/**
 * Flux d'événements `machine_state`.
 * SIMULÉ : tire au sort un changement d'état toutes les quelques secondes.
 * La version réelle ouvrira le flux SSE `GET /stream` du back-office (voir le contrat).
 */
export function subscribeMachineStates(machineIds: string[], onEvent: Listener): () => void {
  const states: MachineState[] = ['free', 'running', 'fault', 'unknown'];
  const timer = setInterval(() => {
    // On épargne l'imprimante : son état suit la démo d'impression.
    const ids = machineIds.filter((i) => i !== 'printer-1');
    if (ids.length === 0) return;
    const id = ids[Math.floor(Math.random() * ids.length)];
    const state = states[Math.floor(Math.random() * states.length)];
    const power_w = state === 'unknown' ? null : state === 'running' ? 300 : state === 'fault' ? 0 : 2;
    const state_at = new Date().toISOString();
    const m = mockMachines.find((x) => x.id === id);
    if (m) Object.assign(m, { state, power_w, state_at });
    onEvent({ machine_id: id, state, power_w, state_at });
  }, 5000);
  return () => clearInterval(timer);
}
