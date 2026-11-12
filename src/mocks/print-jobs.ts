// DONNÉES SIMULÉES : une impression fictive dont l'avancement est calculé avec l'horloge du téléphone.
// La vraie valeur viendra de l'imprimante via le worker et l'API (jamais calculée par l'appli).
// mockStartJob reproduit les refus attendus du serveur (règle R4) : le vrai contrôle est côté serveur.
import { HttpError } from '@/api/client';
import type { PrintJob } from '@/api/types';

import { mockMachines } from './data';

const DURATION_MS = 90_000; // 1 min 30 pour la démo

let startedAt: number | null = null;
let jobMachineId: string | null = null;

export function mockStartJob(machineId: string): PrintJob {
  const machine = mockMachines.find((m) => m.id === machineId);
  if (!machine) throw new HttpError(404, 'not_found', 'Machine introuvable.');
  if (machine.kind !== 'printer3d' || !machine.remote_start_allowed) {
    throw new HttpError(403, 'not_remote_startable', 'Le lancer à distance est réservé à l’imprimante 3D.');
  }
  if (machine.state !== 'free') {
    throw new HttpError(409, 'machine_not_free', 'L’imprimante n’est pas libre.');
  }
  startedAt = Date.now();
  jobMachineId = machineId;
  machine.state = 'running';
  machine.power_w = 300;
  machine.state_at = new Date().toISOString();
  return mockCurrentJob(machineId) as PrintJob;
}

export function mockCurrentJob(machineId: string): PrintJob | null {
  if (startedAt === null || machineId !== jobMachineId) return null;
  const elapsed = Date.now() - startedAt;
  const done = elapsed >= DURATION_MS;
  if (done) {
    const machine = mockMachines.find((m) => m.id === machineId);
    if (machine && machine.state === 'running') {
      machine.state = 'free';
      machine.power_w = 2;
      machine.state_at = new Date().toISOString();
    }
  }
  return {
    id: 'job-sim-1',
    machine_id: machineId,
    status: done ? 'finished' : 'running',
    progress_pct: done ? 100 : Math.floor((elapsed / DURATION_MS) * 100),
    simulated: true,
    started_at: new Date(startedAt).toISOString(),
    ended_at: done ? new Date(startedAt + DURATION_MS).toISOString() : null,
  };
}
