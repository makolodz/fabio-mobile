import { api } from './client';
import type { PrintJob } from './types';

/** Mes impressions, la plus récente d'abord. */
export function listMyPrintJobs(): Promise<PrintJob[]> {
  return api<PrintJob[]>('/print-jobs');
}

/**
 * Demande de lancement à distance. L'appli ne commande pas l'imprimante : le serveur
 * décide (imprimante 3D uniquement, libre, avec une réservation en cours du membre)
 * et le worker exécute. Refus : 403, 409.
 */
export function requestPrintStart(machineId: string, reservationId: string): Promise<PrintJob> {
  return api<PrintJob>('/print-jobs', { method: 'POST', body: JSON.stringify({ machineId, reservationId }) });
}

/** Annule une demande pas encore partie (409 si l'impression a déjà démarré). */
export function cancelPrintRequest(id: string): Promise<void> {
  return api<void>(`/print-jobs/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
