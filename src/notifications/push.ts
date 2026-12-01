import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from '@/api/client';

import { ensureNotificationPermission } from './local';

/**
 * Enregistre ce téléphone pour les notifications push (service Expo Push).
 * Le serveur envoie ensuite les notifications des règles et des alertes, même appli fermée.
 * Sur Android il faut que le projet Expo ait ses identifiants Firebase (FCM) : sans eux,
 * l'obtention du jeton échoue et l'appli garde les notifications locales.
 */
export async function registerForPush(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Fabio',
      importance: AndroidImportance.HIGH,
    });
  }
  if (!(await ensureNotificationPermission())) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api('/push-tokens', { method: 'POST', body: JSON.stringify({ token }) });
    return token;
  } catch (e) {
    console.warn('Push indisponible (Firebase non configuré ?)', e);
    return null;
  }
}
