import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { setLive } from '@/api/live-status';
import { connectSse } from '@/api/sse';
import type { Machine } from '@/api/types';
import { MACHINES_KEY } from '@/hooks/use-machines';

type MachineStateEvent = {
  machineId: string;
  state: Machine['state'];
  powerW: number | null;
  simulated: boolean;
  at: string;
};

/**
 * Une seule connexion temps réel pour toute l'appli (montée quand on est connecté) :
 * flux SSE GET /api/stream. Événements utilisés : machine_state, reservation_changed, print_job.
 */
export function LiveSync() {
  const qc = useQueryClient();

  useEffect(() => {
    const stop = connectSse({
      onOpen: () => {
        setLive(true);
        // Après une coupure on a pu manquer des événements : on recharge l'état complet.
        qc.invalidateQueries({ queryKey: MACHINES_KEY });
        qc.invalidateQueries({ queryKey: ['reservations'] });
        qc.invalidateQueries({ queryKey: ['print-jobs'] });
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
          const e = payload as MachineStateEvent;
          qc.setQueryData<Machine[]>(MACHINES_KEY, (old) =>
            old?.map((m) =>
              m.id === e.machineId ? { ...m, state: e.state, powerW: e.powerW, stateAt: e.at, simulated: e.simulated } : m,
            ),
          );
        } else if (event === 'reservation_changed') {
          qc.invalidateQueries({ queryKey: ['reservations'] });
        } else if (event === 'print_job') {
          // L'événement est partiel : on recharge la liste complète.
          qc.invalidateQueries({ queryKey: ['print-jobs'] });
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
