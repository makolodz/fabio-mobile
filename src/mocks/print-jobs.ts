// DONNÉES SIMULÉES : une impression fictive dont l'avancement est calculé avec l'horloge du téléphone.
// La vraie valeur viendra de l'imprimante via le worker et l'API (jamais calculée par l'appli).
import type { PrintJob } from '@/api/types';

const DURATION_MS = 90_000; // 1 min 30 pour la démo

let startedAt: number | null = null;
let machineId = 'printer-1';

export function mockStartJob(id: string) {
  machineId = id;
  startedAt = Date.now();
}

export function mockCurrentJob(id: string): PrintJob | null {
  if (id !== machineId) return null;
  if (startedAt === null) mockStartJob(id); // démo : une impression démarre au premier appel
  const start = startedAt as number;
  const elapsed = Date.now() - start;
  const done = elapsed >= DURATION_MS;
  return {
    id: 'job-sim-1',
    machine_id: machineId,
    status: done ? 'finished' : 'running',
    progress_pct: done ? 100 : Math.floor((elapsed / DURATION_MS) * 100),
    simulated: true,
    started_at: new Date(start).toISOString(),
    ended_at: done ? new Date(start + DURATION_MS).toISOString() : null,
  };
}
