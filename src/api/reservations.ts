import { api } from './client';
import type { Reservation } from './types';

/** Réservations à venir (toutes les machines, ou une seule). `mine` indique les siennes. */
export function listReservations(machineId?: string): Promise<Reservation[]> {
  const q = machineId ? `?machineId=${encodeURIComponent(machineId)}` : '';
  return api<Reservation[]>(`/reservations${q}`);
}

/**
 * Réserve une machine précise, ou une unité libre d'un modèle (le serveur choisit laquelle).
 * Refus possibles : 409 (créneau déjà réservé), 400 (créneau passé ou invalide).
 */
export function createReservation(
  target: { machineId: string } | { model: string },
  startsAt: string,
  endsAt: string,
): Promise<{ machineId: string; machineName: string }> {
  return api('/reservations', { method: 'POST', body: JSON.stringify({ ...target, startsAt, endsAt }) });
}

export function cancelReservation(id: string): Promise<void> {
  return api<void>(`/reservations/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
