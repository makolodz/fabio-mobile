import { mockCurrentJob, mockStartJob } from '@/mocks/print-jobs';

import { api } from './client';
import { USE_MOCKS } from './config';
import type { PrintJob } from './types';

export async function getCurrentPrintJob(machineId: string): Promise<PrintJob | null> {
  if (USE_MOCKS) return mockCurrentJob(machineId);
  return api<PrintJob | null>(`/print-jobs/current?machine_id=${encodeURIComponent(machineId)}`);
}

/**
 * Demande de lancement à distance. L'appli ne commande pas l'imprimante : le serveur
 * décide (imprimante 3D uniquement, et seulement si elle est libre) et peut refuser.
 */
export async function startPrintJob(machineId: string): Promise<PrintJob> {
  if (USE_MOCKS) return mockStartJob(machineId);
  return api<PrintJob>('/print-jobs', { method: 'POST', body: JSON.stringify({ machine_id: machineId }) });
}
