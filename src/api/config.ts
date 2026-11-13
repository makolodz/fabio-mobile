/**
 * URL du back-office (variable publique : ne jamais y mettre de secret).
 * - PC / navigateur : http://localhost:3000
 * - Téléphone réel (Expo Go) : l'IP LAN du PC, par exemple http://192.168.1.20:3000
 *   (localhost désignerait le téléphone lui-même).
 * - Émulateur Android : http://10.0.2.2:3000
 * Voir .env.example.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
