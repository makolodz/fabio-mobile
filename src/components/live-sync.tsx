import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { USE_MOCKS } from '@/api/config';
import { setLive } from '@/api/live-status';
import { connectSse } from '@/api/sse';
import { subscribeMachineStates } from '@/api/stream';
import type { Machine, PrintJob } from '@/api/types';
import { MACHINES_KEY, useMachines } from '@/hooks/use-machines';

/**
 * Une seule connexion temps réel pour toute l'appli (montée quand on est connecté).
 * Réel : flux SSE GET /stream. Simulé : minuteur local (voir stream.ts).
 */
export function LiveSync() {
  const qc = useQueryClient();
  const { data } = useMachines();
  const ids = data?.map((m) => m.id).join(',') ?? '';

  useEffect(() => {
    if (!USE_MOCKS) return;
    setLive(true);
    if (!ids) return;
    return subscribeMachineStates(ids.split(','), (e) => {
      qc.setQueryData<Machine[]>(MACHINES_KEY, (old) =>
        old?.map((m) => (m.id === e.machine_id ? { ...m, state: e.state, power_w: e.power_w, state_at: e.state_at } : m)),
      );
    });
  }, [ids, qc]);

  useEffect(() => {
    if (USE_MOCKS) return;
    const stop = connectSse({
      onOpen: () => {
        setLive(true);
        // Après une coupure on a pu manquer des événements : on recharge l'état complet.
        qc.invalidateQueries({ queryKey: MACHINES_KEY });
        qc.invalidateQueries({ queryKey: ['print-job'] });
      },
      onClose: () => setLive(false),
      onEvent: ({ event, data: raw }) => {
        let payload: unknown;
        try {
          payload = JSON.parse(raw);
        } catch {
          return; // message illisible : ignoré
        }
        if (event === 'machine_state') {
          const e = payload as { machine_id: string; state: Machine['state']; power_w: number | null; state_at: string };
          qc.setQueryData<Machine[]>(MACHINES_KEY, (old) =>
            old?.map((m) => (m.id === e.machine_id ? { ...m, state: e.state, power_w: e.power_w, state_at: e.state_at } : m)),
          );
        } else if (event === 'print_job') {
          const job = payload as PrintJob;
          qc.setQueryData(['print-job', job.machine_id], job);
        }
      },
    });
    return () => {
      stop();
      setLive(true);
    };
  }, [qc]);

  return null;
}
