import { fetch } from 'expo/fetch';

import { getAuthToken } from './client';
import { API_URL } from './config';

export type SseEvent = { event: string; data: string };

type Options = {
  onEvent: (e: SseEvent) => void;
  /** Appelé à chaque (re)connexion réussie : l'appelant doit alors recharger son état complet. */
  onOpen?: () => void;
  /** Appelé quand la connexion tombe : les données affichées peuvent être périmées. */
  onClose?: () => void;
};

const MIN_DELAY = 1000;
const MAX_DELAY = 15000;

/**
 * Client SSE minimal (React Native n'a pas d'EventSource).
 * Ouvre GET /api/v1/stream avec le jeton en en-tête, relit les événements,
 * et se reconnecte tout seul avec un délai croissant. Retourne une fonction d'arrêt.
 */
export function connectSse({ onEvent, onOpen, onClose }: Options): () => void {
  let stopped = false;
  let controller: AbortController | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let delay = MIN_DELAY;

  async function run() {
    controller = new AbortController();
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_URL}/api/v1/stream`, {
        headers: { Accept: 'text/event-stream', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        signal: controller.signal,
      });
      if (!res.ok || !res.body) throw new Error(`Flux indisponible (${res.status})`);

      delay = MIN_DELAY;
      onOpen?.();

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let event = 'message';
      let data: string[] = [];

      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, nl).replace(/\r$/, '');
          buffer = buffer.slice(nl + 1);
          if (line === '') {
            // Ligne vide : fin d'un événement.
            if (data.length > 0) onEvent({ event, data: data.join('\n') });
            event = 'message';
            data = [];
          } else if (line.startsWith(':')) {
            // Commentaire (ping de maintien de connexion) : ignoré.
          } else if (line.startsWith('event:')) {
            event = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            data.push(line.slice(5).replace(/^ /, ''));
          }
        }
      }
    } catch {
      // Coupure ou erreur réseau : on retente plus bas.
    }
    if (stopped) return;
    onClose?.();
    timer = setTimeout(run, delay);
    delay = Math.min(delay * 2, MAX_DELAY);
  }

  run();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    controller?.abort();
  };
}
