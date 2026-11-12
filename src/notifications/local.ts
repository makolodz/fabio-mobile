import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Notifications LOCALES : déclenchées par l'appli quand elle voit le changement d'état.
// Elles ne partent donc que si l'appli tourne. Le vrai push (serveur -> téléphone) viendra plus tard.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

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
