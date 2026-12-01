import { useQuery } from '@tanstack/react-query';

import { listMachines } from '@/api/machines';
import { listReservations } from '@/api/reservations';

export const MACHINES_KEY = ['machines'];
export const RESERVATIONS_KEY = ['reservations'];

/** Lecture des machines. Les mises à jour en direct sont poussées dans le cache par <LiveSync />. */
export function useMachines() {
  return useQuery({ queryKey: MACHINES_KEY, queryFn: listMachines });
}

/** Toutes les réservations à venir (le flux temps réel invalide ce cache à chaque changement). */
export function useReservations() {
  return useQuery({ queryKey: RESERVATIONS_KEY, queryFn: () => listReservations() });
}
