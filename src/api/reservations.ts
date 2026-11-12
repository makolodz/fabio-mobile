import { mockCancel, mockCreate, mockList, mockMine } from '@/mocks/reservations';

import { api } from './client';
import { USE_MOCKS } from './config';
import type { Reservation } from './types';

export async function listReservations(machineId: string): Promise<Reservation[]> {
  if (USE_MOCKS) return mockList(machineId);
  return api<Reservation[]>(`/reservations?machine_id=${encodeURIComponent(machineId)}`);
}

export async function listMyReservations(): Promise<Reservation[]> {
  if (USE_MOCKS) return mockMine();
  return api<Reservation[]>('/reservations/mine');
}

export async function createReservation(machineId: string, startsAt: string, endsAt: string): Promise<Reservation> {
  if (USE_MOCKS) return mockCreate(machineId, startsAt, endsAt);
  return api<Reservation>('/reservations', {
    method: 'POST',
    body: JSON.stringify({ machine_id: machineId, starts_at: startsAt, ends_at: endsAt }),
  });
}

export async function cancelReservation(id: string): Promise<void> {
  if (USE_MOCKS) return mockCancel(id);
  return api<void>(`/reservations/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
