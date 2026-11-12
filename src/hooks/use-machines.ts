import { useQuery } from '@tanstack/react-query';

import { listMachines } from '@/api/machines';

export const MACHINES_KEY = ['machines'];

/** Lecture des machines. Les mises à jour en direct sont poussées dans le cache par <LiveSync />. */
export function useMachines() {
  return useQuery({ queryKey: MACHINES_KEY, queryFn: listMachines });
}
