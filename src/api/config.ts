/**
 * Tant que l'API du back-office n'existe pas, l'appli utilise des données simulées.
 * Pour passer à la vraie API : EXPO_PUBLIC_USE_MOCKS=false et EXPO_PUBLIC_API_URL=...
 * (variables publiques : ne jamais y mettre de secret).
 */
export const USE_MOCKS = process.env.EXPO_PUBLIC_USE_MOCKS !== 'false';
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? '';
