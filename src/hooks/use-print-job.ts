import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { getCurrentPrintJob } from '@/api/print-jobs';
import { notifyNow } from '@/notifications/local';

/** Suit l'impression en cours d'une machine et notifie une fois à la fin. */
export function usePrintJob(machineId: string) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['print-job', machineId],
    queryFn: () => getCurrentPrintJob(machineId),
    enabled: !!machineId,
    refetchInterval: (q) => (q.state.data?.status === 'running' ? 3000 : false),
  });

  const lastStatus = useRef<string | null>(null);
  const job = query.data;
  useEffect(() => {
    if (!job) return;
    // On ne notifie que si on a vu l'impression en cours puis terminée.
    if (lastStatus.current === 'running' && job.status === 'finished') {
      notifyNow('Impression terminée', job.simulated ? 'Impression simulée terminée.' : 'Ton impression est terminée.');
    }
    if (lastStatus.current === 'running' && job.status !== 'running') {
      qc.invalidateQueries({ queryKey: ['machines'] });
    }
    lastStatus.current = job.status;
  }, [job, qc]);

  return query;
}
