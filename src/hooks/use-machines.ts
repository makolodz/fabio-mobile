import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { USE_MOCKS } from '@/api/config';
import { listMachines } from '@/api/machines';
import { subscribeMachineStates } from '@/api/stream';
import type { Machine } from '@/api/types';

export const MACHINES_KEY = ['machines'];

export function useMachines() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: MACHINES_KEY, queryFn: listMachines });

  const ids = query.data?.map((m) => m.id).join(',') ?? '';
  useEffect(() => {
    // Temps réel : seul le flux simulé existe pour l'instant.
    if (!USE_MOCKS || !ids) return;
    return subscribeMachineStates(ids.split(','), (e) => {
      qc.setQueryData<Machine[]>(MACHINES_KEY, (old) =>
        old?.map((m) =>
          m.id === e.machine_id
            ? { ...m, state: e.state, power_w: e.power_w, state_at: e.state_at }
            : m,
        ),
      );
    });
  }, [ids, qc]);

  return query;
}
