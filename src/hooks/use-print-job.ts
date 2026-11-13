import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { listMyPrintJobs } from '@/api/print-jobs';
import type { PrintJob } from '@/api/types';
import { notifyNow } from '@/notifications/local';

export const PRINT_JOBS_KEY = ['print-jobs'];

const ACTIVE = new Set(['queued', 'printing']);

/**
 * Mes impressions. Les mises à jour arrivent par le flux SSE (LiveSync invalide ce cache) ;
 * le rafraîchissement toutes les 5 s pendant une impression est un filet si le flux est coupé.
 * Une notification locale part quand une impression passe de « en cours » à « terminée »
 * (elle ne part que si l'appli tourne : le vrai push serveur viendra plus tard).
 */
export function usePrintJobs() {
  const query = useQuery({
    queryKey: PRINT_JOBS_KEY,
    queryFn: listMyPrintJobs,
    refetchInterval: (q) => (q.state.data?.some((j) => ACTIVE.has(j.status)) ? 5000 : false),
  });

  const seen = useRef(new Map<string, PrintJob['status']>());
  const jobs = query.data;
  useEffect(() => {
    if (!jobs) return;
    for (const j of jobs) {
      const before = seen.current.get(j.id);
      // On ne notifie que si on a vu l'impression active puis terminée.
      if (before && ACTIVE.has(before) && j.status === 'finished') {
        notifyNow('Impression terminée', j.simulated ? 'Impression simulée terminée.' : 'Ton impression est terminée.');
      }
      seen.current.set(j.id, j.status);
    }
  }, [jobs]);

  return query;
}

/** L'impression à afficher pour une machine : l'active, sinon la plus récente. */
export function pickJob(jobs: PrintJob[] | undefined, machineId: string | undefined): PrintJob | null {
  if (!jobs || !machineId) return null;
  const mine = jobs.filter((j) => j.machineId === machineId);
  return mine.find((j) => ACTIVE.has(j.status)) ?? mine[0] ?? null;
}
