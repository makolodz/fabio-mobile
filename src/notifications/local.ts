import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { DictatedRule, Reservation } from '@/api/types';

// Deux sortes de notifications, toutes locales au téléphone :
// - celles des règles sur les machines : le serveur les pousse par le flux temps réel,
//   l'appli les affiche (il faut donc que l'appli tourne, au premier plan ou depuis peu) ;
// - les rappels datés : programmés dans le téléphone, ils sonnent même appli fermée.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const REMINDER_PREFIX = 'rappel-';
const BOOKING_PREFIX = 'resa-';
/** Le rappel de réservation sonne ce délai avant le début du créneau. */
export const BOOKING_REMINDER_MIN = 15;

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export async function notifyNow(title: string, body: string) {
  if (Platform.OS === 'web') return;
  if (!(await ensureNotificationPermission())) return;
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
}

/**
 * Aligne les rappels programmés dans le téléphone sur les règles actives du serveur :
 * programme ceux qui manquent, annule ceux dont la règle a été supprimée.
 */
export async function syncReminders(rules: DictatedRule[]) {
  const wanted = new Map<string, Planned>();
  for (const r of rules) {
    if (r.status !== 'active' || r.rule.trigger.type !== 'reminder_at') continue;
    wanted.set(REMINDER_PREFIX + r.id, { at: new Date(r.rule.trigger.at), title: 'Rappel Fabio', body: r.rule.action.message });
  }
  await syncPlanned(REMINDER_PREFIX, wanted);
}

/** Un rappel automatique avant chacune de mes réservations à venir. */
export async function syncBookingReminders(mine: Reservation[], machineName: (id: string) => string) {
  const wanted = new Map<string, Planned>();
  for (const r of mine) {
    const start = new Date(r.startsAt);
    const time = start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    wanted.set(BOOKING_PREFIX + r.id, {
      at: new Date(start.getTime() - BOOKING_REMINDER_MIN * 60_000),
      title: 'Ta réservation approche',
      body: `${machineName(r.machineId)} à ${time}, dans ${BOOKING_REMINDER_MIN} minutes.`,
    });
  }
  await syncPlanned(BOOKING_PREFIX, wanted);
}

type Planned = { at: Date; title: string; body: string };

/** Programme ce qui manque, annule ce qui n'est plus voulu (parmi les notifications de ce préfixe). */
async function syncPlanned(prefix: string, all: Map<string, Planned>) {
  if (Platform.OS === 'web') return;
  const wanted = new Map([...all].filter(([, p]) => p.at.getTime() > Date.now()));
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const have = new Set<string>();
  for (const n of scheduled) {
    if (!n.identifier.startsWith(prefix)) continue;
    if (wanted.has(n.identifier)) have.add(n.identifier);
    else await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  if (wanted.size > have.size && !(await ensureNotificationPermission())) return;
  for (const [identifier, { at, title, body }] of wanted) {
    if (have.has(identifier)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
    });
  }
}
