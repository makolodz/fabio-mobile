import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { setCommandFailed, setLive } from '@/api/live-status';
import { registerForPush } from '@/notifications/push';
import { listRules, NOTIFICATIONS_KEY, RULES_KEY } from '@/api/rules';
import { notifyNow, syncBookingReminders, syncReminders } from '@/notifications/local';
import { connectSse } from '@/api/sse';
import type { Machine } from '@/api/types';
import { MACHINES_KEY, useMachines, useReservations } from '@/hooks/use-machines';

type MachineStateEvent = {
  machineId: string;
  state: Machine['state'];
  powerW: number | null;
  plugOn: boolean | null;
  simulated: boolean;
  at: string;
};

/**
 * Une seule connexion temps réel pour toute l'appli (montée quand on est connecté) :
 * flux SSE GET /api/stream. Événements utilisés : machine_state, reservation_changed, notification.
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
              m.id === e.machineId ? { ...m, state: e.state, powerW: e.powerW, stateAt: e.at, simulated: e.simulated, plugOn: e.plugOn } : m,
            ),
          );
        } else if (event === 'reservation_changed') {
          qc.invalidateQueries({ queryKey: ['reservations'] });
        } else if (event === 'command_changed') {
          const c = payload as { machineId: string | null; status: string };
          if (c.status === 'failed') setCommandFailed(c.machineId);
        } else if (event === 'notification') {
          // Une de mes règles s'est déclenchée (le serveur n'envoie que les miennes).
          const n = payload as { body: string };
          notifyNow('Fabio', n.body);
          qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
        }
      },
    });
    return () => {
      stop();
      setLive(true);
    };
  }, [qc]);

  // Push Expo : le téléphone donne son jeton au serveur à l'ouverture de session.
  useEffect(() => {
    registerForPush().catch(() => {});
  }, []);

  // Les rappels datés sont programmés dans le téléphone : on les aligne sur les règles du serveur.
  const rules = useQuery({ queryKey: RULES_KEY, queryFn: listRules });
  useEffect(() => {
    if (rules.data) syncReminders(rules.data).catch(() => {});
  }, [rules.data]);

  // Rappel automatique 15 min avant chacune de mes réservations.
  const reservations = useReservations();
  const machines = useMachines();
  useEffect(() => {
    if (!reservations.data || !machines.data) return;
    const name = (id: string) => machines.data.find((m) => m.id === id)?.name ?? 'Ta machine';
    syncBookingReminders(reservations.data.filter((r) => r.mine), name).catch(() => {});
  }, [reservations.data, machines.data]);

  return null;
}
